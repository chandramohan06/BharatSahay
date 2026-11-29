import mongoose from 'mongoose';
import { env } from '../config/env';
import app from '../app';
import request from 'supertest';
import { SourceModel } from '../models/Source.model';
import { SchemeModel } from '../models/Scheme.model';
import { SchemeVersionModel } from '../models/SchemeVersion.model';
import { SchemeDocumentModel } from '../models/SchemeDocument.model';
import { UserModel } from '../models/User.model';
import { SourceType, SourceStatus, SchemeLevel, BenefitType } from '@bharatsahay/shared';

async function runE2EVerification() {
  console.log('==================================================');
  console.log('   BHARATSAHAY PHASE 2 MANUAL E2E VERIFICATION    ');
  console.log('==================================================');

  await mongoose.connect(env.MONGODB_URI);

  try {
    // 1. Admin Login
    console.log('\n[STEP 1] Authenticating Admin User...');
    const adminEmail = process.env.ADMIN_EMAIL || env.ADMIN_EMAIL || 'admin@example.com';
    const adminPassword = process.env.ADMIN_PASSWORD || env.ADMIN_PASSWORD || 'CHANGE_ME';

    let adminLoginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: adminEmail, password: adminPassword });

    if (adminLoginRes.status !== 200) {
      // Fallback for dev admin password
      adminLoginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: adminEmail, password: 'AdminPassword123!' });
    }

    if (adminLoginRes.status !== 200) {
      throw new Error(`Admin login failed: ${JSON.stringify(adminLoginRes.body)}`);
    }
    const adminToken = adminLoginRes.body.data.token;
    console.log('   ✅ Admin logged in successfully.');

    // 2. Create Source
    console.log('\n[STEP 2] Creating Official Source via Admin API...');
    const sourceRes = await request(app)
      .post('/api/v1/admin/sources')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'National E2E Verification Portal',
        organization: 'Ministry of Digital Governance',
        sourceType: SourceType.OFFICIAL_PORTAL,
        officialUrl: `https://e2e-${Date.now()}.gov.in`,
        description: 'Verified portal for Phase 2 E2E workflow testing',
      });

    if (sourceRes.status !== 201) {
      throw new Error(`Failed to create source: ${JSON.stringify(sourceRes.body)}`);
    }
    const source = sourceRes.body.data;
    console.log(`   ✅ Source created in status '${source.status}': ${source.sourceId}`);

    // 3. Verify Source
    console.log('\n[STEP 3] Verifying Official Source...');
    const verifySourceRes = await request(app)
      .post(`/api/v1/admin/sources/${source.sourceId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`);

    if (verifySourceRes.status !== 200) {
      throw new Error(`Failed to verify source: ${JSON.stringify(verifySourceRes.body)}`);
    }
    console.log(`   ✅ Source verified! Status is now '${verifySourceRes.body.data.status}'.`);

    // 4. Create Scheme Draft
    console.log('\n[STEP 4] Creating Scheme Draft...');
    const schemeCode = `SCHEME_E2E_${Date.now()}`;
    const schemeRes = await request(app)
      .post('/api/v1/admin/schemes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        schemeCode,
        name: 'Pradhan Mantri E2E Sahay Yojana',
        shortName: 'PM-E2E',
        description: 'Official verified assistance program for nationwide beneficiaries',
        ministry: 'Ministry of Electronics and IT',
        level: SchemeLevel.CENTRAL,
        category: 'Social Welfare',
        benefitSummary: 'Direct benefit transfer and institutional capacity support',
      });

    if (schemeRes.status !== 201) {
      throw new Error(`Failed to create scheme: ${JSON.stringify(schemeRes.body)}`);
    }
    const scheme = schemeRes.body.data;
    console.log(`   ✅ Scheme draft created: ${scheme.schemeCode} (Status: ${scheme.status})`);

    // 5. Create Scheme Version
    console.log('\n[STEP 5] Defining Scheme Version 1 with Verified Source...');
    const versionRes = await request(app)
      .post(`/api/v1/admin/schemes/${scheme._id}/versions`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        changeSummary: 'Initial policy parameters defined',
        eligibility: {
          minAge: 18,
          maxAge: 65,
        },
        benefits: [
          {
            benefitType: BenefitType.FINANCIAL_ASSISTANCE,
            description: 'Annual benefit transfer of ₹12,000 in quarterly installments',
            amount: 12000,
          },
        ],
        requiredDocuments: [
          {
            documentName: 'Aadhaar Card',
            mandatory: true,
            description: 'Identity verification',
          },
        ],
        applicationProcess: ['Apply through the official portal'],
        officialSources: [
          {
            sourceId: source.sourceId,
            sourceUrl: source.officialUrl,
            retrievedAt: new Date().toISOString(),
          },
        ],
      });

    if (versionRes.status !== 201) {
      throw new Error(`Failed to create version: ${JSON.stringify(versionRes.body)}`);
    }
    const version = versionRes.body.data;
    console.log(`   ✅ Version ${version.versionNumber} created (Status: ${version.status})`);

    // 6. Ingest and Attach Document
    console.log('\n[STEP 6] Ingesting Document Snapshot with SHA-256 Idempotency...');
    const rawDocText = 'Official Gazette Notification regarding PM-E2E rules and disbursements.';
    const docRes = await request(app)
      .post('/api/v1/admin/documents/ingest')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        sourceId: source.sourceId,
        schemeId: scheme._id,
        title: 'PM-E2E Guidelines 2026',
        officialUrl: `${source.officialUrl}/guidelines.pdf`,
        rawContent: rawDocText,
      });

    if (docRes.status !== 201) {
      throw new Error(`Failed to ingest document: ${JSON.stringify(docRes.body)}`);
    }
    console.log(`   ✅ Document ingested with SHA-256 hash: ${docRes.body.data.document.contentHash}`);

    // Duplicate Test
    const dupRes = await request(app)
      .post('/api/v1/admin/documents/ingest')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        sourceId: source.sourceId,
        schemeId: scheme._id,
        title: 'PM-E2E Guidelines 2026 Duplicate',
        officialUrl: `${source.officialUrl}/guidelines.pdf`,
        rawContent: rawDocText,
      });

    if (!dupRes.body.data.isDuplicate) {
      throw new Error('Duplicate ingestion failed: isDuplicate was false');
    }
    console.log('   ✅ Duplicate ingestion handled idempotently (isDuplicate: true).');

    // 7. Submit Version for Review
    console.log('\n[STEP 7] Submitting Scheme Version for Review...');
    const submitRes = await request(app)
      .post(`/api/v1/admin/schemes/${scheme._id}/versions/${version._id}/submit`)
      .set('Authorization', `Bearer ${adminToken}`);

    if (submitRes.status !== 200) {
      throw new Error(`Failed to submit version: ${JSON.stringify(submitRes.body)}`);
    }
    console.log(`   ✅ Version submitted for review! Version Status: ${submitRes.body.data.status}`);

    // 8. Approve Version
    console.log('\n[STEP 8] Approving Scheme Version...');
    const approveRes = await request(app)
      .post(`/api/v1/admin/schemes/${scheme._id}/versions/${version._id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`);

    if (approveRes.status !== 200) {
      throw new Error(`Failed to approve version: ${JSON.stringify(approveRes.body)}`);
    }
    console.log(`   ✅ Version approved! Version Status: ${approveRes.body.data.status}`);

    // Verify Scheme is not yet public
    const prePublicCheck = await request(app).get(`/api/v1/schemes/${scheme._id}`);
    if (prePublicCheck.status !== 404) {
      throw new Error('Unpublished scheme was accessible to public before publish!');
    }
    console.log('   ✅ Security check passed: Scheme inaccessible publicly before publication.');

    // 9. Publish Scheme
    console.log('\n[STEP 9] Publishing Scheme to Public Directory...');
    const publishRes = await request(app)
      .post(`/api/v1/admin/schemes/${scheme._id}/publish`)
      .set('Authorization', `Bearer ${adminToken}`);

    if (publishRes.status !== 200) {
      throw new Error(`Failed to publish scheme: ${JSON.stringify(publishRes.body)}`);
    }
    console.log(`   ✅ Scheme published successfully! Scheme Status: ${publishRes.body.data.status}`);

    // 10. Citizen Registration & Public Access
    console.log('\n[STEP 10] Testing Citizen Persona & Authorization...');
    const citizenEmail = `citizen_${Date.now()}@example.com`;

    // 10a. Verify role escalation attempt is rejected
    const escalationRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Attempted Admin',
        email: `fake_admin_${Date.now()}@example.com`,
        password: 'CitizenPassword123!',
        role: 'ADMIN', // Client maliciously attempts to claim ADMIN
      });

    if (escalationRes.status !== 400 && escalationRes.body?.data?.user?.role === 'ADMIN') {
      throw new Error('Critical vulnerability: Client was able to register as ADMIN!');
    }
    console.log('   ✅ Client role escalation attempt to ADMIN was blocked.');

    // 10b. Register valid citizen
    const regRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Ram Prakash Sharma',
        email: citizenEmail,
        password: 'CitizenPassword123!',
      });

    if (regRes.status !== 201) {
      throw new Error(`Citizen registration error: ${JSON.stringify(regRes.body)}`);
    }

    // 10c. Login citizen
    const citizenLoginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: citizenEmail,
        password: 'CitizenPassword123!',
      });

    if (citizenLoginRes.status !== 200) {
      throw new Error(`Citizen login error: ${JSON.stringify(citizenLoginRes.body)}`);
    }

    const citizenToken = citizenLoginRes.body.data.token;
    const citizenRole = citizenLoginRes.body.data.user.role;
    if (citizenRole !== 'CITIZEN') {
      throw new Error(`Role escalation detected! Role is: ${citizenRole}`);
    }
    console.log(`   ✅ Citizen registered with forced role: ${citizenRole}`);

    // Citizen attempting admin endpoint
    const forbiddenRes = await request(app)
      .get('/api/v1/admin/schemes')
      .set('Authorization', `Bearer ${citizenToken}`);

    if (forbiddenRes.status !== 403) {
      throw new Error(`Citizen was not forbidden from admin route! Status: ${forbiddenRes.status}`);
    }
    console.log('   ✅ Citizen access to Admin API correctly rejected with 403 FORBIDDEN.');

    // Citizen accessing public schemes
    const publicListRes = await request(app).get('/api/v1/schemes');
    const matched = publicListRes.body.data.find((s: any) => s.schemeCode === schemeCode);
    if (!matched) {
      throw new Error('Published scheme not found in public citizen schemes listing!');
    }
    console.log(`   ✅ Citizen successfully queried public scheme: '${matched.name}'`);

    // Clean up test entities
    await SourceModel.findByIdAndDelete(source._id);
    await SchemeModel.findByIdAndDelete(scheme._id);
    await SchemeVersionModel.deleteMany({ schemeId: scheme._id });
    await SchemeDocumentModel.deleteMany({ sourceId: source.sourceId });
    await UserModel.findOneAndDelete({ email: citizenEmail });

    console.log('\n==================================================');
    console.log('✅ ALL PHASE 2 E2E WORKFLOW CHECKS PASSED PERFECTLY!');
    console.log('==================================================\n');
  } finally {
    await mongoose.disconnect();
  }
}

runE2EVerification().catch((err) => {
  console.error('\n❌ E2E VERIFICATION FAILED:', err);
  process.exit(1);
});

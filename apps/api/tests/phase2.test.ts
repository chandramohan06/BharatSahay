import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app';
import { env } from '../src/config/env';
import { authService } from '../src/services/auth.service';
import { SourceModel } from '../src/models/Source.model';
import { SchemeModel } from '../src/models/Scheme.model';
import { SchemeVersionModel } from '../src/models/SchemeVersion.model';
import { SchemeDocumentModel } from '../src/models/SchemeDocument.model';
import { UserModel } from '../src/models/User.model';
import { IngestionService } from '../src/services/ingestionService';
import { validateSchemeStatusTransition, validateVersionStatusTransition } from '../src/utils/statusStateMachine';
import {
  UserRole,
  SourceStatus,
  SourceType,
  SchemeStatus,
  SchemeVersionStatus,
  SchemeLevel,
  BenefitType,
} from '@bharatsahay/shared';

describe('Phase 2 — Knowledge Base, Source Provenance & Ingestion Tests', () => {
  let adminToken: string;
  let citizenToken: string;

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(env.MONGODB_URI);
    }

    adminToken = authService.generateToken({
      id: new mongoose.Types.ObjectId().toString(),
      email: 'test_admin@example.com',
      role: UserRole.ADMIN,
    });

    citizenToken = authService.generateToken({
      id: new mongoose.Types.ObjectId().toString(),
      email: 'test_citizen@example.com',
      role: UserRole.CITIZEN,
    });
  });

  afterAll(async () => {
    // Clean up test entities created with test prefix
    await SourceModel.deleteMany({ $or: [{ sourceId: /^test_/ }, { officialUrl: /test.*\.gov\.in/ }] });
    await SchemeModel.deleteMany({ schemeCode: /^TEST_/ });
    await SchemeDocumentModel.deleteMany({ sourceId: /^test_/ });
    await UserModel.deleteMany({ email: /^test_reg_/ });
    await mongoose.disconnect();
  });

  // 1. Source verification
  describe('1. Source Verification & Provenance', () => {
    const testSourceId = `test_src_${Date.now()}`;

    it('should create a source in DRAFT status by default', async () => {
      const res = await request(app)
        .post('/api/v1/admin/sources')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Test Ministry Portal',
          organization: 'Ministry of Test Affairs',
          sourceType: SourceType.OFFICIAL_PORTAL,
          officialUrl: `https://test_${Date.now()}_portal.gov.in`,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe(SourceStatus.DRAFT);
    });

    it('should verify a source and update status to VERIFIED_OFFICIAL', async () => {
      const created = await SourceModel.create({
        sourceId: testSourceId,
        name: 'Ministry of Agriculture Official Gazette',
        organization: 'Government of India',
        sourceType: SourceType.OFFICIAL_PORTAL,
        officialUrl: 'https://agricoop.nic.in',
        status: SourceStatus.DRAFT,
      });

      const res = await request(app)
        .post(`/api/v1/admin/sources/${created.sourceId}/verify`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe(SourceStatus.VERIFIED_OFFICIAL);

      const updated = await SourceModel.findOne({ sourceId: testSourceId });
      expect(updated?.status).toBe(SourceStatus.VERIFIED_OFFICIAL);
    });
  });

  // 2. Publish constraints
  describe('2. Publish Constraints Enforcement', () => {
    it('should reject publishing a scheme with no active version', async () => {
      const scheme = await SchemeModel.create({
        schemeCode: `TEST_SCHEME_NO_VER_${Date.now()}`,
        name: 'Unversioned Scheme',
        description: 'Test scheme without versions',
        ministry: 'Test Ministry',
        level: SchemeLevel.CENTRAL,
        category: 'Welfare',
        benefitSummary: 'Direct benefit',
        status: SchemeStatus.DRAFT,
      });

      const res = await request(app)
        .post(`/api/v1/admin/schemes/${scheme._id}/publish`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toMatch(/no active version/i);
    });

    it('should reject publishing a scheme whose current version is not APPROVED', async () => {
      const verifiedSource = await SourceModel.create({
        sourceId: `test_vsrc_${Date.now()}`,
        name: 'Verified Source',
        organization: 'Govt Org',
        sourceType: SourceType.OFFICIAL_PORTAL,
        officialUrl: 'https://official.gov.in',
        status: SourceStatus.VERIFIED_OFFICIAL,
      });

      const scheme = await SchemeModel.create({
        schemeCode: `TEST_SCHEME_DRAFT_VER_${Date.now()}`,
        name: 'Scheme with Draft Version',
        description: 'Testing draft version publish block',
        ministry: 'Test Ministry',
        level: SchemeLevel.CENTRAL,
        category: 'Welfare',
        benefitSummary: 'Direct benefit',
        status: SchemeStatus.DRAFT,
      });

      const version = await SchemeVersionModel.create({
        schemeId: scheme._id,
        versionNumber: 1,
        eligibility: { minAge: 18 },
        benefits: [{ benefitType: BenefitType.FINANCIAL_ASSISTANCE, description: 'Cash benefit' }],
        officialSources: [{ sourceId: verifiedSource.sourceId, sourceUrl: verifiedSource.officialUrl, retrievedAt: new Date().toISOString() }],
        status: SchemeVersionStatus.DRAFT, // Not APPROVED!
      });

      scheme.currentVersionId = version._id as mongoose.Types.ObjectId;
      await scheme.save();

      const res = await request(app)
        .post(`/api/v1/admin/schemes/${scheme._id}/publish`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toMatch(/must be in APPROVED status/i);
    });

    it('should reject publishing a scheme referencing unverified sources', async () => {
      const draftSource = await SourceModel.create({
        sourceId: `test_draft_src_${Date.now()}`,
        name: 'Unverified Blog Source',
        organization: 'External Org',
        sourceType: SourceType.OFFICIAL_PORTAL,
        officialUrl: 'https://external-blog.org',
        status: SourceStatus.DRAFT, // NOT VERIFIED!
      });

      const scheme = await SchemeModel.create({
        schemeCode: `TEST_SCHEME_UNVERIFIED_SRC_${Date.now()}`,
        name: 'Scheme with Unverified Source',
        description: 'Testing unverified source publish block',
        ministry: 'Test Ministry',
        level: SchemeLevel.CENTRAL,
        category: 'Welfare',
        benefitSummary: 'Direct benefit',
        status: SchemeStatus.APPROVED,
      });

      const version = await SchemeVersionModel.create({
        schemeId: scheme._id,
        versionNumber: 1,
        eligibility: { minAge: 18 },
        benefits: [{ benefitType: BenefitType.FINANCIAL_ASSISTANCE, description: 'Cash benefit' }],
        officialSources: [{ sourceId: draftSource.sourceId, sourceUrl: draftSource.officialUrl, retrievedAt: new Date().toISOString() }],
        status: SchemeVersionStatus.APPROVED,
      });

      scheme.currentVersionId = version._id as mongoose.Types.ObjectId;
      await scheme.save();

      const res = await request(app)
        .post(`/api/v1/admin/schemes/${scheme._id}/publish`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toMatch(/VERIFIED_OFFICIAL/i);
    });
  });

  // 3. Idempotent ingestion
  describe('3. Idempotent Ingestion & Content Hashing', () => {
    let verifiedSourceId: string;

    beforeAll(async () => {
      const src = await SourceModel.create({
        sourceId: `test_ingest_src_${Date.now()}`,
        name: 'Ingestion Portal Source',
        organization: 'Ministry of Electronics and IT',
        sourceType: SourceType.OFFICIAL_PORTAL,
        officialUrl: 'https://meity.gov.in',
        status: SourceStatus.VERIFIED_OFFICIAL,
      });
      verifiedSourceId = src.sourceId;
    });

    it('should compute consistent SHA-256 hash', () => {
      const text = 'Official Government Notification Content 2026';
      const hash1 = IngestionService.computeContentHash(text);
      const hash2 = IngestionService.computeContentHash(`  ${text}  `); // Trimmed idempotency
      expect(hash1).toBe(hash2);
      expect(hash1.length).toBe(64);
    });

    it('should ingest a document and detect duplicate idempotently', async () => {
      const rawContent = 'The official notification for test grant allocations.';
      const payload = {
        sourceId: verifiedSourceId,
        title: 'Allocation Guidelines 2026',
        officialUrl: 'https://meity.gov.in/notification-2026.pdf',
        rawContent,
        mimeType: 'text/plain',
        language: 'en',
      };

      // First ingestion: creates document
      const firstResult = await IngestionService.ingestDocument(payload);
      expect(firstResult.isDuplicate).toBe(false);
      expect(firstResult.document).toBeDefined();
      expect(firstResult.document.contentHash).toBe(IngestionService.computeContentHash(rawContent));

      // Second ingestion: identical source + identical content
      const secondResult = await IngestionService.ingestDocument(payload);
      expect(secondResult.isDuplicate).toBe(true);
      expect(secondResult.document._id.toString()).toBe(firstResult.document._id.toString());

      // Ensure no duplicate records created in MongoDB
      const count = await SchemeDocumentModel.countDocuments({
        sourceId: verifiedSourceId,
        contentHash: firstResult.document.contentHash,
      });
      expect(count).toBe(1);
    });

    it('should reject document ingestion from an unverified source', async () => {
      const unverified = await SourceModel.create({
        sourceId: `test_unverified_src_${Date.now()}`,
        name: 'Draft Source',
        organization: 'Draft Org',
        sourceType: SourceType.OFFICIAL_PORTAL,
        officialUrl: 'https://draft.org',
        status: SourceStatus.DRAFT,
      });

      await expect(
        IngestionService.ingestDocument({
          sourceId: unverified.sourceId,
          title: 'Draft Document',
          officialUrl: 'https://draft.org/doc.txt',
          rawContent: 'Sample draft content',
          mimeType: 'text/plain',
          language: 'en',
        })
      ).rejects.toThrow(/VERIFIED_OFFICIAL/);
    });
  });

  // 4. Admin authorization
  describe('4. Admin Authorization', () => {
    it('should allow access to admin routes when authenticated with ADMIN role', async () => {
      const res = await request(app)
        .get('/api/v1/admin/schemes')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('should reject unauthenticated request with 401 UNAUTHORIZED', async () => {
      const res = await request(app).get('/api/v1/admin/schemes');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('AUTHENTICATION_ERROR');
    });
  });

  // 5. Citizen authorization
  describe('5. Citizen Authorization Enforcement', () => {
    it('should forbid citizens from accessing admin routes with 403 FORBIDDEN', async () => {
      const res = await request(app)
        .get('/api/v1/admin/schemes')
        .set('Authorization', `Bearer ${citizenToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('AUTHORIZATION_ERROR');
    });

    it('should forbid citizens from creating schemes with 403 FORBIDDEN', async () => {
      const res = await request(app)
        .post('/api/v1/admin/schemes')
        .set('Authorization', `Bearer ${citizenToken}`)
        .send({
          schemeCode: 'TEST_HACK',
          name: 'Hacked Scheme',
          description: 'Citizen trying to create scheme',
          ministry: 'Test',
          level: SchemeLevel.CENTRAL,
          category: 'Test',
          benefitSummary: 'Test',
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });
  });

  // 6. Public API scoping
  describe('6. Public API Scoping', () => {
    it('should return ONLY PUBLISHED schemes in public endpoints', async () => {
      // Create a draft scheme and a published scheme
      await SchemeModel.create({
        schemeCode: `TEST_DRAFT_${Date.now()}`,
        name: 'Private Draft Scheme',
        description: 'Should never appear in public citizen list',
        ministry: 'Secret Ministry',
        level: SchemeLevel.CENTRAL,
        category: 'Test',
        benefitSummary: 'Confidential',
        status: SchemeStatus.DRAFT,
      });

      const res = await request(app)
        .get('/api/v1/schemes')
        .set('Authorization', `Bearer ${citizenToken}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const returnedSchemes = res.body.data;
      for (const scheme of returnedSchemes) {
        expect(scheme.status).toBe(SchemeStatus.PUBLISHED);
      }
    });

    it('should return 404 for un-published scheme in public single-scheme endpoint', async () => {
      const draftScheme = await SchemeModel.create({
        schemeCode: `TEST_PRIVATE_${Date.now()}`,
        name: 'Internal Draft Scheme',
        description: 'Citizen should receive 404',
        ministry: 'Test Ministry',
        level: SchemeLevel.CENTRAL,
        category: 'Test',
        benefitSummary: 'None',
        status: SchemeStatus.DRAFT,
      });

      const res = await request(app)
        .get(`/api/v1/schemes/${draftScheme._id}`)
        .set('Authorization', `Bearer ${citizenToken}`);
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  // 7. State transitions
  describe('7. State Machine Workflow Transitions', () => {
    it('should permit valid scheme state machine transitions', () => {
      expect(() => validateSchemeStatusTransition(SchemeStatus.DRAFT, SchemeStatus.UNDER_REVIEW)).not.toThrow();
      expect(() => validateSchemeStatusTransition(SchemeStatus.UNDER_REVIEW, SchemeStatus.APPROVED)).not.toThrow();
      expect(() => validateSchemeStatusTransition(SchemeStatus.APPROVED, SchemeStatus.PUBLISHED)).not.toThrow();
      expect(() => validateSchemeStatusTransition(SchemeStatus.PUBLISHED, SchemeStatus.ARCHIVED)).not.toThrow();
    });

    it('should reject invalid scheme transitions that bypass review', () => {
      // DRAFT -> PUBLISHED directly must be rejected
      expect(() => validateSchemeStatusTransition(SchemeStatus.DRAFT, SchemeStatus.PUBLISHED)).toThrow(/Invalid scheme status transition/);
      // PUBLISHED -> DRAFT directly must be rejected
      expect(() => validateSchemeStatusTransition(SchemeStatus.PUBLISHED, SchemeStatus.DRAFT)).toThrow(/Invalid scheme status transition/);
    });

    it('should permit valid scheme version transitions', () => {
      expect(() => validateVersionStatusTransition(SchemeVersionStatus.DRAFT, SchemeVersionStatus.REVIEW)).not.toThrow();
      expect(() => validateVersionStatusTransition(SchemeVersionStatus.REVIEW, SchemeVersionStatus.APPROVED)).not.toThrow();
      expect(() => validateVersionStatusTransition(SchemeVersionStatus.APPROVED, SchemeVersionStatus.SUPERSEDED)).not.toThrow();
    });

    it('should reject invalid scheme version transitions', () => {
      expect(() => validateVersionStatusTransition(SchemeVersionStatus.DRAFT, SchemeVersionStatus.APPROVED)).toThrow(
        /Invalid version status transition/
      );
      expect(() => validateVersionStatusTransition(SchemeVersionStatus.SUPERSEDED, SchemeVersionStatus.DRAFT)).toThrow(
        /Invalid version status transition/
      );
    });
  });

  // 8. Public registration forcing CITIZEN
  describe('8. Public Registration Role Enforcement', () => {
    it('should ALWAYS register new users with CITIZEN role, ignoring any attempted ADMIN role payload', async () => {
      const email = `test_reg_${Date.now()}@example.com`;

      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Attempted Admin User',
          email,
          password: 'Password123!',
          role: 'ADMIN', // Client maliciously attempts to claim ADMIN
        });

      // Validation schema restricts role to CITIZEN enum or if rejected returns 400
      if (res.status === 201) {
        expect(res.body.data.user.role).toBe(UserRole.CITIZEN);
        const userInDb = await UserModel.findOne({ email });
        expect(userInDb?.role).toBe(UserRole.CITIZEN);
      } else {
        // Validation properly rejected non-CITIZEN role
        expect(res.status).toBe(400);
      }
    });

    it('should register standard citizen successfully', async () => {
      const email = `test_reg_standard_${Date.now()}@example.com`;

      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          fullName: 'Standard Citizen',
          email,
          password: 'ValidPassword123!',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe(UserRole.CITIZEN);

      const userInDb = await UserModel.findOne({ email });
      expect(userInDb?.role).toBe(UserRole.CITIZEN);
    });
  });
});

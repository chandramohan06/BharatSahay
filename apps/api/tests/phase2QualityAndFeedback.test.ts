import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app';
import { env } from '../src/config/env';
import { authService } from '../src/services/auth.service';
import { SchemeModel } from '../src/models/Scheme.model';
import { SchemeFeedbackModel } from '../src/models/SchemeFeedback.model';
import { AuditLogModel } from '../src/models/AuditLog.model';
import { UserRole, FeedbackCategory } from '@bharatsahay/shared';
import { buildPhase2MasterRegistry, PRUNED_DUPLICATE_RECORDS } from '../src/scripts/phase2/masterRegistry';
import { validatePhase2Dataset, isOfficialGovUrl } from '../src/scripts/phase2/qualityChecker';
import { runSafePhase2Ingestion } from '../src/scripts/phase2/safeIngest';
import { phase2VerifiedSources } from '../src/scripts/phase2/data/sources';
import { pilotSchemesBatch } from '../src/scripts/phase2/data/batch00_pilot';
import { agricultureBatch } from '../src/scripts/phase2/data/batch01_agriculture';
import { agriculturePart2Batch } from '../src/scripts/phase2/data/batch01_agriculture_part2';

describe('Phase 2 — Verified Expansion Quality Gate & Feedback RBAC', () => {
  const citizenUserId = new mongoose.Types.ObjectId().toString();
  const adminUserId = new mongoose.Types.ObjectId().toString();
  let citizenToken: string;
  let adminToken: string;
  let createdFeedbackId: string | null = null;
  let testSchemeCode = 'SCHEME_PM_KISAN';

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(env.MONGODB_URI);
    }

    const existingScheme = await SchemeModel.findOne({ schemeCode: 'SCHEME_PM_KISAN' }).lean();
    if (existingScheme) {
      testSchemeCode = existingScheme.schemeCode;
    }

    citizenToken = authService.generateToken({
      id: citizenUserId,
      email: 'phase2_citizen@example.com',
      role: UserRole.CITIZEN,
    });

    adminToken = authService.generateToken({
      id: adminUserId,
      email: 'phase2_admin@example.com',
      role: UserRole.ADMIN,
    });
  });

  afterAll(async () => {
    if (createdFeedbackId) {
      await SchemeFeedbackModel.deleteOne({ _id: createdFeedbackId });
    }
    await AuditLogModel.deleteMany({ userId: { $in: [citizenUserId, adminUserId] } });
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  });

  describe('1. Separate Feedback Storage & Strict ADMIN-Only Read RBAC', () => {
    it('stores SchemeFeedbackModel in an isolated collection separate from schemes and scheme_versions', () => {
      expect(SchemeFeedbackModel.collection.collectionName).toBe('scheme_feedback');
      expect(SchemeFeedbackModel.collection.collectionName).not.toBe(SchemeModel.collection.collectionName);
    });

    it('rejects unauthenticated feedback submission (401)', async () => {
      const res = await request(app)
        .post(`/api/v1/schemes/${testSchemeCode}/feedback`)
        .send({ rating: 5, category: FeedbackCategory.OTHER, comment: 'Unauthenticated feedback' });
      expect(res.status).toBe(401);
    });

    it('allows authenticated CITIZEN to submit feedback (201)', async () => {
      const res = await request(app)
        .post(`/api/v1/schemes/${testSchemeCode}/feedback`)
        .set('Authorization', `Bearer ${citizenToken}`)
        .send({
          rating: 5,
          category: FeedbackCategory.ACCURACY,
          comment: 'Clear eligibility details and verified portal reference.',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id');
      createdFeedbackId = res.body.data.id;
    });

    it('FORBIDS CITIZEN from reading feedback on both public scheme endpoint and admin feedback endpoint (403)', async () => {
      const schemeFeedbackRead = await request(app)
        .get(`/api/v1/schemes/${testSchemeCode}/feedback`)
        .set('Authorization', `Bearer ${citizenToken}`);
      expect(schemeFeedbackRead.status).toBe(403);

      const adminFeedbackRead = await request(app)
        .get('/api/v1/admin/feedback')
        .set('Authorization', `Bearer ${citizenToken}`);
      expect(adminFeedbackRead.status).toBe(403);

      if (createdFeedbackId) {
        const citizenPatch = await request(app)
          .patch(`/api/v1/admin/feedback/${createdFeedbackId}`)
          .set('Authorization', `Bearer ${citizenToken}`)
          .send({ reviewStatus: 'REVIEWED' });
        expect(citizenPatch.status).toBe(403);
      }
    });

    it('ALLOWS authorized ADMIN to read and moderate scheme feedback (200)', async () => {
      const schemeRead = await request(app)
        .get(`/api/v1/schemes/${testSchemeCode}/feedback`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(schemeRead.status).toBe(200);
      expect(schemeRead.body.success).toBe(true);
      expect(Array.isArray(schemeRead.body.data)).toBe(true);

      const adminRead = await request(app)
        .get('/api/v1/admin/feedback')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminRead.status).toBe(200);
      expect(adminRead.body.success).toBe(true);
      expect(Array.isArray(adminRead.body.data)).toBe(true);

      if (createdFeedbackId) {
        const adminPatch = await request(app)
          .patch(`/api/v1/admin/feedback/${createdFeedbackId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ reviewStatus: 'REVIEWED', adminNotes: 'Verified by compliance admin.' });
        expect(adminPatch.status).toBe(200);
        expect(adminPatch.body.data.reviewStatus).toBe('REVIEWED');
      }
    });
  });

  describe('2. Master Registry, Official Domains & Anti-Duplicate Quality Gate', () => {
    it('maintains unique stable scheme codes across baseline, pilot, and audited Agriculture batches', () => {
      const registry = buildPhase2MasterRegistry();
      expect(registry.entries.length).toBe(registry.codeSet.size);
      expect(PRUNED_DUPLICATE_RECORDS.length).toBeGreaterThanOrEqual(7);
      expect(registry.countsTowardTargetTotal).toBe(registry.entries.length - 1); // Excludes synthetic E2E scheme
    });

    it('validates all Pilot + cleaned Agriculture schemes with zero errors and zero internal semantic duplicates', () => {
      const combined = [...pilotSchemesBatch, ...agricultureBatch, ...agriculturePart2Batch];
      const report = validatePhase2Dataset(phase2VerifiedSources, combined);
      expect(report.passed).toBe(true);
      expect(report.errors).toHaveLength(0);
      expect(report.stats.internalDuplicates).toBe(0);
    });

    it('rejects non-official aggregator domains and detects duplicate scheme names / copied boilerplate', () => {
      expect(isOfficialGovUrl('https://pmkisan.gov.in').valid).toBe(true);
      expect(isOfficialGovUrl('https://sarkariyojana.com/pmkisan').valid).toBe(false);
      expect(isOfficialGovUrl('http://insecure.gov.in').valid).toBe(false);

      const clone = {
        ...pilotSchemesBatch[0],
        schemeCode: 'SCHEME_PMFBY_CLONE',
      };
      const result = validatePhase2Dataset(phase2VerifiedSources, [pilotSchemesBatch[0], clone]);
      expect(result.passed).toBe(false);
      expect(result.errors.some((e) => e.rule === 'DUPLICATE_SCHEME_NAME_CROSS_CATEGORY')).toBe(true);
      expect(result.errors.some((e) => e.rule === 'GENERIC_DUPLICATE_CONTENT')).toBe(true);
    });

    it('blocks non-dry-run writes to production / Atlas database URIs without explicit --confirm-production', async () => {
      await expect(
        runSafePhase2Ingestion(phase2VerifiedSources, pilotSchemesBatch, {
          targetUri: 'mongodb+srv://user:pass@cluster0.example.mongodb.net/bharatsahay',
          dryRun: false,
          confirmProduction: false,
          batchLabel: 'safety-test',
        })
      ).rejects.toThrow(/SAFETY GATE BLOCKED WRITE/);
    });
  });
});

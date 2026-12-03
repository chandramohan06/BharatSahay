import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app';
import { env } from '../src/config/env';
import { authService } from '../src/services/auth.service';
import { SchemeModel } from '../src/models/Scheme.model';
import { InteractionEventModel } from '../src/models/InteractionEvent.model';
import { SchemeStatus, UserRole } from '@bharatsahay/shared';

describe('Phase 3 — Universal Scheme Details & ML API Integration', () => {
  const testUserId = new mongoose.Types.ObjectId().toString();
  let citizenToken: string;
  let adminToken: string;
  let targetSchemeCode = 'SCHEME_PM_KISAN';

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(env.MONGODB_URI);
    }

    const published = await SchemeModel.findOne({
      status: SchemeStatus.PUBLISHED,
      schemeCode: { $not: /^SCHEME_E2E_/i },
    })
      .select('schemeCode')
      .lean();

    if (published?.schemeCode) {
      targetSchemeCode = published.schemeCode;
    }

    citizenToken = authService.generateToken({
      id: testUserId,
      email: 'phase3_citizen@example.com',
      role: UserRole.CITIZEN,
    });

    adminToken = authService.generateToken({
      id: new mongoose.Types.ObjectId().toString(),
      email: 'phase3_admin@example.com',
      role: UserRole.ADMIN,
    });
  });

  afterAll(async () => {
    await InteractionEventModel.deleteMany({ queryContext: 'PHASE3_TEST_CONTEXT' }).catch(() => undefined);
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  });

  describe('GET /api/v1/schemes/:id/details', () => {
    it('returns full 8-section payload without exposing private citizen feedback', async () => {
      const res = await request(app)
        .get(`/api/v1/schemes/${targetSchemeCode}/details`)
        .set('Authorization', `Bearer ${citizenToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('scheme');
      expect(res.body.data).toHaveProperty('currentVersion');
      expect(res.body.data).toHaveProperty('sources');
      expect(Array.isArray(res.body.data.sources)).toBe(true);
      expect(res.body.data.feedbackPolicy).toEqual({
        canSubmit: true,
        privateFeedbackAdminOnly: true,
      });
      // Citizens must never receive private feedback arrays inside public details
      expect(res.body.data).not.toHaveProperty('feedbacks');
      expect(res.body.data.scheme).not.toHaveProperty('feedbacks');
    });

    it('returns 404 for unknown scheme id', async () => {
      const res = await request(app)
        .get('/api/v1/schemes/NONEXISTENT_PHASE3_CODE/details')
        .set('Authorization', `Bearer ${citizenToken}`);

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('blocks citizen from GET /api/v1/schemes/:id/feedback while allowing admin', async () => {
      const citizenRes = await request(app)
        .get(`/api/v1/schemes/${targetSchemeCode}/feedback`)
        .set('Authorization', `Bearer ${citizenToken}`);
      expect(citizenRes.status).toBe(403);

      const adminRes = await request(app)
        .get(`/api/v1/schemes/${targetSchemeCode}/feedback`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminRes.status).toBe(200);
      expect(adminRes.body.success).toBe(true);
    });
  });

  describe('Phase 3 ML Gateway Routes (/api/v1/ai)', () => {
    it('POST /api/v1/ai/recommendations returns ranked schemes with deterministic eligibility status', async () => {
      const res = await request(app)
        .post('/api/v1/ai/recommendations')
        .set('Authorization', `Bearer ${citizenToken}`)
        .send({
          age: 35,
          state: 'Uttar Pradesh',
          annualIncome: 120000,
          occupation: 'Farmer',
          farmerStatus: true,
          needs: 'kisan agriculture crop support',
          limit: 5,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.recommendations)).toBe(true);
      expect(res.body.data).toHaveProperty('disclaimer');
      if (res.body.data.recommendations.length > 0) {
        const first = res.body.data.recommendations[0];
        expect(first).toHaveProperty('relevanceScore');
        expect(first).toHaveProperty('relevanceStatus');
        expect(first).toHaveProperty('authoritativeEligibility');
        expect(['Eligible', 'Potentially Eligible', 'Not Eligible', 'Insufficient Information']).toContain(
          first.authoritativeEligibility.status
        );
      }
    });

    it('POST /api/v1/ai/semantic-search accepts Hinglish queries cleanly', async () => {
      const res = await request(app)
        .post('/api/v1/ai/semantic-search')
        .set('Authorization', `Bearer ${citizenToken}`)
        .send({
          query: 'Mujhe kheti ke liye paisa chahiye',
          limit: 5,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('detectedLanguage');
      expect(Array.isArray(res.body.data.results)).toBe(true);
    });

    it('POST /api/v1/ai/interactions requires consentGranted=true and strips PII', async () => {
      const rejected = await request(app)
        .post('/api/v1/ai/interactions')
        .set('Authorization', `Bearer ${citizenToken}`)
        .send({
          schemeCode: targetSchemeCode,
          eventType: 'CLICK',
          consentGranted: false,
          language: 'en',
        });

      expect(rejected.status).toBe(400);
      expect(rejected.body.success).toBe(false);

      const accepted = await request(app)
        .post('/api/v1/ai/interactions')
        .set('Authorization', `Bearer ${citizenToken}`)
        .send({
          schemeCode: targetSchemeCode,
          eventType: 'CLICK',
          consentGranted: true,
          language: 'en',
          queryContext: 'PHASE3_TEST_CONTEXT',
          rankPosition: 1,
        });

      expect(accepted.status).toBe(201);
      expect(accepted.body.success).toBe(true);
      expect(accepted.body.data.piiStripped).toBe(true);
      expect(accepted.body.data.retentionDays).toBe(90);
    });

    it('GET /api/v1/ai/ranking-status transparently marks Model 3 as untrained', async () => {
      const res = await request(app).get('/api/v1/ai/ranking-status');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isTrained).toBe(false);
      expect(res.body.data.fallbackActive).toBe(true);
      expect(res.body.data.piiExcluded).toBe(true);
    });
  });
});

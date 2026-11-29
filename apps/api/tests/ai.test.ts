import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app';

describe('Phase 3 — AI Search & RAG Endpoints (/api/v1/ai)', () => {
  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/bharatsahay');
    }
  });

  afterAll(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  });

  describe('GET /api/v1/ai/health', () => {
    it('should return AI gateway health status', async () => {
      const res = await request(app).get('/api/v1/ai/health');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.service).toBe('ai-gateway');
      expect(['connected', 'degraded']).toContain(res.body.data.status);
    });
  });

  describe('POST /api/v1/ai/search', () => {
    it('should reject invalid search payload (query too short)', async () => {
      const res = await request(app)
        .post('/api/v1/ai/search')
        .send({ query: 'a' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should successfully search schemes with valid query', async () => {
      const res = await request(app)
        .post('/api/v1/ai/search')
        .send({
          query: 'farmer agriculture kisan',
          limit: 5
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('query');
      expect(res.body.data).toHaveProperty('results');
      expect(res.body.data).toHaveProperty('totalResults');
      expect(Array.isArray(res.body.data.results)).toBe(true);
    });
  });

  describe('POST /api/v1/ai/query', () => {
    it('should reject empty query with 400', async () => {
      const res = await request(app)
        .post('/api/v1/ai/query')
        .send({ query: '' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should answer natural language citizen query with citations and grounding', async () => {
      const res = await request(app)
        .post('/api/v1/ai/query')
        .send({
          query: 'Mere father Bihar mein farmer hain aur unke paas 3 acre zameen hai. Koi scheme hai kya?'
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const data = res.body.data;

      expect(data).toHaveProperty('answer');
      expect(typeof data.answer).toBe('string');
      expect(data.answer.length).toBeGreaterThan(20);

      expect(data).toHaveProperty('queryUnderstanding');
      expect(data).toHaveProperty('matchedSchemes');
      expect(Array.isArray(data.matchedSchemes)).toBe(true);

      expect(data).toHaveProperty('citations');
      expect(Array.isArray(data.citations)).toBe(true);

      expect(data).toHaveProperty('grounding');
      expect(data.grounding).toHaveProperty('grounded');
      expect(data.grounding).toHaveProperty('level');
      expect(['grounded', 'partially_grounded', 'insufficient_evidence']).toContain(data.grounding.level);

      expect(data).toHaveProperty('disclaimer');
    });
  });
});

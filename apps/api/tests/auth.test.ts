import request from 'supertest';
import app from '../src/app';

describe('Authentication Validation Tests', () => {
  describe('POST /api/v1/auth/register', () => {
    it('should reject registration when email is invalid', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        fullName: 'Test User',
        email: 'invalid-email',
        password: 'Password123',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should reject registration when password does not meet criteria', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        fullName: 'Test User',
        email: 'test@example.com',
        password: '123', // Too short, missing uppercase/lowercase
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('should reject login when required fields are missing', async () => {
      const res = await request(app).post('/api/v1/auth/login').send({
        email: 'test@example.com',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('should reject request without authorization header', async () => {
      const res = await request(app).get('/api/v1/auth/me');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('AUTHENTICATION_ERROR');
    });
  });
});

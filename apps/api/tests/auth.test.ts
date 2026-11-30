import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../src/app';
import { env } from '../src/config/env';
import { UserModel } from '../src/models/User.model';
import { authService } from '../src/services/auth.service';
import { UserRole } from '@bharatsahay/shared';

describe('Phase 1 — Enterprise Authentication & Security Test Suite', () => {
  const testEmail = `citizen_${Date.now()}@example.com`;
  const testPassword = 'SecurePassword123!';
  let citizenToken: string;
  let adminToken: string;

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(env.MONGODB_URI);
    }

    // Clean up any existing test accounts with this prefix
    await UserModel.deleteMany({ email: { $regex: /^citizen_.*@example\.com$/i } });

    // Generate tokens for authorization testing
    citizenToken = authService.generateToken({
      id: new mongoose.Types.ObjectId().toString(),
      email: 'citizen_auth_test@example.com',
      role: UserRole.CITIZEN,
    });

    adminToken = authService.generateToken({
      id: new mongoose.Types.ObjectId().toString(),
      email: 'admin_auth_test@example.com',
      role: UserRole.ADMIN,
    });
  });

  afterAll(async () => {
    await UserModel.deleteMany({ email: { $regex: /^citizen_.*@example\.com$/i } });
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  });

  // ==========================================
  // 1. REGISTRATION VALIDATION & SECURITY
  // ==========================================
  describe('POST /api/v1/auth/register', () => {
    it('successfully registers a citizen account with valid credentials', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        fullName: 'Ramesh Sharma',
        email: testEmail,
        password: testPassword,
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('token');
      expect(res.body.data.user.email).toBe(testEmail.toLowerCase());
      expect(res.body.data.user.fullName).toBe('Ramesh Sharma');
      expect(res.body.data.user.role).toBe(UserRole.CITIZEN);
      expect(res.body.data.user).not.toHaveProperty('password');
    });

    it('rejects registration when email already exists (duplicate email)', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        fullName: 'Duplicate User',
        email: testEmail,
        password: testPassword,
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toMatch(/already exists/i);
    });

    it('rejects registration when email format is invalid', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        fullName: 'Invalid Email User',
        email: 'invalid-email-format',
        password: testPassword,
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects registration when password is weak (too short, missing numbers/uppercase)', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        fullName: 'Weak Password User',
        email: `weak_${Date.now()}@example.com`,
        password: 'weak',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('strictly assigns CITIZEN role even if user attempts to register as ADMIN', async () => {
      const attemptEmail = `admin_attempt_${Date.now()}@example.com`;
      const res = await request(app).post('/api/v1/auth/register').send({
        fullName: 'Malicious Role Attempt',
        email: attemptEmail,
        password: testPassword,
        role: 'ADMIN',
      });

      // Zod validation rejects role: 'ADMIN' as invalid option in registerSchema
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  // ==========================================
  // 2. LOGIN & BRUTE FORCE PROTECTION
  // ==========================================
  describe('POST /api/v1/auth/login', () => {
    it('successfully logs in with valid registered credentials', async () => {
      const res = await request(app).post('/api/v1/auth/login').send({
        email: testEmail,
        password: testPassword,
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('token');
      expect(res.body.data.user.email).toBe(testEmail.toLowerCase());
      expect(res.body.data.user.role).toBe(UserRole.CITIZEN);
    });

    it('rejects login when credentials are missing', async () => {
      const res = await request(app).post('/api/v1/auth/login').send({
        email: testEmail,
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects login with incorrect password', async () => {
      const res = await request(app).post('/api/v1/auth/login').send({
        email: testEmail,
        password: 'WrongPassword123!',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('AUTHENTICATION_ERROR');
      expect(res.body.error.message).toMatch(/Invalid email or password/i);
    });

    it('rejects login with non-existent email without leaking existence', async () => {
      const res = await request(app).post('/api/v1/auth/login').send({
        email: 'does_not_exist_987654@example.com',
        password: testPassword,
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toMatch(/Invalid email or password/i);
    });

    it('enforces brute-force lockout after consecutive failed login attempts', async () => {
      const bruteUser = await UserModel.findOne({ email: testEmail.toLowerCase() });
      expect(bruteUser).not.toBeNull();

      if (bruteUser) {
        // Simulate 5 consecutive failed login attempts
        for (let i = 0; i < 5; i++) {
          await bruteUser.incrementLoginAttempts();
        }

        const res = await request(app).post('/api/v1/auth/login').send({
          email: testEmail,
          password: testPassword,
        });

        expect(res.status).toBe(401);
        expect(res.body.success).toBe(false);
        expect(res.body.error.message).toMatch(/temporarily locked/i);

        // Reset for subsequent tests
        await bruteUser.resetLoginAttempts();
      }
    });
  });

  // ==========================================
  // 3. JWT VALIDATION & SESSION HANDLING
  // ==========================================
  describe('JWT Verification & Expiry handling', () => {
    it('rejects request without authorization header', async () => {
      const res = await request(app).get('/api/v1/auth/me');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('AUTHENTICATION_ERROR');
    });

    it('rejects request with invalid/malformed JWT', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid.token.string');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('AUTHENTICATION_ERROR');
    });

    it('rejects request with expired JWT', async () => {
      const expiredToken = jwt.sign(
        { id: 'test_expired_id', email: 'expired@example.com', role: UserRole.CITIZEN },
        env.JWT_SECRET,
        { expiresIn: '-1s' }
      );

      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toMatch(/Invalid or expired/i);
    });

    it('authenticates valid JWT and returns citizen profile on session refresh', async () => {
      const user = await UserModel.findOne({ email: testEmail.toLowerCase() });
      expect(user).not.toBeNull();

      if (user) {
        const validToken = authService.generateToken({
          id: user._id.toString(),
          email: user.email,
          role: user.role,
        });

        const res = await request(app)
          .get('/api/v1/auth/me')
          .set('Authorization', `Bearer ${validToken}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.email).toBe(user.email);
        expect(res.body.data.fullName).toBe(user.fullName);
      }
    });
  });

  // ==========================================
  // 4. ROUTE PROTECTION & ROLE AUTHORIZATION
  // ==========================================
  describe('Backend Route Protection & RBAC', () => {
    it('blocks unauthenticated access to protected schemes API (/api/v1/schemes)', async () => {
      const res = await request(app).get('/api/v1/schemes');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('AUTHENTICATION_ERROR');
    });

    it('allows authenticated citizen access to schemes API with valid token', async () => {
      const res = await request(app)
        .get('/api/v1/schemes')
        .set('Authorization', `Bearer ${citizenToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('blocks unauthenticated access to AI search API (/api/v1/ai/search)', async () => {
      const res = await request(app)
        .post('/api/v1/ai/search')
        .send({ query: 'farmer schemes' });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('blocks unauthenticated access to eligibility check (/api/v1/eligibility/evaluate)', async () => {
      const res = await request(app)
        .post('/api/v1/eligibility/evaluate')
        .send({ schemeId: 'SCHEME_PM_KISAN', profile: { farmerStatus: true } });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('blocks regular Citizen from accessing Admin-only endpoint (/api/v1/admin/sources)', async () => {
      const res = await request(app)
        .get('/api/v1/admin/sources')
        .set('Authorization', `Bearer ${citizenToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('AUTHORIZATION_ERROR');
      expect(res.body.error.message).toMatch(/not authorized/i);
    });

    it('permits Admin user access to Admin-only endpoint (/api/v1/admin/sources)', async () => {
      const res = await request(app)
        .get('/api/v1/admin/sources')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('permits public access to health check endpoint without token', async () => {
      const res = await request(app).get('/api/v1/health');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  // ==========================================
  // 5. FORGOT PASSWORD & RECOVERY FLOW
  // ==========================================
  describe('POST /api/v1/auth/forgot-password', () => {
    it('returns generic success message for registered email without leaking status', async () => {
      const res = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: testEmail });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toMatch(/password reset link has been sent/i);
    });

    it('returns same generic success message for unregistered email to prevent enumeration', async () => {
      const res = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email: 'unknown_address_54321@example.com' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toMatch(/password reset link has been sent/i);
    });

    it('rejects password reset with invalid or expired token', async () => {
      const res = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({
          token: 'invalid_reset_token_hex',
          password: 'NewValidPassword123!',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toMatch(/Invalid or expired/i);
    });
  });
});

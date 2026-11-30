import { Router } from 'express';
import healthRoutes from './health.routes';
import authRoutes from './auth.routes';
import adminRoutes from './admin.routes';
import publicSchemeRoutes from './publicScheme.routes';
import aiRoutes from './ai.routes';
import eligibilityRoutes from './eligibility.routes';
import documentRoutes from './document.routes';
import { authenticateJwt } from '../middleware/auth';
import { NotFoundError } from '../errors/AppError';

const router = Router();

// Intentionally public health and auth routes
router.use('/', healthRoutes);
router.use('/auth', authRoutes);

// Protected routes (Admin requires authenticateJwt + ADMIN role)
router.use('/admin', adminRoutes);

// Protected application data routes (require authenticated citizen session)
router.use('/schemes', authenticateJwt, publicSchemeRoutes);
router.use('/ai', aiRoutes); // Contains public /health and protected /search, /query
router.use('/eligibility', authenticateJwt, eligibilityRoutes);
router.use('/documents', documentRoutes); // Contains authenticateJwt internally

// Catch-all 404 handler for undefined API routes
router.use('*', (_req, _res, next) => {
  next(new NotFoundError('The requested API endpoint does not exist'));
});

export default router;

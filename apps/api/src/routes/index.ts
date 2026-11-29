import { Router } from 'express';
import healthRoutes from './health.routes';
import authRoutes from './auth.routes';
import adminRoutes from './admin.routes';
import publicSchemeRoutes from './publicScheme.routes';
import aiRoutes from './ai.routes';
import eligibilityRoutes from './eligibility.routes';
import documentRoutes from './document.routes';
import { NotFoundError } from '../errors/AppError';

const router = Router();

router.use('/', healthRoutes);
router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/schemes', publicSchemeRoutes);
router.use('/ai', aiRoutes);
router.use('/eligibility', eligibilityRoutes);
router.use('/documents', documentRoutes);


// Catch-all 404 handler for undefined API routes
router.use('*', (_req, _res, next) => {
  next(new NotFoundError('The requested API endpoint does not exist'));
});

export default router;

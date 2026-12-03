import { Router } from 'express';
import { aiController } from '../controllers/ai.controller';
import { aiRateLimiter } from '../middleware/rateLimiter';
import { authenticateJwt } from '../middleware/auth';

const router = Router();

// Intentionally public health endpoint for service monitoring
router.get('/health', (req, res, next) => aiController.handleHealth(req, res, next));

// Protected AI Search & Grounded Guidance APIs (require authenticated citizen access)
router.post('/search', authenticateJwt, aiRateLimiter, (req, res, next) =>
  aiController.handleSearch(req, res, next)
);
router.post('/query', authenticateJwt, aiRateLimiter, (req, res, next) =>
  aiController.handleQuery(req, res, next)
);
router.post('/recommendations', authenticateJwt, aiRateLimiter, (req, res, next) =>
  aiController.handleRecommendations(req, res, next)
);
router.post('/semantic-search', authenticateJwt, aiRateLimiter, (req, res, next) =>
  aiController.handleSemanticSearch(req, res, next)
);
router.post('/interactions', authenticateJwt, aiRateLimiter, (req, res, next) =>
  aiController.handleLogInteraction(req, res, next)
);
router.get('/ranking-status', (req, res, next) =>
  aiController.handleRankingStatus(req, res, next)
);

export default router;

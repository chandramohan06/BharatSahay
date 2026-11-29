import { Router } from 'express';
import { aiController } from '../controllers/ai.controller';
import { aiRateLimiter } from '../middleware/rateLimiter';

const router = Router();

router.get('/health', (req, res, next) => aiController.handleHealth(req, res, next));
router.post('/search', aiRateLimiter, (req, res, next) => aiController.handleSearch(req, res, next));
router.post('/query', aiRateLimiter, (req, res, next) => aiController.handleQuery(req, res, next));

export default router;

import { Router } from 'express';
import { eligibilityController } from '../controllers/eligibility.controller';
import { eligibilityRateLimiter } from '../middleware/rateLimiter';

const router = Router();

// Evaluate deterministic eligibility for structured profile
router.post('/evaluate', eligibilityRateLimiter, (req, res, next) =>
  eligibilityController.handleEvaluate(req, res, next)
);

// Natural language eligibility query (Hindi/English/Hinglish) -> Extraction -> Engine -> Explanation
router.post('/check', eligibilityRateLimiter, (req, res, next) =>
  eligibilityController.handleCheck(req, res, next)
);

// Get verified eligibility rules for a scheme
router.get('/schemes/:id/rules', (req, res, next) =>
  eligibilityController.handleGetSchemeRules(req, res, next)
);

export default router;

import { Request, Response, NextFunction } from 'express';
import { aiServiceClient } from '../services/aiService.client';
import { aiSearchSchema, aiQuerySchema } from '@bharatsahay/validation';
import { ValidationError } from '../errors/AppError';
import { logger } from '../utils/logger';

export class AIController {
  async handleSearch(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parseResult = aiSearchSchema.safeParse(req.body);
      if (!parseResult.success) {
        throw new ValidationError('Invalid search request', parseResult.error.errors);
      }

      const { query, state, category, limit } = parseResult.data;
      const startTime = Date.now();
      const results = await aiServiceClient.search({ query, state, category, limit });
      const durationMs = Date.now() - startTime;

      logger.info(`AI Search executed: query="${query}", total=${results.totalResults}, duration=${durationMs}ms`);

      res.status(200).json({
        success: true,
        data: results,
      });
    } catch (error) {
      next(error);
    }
  }

  async handleQuery(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parseResult = aiQuerySchema.safeParse(req.body);
      if (!parseResult.success) {
        throw new ValidationError('Invalid AI query request', parseResult.error.errors);
      }

      const { query, language, conversationId } = parseResult.data;
      const startTime = Date.now();
      const response = await aiServiceClient.query({ query, language, conversationId });
      const durationMs = Date.now() - startTime;

      logger.info(
        `AI Query executed: query="${query}", grounded=${response.grounding.grounded}, citations=${response.citations.length}, duration=${durationMs}ms`
      );

      res.status(200).json({
        success: true,
        data: response,
      });
    } catch (error) {
      next(error);
    }
  }

  async handleHealth(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const aiHealth = await aiServiceClient.checkHealth();
      res.status(200).json({
        success: true,
        data: {
          service: 'ai-gateway',
          status: aiHealth ? 'connected' : 'degraded',
          aiService: aiHealth || { status: 'offline', message: 'Fallback to database search active' },
        },
      });
    } catch (error) {
      next(error);
    }
  }
}

export const aiController = new AIController();

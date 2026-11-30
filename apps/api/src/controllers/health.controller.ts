import { Request, Response, NextFunction } from 'express';
import { HTTP_STATUS } from '@bharatsahay/config';
import { IApiResponse } from '@bharatsahay/shared';
import { aiServiceClient } from '../services/aiService.client';

let cachedAiStatus: string = 'healthy';
let lastCheckTime = 0;
const CACHE_TTL_MS = 30000; // Cache for 30s to avoid overwhelming AI service on frequent health checks

export const getHealth = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const now = Date.now();
    if (now - lastCheckTime > CACHE_TTL_MS) {
      lastCheckTime = now;
      aiServiceClient.checkHealth().then((aiHealth) => {
        cachedAiStatus = aiHealth ? aiHealth.status : 'unreachable';
      }).catch(() => {
        cachedAiStatus = 'unreachable';
      });
    }

    const response: IApiResponse<{ aiService: unknown }> = {
      success: true,
      service: 'bharatsahay-api',
      status: 'healthy',
      data: {
        aiService: cachedAiStatus,
      },
    };

    res.status(HTTP_STATUS.OK).json(response);
  } catch (error) {
    next(error);
  }
};

import { Request, Response, NextFunction } from 'express';
import { HTTP_STATUS } from '@bharatsahay/config';
import { IApiResponse } from '@bharatsahay/shared';
import { aiServiceClient } from '../services/aiService.client';

export const getHealth = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const aiHealth = await aiServiceClient.checkHealth();

    const response: IApiResponse<{ aiService: unknown }> = {
      success: true,
      service: 'bharatsahay-api',
      status: 'healthy',
      data: {
        aiService: aiHealth ? aiHealth.status : 'unreachable',
      },
    };

    res.status(HTTP_STATUS.OK).json(response);
  } catch (error) {
    next(error);
  }
};

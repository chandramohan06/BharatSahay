import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/AppError';
import { logger } from '../utils/logger';
import { env } from '../config/env';
import { HTTP_STATUS } from '@bharatsahay/config';
import { IApiResponse } from '@bharatsahay/shared';

export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  let statusCode: number = HTTP_STATUS.INTERNAL_SERVER_ERROR;
  let errorCode: string = 'INTERNAL_SERVER_ERROR';
  let message: string = 'An unexpected internal error occurred';
  let details: unknown[] | undefined;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    errorCode = err.errorCode;
    message = err.message;
    details = err.details;
  } else if (err.name === 'SyntaxError') {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    errorCode = 'INVALID_JSON';
    message = 'Malformed JSON payload in request body';
  }

  // Log error (with stack trace for debugging internally)
  logger.error(`${req.method} ${req.originalUrl} - ${statusCode} [${errorCode}]: ${err.message}`, {
    stack: env.NODE_ENV === 'development' ? err.stack : undefined,
    path: req.originalUrl,
    method: req.method,
  });

  const response: IApiResponse = {
    success: false,
    error: {
      code: errorCode,
      message: message,
      details: details,
    },
  };

  res.status(statusCode).json(response);
};

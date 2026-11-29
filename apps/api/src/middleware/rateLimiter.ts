import rateLimit from 'express-rate-limit';
import { AppError } from '../errors/AppError';
import { HTTP_STATUS } from '@bharatsahay/config';

export const globalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Limit each IP to 300 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new AppError('Too many requests from this IP, please try again later', HTTP_STATUS.TOO_MANY_REQUESTS, 'TOO_MANY_REQUESTS'));
  },
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // Strict limit for auth endpoints: 20 requests per 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new AppError('Too many authentication attempts, please try again later', HTTP_STATUS.TOO_MANY_REQUESTS, 'TOO_MANY_REQUESTS'));
  },
});

export const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 60, // 60 AI searches / queries per 15 minutes per IP
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new AppError('Too many AI requests from this IP, please try again later', HTTP_STATUS.TOO_MANY_REQUESTS, 'TOO_MANY_REQUESTS'));
  },
});

export const eligibilityRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120, // 120 evaluations per 15 mins
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new AppError('Too many eligibility evaluations from this IP, please try again later', HTTP_STATUS.TOO_MANY_REQUESTS, 'TOO_MANY_REQUESTS'));
  },
});

export const documentUploadRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20, // 20 uploads per hour
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new AppError('Document upload rate limit exceeded. Please try again in an hour.', HTTP_STATUS.TOO_MANY_REQUESTS, 'TOO_MANY_REQUESTS'));
  },
});

export const documentProcessRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 30, // 30 processing requests per hour
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new AppError('Document processing rate limit exceeded. Please try again in an hour.', HTTP_STATUS.TOO_MANY_REQUESTS, 'TOO_MANY_REQUESTS'));
  },
});



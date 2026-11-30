import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { requestLogger } from './middleware/requestLogger';
import { globalRateLimiter } from './middleware/rateLimiter';
import { errorHandler } from './middleware/errorHandler';
import apiV1Router from './routes';

export const createApp = (): Application => {
  const app: Application = express();

  // Trust first proxy (Render / reverse proxy) for accurate client IP in rate limiting
  app.set('trust proxy', 1);

  // Security Middleware
  app.use(helmet());
  app.use(
    cors({
      origin: env.ALLOWED_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean),
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  // Body Parsing Middleware
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // Logging & Rate Limiting
  app.use(requestLogger);
  app.use('/api', globalRateLimiter);

  // Mount API Version 1
  app.use('/api/v1', apiV1Router);

  // Global Error Handler
  app.use(errorHandler);

  return app;
};

export default createApp();

import dotenv from 'dotenv';
import path from 'path';
import { envSchema, EnvInput } from '@bharatsahay/validation';

// Load .env file from root or local directory
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });
dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

const parseEnv = (): EnvInput => {
  const result = envSchema.safeParse({
    NODE_ENV: process.env.NODE_ENV,
    PORT: process.env.PORT,
    API_BASE_URL: process.env.API_BASE_URL,
    AI_SERVICE_URL: process.env.AI_SERVICE_URL,
    MONGODB_URI: isProduction
      ? process.env.MONGODB_URI
      : process.env.MONGODB_URI || 'mongodb://localhost:27017/bharatsahay',
    JWT_SECRET: isProduction
      ? process.env.JWT_SECRET
      : process.env.JWT_SECRET || 'dev_jwt_secret_key_must_be_at_least_32_characters_long',
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
    ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    DOCUMENT_MAX_SIZE_MB: process.env.DOCUMENT_MAX_SIZE_MB,
    DOCUMENT_RETENTION_DAYS: process.env.DOCUMENT_RETENTION_DAYS,
    OCR_PROVIDER: process.env.OCR_PROVIDER,
    OCR_LOW_CONFIDENCE_THRESHOLD: process.env.OCR_LOW_CONFIDENCE_THRESHOLD,
    DOCUMENT_UPLOAD_RATE_LIMIT: process.env.DOCUMENT_UPLOAD_RATE_LIMIT,
    DOCUMENT_PROCESS_RATE_LIMIT: process.env.DOCUMENT_PROCESS_RATE_LIMIT,
  });

  if (!result.success) {
    console.error('❌ Environment validation failed:', JSON.stringify(result.error.format(), null, 2));
    throw new Error('Invalid environment configuration');
  }

  return result.data;
};

export const env = parseEnv();

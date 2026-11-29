/**
 * @bharatsahay/config
 * Shared application constants & configuration defaults
 */

export const APP_NAME = 'BharatSahay';
export const API_VERSION = 'v1';
export const DEFAULT_PORT = 5000;
export const DEFAULT_AI_SERVICE_PORT = 8000;

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export const API_ROUTES = {
  HEALTH: '/api/v1/health',
  AUTH: {
    REGISTER: '/api/v1/auth/register',
    LOGIN: '/api/v1/auth/login',
    ME: '/api/v1/auth/me',
  },
} as const;

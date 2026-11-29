# BharatSahay — Backend Architecture (`apps/api`)

## Technology Stack
- **Runtime**: Node.js 20+
- **Language**: TypeScript 5.3+ (Strict Mode)
- **Framework**: Express 4.x
- **Database**: MongoDB 7.0 + Mongoose ORM
- **Validation**: Zod schema validation
- **Authentication**: JSON Web Tokens (JWT) + Bcryptjs password hashing
- **Security**: Helmet, CORS, Express-Rate-Limit
- **Logging**: Winston structured logger

## Layered Architecture Pattern
```text
Routes (apps/api/src/routes/)
   ↓
Controllers (apps/api/src/controllers/)
   ↓
Services (apps/api/src/services/)
   ↓
Repositories (apps/api/src/repositories/)
   ↓
Mongoose Models (apps/api/src/models/)
```

### Responsibility Breakdown
1. **Controllers**: Parse input, validate payloads using Zod, pass data to service layer, format HTTP responses.
2. **Services**: Encapsulate business logic (e.g. password comparison, token generation, user creation).
3. **Repositories**: Handle raw database queries using Mongoose models.
4. **Models**: Define collection schemas, indexes, and pre-save hooks (e.g. password hashing).

## Error Architecture
Custom `AppError` base class extended by specialized operational errors:
- `ValidationError` (400 Bad Request)
- `AuthenticationError` (401 Unauthorized)
- `AuthorizationError` (403 Forbidden)
- `NotFoundError` (404 Not Found)
- `InternalServerError` (500 Internal Error)

Global error middleware (`errorHandler.ts`) catches uncaught operational errors and sanitizes error responses in production to prevent leakage of internal stack traces.

## API Endpoints
```text
GET  /api/v1/health          - Public system health check
POST /api/v1/auth/register   - Register new user
POST /api/v1/auth/login      - Authenticate existing user
GET  /api/v1/auth/me         - Fetch current authenticated profile (JWT Protected)
```

# ADR 001: Monorepo Architecture & Technology Stack Selection

## Status
Accepted

## Context
BharatSahay requires a scalable, maintainable, and secure codebase to support a complex multi-tier platform comprising a Web frontend, a Node.js API Gateway, a Python AI microservice, and a MongoDB document database. We needed to choose a monorepo setup and tech stack that maximizes code sharing, typing discipline, and developer velocity.

## Decision
1. **Monorepo Structure**: Utilize npm workspaces (`apps/*`, `packages/*`). Shared packages `@bharatsahay/shared`, `@bharatsahay/config`, and `@bharatsahay/validation` keep TypeScript contracts synchronized across frontend and backend.
2. **Frontend Architecture**: React 18 with Vite, TypeScript, and Tailwind CSS in `apps/web`.
3. **Backend Architecture**: Node.js with Express, TypeScript, Mongoose, and Zod in `apps/api`. A layered architecture (Routes -> Controllers -> Services -> Repositories -> Models) is enforced.
4. **AI Microservice**: Python 3.11 with FastAPI in `apps/ai-service`. Python is chosen for its ecosystem in NLP, RAG, and machine learning.
5. **Gateway Pattern**: The Node.js Express API serves as the primary gateway facing the frontend, proxying requests to the Python AI service as necessary.
6. **Containerization**: Docker Compose orchestrates `mongodb`, `api`, `ai-service`, and `web`.

## Consequences
- **Positive**: Single source of truth for TypeScript types and validation schemas across apps. Clear separation of concerns between web, API gateway, and AI processing.
- **Negative**: Requires building shared packages (`npm run build`) before compiling dependent apps in CI/CD environments.

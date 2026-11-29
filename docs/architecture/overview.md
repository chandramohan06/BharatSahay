# BharatSahay — Architectural Overview

## System Vision
BharatSahay is designed as an AI-powered Government Scheme Discovery and Eligibility Guidance Platform. Its purpose is to bridge the information gap for citizens across India by translating complex government scheme notifications into clear, actionable, and personalized guidance.

```text
                               +-----------------------------+
                               |     React + TS Frontend     |
                               |          (apps/web)         |
                               +--------------+--------------+
                                              |
                                              | HTTP REST API
                                              v
                               +--------------+--------------+
                               |     Node.js Express API     |
                               |          (apps/api)         |
                               +------+---------------+------+
                                      |               |
               +----------------------+               +----------------------+
               | Database Persistence                         | HTTP Proxy Gateway
               v                                              v
 +-------------+---------------+               +--------------+--------------+
 |       MongoDB Database      |               |   Python FastAPI AI Service |
 |   (Users, Schemes, Chunks)  |               |       (apps/ai-service)     |
 +-----------------------------+               +-----------------------------+
```

## High-Level Component Roles

### 1. Frontend (`apps/web`)
- Single Page Application (SPA) built with React 18, TypeScript, Vite, and Tailwind CSS.
- Handles citizen query inputs, authenticated sessions, scheme recommendations, and administrative controls.
- Uses layered feature-driven folder layout for clean scaling.

### 2. Backend Gateway (`apps/api`)
- Node.js + Express REST API written in strict TypeScript.
- Serves as the central security, authentication, validation, and data persistence layer.
- Handles user registration, JWT lifecycle management, rate limiting, and request sanitization.
- Connects to MongoDB via Mongoose.

### 3. AI Microservice (`apps/ai-service`)
- FastAPI Python microservice optimized for high-performance NLP, embeddings, RAG operations, and eligibility evaluation.
- Exposed via REST endpoints and isolated behind the Node.js API gateway.

### 4. Database Storage (`mongodb`)
- MongoDB document store hosting collections for `users`, `schemes`, `documents`, `chunks`, `queries`, `feedback`, and `audit_logs`.

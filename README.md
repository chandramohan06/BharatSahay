# BharatSahay — AI-Powered Government Scheme Platform

> **AI-Powered Government Scheme Discovery and Eligibility Guidance Platform**
> 
> A civic-tech platform designed to empower citizens of India to discover, evaluate, and navigate government welfare schemes with verified provenance and traceability.

---

## 🚀 Overview

BharatSahay bridges the gap between citizens and government welfare schemes through natural language interaction, eligibility reasoning, and document intelligence.

### Phase 2: Knowledge Base, Source Provenance & Data Ingestion
Phase 2 establishes the core Knowledge Base engine:
- **Verified Official Sources**: Strict enforcement of official government domains (`VERIFIED_OFFICIAL`).
- **Scheme Lifecycle State Machine**: Controlled transitions (`DRAFT → UNDER_REVIEW → APPROVED → PUBLISHED`, `ARCHIVED`).
- **Immutable Version Snapshots**: Full provenance and structured criteria (eligibility, benefits, required documents).
- **Idempotent Ingestion**: SHA-256 content-hashed document snapshots with duplicate suppression (`PDF`, `TXT`, `HTML`).
- **Quality-First Seed Dataset**: 15 canonical government schemes referencing official portals.
- **Admin Knowledge Base Console & Review Queue**: Comprehensive administrative interface with audit logging.

### Phase 3: AI Search & Grounded RAG Intelligence Layer
Phase 3 establishes the citizen discovery and intelligence layer:
- **Query Understanding & Normalization**: Multilingual support for English, Hindi, and Hinglish with entity normalization (amounts, land units) and `USER_STATED` attribute provenance.
- **Deterministic Chunking & 512-dim Dense Embeddings**: Provenance-preserving semantic chunks linked to official source URLs.
- **Defense-in-Depth Hybrid Retrieval**: Dual vector (60%) + keyword (40%) search filtered strictly to `PUBLISHED` schemes, `APPROVED` versions, and `VERIFIED_OFFICIAL` sources.
- **Profile-Aware Evidence Reranking**: Boosts candidates based on citizen-provided background without inventing missing criteria.
- **Zero Hallucination Policy**: Strict grounded system directives and citation evaluator linking every claim to authentic official evidence anchors.
- **Citizen Search UI**: Interactive interface supporting natural language inquiries, grounding status badges, extracted profile pills, and verified evidence cards.
- **Controlled Node Gateway APIs**: `/api/v1/ai/search`, `/api/v1/ai/query`, and `/api/v1/ai/health` with rate limiting and database-backed graceful fallback.

### Phase 4: Deterministic Eligibility Engine
Phase 4 implements a zero-trust, 100% deterministic eligibility reasoning engine:
- **Core Principle**: THE LLM NEVER MAKES THE FINAL ELIGIBILITY DECISION. All verdicts come from deterministic rules verified against government gazettes.
- **Comprehensive Operator Suite**: 15 comparison operators (`EQUALS`, `NOT_EQUALS`, `LESS_THAN`, `LESS_THAN_OR_EQUAL`, `GREATER_THAN`, `GREATER_THAN_OR_EQUAL`, `IN`, `NOT_IN`, `BETWEEN`, `NOT_BETWEEN`, `EXISTS`, `NOT_EXISTS`, `CONTAINS`, `NOT_CONTAINS`, `MATCHES`).
- **Logical Rule Groups**: Arbitrarily nested `ALL` (AND), `ANY` (OR), and `NOT` (Inversion) structures.
- **Zero Default Assumptions**: Missing citizen attributes (income, age, land holding) strictly yield `NEEDS_MORE_INFORMATION` rather than false assumptions.
- **Unit & Currency Normalization**: Automatic conversion for Indian currencies (`₹2 lakh` → `200,000 INR`) and land holdings (`1 hectare` = `2.47105 acres`).
- **Conflict Handling & Auditability**: Detects conflicting official criteria (`RULE_CONFLICT`), tags evaluations with versioned audit IDs (`ELG-${timestamp}-${hash}`), and references `v1.0.0` engine semantics.
- **Citizen Eligibility UI**: Dual-mode interface at `/eligibility` supporting natural language and structured questionnaire with instant rule-by-rule breakdowns and official provenance links.
- **Sub-Millisecond Performance**: Standalone execution completes in ~0.14 ms per evaluation without requiring external LLM dependencies.

### Phase 5: Document Intelligence + OCR + Structured Profile Extraction
Phase 5 introduces privacy-preserving document intelligence and OCR extraction:
- **Core Safety Principle**: OCR/AI NEVER directly decides eligibility. Document intelligence only extracts candidate fields; Phase 4 engine remains the sole authority.
- **File Validation & Magic Bytes**: Rigorous format enforcement (`PDF`, `JPG`, `PNG`) using cryptographic magic bytes, SHA-256 deduplication, and path-traversal sanitization.
- **Privacy by Design**: Encrypted temporary storage with 7-day retention expiry; zero PII logging (Aadhaar, PAN, phone, raw OCR text strictly excluded from application logs).
- **Extensible OCR Abstraction**: `IOcrProvider` interface with deterministic mock provider for zero-cost offline testing; pluggable for Tesseract, Google Doc AI, and AWS Textract.
- **Document Classification & Extraction**: Automatic classification across 8 government document categories (Income, Land, Farmer, Caste, Residence, Age, Bank, Other) with field confidence scoring.
- **Normalization Reuse**: Directly reuses Phase 4 currency (`₹2 lakh` → `200000 INR`) and land (`1.214 hectare` → `3.0 acres`) engines.
- **Citizen Verification Screen**: Dedicated `/documents` UI allowing citizens to review, confirm, or edit extracted candidate attributes (`USER_STATED` override).
- **Conflict Resolution**: Detects `PROFILE_CONFLICT` and `DOCUMENT_CONFLICT` to ensure discrepant data is flagged before eligibility reasoning.
- **Authoritative Phase 4 Integration**: Direct bridge from verified citizen document profiles to Phase 4 deterministic engine (`/api/v1/documents/:id/evaluate-eligibility`).


---

## 📐 Monorepo Architecture

```text
bharatsahay/
│
├── apps/
│   ├── web/            # React 18 + TypeScript + Vite + Tailwind CSS Frontend
│   ├── api/            # Node.js + Express + TypeScript + Mongoose Backend Gateway
│   └── ai-service/     # Python 3.11 + FastAPI AI Microservice
│
├── packages/
│   ├── shared/         # Shared TypeScript interfaces & types
│   ├── config/         # Shared application constants & HTTP codes
│   └── validation/     # Shared Zod validation schemas
│
├── docs/               # System architecture documentation & ADRs
├── docker-compose.yml  # Multi-container local development orchestration
├── .env.example        # Environment variable template
└── package.json        # npm workspaces root configuration
```

---

## 🛠️ Prerequisites

- **Node.js**: v20.x or higher
- **npm**: v10.x or higher
- **Python**: v3.10 or v3.11
- **MongoDB**: v7.0 or higher (or Docker)
- **Docker & Docker Compose**: (Optional, for containerized run)

---

## 💻 Local Development Setup

### 1. Clone & Install Dependencies

```bash
# Install Node workspace dependencies
npm install

# Build shared TypeScript packages
npm run build
```

### 2. Environment Configuration

Copy `.env.example` to `.env` in the root directory:

```bash
cp .env.example .env
```

Default variables:
- `PORT`: `5000` (Node API Gateway)
- `AI_SERVICE_PORT`: `8000` (FastAPI Service)
- `MONGODB_URI`: `mongodb://localhost:27017/bharatsahay`
- `JWT_SECRET`: `your_jwt_secret_key_must_be_at_least_32_characters_long`

### 3. Setup Python AI Service Virtual Environment

```bash
cd apps/ai-service
python -m venv .venv

# On Windows (PowerShell)
.venv\Scripts\Activate.ps1

# On Linux/macOS
source .venv/bin/activate

pip install -r requirements.txt
cd ../..
```

### 4. Running Dev Servers

#### Run All Services (Monorepo Parallel)
```bash
npm run dev
```

#### Or Run Services Individually
```bash
# Run Node.js API Gateway (Port 5000)
npm run dev --workspace=apps/api

# Run React Frontend (Port 3000)
npm run dev --workspace=apps/web

# Run Python AI Service (Port 8000)
cd apps/ai-service && uvicorn app.main:app --reload --port 8000
```

---

## 🐳 Docker Setup

Run the full stack with MongoDB, Node API, FastAPI AI service, and Nginx Web using Docker Compose:

```bash
docker compose up --build
```

Access services:
- **Web App**: `http://localhost:3000`
- **Node.js API Gateway**: `http://localhost:5000`
- **FastAPI AI Service**: `http://localhost:8000`
- **FastAPI OpenAPI Docs**: `http://localhost:8000/docs`
- **MongoDB**: `localhost:27017`

---

## 🌐 API Overview

### Node.js API Gateway (`/api/v1`)

#### Authentication & Health
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/health` | Public | System & AI service health check |
| `POST` | `/api/v1/auth/register` | Public | Register citizen account (strictly forced to CITIZEN role) |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user & issue JWT |
| `GET` | `/api/v1/auth/me` | Protected | Fetch current user profile |

#### Public Schemes (Citizen Discovery)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/schemes` | Public | List published schemes with approved versions & filters |
| `GET` | `/api/v1/schemes/:id` | Public | Get single published scheme details and approved version |
| `GET` | `/api/v1/schemes/categories` | Public | Get distinct categories of published schemes |
| `GET` | `/api/v1/schemes/states` | Public | Get distinct states of published schemes |

#### Admin Knowledge Base (`/api/v1/admin/*` — Protected: ADMIN only)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET/POST` | `/api/v1/admin/sources` | Admin | List sources / Register new official source |
| `POST` | `/api/v1/admin/sources/:id/verify` | Admin | Verify official government source |
| `GET/POST` | `/api/v1/admin/schemes` | Admin | List all schemes / Create new scheme draft |
| `GET/PATCH` | `/api/v1/admin/schemes/:id` | Admin | Get scheme with all versions / Update scheme |
| `POST` | `/api/v1/admin/schemes/:id/versions` | Admin | Create new scheme version with provenance |
| `POST` | `/api/v1/admin/schemes/:id/versions/:verId/submit` | Admin | Submit version for review |
| `POST` | `/api/v1/admin/schemes/:id/versions/:verId/approve` | Admin | Approve version |
| `POST` | `/api/v1/admin/schemes/:id/publish` | Admin | Publish scheme (enforces approved version & verified source) |
| `POST` | `/api/v1/admin/schemes/:id/archive` | Admin | Archive scheme |
| `POST` | `/api/v1/admin/documents/ingest` | Admin | Ingest document snapshot with SHA-256 idempotency |
| `GET` | `/api/v1/admin/audit-logs` | Admin | Retrieve security and administrative audit trail |

---

## 🛠️ Data Seeding & Integrity Validation

```bash
# Provision initial administrator (configured via ADMIN_EMAIL / ADMIN_PASSWORD in .env)
npm run seed:admin

# Seed 15 verified, canonical central/state schemes with official portals
npm run seed:schemes

# Run strict Data Quality & Source Provenance Validation suite
npm run validate:data
```

---

## 🧪 Testing Commands

```bash
# Run all test suites across workspaces (API + Web)
npm run test

# Run Backend API tests specifically (includes 26 Phase 2 integration tests)
npm run test --workspace=apps/api

# Run Frontend Web tests specifically
npm run test --workspace=apps/web
```

---

## 📄 License & Standards

Built in compliance with software engineering best practices:
- TypeScript Strict Mode enabled
- Layered separation of concerns
- Zod schema runtime validation
- JWT authentication with hashed passwords (bcrypt)
- Centralized sanitized error handling

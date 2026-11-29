# BharatSahay Phase 2 — Knowledge Base, Source Provenance & Ingestion Platform

## 1. Executive Summary

Phase 2 transitions BharatSahay from platform foundation into an authoritative, provenance-backed government scheme knowledge platform. It establishes:
- Strictly verified official sources (`VERIFIED_OFFICIAL`).
- Immutable scheme versioning and lifecycle state management (`DRAFT → UNDER_REVIEW → APPROVED → PUBLISHED`).
- SHA-256 content hashed document snapshots ensuring idempotency.
- Role-based separation of concerns: public citizen discoverability strictly scoped to `PUBLISHED` schemes with `APPROVED` versions, while administrative management is gated behind strict `ADMIN` authorization and auditable logging.

---

## 2. Core Architecture & Data Models

### 2.1 Entity Relationship Diagram

```text
+-----------------------+           1:N           +-------------------------+
|     Source Model      |------------------------<|   SchemeDocument Model  |
|  (official government |                         |  (SHA-256 snapshot,     |
|   portals, gazettes)  |                         |   PDF/TXT/HTML body)    |
+-----------------------+                         +-------------------------+
           |
           | 1:N references
           v
+-----------------------+           1:N           +-------------------------+
|     Scheme Model      |------------------------<|   SchemeVersion Model   |
|  (metadata, status,   |                         | (structured eligibility,|
|   ministry, level)    |                         |  benefits, docs, sources|
+-----------------------+                         +-------------------------+
           |
           +-------------------------[ Audit Log Engine ]
```

### 2.2 Model Overview
1. **Source Model (`sources`)**:
   - Stores official government portals, gazettes, and notifications.
   - Enforces status: `DRAFT`, `VERIFIED_OFFICIAL`, `DISABLED`, `ARCHIVED`.
   - Schemes can only be published if linked to at least one `VERIFIED_OFFICIAL` source.

2. **Scheme Model (`schemes`)**:
   - Core canonical record (`schemeCode`, `name`, `ministry`, `level`, `category`, `status`, `currentVersionId`).
   - Status: `DRAFT`, `UNDER_REVIEW`, `APPROVED`, `PUBLISHED`, `ARCHIVED`, `SUSPENDED`.

3. **SchemeVersion Model (`scheme_versions`)**:
   - Preserves complete historical version snapshots.
   - Contains:
     - `eligibility`: Structured rule criteria (age bounds, income, occupation, social category).
     - `benefits`: Categorized entitlements (amounts, frequencies, subsidies).
     - `requiredDocuments`: Mandatory and optional verification certificates.
     - `applicationProcess`: Step-by-step citizen application sequence.
     - `officialSources`: Specific provenance citations (`sourceId`, `sourceUrl`, `retrievedAt`).
   - Status: `DRAFT`, `REVIEW`, `APPROVED`, `SUPERSEDED`.

4. **SchemeDocument Model (`scheme_documents`)**:
   - Represents raw textual snapshots retrieved from official documents (`PDF`, `TXT`, `HTML`).
   - Primary idempotency via composite uniqueness on `sourceId` + `contentHash` (SHA-256).

5. **IngestionJob Model (`ingestion_jobs`)**:
   - Records metadata, throughput counts (`processed`, `created`, `updated`, `skipped`), and errors for batch ingestion.
   - Supported types: `MANUAL`, `DOCUMENT_INGESTION`, `BOOTSTRAP`.

6. **AuditLog Model (`audit_logs`)**:
   - Tracks administrator mutations with before/after state diffs, timestamps, user ID, and IP address.

---

## 3. State Machine & Governance Workflow

The status transition state machine guarantees that no unreviewed or unverified scheme can ever be published.

### 3.1 Scheme Status Lifecycle
```text
           [ DRAFT ]
               │
      submit   ▼
       [ UNDER_REVIEW ]
          │          │
  reject  │          ▼ approve
          │    [ APPROVED ]
          │          │
          │          ▼ publish
          │    [ PUBLISHED ]
          │          │
          └──────────┴────────► [ ARCHIVED ]
```

- Direct transitions from `DRAFT` to `PUBLISHED` are rejected by validation.
- Direct transitions from `PUBLISHED` back to `DRAFT` are rejected.

### 3.2 Scheme Version Lifecycle
- `DRAFT → REVIEW → APPROVED → SUPERSEDED`
- Approving a new version automatically transitions any prior `APPROVED` version to `SUPERSEDED`.

### 3.3 Publication Constraints
A scheme may only transition to `PUBLISHED` if:
1. `currentVersionId` exists and points to an active version.
2. The referenced version status is `APPROVED`.
3. The version references at least one official source.
4. At least one referenced source possesses `status: VERIFIED_OFFICIAL`.

---

## 4. Ingestion Engine & Content Hashing

- **Supported Document Formats**: `PDF`, `TXT`, `HTML`.
- **Automated Web Scraping**: Prohibited in Phase 2. Ingestion occurs solely via manual admin entry, document snapshot ingestion, or certified bootstrap seeding.
- **Idempotency Guarantee**:
  - The raw text content is normalized (trimmed) and hashed with SHA-256.
  - When an incoming document matches an existing `(sourceId, contentHash)` tuple, the record is recognized as duplicate, skipped from re-creation, and flagged with `isDuplicate: true`.

---

## 5. Security & Authorization Matrix

| User Role | Public Endpoints (`/api/v1/schemes`) | Admin Endpoints (`/api/v1/admin/*`) | Auth Endpoints (`/api/v1/auth/*`) |
| --- | --- | --- | --- |
| **Anonymous** | View `PUBLISHED` schemes only | 401 Unauthorized | Register / Login |
| **CITIZEN** | View `PUBLISHED` schemes only | 403 Forbidden | View own profile (`/me`) |
| **ADMIN** | Full public access | Full CRUD, verify, review, approve, publish | Full access |

- **Public Registration Role Security**: `POST /api/v1/auth/register` strictly forces `role: CITIZEN`. Any client attempts to supply `ADMIN` or other roles are intercepted and rejected/sanitized.
- **Admin Provisioning**: Administrative identities are provisioned solely through `npm run seed:admin` using environment variables (`ADMIN_EMAIL`, `ADMIN_PASSWORD`).

---

## 6. Data Quality & Validation Policy

- **Target Dataset**: 15 verified, canonical central & state schemes seeded with genuine official government portals (`pmkisan.gov.in`, `pmjay.gov.in`, `nrega.nic.in`, `mudra.org.in`, etc.).
- **Data Validation Command**:
  ```bash
  npm run validate:data
  ```
  Continuously validates:
  - Source existence and URL structure.
  - Absence of duplicate scheme codes or document hashes.
  - Integrity of version references.
  - Verified source backing on all published schemes.

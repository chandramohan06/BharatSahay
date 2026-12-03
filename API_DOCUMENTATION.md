# BHARATSAHAY — PHASE 3 API DOCUMENTATION (`API_DOCUMENTATION.md`)

All backend REST endpoints are prefixed with `/api/v1` (`apps/api`). Protected routes require `Authorization: Bearer <JWT>`.

---

## 1. Universal Scheme Details & Feedback Endpoints

### `GET /api/v1/schemes/:id/details` (Authenticated Citizen / Admin)
Fetches the unified 8-section payload (`details`, `benefits`, `eligibility`, `process`, `documents`, `faqs`, `sources`, and private `feedbackPolicy`) for either a MongoDB ObjectId or uppercase `schemeCode`.
- Enforces `Scheme.status === 'PUBLISHED'`, `SchemeVersion.status === 'APPROVED'`, and `Source.status === 'VERIFIED_OFFICIAL'`.
- **Privacy Guarantee:** Private citizen feedback submissions are **never** returned in this payload.

**Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "scheme": { "...schemeFields", "currentVersion": { "..." } },
    "currentVersion": { "versionNumber": 2, "details": {}, "benefitsDetail": {}, "eligibilityConditions": [], "applicationProcessDetail": {}, "requiredDocuments": [], "faqs": [], "officialSources": [] },
    "sources": [ { "sourceId": "src_pmkisan", "officialUrl": "https://pmkisan.gov.in" } ],
    "feedbackPolicy": { "canSubmit": true, "privateFeedbackAdminOnly": true }
  }
}
```

### `POST /api/v1/schemes/:id/feedback` (Authenticated Citizen)
Submits private citizen feedback (`rating: 1..5`, `category: ACCURACY | ELIGIBILITY | DOCUMENTS | APPLICATION | BENEFITS | OTHER`, `comment: 5..2000 chars`) stored strictly inside `scheme_feedback`.

### `GET /api/v1/schemes/:id/feedback` & `PATCH /api/v1/admin/feedback/:feedbackId` (Strictly `ADMIN` Role)
Returns or moderates scheme feedback (`PENDING`, `REVIEWED`, `RESOLVED`, `DISMISSED`). Non-admin citizens receive `403 AUTHORIZATION_ERROR`.

---

## 2. Phase 3 ML & Recommendation Endpoints (`/api/v1/ai`)

All POST endpoints enforce JWT authentication and `aiRateLimiter`.

### `POST /api/v1/ai/recommendations` (Model 1 + Deterministic Eligibility Bridge)
**Request:**
```json
{
  "age": 35,
  "state": "Uttar Pradesh",
  "annualIncome": 120000,
  "occupation": "Farmer",
  "farmerStatus": true,
  "needs": "kisan agriculture crop support",
  "consentSensitiveFields": false,
  "limit": 10
}
```
**Response (`200 OK`):** Returns Model 1 `recommendations[]` (`relevanceScore`, `relevanceStatus`, `explanation`, `matchedConditions`, `unmatchedConditions`, `missingProfileFields`, `citations`) enriched with authoritative `authoritativeEligibility` (`status: Eligible | Potentially Eligible | Not Eligible | Insufficient Information`, `rawDecision`, `reasons`, `missingFields`) from `EligibilityEngine`.

### `POST /api/v1/ai/semantic-search` (Model 2)
**Request:** `{ "query": "Mujhe kheti ke liye paisa chahiye", "state": "Bihar", "category": "Agriculture", "limit": 12 }`  
**Response (`200 OK`):** Returns `detectedLanguage` (`"en" | "hi" | "hinglish"`), `indexBackend`, `modelName`, `latencyMs`, and ranked verified `results[]` with `similarityScore` and official provenance `citations[]`.

### `POST /api/v1/ai/interactions` (Model 3 Telemetry Collection)
**Request:** `{ "schemeCode": "SCHEME_PM_KISAN", "eventType": "CLICK", "consentGranted": true, "language": "hi", "rankPosition": 1 }`
- Rejects `consentGranted: false` with `400 VALIDATION_ERROR`.
- Persists only anonymized SHA-256 `sessionHash` & `dedupHash` with zero PII and 90-day TTL expiration.

### `GET /api/v1/ai/ranking-status` (Public Architecture Status)
Reports `{ "isTrained": false, "fallbackActive": true, "piiExcluded": true, "consentRequired": true, "retentionDays": 90, "offlineMetricsSpec": ["NDCG@5", "NDCG@10", "MRR", ...] }`.

---

## 3. Direct FastAPI Service Endpoints (`apps/ai-service`)
- `POST /recommendations`
- `POST /semantic-search`
- `POST /semantic-search/rebuild`
- `GET /ranking/status`

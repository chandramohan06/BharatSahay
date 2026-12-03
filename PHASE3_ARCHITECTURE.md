# BHARATSAHAY — PHASE 3 SYSTEM ARCHITECTURE (`PHASE3_ARCHITECTURE.md`)

**Branch:** `feature/phase3-scheme-details-ui` (branched cleanly from `feature/phase2-progress` commit `3083773`)  
**Phase 2 Pending Tracker:** [`PHASE2_PENDING_WORK.md`](file:///d:/BharatSahay/PHASE2_PENDING_WORK.md)

---

## 1. High-Level Multi-Tier Architecture

Phase 3 elevates BharatSahay from a scheme directory into a production-quality civic-tech discovery, rule-verified recommendation, and multilingual search platform across four workspace tiers:

1. **Shared Contracts & Validation (`packages/shared`, `packages/validation`)**
   - TypeScript domain contracts (`ISchemeDetailsBundle`, `IRecommendationProfileInput`, `IRecommendationResponse`, `ISemanticSearchResponse`, `IInteractionEventInput`, `IFeedbackRankingStatus`) in `packages/shared/src/index.ts`.
   - Strict Zod schemas (`recommendationRequestSchema`, `semanticSearchSchema`, `interactionEventSchema`) in `packages/validation/src/index.ts`.

2. **Frontend SPA (`apps/web` — React + TypeScript + Vite)**
   - **Universal 8-Tab Scheme Details View** (`apps/web/src/pages/SchemeDetailsPage.tsx` & `apps/web/src/components/schemes/SchemeDetailsView.tsx`) reachable at `/schemes/:id` from Home, Dashboard, Semantic Search, Personalized Recommendations, and Directory cards.
   - Accessible WAI-ARIA `tablist` (`ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard navigation), responsive horizontal tab rail, bilingual UI + Hindi `translations.hi` support, loading skeletons, retryable error states, toast notifications, and HTTPS URL sanitization (`getSafeExternalUrl`).
   - Direct integration inside `SearchPage.tsx` for Model 1 (Personalized Recommendations with explicit consent toggle for optional sensitive attributes) and Model 2 (Multilingual Semantic Search).

3. **Core Backend Gateway (`apps/api` — Node.js + Express + MongoDB/Mongoose)**
   - **`GET /api/v1/schemes/:id/details`**: Aggregates `Scheme` (`PUBLISHED`), `SchemeVersion` (`APPROVED`), and `Source` (`VERIFIED_OFFICIAL`) into a unified 8-section payload while strictly excluding private citizen feedback records.
   - **Privacy & RBAC Separation**: Citizen submissions via `POST /api/v1/schemes/:id/feedback` write strictly to isolated `scheme_feedback`. Only `ADMIN` users can list (`GET /api/v1/schemes/:id/feedback`, `GET /api/v1/admin/feedback`) or moderate (`PATCH /api/v1/admin/feedback/:feedbackId`).
   - **Deterministic Eligibility Bridge**: `POST /api/v1/ai/recommendations` merges Model 1 ML relevance scores from FastAPI with authoritative rule-engine decisions (`EligibilityEngine.evaluate`) per candidate scheme (`Eligible | Potentially Eligible | Not Eligible | Insufficient Information`), ensuring ML ranking NEVER overrides statutory scheme rules.
   - **Offline Resilience**: `AIServiceClient` enforces strict `AbortSignal.timeout` bounds and transparently switches to MongoDB rule-keyword/regex fallbacks (excluding `SCHEME_E2E_*`) if the Python AI service is unreachable.
   - **Model 3 Telemetry Isolation**: `InteractionEventModel` persists consent-gated, PII-stripped signals in isolated `interaction_events` with SHA-256 `sessionHash` / `dedupHash` and a 90-day MongoDB TTL index.

4. **AI / ML Service (`apps/ai-service` — Python + FastAPI + scikit-learn)**
   - `SchemeCatalogLoader` (`app/services/ml/scheme_catalog.py`): Authoritative defense-in-depth MongoDB/mock loader filtering strictly `PUBLISHED` + `APPROVED` + `VERIFIED_OFFICIAL` and dropping `SCHEME_E2E_*`. Maintains SHA-256 content fingerprints to prevent redundant re-embedding.
   - **Model 1**: `PersonalizedSchemeRecommender` (TF-IDF + cosine similarity + weighted structured rule fit + condition explanations).
   - **Model 2**: `MultilingualSemanticSearchEngine` (Cross-lingual English/Hindi/Hinglish expansion + dense 512-dim embeddings + optional `SentenceTransformer`/`FAISS` adapter + NumPy L2 cosine matrix fallback for Render 512MB RAM limits).
   - **Model 3**: `FeedbackRankingArchitecture` (`is_trained: False`, consent validator, PII stripper, offline NDCG utility).

---

## 2. Data & Safety Boundaries

- **Production Safety**: No production MongoDB Atlas writes, no Render deployments, and no merges to `main`. All verification runs against local staging `bharatsahay_staging` or isolated unit mocks.
- **No Sensitive Leakage in Logs or Features**: `gender` and `socialCategory` are excluded from ML scoring unless `consentSensitiveFields === true` AND omitted from structured backend request logs and Model 3 `InteractionEvent` storage.
- **Anti-Hallucination & URL Hygiene**: Every ML recommendation and search item maps back strictly to loaded `schemeCode` records with cited `officialUrl` references; UI blocks non-HTTP(S) links.

# BharatSahay Phase 3 — AI Search + RAG Intelligence Layer

## Executive Summary

Phase 3 establishes the **AI Search & Retrieval-Augmented Generation (RAG) Intelligence Layer** for BharatSahay. It enables Indian citizens to describe their livelihood situations naturally in English, Hindi, or Hinglish, while strictly enforcing the core project principle:

> **THE LLM IS NOT THE SOURCE OF TRUTH.**  
> The source of truth is the verified government knowledge base constructed in Phase 2. The LLM acts solely as an interpretation and answer synthesis layer.

Every claim is linked to an authentic citation anchor, backed by an official government URL, and filtered so that unpublished, draft, or unverified records are never exposed.

---

## 1. System Architecture

```
Citizen Query (Hinglish/Hindi/English)
         │
         ▼
 React Web (`apps/web`) ──[/search & AI Dialog]
         │
         ▼ (HTTP POST /api/v1/ai/query or /search)
 Node API Gateway (`apps/api`) ──[Rate Limiting, Schema Validation, Auth]
         │
         ▼ (Internal Microservice Call)
 Python FastAPI AI Service (`apps/ai-service`)
         │
 ┌───────┴────────────────────────────────────────┐
 │ 1. Query Normalization & Language Detection    │
 │ 2. Profile Extraction (USER_STATED Provenance) │
 │ 3. Defense-in-Depth Filter                     │
 │    (status=PUBLISHED, version=APPROVED,        │
 │     source=VERIFIED_OFFICIAL)                  │
 │ 4. Hybrid Retrieval (Vector 60% + Keyword 40%) │
 │ 5. Evidence Reranking (Profile Match Boosting) │
 │ 6. Token-Bounded Context Builder ([cite-1])    │
 │ 7. Grounded LLM Synthesis                      │
 │ 8. Grounding & Citation Evaluator              │
 └───────┬────────────────────────────────────────┘
         │
         ▼
 Grounded Answer + Official Citations + Profile Badges
         │
         ▼
 Node API Gateway ──> React Web Citizen UI
```

---

## 2. Key Subsystems

### A. Query Understanding & Normalization (`app/services/query_understanding/`)
- **Language Detection**: Detects `en`, `hi`, and `hinglish` with confidence scoring.
- **Entity Normalization**:
  - Currency & amounts: `"2 lakh"` → `200000 INR`, `"50 hazar"` → `50000 INR`.
  - Land units: `"3 acre"`, `"2 hectare"`, `"5 bigha"`.
- **Profile Attribute Extraction**:
  - Extracts `state`, `district`, `occupation`, `landHolding`, `annualIncome`, `age`, `gender`, `socialCategory`, `farmerStatus`.
  - **Strict Provenance**: Every extracted field is tagged with `USER_STATED`, `SYSTEM_DERIVED`, or `UNKNOWN`. Only citizen-provided facts are marked `USER_STATED`; missing fields are explicitly identified and never hallucinated.

### B. Deterministic Chunking & Embeddings (`app/services/chunking/`, `app/services/embeddings/`)
- **Semantic Section Chunks**:
  - `Overview`, `Eligibility`, `Benefits`, `Documents Required`, `Application Process`.
- **Traceable Provenance**:
  - Every chunk retains: `scheme_id`, `scheme_version_id`, `source_id`, `source_url`, `content_hash` (SHA-256), `section`, and `page_number`.
- **Dense Unit Embeddings**:
  - 512-dimensional deterministic unit vectors with n-gram positional weighting and L2 normalization, ensuring fast offline reproducibility and zero external API dependencies for tests.

### C. Hybrid Retrieval & Defense-in-Depth (`app/services/retrieval/`)
- **Strict Storage Filters**:
  ```python
  scheme.status == "PUBLISHED"
  AND scheme_version.status == "APPROVED"
  AND source.verificationStatus == "VERIFIED_OFFICIAL"
  ```
- **Hybrid Fusion**:
  - 60% Semantic Vector Similarity (`InMemoryVectorStore` with cosine similarity).
  - 40% BM25-style Lexical Keyword Search (`KeywordSearcher` with stopword filtering and stem matching).
- **Collision Resistance**:
  - Pure semantic chunks with zero lexical overlap require high vector confidence (`>= 0.38`) to prevent false-positive hash collisions on short queries.

### D. Evidence Reranking & Context Building (`app/services/reranking/`, `app/services/rag/`)
- **Profile-Aware Reranker**: Boosts candidate chunks aligning with citizen's user-stated occupation, state, land holding, and income.
- **RAG Context Builder**: Formats evidence blocks with explicit citation anchors (`[cite-1]`, `[cite-2]`), embedding scheme title, section, page, official source URL, and exact verified text chunk within strict character limits.

### E. LLM Abstraction & Grounded System Directives (`app/services/llm/`)
- `LLMProvider` interface supports:
  1. `MockLLMProvider`: Deterministic, grounded generator parsing context anchors for offline CI, automated tests, and production fallback.
  2. `GeminiLLMProvider`: Google Gemini 1.5 Flash integration via REST API.
  3. `OpenAILLMProvider`: OpenAI GPT-4o-mini integration.
- **Grounded System Prompt**: Strictly forbids using outside world knowledge, fabricating eligibility rules, benefits, or URLs. Enforces that unsupported facts must be answered with: `"The available verified government documents do not specify this detail."`

### F. Citations & Grounding Evaluation (`app/services/grounding/`)
- Verifies that every citation anchor in the generated response maps to a retrieved official chunk.
- Exposes three distinct evidence indicators:
  - `grounded` (Green): At least 1 verified citation anchored with high evidence coverage.
  - `partially_grounded` (Amber): Retrieved evidence matched general provisions but specific criteria are incomplete.
  - `insufficient_evidence` (Gray): No verified official records substantiate the query parameters.

---

## 3. API Gateway Specifications (`apps/api`)

### `POST /api/v1/ai/search`
- **Purpose**: Fast, non-generative hybrid search for published schemes. Works even if the LLM provider is offline.
- **Request**:
  ```json
  {
    "query": "farmer schemes in Bihar",
    "state": "Bihar",
    "limit": 10
  }
  ```
- **Response**: Ranked array of `ISchemeSearchResult` items with relevance score and official portal URLs.

### `POST /api/v1/ai/query`
- **Purpose**: Full grounded natural-language RAG intelligence.
- **Request**:
  ```json
  {
    "query": "Mere father Bihar mein farmer hain. Unke paas 3 acre zameen hai. Annual income ₹2 lakh hai. Kya government ki koi scheme hai?"
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "data": {
      "answer": "Aapke dwara batayi gayi jaankari ke aadhar par...",
      "queryUnderstanding": { ... },
      "matchedSchemes": [ ... ],
      "citations": [
        {
          "citationId": "cite-1",
          "schemeName": "Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)",
          "sourceUrl": "https://pmkisan.gov.in",
          "section": "Overview",
          "evidenceText": "..."
        }
      ],
      "grounding": {
        "grounded": true,
        "level": "grounded",
        "evidenceCount": 5
      },
      "disclaimer": "This guidance is generated strictly from verified government records indexed in BharatSahay..."
    }
  }
  ```

### `GET /api/v1/ai/health`
- **Purpose**: Verifies health and connectivity between Node API gateway and Python AI service.

---

## 4. Security & Safety Defenses

1. **Prompt Injection Resistance**: User input is strictly treated as untrusted data placed in user prompts; system instructions and citation verification rules cannot be bypassed. Malicious prompts asking for fake schemes or billions in cash receive zero matching citations and are repelled.
2. **API Rate Limiting**: `aiRateLimiter` restricts IP clients to 60 AI requests per 15 minutes.
3. **No Direct Browser Access**: The browser client never communicates directly with LLM providers; all requests flow through the controlled Node.js API Gateway.
4. **Defense-in-Depth Filtering**: Unpublished, draft, or unverified schemes are filtered out at the retrieval layer itself before context assembly.

---

## 5. Verification Results

| Test Suite | Tests Passed | Status |
| :--- | :--- | :--- |
| **Python AI Service Unit & RAG Tests** | 13 / 13 | ✅ PASS |
| **Node API Gateway Tests (Health, Auth, Phase 2, Phase 3 AI)** | 31 / 31 | ✅ PASS |
| **Data Quality & Provenance Validation** | 0 errors across 16 schemes | ✅ PASS |
| **Phase 3 End-to-End Workflow Verification** | 5 / 5 workflow steps | ✅ PASS |
| **TypeScript Monorepo Compilation** | Packages, API, Web | ✅ PASS |

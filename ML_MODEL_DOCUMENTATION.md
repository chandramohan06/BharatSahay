# BHARATSAHAY — ML MODEL DOCUMENTATION (`ML_MODEL_DOCUMENTATION.md`)

This document specifies the design, implementation status, safeguards, resource footprint, and verified local staging benchmarks for the three ML subsystems inside `apps/ai-service`.

---

## 1. Authoritative Data Ingestion (`SchemeCatalogLoader`)

Before any ML model evaluates or indexes records, `apps/ai-service/app/services/ml/scheme_catalog.py` enforces three defense-in-depth gates:
1. `Scheme.status == "PUBLISHED"`
2. `SchemeVersion.status == "APPROVED"` (matching `currentVersionId`)
3. At least one linked `Source.status == "VERIFIED_OFFICIAL"`
4. Automatic exclusion of synthetic test codes (`SCHEME_E2E_*`) and deduplication by `schemeCode`.

Every scheme yields a deterministic SHA-256 `content_hash` over its text + rules so `MultilingualSemanticSearchEngine` re-embeds only modified schemes on index refresh.

---

## 2. Model 1 — Personalized Scheme Recommendation Engine (IMPLEMENTED)

- **Class:** `PersonalizedSchemeRecommender` (`apps/ai-service/app/services/ml/recommender.py`)
- **Version:** `model1-tfidf-profile-v1.0`
- **Algorithm:**
  - Fits `scikit-learn` `TfidfVectorizer(ngram_range=(1, 2), max_features=8000, sublinear_tf=True)` across multilingual expanded scheme text (name, ministry, category, description, structured conditions, benefits, Hindi translations).
  - Evaluates citizen profile text via TF-IDF cosine similarity (`0.55` weight) blended with structured rule alignment (`0.45` weight: state domicile match, min/max age check, annual income ceiling, farmer/occupation fit, plus explicit-consent-only gender/category alignment).
  - Applies a `0.35x` multiplicative penalty if any mandatory structured rule explicitly fails.
- **Strict Separation from Eligibility Engine:**
  - Outputs ML `relevance_status` (`Likely Relevant` | `Requires More Information` | `Eligibility Not Established`), `matched_conditions`, `unmatched_conditions`, and `missing_profile_fields`.
  - Node backend `AIController.handleRecommendations` runs the **Deterministic Eligibility Engine** (`EligibilityEngine.evaluate`) over returned candidates to attach authoritative `authoritativeEligibility.status` (`Eligible | Potentially Eligible | Not Eligible | Insufficient Information`).

---

## 3. Model 2 — Multilingual Semantic Search Engine (IMPLEMENTED)

- **Class:** `MultilingualSemanticSearchEngine` (`apps/ai-service/app/services/ml/semantic_search.py`)
- **Languages Supported:** English (`en`), Devanagari Hindi (`hi`), Romanized Hinglish (`hinglish`).
- **Design & Memory-Budget Trade-Off:**
  - Incorporates `MULTILINGUAL_CIVIC_CONCEPTS` (cross-lingual lexicon mapping terms like `kheti`, `kisan`, `paisa`, `chhatravritti`, `bima`, `ilaj`, `panchayat`, `किसान`, `पेंशन`, `दिव्यांग` into canonical domain concepts).
  - **Production / Render 512MB Tier Mode (Default: `ENABLE_TRANSFORMER_EMBEDDINGS=False`)**: Uses `DeterministicSemanticEmbedder` (512-dim dense L2-normalized vector space) paired with `numpy-l2-cosine` matrix dot-product + hybrid lexical boost (`0.65 * dense + 0.35 * lex_overlap`). Requires zero multi-hundred-MB HuggingFace PyTorch downloads and avoids OOM kills on Render 512MB CPU instances.
  - **Optional Upgrade Mode (`ENABLE_TRANSFORMER_EMBEDDINGS=True`)**: Dynamically switches to `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2` + `faiss.IndexFlatIP` when PyTorch/FAISS are provisioned on higher-memory instances, automatically falling back if unavailable.

---

## 4. Model 3 — Feedback-Based Recommendation Ranking (ARCHITECTURE PREPARED ONLY — UNTRAINED)

- **Class:** `FeedbackRankingArchitecture` (`apps/ai-service/app/services/ml/feedback_ranking.py`) & `InteractionEventModel` (`apps/api/src/models/InteractionEvent.model.ts`)
- **Training Status:** `is_trained = False` (`fallback_active = True` -> Model 1 active). **Deliberately NOT trained on synthetic data.**
- **Privacy & Anti-Manipulation Safeguards:**
  - Requires explicit `consent_granted === true` (rejected with `400 VALIDATION_ERROR` otherwise).
  - Zero PII stored (strips `age`, `income`, `gender`, `socialCategory`, `name`, `email`).
  - Uses daily salted SHA-256 `sessionHash` and `dedupHash` to suppress duplicate vote inflation.
  - Configured with a 90-day MongoDB TTL auto-purge index.
  - Includes `compute_offline_ndcg(relevances, k)` and offline metric spec (`["NDCG@5", "NDCG@10", "MRR", "CTR_at_K", "Helpful_Ratio"]`) ready for future real citizen traffic training.

---

## 5. Measured Staging Performance (`bharatsahay_staging`, 126 Verified Schemes)

Measured directly via Python benchmark against local MongoDB `bharatsahay_staging` (`SCHEME_E2E_*` automatically excluded):

| Operation | Measured Result | Notes |
| --- | --- | --- |
| Staging Catalog Load (`126` schemes) | `172.73 ms` | Verified `PUBLISHED` + `APPROVED` + `VERIFIED_OFFICIAL` |
| Model 1 Cold Fit + Recommend | `195.13 ms` | First request fits TF-IDF matrix across 126 schemes (`top 10`) |
| Model 1 Warm Recommend | `5.50 ms` | Subsequent personalized scoring across cached matrix (`top 10`) |
| Model 2 Dense Index Build (`126` schemes) | `828.78 ms` | `numpy-l2-cosine`, incremental `content_hash` cache enabled |
| Model 2 Hinglish Query (`"Mujhe kheti ke liye paisa chahiye"`) | `3.44 ms` | `detected_language="hinglish"`, `top=SCHEME_NMNF`, `10` results |
| Model 2 Hindi Query (`"किसानों और छात्रों के लिए सरकारी योजना"`) | `1.95 ms` | `detected_language="hi"`, `top=SCHEME_CRAM_CROP_RESIDUE`, `10` results |
| Model 2 English Query (`"health insurance cashless hospital..."`) | `1.73 ms` | `detected_language="en"`, `top=SCHEME_PM_JAY`, `10` results |
| Python Traced Memory Footprint (`tracemalloc`) | `77.94 MB` current / `81.33 MB` peak | Both Model 1 & Model 2 loaded across `126` schemes (well under 512MB limit) |

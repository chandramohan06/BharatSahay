"""
MODEL 1 — PERSONALIZED SCHEME RECOMMENDATION ENGINE
Scikit-learn TF-IDF + Cosine Similarity + Weighted Structured Profile Matching.

STRICT ARCHITECTURAL PRINCIPLE:
The ML relevance score NEVER overrides deterministic eligibility rules.
Always outputs clear relevance status ('Likely Relevant' | 'Requires More Information' | 'Eligibility Not Established'),
matched vs unmatched conditions, missing profile inputs, and official source provenance.
"""
from typing import Dict, List, Optional, Tuple
import numpy as np
from app.core.config import settings
from app.schemas.ml import (
    MatchedSchemeRecommendation,
    RecommendationRequest,
    RecommendationResponse,
)
from app.schemas.query import Citation
from app.services.ml.scheme_catalog import (
    SchemeCatalogItem,
    SchemeCatalogLoader,
    expand_multilingual_text,
)

try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity as sk_cosine_similarity

    SKLEARN_AVAILABLE = True
except ImportError:
    SKLEARN_AVAILABLE = False


class PersonalizedSchemeRecommender:
    MODEL_VERSION = "model1-tfidf-profile-v1.0"

    def __init__(self, catalog_loader: Optional[SchemeCatalogLoader] = None):
        self.catalog_loader = catalog_loader or SchemeCatalogLoader()
        self._indexed_fingerprint: str = ""
        self._schemes: List[SchemeCatalogItem] = []
        self._vectorizer: Optional[object] = None
        self._tfidf_matrix = None

    def _ensure_fitted(self, force_refresh: bool = False) -> None:
        schemes = self.catalog_loader.load_schemes(force_refresh=force_refresh)
        fp = self.catalog_loader.catalog_fingerprint
        if self._schemes and fp == self._indexed_fingerprint:
            return

        self._schemes = schemes
        self._indexed_fingerprint = fp

        if not schemes:
            self._vectorizer = None
            self._tfidf_matrix = None
            return

        corpus = [s.corpus_text for s in schemes]
        if SKLEARN_AVAILABLE:
            vectorizer = TfidfVectorizer(
                ngram_range=(1, 2),
                max_features=8000,
                sublinear_tf=True,
                lowercase=True,
            )
            self._tfidf_matrix = vectorizer.fit_transform(corpus)
            self._vectorizer = vectorizer
        else:
            self._vectorizer = None
            self._tfidf_matrix = None

    def _build_profile_query(self, req: RecommendationRequest) -> str:
        parts: List[str] = []
        if req.needs:
            parts.append(expand_multilingual_text(req.needs))
        if req.occupation:
            parts.append(expand_multilingual_text(req.occupation))
        if req.farmer_status:
            parts.append("farmer agriculture kisan crop land")
        if req.disability_status:
            parts.append("disability divyang udid adip pwD saksham")
        if req.bpl_status:
            parts.append("bpl poor low income ration card")
        if req.education:
            parts.append(expand_multilingual_text(req.education))
        if req.state:
            parts.append(req.state)
        if req.district:
            parts.append(req.district)
        if req.family_info:
            parts.append(expand_multilingual_text(req.family_info))
        if req.consent_sensitive_fields:
            if req.gender:
                parts.append(expand_multilingual_text(req.gender))
            if req.social_category:
                parts.append(req.social_category)
        if req.age is not None:
            if req.age >= 60:
                parts.append("senior citizen elderly old age pension")
            elif req.age <= 25 and not req.farmer_status:
                parts.append("student scholarship youth internship")
        return " ".join(parts).strip()

    def _compute_tfidf_scores(self, profile_query: str) -> np.ndarray:
        n = len(self._schemes)
        if n == 0 or not profile_query:
            return np.zeros(n, dtype=np.float32)

        if SKLEARN_AVAILABLE and self._vectorizer is not None and self._tfidf_matrix is not None:
            q_vec = self._vectorizer.transform([profile_query])
            sims = sk_cosine_similarity(q_vec, self._tfidf_matrix).flatten()
            return sims.astype(np.float32)

        # Fallback token Jaccard similarity if scikit-learn absent
        q_tokens = set(profile_query.lower().split())
        scores = np.zeros(n, dtype=np.float32)
        for idx, sch in enumerate(self._schemes):
            s_tokens = set(sch.corpus_text.lower().split())
            if q_tokens and s_tokens:
                scores[idx] = len(q_tokens & s_tokens) / max(len(q_tokens), 1)
        return scores

    def _evaluate_structured_fit(
        self, req: RecommendationRequest, scheme: SchemeCatalogItem
    ) -> Tuple[float, List[str], List[str], List[str]]:
        elig = scheme.eligibility_structured or {}
        matched: List[str] = []
        unmatched: List[str] = []
        missing: List[str] = []
        bonus = 0.0

        # 1. State / Level Alignment
        if scheme.level == "STATE" and scheme.state:
            if not req.state:
                missing.append("state")
            else:
                req_st = req.state.strip().lower()
                sch_st = scheme.state.lower()
                if req_st in sch_st or sch_st in req_st:
                    matched.append(f"State domicile matches ({scheme.state})")
                    bonus += 0.28
                else:
                    unmatched.append(f"Restricted to {scheme.state} (profile state: {req.state})")
                    bonus -= 0.45
        elif scheme.level == "CENTRAL":
            matched.append("Central Pan-India scheme")
            bonus += 0.05

        # 2. Age Check
        min_age = elig.get("minAge")
        max_age = elig.get("maxAge")
        if min_age is not None or max_age is not None:
            if req.age is None:
                missing.append("age")
            else:
                age_ok = True
                if min_age is not None and req.age < float(min_age):
                    unmatched.append(f"Minimum age required is {min_age} (profile age: {req.age})")
                    age_ok = False
                if max_age is not None and req.age > float(max_age):
                    unmatched.append(f"Maximum age allowed is {max_age} (profile age: {req.age})")
                    age_ok = False
                if age_ok:
                    matched.append(f"Age {req.age} satisfies range ({min_age or 0}–{max_age or 'any'} yrs)")
                    bonus += 0.16
                else:
                    bonus -= 0.40

        # 3. Income Ceiling Check
        max_inc = elig.get("maxIncome")
        if max_inc is not None:
            if req.annual_income is None:
                missing.append("annualIncome")
            else:
                if req.annual_income <= float(max_inc):
                    matched.append(f"Annual income ₹{int(req.annual_income):,} is within ceiling ₹{int(max_inc):,}")
                    bonus += 0.18
                else:
                    unmatched.append(f"Annual income ₹{int(req.annual_income):,} exceeds ceiling ₹{int(max_inc):,}")
                    bonus -= 0.42

        # 4. Farmer / Occupation Alignment
        farmer_req = elig.get("farmerStatus")
        if farmer_req is True:
            is_farmer = bool(req.farmer_status) or (
                req.occupation is not None and any(k in req.occupation.lower() for k in ("farm", "kisan", "agri"))
            )
            if req.farmer_status is None and not req.occupation:
                missing.append("occupation / farmerStatus")
            elif is_farmer:
                matched.append("Farmer / agriculture profile aligns")
                bonus += 0.22
            else:
                unmatched.append("Targets cultivating farmers")
                bonus -= 0.30

        # 5. Sensitive Optional Fields (Gender & Social Category) ONLY evaluated if volunteered with consent
        target_genders = [str(g).lower() for g in (elig.get("gender") or []) if g]
        if target_genders:
            if req.consent_sensitive_fields and req.gender:
                if req.gender.strip().lower() in target_genders or any(g in req.gender.lower() for g in target_genders):
                    matched.append(f"Gender criteria matched ({req.gender})")
                    bonus += 0.15
                else:
                    unmatched.append(f"Scheme targets {', '.join(elig.get('gender', []))}")
                    bonus -= 0.35
            else:
                missing.append("gender (optional with consent)")

        target_cats = [str(c).upper() for c in (elig.get("socialCategory") or []) if c]
        if target_cats:
            if req.consent_sensitive_fields and req.social_category:
                if req.social_category.strip().upper() in target_cats:
                    matched.append(f"Social category matched ({req.social_category})")
                    bonus += 0.14
                else:
                    unmatched.append(f"Targeted to social category: {', '.join(target_cats)}")
                    bonus -= 0.35
            else:
                missing.append("socialCategory (optional with consent)")

        # 6. Stated Needs / Category Boost
        if req.needs:
            needs_tokens = set(expand_multilingual_text(req.needs).lower().split())
            cat_tokens = set(f"{scheme.category} {scheme.sub_category}".lower().split())
            if needs_tokens & cat_tokens:
                matched.append(f"Matches stated need in {scheme.category}")
                bonus += 0.12

        return bonus, matched, unmatched, missing

    def recommend(self, req: RecommendationRequest) -> RecommendationResponse:
        self._ensure_fitted()
        profile_query = self._build_profile_query(req)
        tfidf_scores = self._compute_tfidf_scores(profile_query)

        threshold = req.min_score_threshold if req.min_score_threshold is not None else settings.ML_RECOMMENDATION_THRESHOLD
        candidates: List[MatchedSchemeRecommendation] = []
        evaluated_count = 0

        for idx, sch in enumerate(self._schemes):
            if req.category_filter:
                cf = req.category_filter.strip().lower()
                if cf not in sch.category.lower() and cf not in sch.sub_category.lower():
                    continue

            evaluated_count += 1
            text_sim = float(tfidf_scores[idx]) if idx < len(tfidf_scores) else 0.0
            struct_bonus, matched, unmatched, missing = self._evaluate_structured_fit(req, sch)

            # Combined normalized score bounded [0.0, 1.0]
            raw_score = (0.55 * min(text_sim * 2.2, 1.0)) + (0.45 * max(0.0, min(struct_bonus + 0.20, 1.0)))
            if unmatched:
                raw_score *= 0.35  # Heavy penalty if mandatory structured conditions fail
            final_score = round(max(0.0, min(raw_score, 0.99)), 4)

            if final_score < threshold and not matched:
                continue

            if unmatched:
                rel_status = "Eligibility Not Established"
            elif missing:
                rel_status = "Requires More Information"
            else:
                rel_status = "Likely Relevant"

            # Exclude hard state/age/income mismatches if profile explicitly disqualifies unless sparse results
            if unmatched and final_score < threshold:
                continue

            explanation_parts = []
            if matched:
                explanation_parts.append("Matched: " + "; ".join(matched[:3]))
            if missing:
                explanation_parts.append("Verify missing details: " + ", ".join(missing))
            if unmatched:
                explanation_parts.append("Mismatch noted: " + "; ".join(unmatched[:2]))
            if not explanation_parts:
                explanation_parts.append(f"Relevant to citizen profile via {sch.category} scheme text similarity.")

            candidates.append(
                MatchedSchemeRecommendation(
                    scheme_id=sch.scheme_id,
                    scheme_code=sch.scheme_code,
                    scheme_name=sch.name,
                    ministry=sch.ministry,
                    category=sch.category,
                    level=sch.level,
                    state=sch.state,
                    relevance_score=final_score,
                    relevance_status=rel_status,
                    explanation=" | ".join(explanation_parts),
                    matched_conditions=matched,
                    unmatched_conditions=unmatched,
                    missing_profile_fields=missing,
                    official_url=sch.official_url,
                    citations=[
                        Citation(
                            citation_id=f"rec-{sch.scheme_code}",
                            scheme_id=sch.scheme_id,
                            scheme_name=sch.name,
                            source_id=sch.source_id or "official",
                            source_url=sch.official_url,
                            section="Eligibility & Details",
                            evidence_text=sch.benefit_summary[:200],
                        )
                    ],
                )
            )

        # Deduplicate strictly by scheme_code and rank descending
        deduped: Dict[str, MatchedSchemeRecommendation] = {}
        for item in candidates:
            if item.scheme_code not in deduped or item.relevance_score > deduped[item.scheme_code].relevance_score:
                deduped[item.scheme_code] = item

        ranked = sorted(
            deduped.values(),
            key=lambda x: (0 if not x.unmatched_conditions else 1, -x.relevance_score),
        )[: req.limit]

        return RecommendationResponse(
            model_version=self.MODEL_VERSION,
            model_backend="scikit-learn-tfidf-cosine" if SKLEARN_AVAILABLE else "numpy-tfidf-fallback",
            threshold_applied=threshold,
            total_evaluated=evaluated_count,
            recommendations=ranked,
            disclaimer=(
                "Recommendations rank topical relevance only and do NOT guarantee approval or benefit payout. "
                "Always verify final status via the Deterministic Eligibility Engine and official portal."
            ),
            fallback_used=not SKLEARN_AVAILABLE,
        )

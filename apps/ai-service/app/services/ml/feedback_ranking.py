"""
MODEL 3 — FEEDBACK-BASED RECOMMENDATION RANKING ARCHITECTURE
STATUS: Architecture Prepared & Safety-Validated | UNTRAINED (is_trained=False)

Privacy, Anonymization, and Anti-Manipulation Safeguards:
- Strictly separates citizen interaction signals from verified government scheme records.
- Requires explicit user consent (consent_granted=True).
- Strips all PII (no name, email, caste, gender, income, or Aadhaar in training features).
- Stores only non-reversible SHA-256 session hashes and bounded retention (90 days).
- Falls back safely to Model 1 until sufficient real citizen interaction data accumulates.
"""
import hashlib
from typing import List, Dict, Any
from app.core.config import settings
from app.schemas.ml import FeedbackRankingStatusResponse, InteractionEventSchema


class FeedbackRankingArchitecture:
    MODEL_NAME = "bharatsahay-feedback-ltr-architecture"
    MODEL_VERSION = "ltr_v0_untrained"
    RETENTION_DAYS = 90
    OFFLINE_METRICS = ["NDCG@5", "NDCG@10", "MRR", "CTR_at_K", "Helpful_Ratio"]

    # Explicit non-trained baseline signal weights reserved for future offline LTR training
    DEFAULT_UNTRAINED_SIGNAL_SPEC = {
        "CLICK": 0.15,
        "SEARCH_IMPRESSION": 0.02,
        "BOOKMARK": 0.35,
        "HELPFUL_VOTE": 0.40,
        "NOT_HELPFUL_VOTE": -0.35,
        "APPLICATION_INTENT": 0.45,
    }

    @classmethod
    def get_status(cls) -> FeedbackRankingStatusResponse:
        return FeedbackRankingStatusResponse(
            model_name=cls.MODEL_NAME,
            model_version=cls.MODEL_VERSION,
            is_trained=bool(settings.FEEDBACK_RANKING_TRAINED),
            fallback_active=not bool(settings.FEEDBACK_RANKING_TRAINED),
            fallback_target="Model 1 (PersonalizedSchemeRecommender - TF-IDF + Structured Rules)",
            retention_days=cls.RETENTION_DAYS,
            pii_excluded=True,
            consent_required=True,
            offline_metrics_spec=cls.OFFLINE_METRICS,
            notes=(
                "Architecture prepared with PII-stripped interaction event validation and deduplication. "
                "Model weights are NOT trained on synthetic data; safe fallback to Model 1 remains active "
                "until sufficient verified production citizen interactions are collected."
            ),
        )

    @classmethod
    def sanitize_event(cls, event: InteractionEventSchema) -> Dict[str, Any]:
        if not event.consent_granted:
            raise ValueError("Explicit consent_granted=True is required before recording interaction features.")
        dedup_raw = f"{event.session_token_hash}:{event.scheme_code}:{event.event_type}"
        dedup_hash = hashlib.sha256(dedup_raw.encode("utf-8")).hexdigest()
        return {
            "scheme_code": event.scheme_code.upper(),
            "event_type": event.event_type,
            "session_hash": hashlib.sha256(event.session_token_hash.encode("utf-8")).hexdigest()[:32],
            "language": event.language,
            "rank_position": event.rank_position,
            "dedup_hash": dedup_hash,
            "pii_stripped": True,
        }

    @staticmethod
    def compute_offline_ndcg(relevances: List[float], k: int = 5) -> float:
        """Offline evaluation utility prepared for future LTR model validation."""
        import math

        rel_k = relevances[:k]
        dcg = sum(r / math.log2(idx + 2) for idx, r in enumerate(rel_k))
        ideal = sorted(relevances, reverse=True)[:k]
        idcg = sum(r / math.log2(idx + 2) for idx, r in enumerate(ideal))
        return round(dcg / idcg, 4) if idcg > 0 else 0.0

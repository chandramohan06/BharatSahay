"""
Reranking Service for BharatSahay AI Platform.
Combines hybrid retrieval scores with structured profile matches and semantic relevance.
"""
from typing import List, Tuple, Optional
from app.services.chunking.chunker import SchemeChunk
from app.schemas.query import ExtractedProfile


class EvidenceReranker:
    """
    Reranks retrieved candidate chunks.
    Ensures that top evidence is maximally relevant to the user's stated profile
    without discarding generally matching published schemes.
    """

    def __init__(
        self,
        profile_weight: float = 0.25,
        base_score_weight: float = 0.75,
    ):
        self.profile_weight = profile_weight
        self.base_score_weight = base_score_weight

    def rerank(
        self,
        scored_chunks: List[Tuple[SchemeChunk, float]],
        profile: Optional[ExtractedProfile] = None,
        top_k: int = 5
    ) -> List[Tuple[SchemeChunk, float]]:
        if not scored_chunks:
            return []

        reranked = []
        for chunk, base_score in scored_chunks:
            profile_score = self._compute_profile_match(chunk, profile) if profile else 0.0
            final_score = (base_score * self.base_score_weight) + (profile_score * self.profile_weight)
            reranked.append((chunk, round(final_score, 4)))

        # Sort descending by final score
        reranked.sort(key=lambda x: x[1], reverse=True)
        return reranked[:top_k]

    def _compute_profile_match(self, chunk: SchemeChunk, profile: ExtractedProfile) -> float:
        score = 0.0
        content_lower = (chunk.content + " " + chunk.scheme_name + " " + chunk.section).lower()
        category_lower = str(chunk.metadata.get("category") or "").lower()

        # Occupation match & Category alignment
        if profile.occupation and profile.occupation.value:
            occ = str(profile.occupation.value).lower()
            if occ in content_lower:
                score += 0.4
            elif occ == "farmer":
                if any(term in content_lower for term in ["kisan", "krishi", "agriculture", "land", "crop", "fasal"]):
                    score += 0.45
                if "agriculture" in category_lower:
                    score += 0.35
                # Negative penalty: do not rank commercial enterprise / business loans as primary for a farmer query
                if any(term in category_lower for term in ["entrepreneurship", "msme"]) or any(kw in chunk.scheme_name.lower() for kw in ["stand up", "mudra", "svanidhi"]):
                    score -= 0.45

        # Old Age Pension guard: do NOT prioritize old age pension unless age eligibility (>= 60) is specifically relevant or stated
        is_pension = "pension" in chunk.scheme_name.lower() or "old age" in chunk.scheme_name.lower() or "ignoaps" in chunk.scheme_code.lower()
        if is_pension:
            if profile.age and profile.age.value and profile.age.value >= 60:
                score += 0.35
            else:
                # If age is unknown or under 60, penalize old age pension so it is not recommended inappropriately
                score -= 0.30

        # Social Category alignment (SC / ST / OBC)
        if profile.social_category and profile.social_category.value:
            cat = str(profile.social_category.value).lower()
            if cat in content_lower or (cat == "sc" and "scheduled caste" in content_lower) or (cat == "st" and "scheduled tribe" in content_lower):
                score += 0.45
            if "scholarship" in content_lower or "education" in category_lower:
                score += 0.30

        # State match (National / Central or specific State)
        if profile.state and profile.state.value:
            st = str(profile.state.value).lower()
            if st in content_lower:
                score += 0.3
            elif any(term in content_lower for term in ["central", "all india", "national", "pan india"]):
                score += 0.2

        # Land holding match
        if profile.land_holding and profile.land_holding.value:
            land_val = getattr(profile.land_holding.value, "value", None)
            if land_val is not None:
                if any(term in content_lower for term in ["land", "acre", "hectare", "small and marginal", "smf"]):
                    score += 0.25

        # Income match
        if profile.annual_income and profile.annual_income.value:
            if any(term in content_lower for term in ["income", "annual", "bpl", "lakh"]):
                score += 0.1

        return max(-0.5, min(1.0, score))

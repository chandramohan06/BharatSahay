"""
Pydantic Request and Response Schemas for BharatSahay Phase 3 ML Endpoints:
- Model 1: Personalized Scheme Recommendation
- Model 2: Multilingual Semantic Search
- Model 3: Privacy-Conscious Feedback-Based Ranking Architecture (Untrained Preview)
"""
from typing import List, Optional, Literal
from pydantic import BaseModel, Field
from app.schemas.query import Citation


class RecommendationRequest(BaseModel):
    age: Optional[int] = Field(None, ge=0, le=120)
    state: Optional[str] = Field(None, max_length=100)
    district: Optional[str] = Field(None, max_length=100)
    annual_income: Optional[float] = Field(None, ge=0, alias="annualIncome")
    occupation: Optional[str] = Field(None, max_length=120)
    education: Optional[str] = Field(None, max_length=120)
    gender: Optional[str] = Field(None, max_length=40)
    social_category: Optional[str] = Field(None, max_length=40, alias="socialCategory")
    family_info: Optional[str] = Field(None, max_length=300, alias="familyInfo")
    farmer_status: Optional[bool] = Field(None, alias="farmerStatus")
    disability_status: Optional[bool] = Field(None, alias="disabilityStatus")
    bpl_status: Optional[bool] = Field(None, alias="bplStatus")
    needs: Optional[str] = Field(None, max_length=500)
    category_filter: Optional[str] = Field(None, max_length=100, alias="categoryFilter")
    consent_sensitive_fields: bool = Field(False, alias="consentSensitiveFields")
    min_score_threshold: float = Field(0.15, ge=0.0, le=1.0, alias="minScoreThreshold")
    limit: int = Field(10, ge=1, le=30)

    model_config = {"populate_by_name": True}


class MatchedSchemeRecommendation(BaseModel):
    scheme_id: str
    scheme_code: str
    scheme_name: str
    ministry: str
    category: str
    level: str
    state: Optional[str] = None
    relevance_score: float
    relevance_status: Literal[
        "Likely Relevant",
        "Requires More Information",
        "Eligibility Not Established",
    ]
    explanation: str
    matched_conditions: List[str] = []
    unmatched_conditions: List[str] = []
    missing_profile_fields: List[str] = []
    official_url: str
    citations: List[Citation] = []


class RecommendationResponse(BaseModel):
    model_version: str
    model_backend: str
    threshold_applied: float
    total_evaluated: int
    recommendations: List[MatchedSchemeRecommendation]
    disclaimer: str
    fallback_used: bool = False

    model_config = {"protected_namespaces": ()}


class SemanticSearchRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=500)
    state: Optional[str] = Field(None, max_length=100)
    category: Optional[str] = Field(None, max_length=100)
    min_similarity: float = Field(0.08, ge=0.0, le=1.0, alias="minSimilarity")
    limit: int = Field(12, ge=1, le=30)

    model_config = {"populate_by_name": True}


class SemanticSearchResultItem(BaseModel):
    scheme_id: str
    scheme_code: str
    scheme_name: str
    ministry: str
    category: str
    level: str
    state: Optional[str] = None
    summary: str
    similarity_score: float
    official_url: str
    matched_snippet: Optional[str] = None
    citations: List[Citation] = []


class SemanticSearchResponse(BaseModel):
    query: str
    detected_language: Literal["en", "hi", "hinglish"]
    expanded_query: Optional[str] = None
    model_name: str
    index_backend: str
    fallback_used: bool = False
    total_results: int
    results: List[SemanticSearchResultItem]
    latency_ms: float = 0.0

    model_config = {"protected_namespaces": ()}


class InteractionEventSchema(BaseModel):
    scheme_code: str = Field(..., min_length=3, max_length=64)
    event_type: Literal[
        "CLICK",
        "BOOKMARK",
        "SEARCH_IMPRESSION",
        "HELPFUL_VOTE",
        "NOT_HELPFUL_VOTE",
        "APPLICATION_INTENT",
    ]
    consent_granted: bool
    session_token_hash: str = Field(..., min_length=8, max_length=128)
    language: Literal["en", "hi", "hinglish"] = "en"
    rank_position: Optional[int] = Field(None, ge=1, le=100)


class FeedbackRankingStatusResponse(BaseModel):
    model_name: str
    model_version: str
    is_trained: bool
    fallback_active: bool
    fallback_target: str
    retention_days: int
    pii_excluded: bool
    consent_required: bool
    offline_metrics_spec: List[str]
    notes: str

    model_config = {"protected_namespaces": ()}

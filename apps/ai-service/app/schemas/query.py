from enum import Enum
from typing import Optional, List, Dict, Any, Generic, TypeVar
from pydantic import BaseModel, Field

T = TypeVar("T")


class AttributeProvenance(str, Enum):
    USER_STATED = "USER_STATED"
    SYSTEM_DERIVED = "SYSTEM_DERIVED"
    UNKNOWN = "UNKNOWN"


class ProvenanceAttribute(BaseModel, Generic[T]):
    value: Optional[T] = None
    provenance: AttributeProvenance = AttributeProvenance.UNKNOWN
    raw: Optional[str] = None


class LandHolding(BaseModel):
    value: float
    unit: str = "acre"


class ExtractedProfile(BaseModel):
    state: Optional[ProvenanceAttribute[str]] = None
    district: Optional[ProvenanceAttribute[str]] = None
    occupation: Optional[ProvenanceAttribute[str]] = None
    age: Optional[ProvenanceAttribute[int]] = None
    gender: Optional[ProvenanceAttribute[str]] = None
    annual_income: Optional[ProvenanceAttribute[float]] = None
    land_holding: Optional[ProvenanceAttribute[LandHolding]] = None
    social_category: Optional[ProvenanceAttribute[str]] = None
    employment_status: Optional[ProvenanceAttribute[str]] = None
    farmer_status: Optional[ProvenanceAttribute[bool]] = None
    disability_status: Optional[ProvenanceAttribute[bool]] = None


class QueryUnderstanding(BaseModel):
    intent: str = "SCHEME_DISCOVERY"
    language: str = "en"
    normalized_query: str
    profile: ExtractedProfile = Field(default_factory=ExtractedProfile)
    missing_information: List[str] = Field(default_factory=list)
    confidence: Dict[str, float] = Field(default_factory=dict)


class Citation(BaseModel):
    citation_id: str
    scheme_id: str
    scheme_name: str
    source_id: str
    source_url: str
    section: str
    page_number: Optional[int] = None
    evidence_text: str


class SchemeSearchResult(BaseModel):
    scheme_id: str
    scheme_code: str
    scheme_name: str
    short_name: Optional[str] = None
    ministry: str
    category: str
    level: str
    state: Optional[str] = None
    summary: str
    relevance_score: float
    matched_criteria: List[str] = Field(default_factory=list)
    official_url: str
    citations: List[Citation] = Field(default_factory=list)


class GroundingLevel(str, Enum):
    GROUNDED = "grounded"
    PARTIALLY_GROUNDED = "partially_grounded"
    INSUFFICIENT_EVIDENCE = "insufficient_evidence"


class GroundingInfo(BaseModel):
    grounded: bool
    level: GroundingLevel
    evidence_count: int
    confidence_notes: Optional[str] = None


class SearchRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=500)
    state: Optional[str] = None
    category: Optional[str] = None
    limit: int = Field(default=10, ge=1, le=50)


class SearchResponse(BaseModel):
    query: str
    query_understanding: QueryUnderstanding
    results: List[SchemeSearchResult]
    total_results: int


class AIQueryRequest(BaseModel):
    query: str = Field(..., min_length=3, max_length=1000)
    language: str = Field(default="auto")
    conversation_id: Optional[str] = None


class AIQueryResponse(BaseModel):
    answer: str
    query_understanding: QueryUnderstanding
    matched_schemes: List[SchemeSearchResult]
    citations: List[Citation]
    missing_information: List[str]
    grounding: GroundingInfo
    disclaimer: str


# Aliases for compatibility
AISearchRequest = SearchRequest
AISearchResponse = SearchResponse
GroundingStatus = GroundingLevel


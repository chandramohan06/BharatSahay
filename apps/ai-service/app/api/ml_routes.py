"""
FastAPI Router for BharatSahay Phase 3 ML Capabilities:
- POST /recommendations
- POST /semantic-search
- POST /semantic-search/rebuild
- GET  /ranking/status
"""
from fastapi import APIRouter, HTTPException
from app.schemas.ml import (
    FeedbackRankingStatusResponse,
    RecommendationRequest,
    RecommendationResponse,
    SemanticSearchRequest,
    SemanticSearchResponse,
)
from app.services.ml.recommender import PersonalizedSchemeRecommender
from app.services.ml.semantic_search import MultilingualSemanticSearchEngine
from app.services.ml.feedback_ranking import FeedbackRankingArchitecture
from app.services.ml.scheme_catalog import SchemeCatalogLoader

router = APIRouter(tags=["Phase 3 ML & Recommendations"])

_shared_loader = SchemeCatalogLoader()
_recommender = PersonalizedSchemeRecommender(catalog_loader=_shared_loader)
_semantic_search = MultilingualSemanticSearchEngine(catalog_loader=_shared_loader)


@router.post("/recommendations", response_model=RecommendationResponse)
async def get_personalized_recommendations(request: RecommendationRequest) -> RecommendationResponse:
    try:
        return _recommender.recommend(request)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Recommendation engine failure: {str(exc)}")


@router.post("/semantic-search", response_model=SemanticSearchResponse)
async def run_multilingual_semantic_search(request: SemanticSearchRequest) -> SemanticSearchResponse:
    try:
        return _semantic_search.search(request)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Semantic search failure: {str(exc)}")


@router.post("/semantic-search/rebuild")
async def rebuild_semantic_index():
    try:
        count = _semantic_search.build_index(force_rebuild=True)
        return {
            "status": "rebuilt",
            "indexed_schemes": count,
            "catalog_fingerprint": _shared_loader.catalog_fingerprint,
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Index rebuild failure: {str(exc)}")


@router.get("/ranking/status", response_model=FeedbackRankingStatusResponse)
async def get_feedback_ranking_status() -> FeedbackRankingStatusResponse:
    return FeedbackRankingArchitecture.get_status()

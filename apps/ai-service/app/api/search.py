"""
Search API endpoints for BharatSahay AI Service.
Provides fast, non-generative hybrid search results.
"""
from fastapi import APIRouter, HTTPException, Depends
from app.schemas.query import SearchRequest, SearchResponse
from app.services.rag.pipeline import RAGPipeline

router = APIRouter(prefix="/search", tags=["Search"])

_pipeline: RAGPipeline = None

def get_pipeline() -> RAGPipeline:
    global _pipeline
    if _pipeline is None:
        _pipeline = RAGPipeline()
    return _pipeline

@router.post("", response_model=SearchResponse)
async def hybrid_search(
    request: SearchRequest,
    pipeline: RAGPipeline = Depends(get_pipeline)
) -> SearchResponse:
    try:
        return pipeline.search(request)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Search execution failed: {str(e)}")

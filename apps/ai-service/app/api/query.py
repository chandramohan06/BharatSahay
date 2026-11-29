"""
Query API endpoints for BharatSahay AI Service.
Provides grounded generative RAG answers with citations and provenance.
"""
from fastapi import APIRouter, HTTPException, Depends
from app.schemas.query import AIQueryRequest, AIQueryResponse
from app.services.rag.pipeline import RAGPipeline
from app.api.search import get_pipeline

router = APIRouter(prefix="/query", tags=["Query"])

@router.post("", response_model=AIQueryResponse)
async def grounded_query(
    request: AIQueryRequest,
    pipeline: RAGPipeline = Depends(get_pipeline)
) -> AIQueryResponse:
    try:
        return pipeline.query(request)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"RAG query execution failed: {str(e)}")

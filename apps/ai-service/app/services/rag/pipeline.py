"""
Full RAG Pipeline Orchestrator for BharatSahay.
Connects Query Understanding -> Hybrid Retrieval -> Reranking -> Context Building -> LLM -> Grounding.
"""
from typing import Dict, Any, List
from app.schemas.query import (
    SearchRequest,
    SearchResponse,
    AIQueryRequest,
    AIQueryResponse,
    SchemeSearchResult,
    Citation,
    GroundingLevel,
    GroundingInfo
)
from app.services.query_understanding.extractor import ProfileExtractor
from app.services.retrieval.hybrid_retriever import hybrid_retriever, HybridRetriever
from app.services.reranking.reranker import EvidenceReranker
from app.services.rag.context_builder import RAGContextBuilder
from app.services.llm.prompts import GROUNDED_SYSTEM_PROMPT, build_rag_user_prompt
from app.services.llm.provider import get_llm_provider
from app.services.grounding.evaluator import GroundingEvaluator

OFFICIAL_DISCLAIMER = (
    "This guidance is generated strictly from verified government records indexed in BharatSahay. "
    "BharatSahay does not replace official government sanction. Final eligibility and benefit disbursement "
    "depend upon physical verification by the respective department or ministry."
)


class RAGPipeline:
    def __init__(self, retriever: HybridRetriever = None):
        self.extractor = ProfileExtractor()
        self.retriever = retriever or hybrid_retriever
        self.reranker = EvidenceReranker()
        self.context_builder = RAGContextBuilder()
        self.llm_provider = get_llm_provider()
        self.grounding_evaluator = GroundingEvaluator()

    def search(self, request: SearchRequest) -> SearchResponse:
        """
        Non-generative search endpoint.
        Returns ranked scheme results with citations even if LLM is unavailable.
        """
        # 1. Query Understanding
        understanding = self.extractor.extract(request.query)
        search_query = understanding.normalized_query or request.query

        # 2. Retrieval
        raw_chunks = self.retriever.retrieve(
            query=search_query,
            top_k=request.limit * 2,
            state_filter=request.state,
            category_filter=request.category
        )

        # 3. Reranking
        reranked_chunks = self.reranker.rerank(
            raw_chunks,
            understanding.profile,
            top_k=request.limit * 2
        )

        # 4. Group chunks by scheme to produce SchemeSearchResult items
        schemes_map: Dict[str, Dict[str, Any]] = {}
        for chunk, score in reranked_chunks:
            s_id = chunk.scheme_id
            st_val = chunk.metadata.get("state")
            state_str = ", ".join(str(s) for s in st_val) if isinstance(st_val, list) else (str(st_val) if st_val else None)
            if s_id not in schemes_map:
                schemes_map[s_id] = {
                    "scheme_id": chunk.scheme_id,
                    "scheme_code": chunk.scheme_code,
                    "scheme_name": chunk.scheme_name,
                    "ministry": str(chunk.metadata.get("ministry") or "Government of India"),
                    "category": str(chunk.metadata.get("category") or "General"),
                    "level": str(chunk.metadata.get("level") or "CENTRAL"),
                    "state": state_str,
                    "summary": chunk.content[:280] + ("..." if len(chunk.content) > 280 else ""),
                    "relevance_score": score,
                    "official_url": chunk.source_url,
                    "citations": []
                }
            # Append citation
            schemes_map[s_id]["citations"].append(
                Citation(
                    citation_id=f"cite-{chunk.chunk_id}",
                    scheme_id=chunk.scheme_id,
                    scheme_name=chunk.scheme_name,
                    source_id=chunk.source_id,
                    source_url=chunk.source_url,
                    section=chunk.section,
                    page_number=chunk.page_number,
                    evidence_text=chunk.content[:200]
                )
            )

        results: List[SchemeSearchResult] = []
        for s_id, data in schemes_map.items():
            results.append(
                SchemeSearchResult(
                    scheme_id=data["scheme_id"],
                    scheme_code=data["scheme_code"],
                    scheme_name=data["scheme_name"],
                    ministry=data["ministry"],
                    category=data["category"],
                    level=data["level"],
                    state=data["state"],
                    summary=data["summary"],
                    relevance_score=data["relevance_score"],
                    official_url=data["official_url"],
                    citations=data["citations"][:3]
                )
            )

        results.sort(key=lambda x: x.relevance_score, reverse=True)
        results = results[:request.limit]

        return SearchResponse(
            query=request.query,
            query_understanding=understanding,
            results=results,
            total_results=len(results)
        )

    def query(self, request: AIQueryRequest) -> AIQueryResponse:
        """
        Grounded generative RAG endpoint.
        """
        # 1. Query understanding & normalization
        understanding = self.extractor.extract(request.query)
        search_query = understanding.normalized_query or request.query

        # 2. Retrieve candidates
        raw_chunks = self.retriever.retrieve(search_query, top_k=8)

        # 3. Rerank based on profile
        reranked_chunks = self.reranker.rerank(
            raw_chunks,
            understanding.profile,
            top_k=5
        )

        # If no verified evidence was retrieved
        if not reranked_chunks:
            return AIQueryResponse(
                answer=(
                    "I could not find sufficient verified government information in the BharatSahay "
                    "knowledge base matching your query. No published official records substantiate "
                    "scheme eligibility for the parameters provided. Please check the official scheme directory "
                    "or verify directly with the respective government department."
                ),
                query_understanding=understanding,
                matched_schemes=[],
                citations=[],
                missing_information=understanding.missing_information,
                grounding=GroundingInfo(
                    grounded=False,
                    level=GroundingLevel.INSUFFICIENT_EVIDENCE,
                    evidence_count=0,
                    confidence_notes="Zero verified government scheme chunks matched the query."
                ),
                disclaimer=OFFICIAL_DISCLAIMER
            )

        # 4. Build RAG context with explicit citations
        context_text, initial_citations = self.context_builder.build_context(reranked_chunks)

        # 5. Build user profile summary string
        profile_parts = []
        p = understanding.profile
        if p.occupation and p.occupation.value:
            profile_parts.append(f"Occupation: {p.occupation.value}")
        if p.state and p.state.value:
            profile_parts.append(f"State: {p.state.value}")
        if p.land_holding and p.land_holding.value:
            profile_parts.append(f"Land: {p.land_holding.value.value} {p.land_holding.value.unit}")
        if p.annual_income and p.annual_income.value:
            profile_parts.append(f"Annual Income: ₹{p.annual_income.value}")
        if p.social_category and p.social_category.value:
            profile_parts.append(f"Category: {p.social_category.value}")
        profile_summary = ", ".join(profile_parts) if profile_parts else "None specified"

        # 6. LLM Generation with fallback
        user_prompt = build_rag_user_prompt(
            query=request.query,
            normalized_query=understanding.normalized_query,
            extracted_profile_summary=profile_summary,
            context_text=context_text
        )

        try:
            raw_answer = self.llm_provider.generate(
                system_prompt=GROUNDED_SYSTEM_PROMPT,
                user_prompt=user_prompt
            )
        except Exception:
            # Fallback gracefully to deterministic mock provider
            from app.services.llm.provider import MockLLMProvider
            fallback_provider = MockLLMProvider()
            raw_answer = fallback_provider.generate(
                system_prompt=GROUNDED_SYSTEM_PROMPT,
                user_prompt=user_prompt
            )

        # 7. Grounding and Citations evaluation
        grounding_info, validated_citations = self.grounding_evaluator.evaluate(
            answer=raw_answer,
            citations=initial_citations,
            evidence_count=len(reranked_chunks)
        )

        # 8. Matched schemes list
        seen_schemes = set()
        matched_schemes: List[SchemeSearchResult] = []
        for chunk, score in reranked_chunks:
            if chunk.scheme_id not in seen_schemes:
                seen_schemes.add(chunk.scheme_id)
                st_val = chunk.metadata.get("state")
                state_str = ", ".join(str(s) for s in st_val) if isinstance(st_val, list) else (str(st_val) if st_val else None)
                matched_schemes.append(
                    SchemeSearchResult(
                        scheme_id=chunk.scheme_id,
                        scheme_code=chunk.scheme_code,
                        scheme_name=chunk.scheme_name,
                        ministry=str(chunk.metadata.get("ministry") or "Government of India"),
                        category=str(chunk.metadata.get("category") or "General"),
                        level=str(chunk.metadata.get("level") or "CENTRAL"),
                        state=state_str,
                        summary=chunk.content[:280] + ("..." if len(chunk.content) > 280 else ""),
                        relevance_score=score,
                        official_url=chunk.source_url,
                        citations=[c for c in validated_citations if c.scheme_id == chunk.scheme_id]
                    )
                )

        return AIQueryResponse(
            answer=raw_answer,
            query_understanding=understanding,
            matched_schemes=matched_schemes,
            citations=validated_citations,
            missing_information=understanding.missing_information,
            grounding=grounding_info,
            disclaimer=OFFICIAL_DISCLAIMER
        )

"""
RAG Context Builder.
Constructs deterministic, structured, token-bounded context blocks with unambiguous citation anchors.
"""
from typing import List, Tuple
from app.services.chunking.chunker import SchemeChunk
from app.schemas.query import Citation


class RAGContextBuilder:
    """
    Builds structured RAG context from retrieved evidence chunks.
    Ensures clear citation indexing [cite-1], [cite-2] etc.
    """

    def __init__(self, max_context_chars: int = 4000):
        self.max_context_chars = max_context_chars

    def build_context(self, scored_chunks: List[Tuple[SchemeChunk, float]]) -> Tuple[str, List[Citation]]:
        """
        Builds the context string and the corresponding list of Citations.
        Returns:
            Tuple[context_string, list_of_citations]
        """
        if not scored_chunks:
            return "No verified government evidence retrieved.", []

        citations: List[Citation] = []
        context_parts: List[str] = []
        total_chars = 0

        for idx, (chunk, score) in enumerate(scored_chunks, start=1):
            citation_id = f"cite-{idx}"
            
            block = (
                f"[{citation_id}]\n"
                f"Scheme: {chunk.scheme_name} (Code: {chunk.scheme_code})\n"
                f"Section: {chunk.section}\n"
                f"Official Source URL: {chunk.source_url}\n"
                f"Verified Text: {chunk.content}\n"
            )

            # Check character budget
            if total_chars + len(block) > self.max_context_chars and idx > 1:
                break

            context_parts.append(block)
            total_chars += len(block)

            # Create structured Citation model
            citation = Citation(
                citation_id=citation_id,
                scheme_id=chunk.scheme_id,
                scheme_name=chunk.scheme_name,
                source_id=chunk.source_id,
                source_url=chunk.source_url,
                section=chunk.section,
                page_number=chunk.page_number,
                evidence_text=chunk.content[:250] + ("..." if len(chunk.content) > 250 else "")
            )
            citations.append(citation)

        full_context = "\n---\n".join(context_parts)
        return full_context, citations

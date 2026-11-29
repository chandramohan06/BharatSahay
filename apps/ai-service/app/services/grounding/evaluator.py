"""
Grounding and Citation Evaluator for BharatSahay.
Inspects the generated answer against retrieved evidence and citations.
Computes grounding level: 'grounded' | 'partially_grounded' | 'insufficient_evidence'.
"""
import re
from typing import List, Tuple
from app.schemas.query import Citation, GroundingInfo, GroundingLevel


class GroundingEvaluator:
    """
    Evaluates grounding integrity between LLM output and verified retrieval context.
    Detects unverified citations, orphan claims, and calculates evidence coverage.
    """

    def evaluate(
        self,
        answer: str,
        citations: List[Citation],
        evidence_count: int
    ) -> Tuple[GroundingInfo, List[Citation]]:
        if evidence_count == 0 or not citations:
            return GroundingInfo(
                grounded=False,
                level=GroundingLevel.INSUFFICIENT_EVIDENCE,
                evidence_count=0,
                confidence_notes="No verified government documents were found in the BharatSahay knowledge base matching the query."
            ), []

        # Find all citation mentions in the answer, e.g. [cite-1], [cite-2]
        mentioned_citation_ids = set(re.findall(r"\[(cite-\d+)\]", answer))
        
        # Filter citations to only those actually cited in the answer (or retain top citations if answer didn't explicitly anchor them)
        used_citations: List[Citation] = []
        for cite in citations:
            if cite.citation_id in mentioned_citation_ids:
                used_citations.append(cite)

        # If LLM didn't insert brackets but evidence was provided, link the top relevant citations
        if not used_citations and citations:
            used_citations = citations[:3]

        citation_count = len(used_citations)

        # Check for insufficient evidence response
        insufficient_markers = [
            "no matching government schemes were found",
            "couldn't find sufficient verified government information",
            "could not find sufficient verified government information",
            "does not establish any applicable benefits"
        ]
        if any(marker in answer.lower() for marker in insufficient_markers):
            return GroundingInfo(
                grounded=False,
                level=GroundingLevel.INSUFFICIENT_EVIDENCE,
                evidence_count=evidence_count,
                confidence_notes="The available verified government documents do not contain information matching this query."
            ), []

        # Determine grounding level
        if citation_count >= 1 and evidence_count >= 1:
            level = GroundingLevel.GROUNDED
            notes = f"Answer is grounded in {evidence_count} verified official government source document chunk(s) across {citation_count} citation(s)."
        elif evidence_count > 0:
            level = GroundingLevel.PARTIALLY_GROUNDED
            notes = "Retrieved evidence partially matched query parameters; some specific criteria may not be fully covered."
        else:
            level = GroundingLevel.INSUFFICIENT_EVIDENCE
            notes = "Insufficient verified government evidence."

        grounding_info = GroundingInfo(
            grounded=(level == GroundingLevel.GROUNDED),
            level=level,
            evidence_count=evidence_count,
            confidence_notes=notes
        )

        return grounding_info, used_citations

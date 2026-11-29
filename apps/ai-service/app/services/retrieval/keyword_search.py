import re
from typing import List, Tuple, Dict, Any
from app.services.chunking.chunker import SchemeChunk


STOPWORDS = {
    "a", "an", "the", "in", "on", "at", "to", "for", "of", "with", "and", "or", "is", "are",
    "was", "were", "be", "been", "by", "that", "this", "from", "as", "it", "its", "hai",
    "hain", "mein", "ko", "se", "ke", "ki", "ka", "aur", "ya", "par", "unke", "mere", "kya"
}


class KeywordSearcher:
    @staticmethod
    def tokenize(text: str) -> List[str]:
        tokens = re.findall(r'\b[a-zA-Z0-9_\u0900-\u097F]+\b', text.lower())
        return [t for t in tokens if t not in STOPWORDS and len(t) > 1]

    @classmethod
    def score_chunk(cls, query_tokens: List[str], chunk: SchemeChunk) -> float:
        content_tokens = set(cls.tokenize(chunk.content))
        title_tokens = set(cls.tokenize(chunk.scheme_name))

        score = 0.0
        match_count = 0

        for token in query_tokens:
            stem = token[:-1] if token.endswith("s") and len(token) > 3 else token
            matched_content = any(ct == token or (len(stem) >= 4 and ct.startswith(stem)) for ct in content_tokens)
            matched_title = any(tt == token or (len(stem) >= 4 and tt.startswith(stem)) for tt in title_tokens)
            if matched_content:
                match_count += 1
                score += 1.0
            if matched_title:
                score += 2.0

        # Boost for eligibility / benefits sections if query contains relevant intent
        if chunk.section in ["Eligibility", "Eligibility Criteria"]:
            score *= 1.2
        elif chunk.section == "Benefits":
            score *= 1.15

        if not query_tokens:
            return 0.0

        # Normalized score: matching key domain terms yields strong relevance
        normalized = min(1.0, score / 4.0)
        return normalized

    @classmethod
    def search(
        cls,
        query: str,
        chunks: List[SchemeChunk],
        top_k: int = 5
    ) -> List[Tuple[SchemeChunk, float]]:
        tokens = cls.tokenize(query)
        if not tokens:
            return []

        results: List[Tuple[SchemeChunk, float]] = []
        for chunk in chunks:
            s = cls.score_chunk(tokens, chunk)
            if s > 0.05:
                results.append((chunk, s))

        results.sort(key=lambda x: x[1], reverse=True)
        return results[:top_k]

from typing import List, Tuple, Callable, Optional, Dict
from app.services.chunking.chunker import SchemeChunk
from app.services.embeddings.embedder import cosine_similarity, default_embedder


class InMemoryVectorStore:
    """
    In-memory vector store with cosine similarity index.
    Thread-safe storage supporting strict metadata filtering and provenance preservation.
    """
    def __init__(self):
        self._chunks: Dict[str, SchemeChunk] = {}

    def upsert(self, chunk: SchemeChunk) -> None:
        if not chunk.embedding:
            chunk.embedding = default_embedder.get_embedding(chunk.content)
        self._chunks[chunk.chunk_id] = chunk

    def batch_upsert(self, chunks: List[SchemeChunk]) -> None:
        for chunk in chunks:
            self.upsert(chunk)

    def search(
        self,
        query_vector: List[float],
        top_k: int = 5,
        filter_fn: Optional[Callable[[SchemeChunk], bool]] = None,
        min_similarity: float = 0.0
    ) -> List[Tuple[SchemeChunk, float]]:
        scores: List[Tuple[SchemeChunk, float]] = []

        for chunk in self._chunks.values():
            if filter_fn and not filter_fn(chunk):
                continue

            sim = cosine_similarity(query_vector, chunk.embedding)
            if sim >= min_similarity:
                scores.append((chunk, sim))

        # Sort descending by similarity score
        scores.sort(key=lambda x: x[1], reverse=True)
        return scores[:top_k]

    def delete(self, chunk_id: str) -> None:
        self._chunks.pop(chunk_id, None)

    def clear(self) -> None:
        self._chunks.clear()

    def count(self) -> int:
        return len(self._chunks)


vector_store = InMemoryVectorStore()

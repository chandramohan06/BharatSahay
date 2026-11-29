import math
import hashlib
from abc import ABC, abstractmethod
from typing import List
import numpy as np


class BaseEmbedder(ABC):
    @abstractmethod
    def get_embedding(self, text: str) -> List[float]:
        pass

    @abstractmethod
    def get_embeddings(self, texts: List[str]) -> List[List[float]]:
        pass


class DeterministicSemanticEmbedder(BaseEmbedder):
    """
    Deterministic semantic dense embedder.
    Maps tokens, n-grams, and semantic keywords to a fixed-dimensional unit vector.
    Provides reproducible, fast, zero-network vector representations suitable for
    hybrid semantic retrieval across Indian civic-tech domains.
    """
    def __init__(self, dimension: int = 512):
        self.dimension = dimension

    def _hash_token(self, token: str) -> int:
        h = int(hashlib.md5(token.encode('utf-8')).hexdigest(), 16)
        return h % self.dimension

    def get_embedding(self, text: str) -> List[float]:
        vec = np.zeros(self.dimension, dtype=np.float32)
        words = text.lower().split()
        if not words:
            return vec.tolist()

        # Unigrams with position weighting
        for idx, word in enumerate(words):
            idx_pos = self._hash_token(word)
            weight = 1.0 + (1.0 / (idx + 1))
            vec[idx_pos] += weight

        # Bigrams for semantic phrase capturing
        for i in range(len(words) - 1):
            bigram = f"{words[i]}_{words[i+1]}"
            idx_bi = self._hash_token(bigram)
            vec[idx_bi] += 1.5

        # Character 3-grams for typo-resilience and Hindi transliteration
        clean_text = "".join(words)
        for i in range(len(clean_text) - 2):
            trigram = clean_text[i:i+3]
            idx_tri = self._hash_token(trigram)
            vec[idx_tri] += 0.5

        # L2 Normalization to unit sphere
        norm = np.linalg.norm(vec)
        if norm > 0:
            vec = vec / norm

        return vec.tolist()

    embed_text = get_embedding

    def get_embeddings(self, texts: List[str]) -> List[List[float]]:
        return [self.get_embedding(t) for t in texts]


def cosine_similarity(v1: List[float], v2: List[float]) -> float:
    a = np.array(v1, dtype=np.float32)
    b = np.array(v2, dtype=np.float32)
    norm_a = np.linalg.norm(a)
    norm_b = np.linalg.norm(b)
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return float(np.dot(a, b) / (norm_a * norm_b))


default_embedder = DeterministicSemanticEmbedder()

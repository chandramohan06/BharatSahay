"""
MODEL 2 — MULTILINGUAL SEMANTIC SEARCH ENGINE (Hindi, English, Hinglish)
Supports configurable HuggingFace SentenceTransformer + optional FAISS IndexFlatIP
with lightweight zero-download Cross-Lingual Civic-Tech Dense Embedder + NumPy fallback
engineered specifically for CPU & Render 512MB Free-Tier compatibility.
"""
import time
from typing import Dict, List, Optional
import numpy as np
from app.core.config import settings
from app.schemas.ml import (
    SemanticSearchRequest,
    SemanticSearchResponse,
    SemanticSearchResultItem,
)
from app.schemas.query import Citation
from app.services.embeddings.embedder import DeterministicSemanticEmbedder
from app.services.ml.scheme_catalog import (
    SchemeCatalogItem,
    SchemeCatalogLoader,
    detect_query_language,
    expand_multilingual_text,
)

try:
    import faiss  # type: ignore

    FAISS_AVAILABLE = True
except ImportError:
    FAISS_AVAILABLE = False


class MultilingualSemanticSearchEngine:
    def __init__(self, catalog_loader: Optional[SchemeCatalogLoader] = None):
        self.catalog_loader = catalog_loader or SchemeCatalogLoader()
        self.embedder = DeterministicSemanticEmbedder(dimension=512)
        self._transformer = None
        self._model_name = "bharatsahay-multilingual-hinglish-dense-v1"
        self._index_backend = "numpy-l2-cosine"
        self._fallback_used = False

        self._schemes: List[SchemeCatalogItem] = []
        self._embeddings_matrix: Optional[np.ndarray] = None
        self._faiss_index = None
        self._embedding_cache: Dict[str, np.ndarray] = {}
        self._indexed_fingerprint: str = ""

        # Optionally load SentenceTransformer ONLY when explicitly enabled and installed
        if settings.ENABLE_TRANSFORMER_EMBEDDINGS:
            try:
                from sentence_transformers import SentenceTransformer  # type: ignore

                self._transformer = SentenceTransformer("paraphrase-multilingual-MiniLM-L12-v2", device="cpu")
                self._model_name = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
            except Exception:
                self._transformer = None
                self._fallback_used = True

    def _encode_batch(self, texts: List[str]) -> np.ndarray:
        if self._transformer is not None:
            vecs = self._transformer.encode(texts, normalize_embeddings=True, batch_size=32, show_progress_bar=False)
            return np.asarray(vecs, dtype=np.float32)
        dense = [self.embedder.get_embedding(t) for t in texts]
        return np.asarray(dense, dtype=np.float32)

    def build_index(self, force_rebuild: bool = False) -> int:
        schemes = self.catalog_loader.load_schemes(force_refresh=force_rebuild)
        fp = self.catalog_loader.catalog_fingerprint
        if not force_rebuild and self._schemes and fp == self._indexed_fingerprint:
            return len(self._schemes)

        self._schemes = schemes
        self._indexed_fingerprint = fp
        if not schemes:
            self._embeddings_matrix = None
            self._faiss_index = None
            return 0

        # Incremental cache reuse: only embed schemes whose content_hash changed or isn't cached
        missing_indices: List[int] = []
        missing_texts: List[str] = []
        vectors: List[Optional[np.ndarray]] = [None] * len(schemes)

        for idx, sch in enumerate(schemes):
            cached = self._embedding_cache.get(sch.content_hash)
            if cached is not None:
                vectors[idx] = cached
            else:
                missing_indices.append(idx)
                missing_texts.append(sch.corpus_text)

        if missing_texts:
            encoded = self._encode_batch(missing_texts)
            for pos, orig_idx in enumerate(missing_indices):
                vec = encoded[pos]
                vectors[orig_idx] = vec
                if len(self._embedding_cache) < settings.EMBEDDING_CACHE_MAX_SIZE:
                    self._embedding_cache[schemes[orig_idx].content_hash] = vec

        matrix = np.vstack([v for v in vectors if v is not None]).astype(np.float32)
        norms = np.linalg.norm(matrix, axis=1, keepdims=True)
        norms = np.where(norms == 0, 1.0, norms)
        matrix = matrix / norms
        self._embeddings_matrix = matrix

        if FAISS_AVAILABLE:
            try:
                index = faiss.IndexFlatIP(matrix.shape[1])
                index.add(matrix)
                self._faiss_index = index
                self._index_backend = "faiss-indexflatip"
            except Exception:
                self._faiss_index = None
                self._index_backend = "numpy-l2-cosine-fallback"
                self._fallback_used = True
        else:
            self._faiss_index = None
            self._index_backend = "numpy-l2-cosine"

        return len(self._schemes)

    def search(self, request: SemanticSearchRequest) -> SemanticSearchResponse:
        start = time.perf_counter()
        self.build_index(force_rebuild=False)

        detected_lang = detect_query_language(request.query)
        expanded = expand_multilingual_text(request.query)

        if not self._schemes or self._embeddings_matrix is None:
            return SemanticSearchResponse(
                query=request.query,
                detected_language=detected_lang,
                expanded_query=expanded,
                model_name=self._model_name,
                index_backend=self._index_backend,
                fallback_used=True,
                total_results=0,
                results=[],
                latency_ms=round((time.perf_counter() - start) * 1000, 2),
            )

        q_vec = self._encode_batch([expanded])[0]
        q_norm = np.linalg.norm(q_vec)
        if q_norm > 0:
            q_vec = q_vec / q_norm

        n = len(self._schemes)
        if self._faiss_index is not None:
            scores_arr, indices_arr = self._faiss_index.search(np.asarray([q_vec], dtype=np.float32), n)
            candidate_pairs = list(zip(indices_arr[0].tolist(), scores_arr[0].tolist()))
        else:
            sims = np.dot(self._embeddings_matrix, q_vec)
            order = np.argsort(-sims)
            candidate_pairs = [(int(i), float(sims[i])) for i in order]

        q_tokens = set(expanded.lower().split())
        seen_codes = set()
        items: List[SemanticSearchResultItem] = []

        for idx, dense_sim in candidate_pairs:
            if idx < 0 or idx >= n:
                continue
            sch = self._schemes[idx]
            if sch.scheme_code in seen_codes:
                continue

            if request.state:
                st_req = request.state.strip().lower()
                if sch.level == "STATE":
                    if not sch.state or st_req not in sch.state.lower():
                        continue
            if request.category:
                cat_req = request.category.strip().lower()
                if cat_req not in sch.category.lower() and cat_req not in sch.sub_category.lower():
                    continue

            # Hybrid lexical-semantic boost so exact acronym/Hindi keywords rank crisply
            doc_tokens = set(sch.corpus_text.lower().split())
            lex_overlap = len(q_tokens & doc_tokens) / max(len(q_tokens), 1)
            combined_sim = round(float(0.65 * max(dense_sim, 0.0) + 0.35 * min(lex_overlap * 1.8, 1.0)), 4)

            if combined_sim < request.min_similarity:
                continue

            seen_codes.add(sch.scheme_code)
            summary = sch.description[:260] + ("..." if len(sch.description) > 260 else "")
            items.append(
                SemanticSearchResultItem(
                    scheme_id=sch.scheme_id,
                    scheme_code=sch.scheme_code,
                    scheme_name=sch.name,
                    ministry=sch.ministry,
                    category=sch.category,
                    level=sch.level,
                    state=sch.state,
                    summary=summary,
                    similarity_score=combined_sim,
                    official_url=sch.official_url,
                    matched_snippet=sch.benefit_summary[:180],
                    citations=[
                        Citation(
                            citation_id=f"sem-{sch.scheme_code}",
                            scheme_id=sch.scheme_id,
                            scheme_name=sch.name,
                            source_id=sch.source_id or "official",
                            source_url=sch.official_url,
                            section="Verified Overview",
                            evidence_text=summary[:200],
                        )
                    ],
                )
            )
            if len(items) >= request.limit:
                break

        items.sort(key=lambda r: r.similarity_score, reverse=True)
        elapsed_ms = round((time.perf_counter() - start) * 1000, 2)

        return SemanticSearchResponse(
            query=request.query,
            detected_language=detected_lang,
            expanded_query=expanded,
            model_name=self._model_name,
            index_backend=self._index_backend,
            fallback_used=self._fallback_used,
            total_results=len(items),
            results=items,
            latency_ms=elapsed_ms,
        )

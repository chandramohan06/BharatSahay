from typing import List, Tuple, Dict, Any, Optional
from pymongo import MongoClient
from app.core.config import settings
from app.services.chunking.chunker import SchemeChunk, DeterministicChunker
from app.services.embeddings.embedder import default_embedder
from app.services.retrieval.vector_store import vector_store
from app.services.retrieval.keyword_search import KeywordSearcher


class HybridRetriever:
    def __init__(self, mongo_uri: str = settings.MONGODB_URI, db_override: Any = None):
        self.mongo_uri = mongo_uri
        self.db_override = db_override
        self._indexed = False
        self._all_chunks: List[SchemeChunk] = []

    def get_mongo_client(self) -> Optional[MongoClient]:
        if self.db_override is not None:
            return None
        try:
            client = MongoClient(self.mongo_uri, serverSelectionTimeoutMS=2000)
            # Ping to confirm
            client.admin.command('ping')
            return client
        except Exception:
            return None

    def sync_knowledge_base(self) -> int:
        """
        Indexes verified schemes and approved versions into the Vector Store.
        Enforces strict defense-in-depth filter:
        - Scheme: PUBLISHED
        - Version: APPROVED
        - Source: VERIFIED_OFFICIAL
        """
        client = None
        if self.db_override is not None:
            db = self.db_override
        else:
            client = self.get_mongo_client()
            if not client:
                return 0
            db = client.get_default_database()
            if db is None or db.name == "admin":
                db = client["bharatsahay"]

        try:
            schemes_col = db["schemes"]
            versions_col = db["scheme_versions"]
            sources_col = db["sources"]

            # 1. Fetch VERIFIED_OFFICIAL sources
            verified_sources = list(sources_col.find({"status": "VERIFIED_OFFICIAL"}))
            source_map = {s.get("sourceId"): s for s in verified_sources}

            # 2. Fetch PUBLISHED schemes
            published_schemes = list(schemes_col.find({"status": "PUBLISHED"}))

            chunks_to_index: List[SchemeChunk] = []

            for scheme in published_schemes:
                version_id = scheme.get("currentVersionId")
                if not version_id:
                    continue

                version = versions_col.find_one({"_id": version_id, "status": "APPROVED"})
                if not version:
                    continue

                # Ensure at least one verified source exists
                official_sources = version.get("officialSources", [])
                primary_source = None
                for src_ref in official_sources:
                    src_id = src_ref.get("sourceId")
                    if src_id in source_map:
                        primary_source = source_map[src_id]
                        break

                if not primary_source:
                    # Defense in depth: skip if no VERIFIED_OFFICIAL source
                    continue

                scheme_chunks = DeterministicChunker.chunk_scheme(scheme, version, primary_source)
                chunks_to_index.extend(scheme_chunks)

            vector_store.clear()
            vector_store.batch_upsert(chunks_to_index)
            self._all_chunks = chunks_to_index
            self._indexed = True
            return len(chunks_to_index)
        finally:
            if client:
                client.close()

    def ensure_indexed(self) -> None:
        if not self._indexed or vector_store.count() == 0:
            self.sync_knowledge_base()

    def retrieve(
        self,
        query: str,
        top_k: int = 5,
        state_filter: Optional[str] = None,
        category_filter: Optional[str] = None,
    ) -> List[Tuple[SchemeChunk, float]]:
        self.ensure_indexed()

        query_vec = default_embedder.get_embedding(query)

        # Apply metadata filters if provided
        def filter_chunk(chunk: SchemeChunk) -> bool:
            if category_filter and category_filter.lower() not in chunk.metadata.get("category", "").lower():
                return False
            if state_filter and chunk.metadata.get("level") == "STATE":
                applicable_states = chunk.metadata.get("state")
                if applicable_states and state_filter.lower() not in str(applicable_states).lower():
                    return False
            return True

        # 1. Semantic Vector Search
        vector_results = vector_store.search(
            query_vector=query_vec,
            top_k=top_k * 2,
            filter_fn=filter_chunk,
            min_similarity=settings.SIMILARITY_THRESHOLD,
        )

        # 2. Keyword Search
        keyword_results = KeywordSearcher.search(
            query=query,
            chunks=[c for c in self._all_chunks if filter_chunk(c)],
            top_k=top_k * 2,
        )

        # 3. Hybrid Fusion
        combined_scores: Dict[str, Tuple[SchemeChunk, float]] = {}

        # Add vector results (weight: 0.6)
        keyword_chunk_ids = {c.chunk_id for c, _ in keyword_results}
        for chunk, score in vector_results:
            # If no keyword overlap exists, require higher semantic confidence to prevent spurious hash matches
            if chunk.chunk_id not in keyword_chunk_ids and score < 0.38:
                continue
            combined_scores[chunk.chunk_id] = (chunk, score * 0.6)

        # Add keyword results (weight: 0.4)
        for chunk, score in keyword_results:
            if chunk.chunk_id in combined_scores:
                cur_chunk, cur_score = combined_scores[chunk.chunk_id]
                combined_scores[chunk.chunk_id] = (cur_chunk, cur_score + (score * 0.4))
            else:
                combined_scores[chunk.chunk_id] = (chunk, score * 0.4)

        ranked = [item for item in combined_scores.values() if item[1] >= 0.20]
        ranked.sort(key=lambda x: x[1], reverse=True)

        return ranked[:top_k]


hybrid_retriever = HybridRetriever()

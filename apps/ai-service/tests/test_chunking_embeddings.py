import pytest
from app.services.chunking.chunker import DeterministicChunker
from app.services.embeddings.embedder import DeterministicSemanticEmbedder, cosine_similarity

def test_deterministic_chunker_provenance():
    chunker = DeterministicChunker()
    scheme_dict = {
        "_id": "scheme_123",
        "name": "PM Kisan Samman Nidhi",
        "description": "Financial support scheme for small and marginal landholding farmer families across India.",
        "category": "AGRICULTURE",
        "currentVersion": "v1_0",
        "sourceId": "src_agri_gov"
    }
    version_dict = {
        "_id": "v1_0",
        "sourceUrl": "https://pmkisan.gov.in",
        "eligibility": "All landholding farmer families having cultivable land up to 2 hectares.",
        "benefits": "Rs. 6,000 per year transferred in three equal installments directly to bank accounts.",
        "documentsRequired": ["Aadhaar Card", "Land Ownership Record", "Bank Account Passbook"],
        "applicationProcess": "Online registration on PM-KISAN portal or CSC center.",
        "exclusions": "Institutional land holders and high-income taxpayers."
    }

    source_dict = {
        "sourceId": "src_agri_gov",
        "officialUrl": "https://pmkisan.gov.in"
    }

    chunks = chunker.chunk_scheme(scheme_dict, version_dict, source_dict)
    assert len(chunks) >= 4

    # Verify provenance preserved on every chunk
    for chunk in chunks:
        assert chunk.scheme_id == "scheme_123"
        assert chunk.scheme_version_id == "v1_0"
        assert chunk.source_id == "src_agri_gov"
        assert chunk.source_url == "https://pmkisan.gov.in"
        assert chunk.content_hash is not None
        assert len(chunk.content_hash) == 64  # SHA-256

    # Verify sections exist
    sections = [c.section for c in chunks]
    assert "Overview" in sections
    assert "Eligibility" in sections
    assert "Benefits" in sections
    assert "Documents Required" in sections

def test_embeddings_similarity():
    embedder = DeterministicSemanticEmbedder()
    v1 = embedder.embed_text("farmer agriculture land crop kisan fasal")
    v2 = embedder.embed_text("kisan krishi zameen khet farmer")
    v3 = embedder.embed_text("hospital surgery medical health healthcare ayushman")

    assert len(v1) == 512
    sim_related = cosine_similarity(v1, v2)
    sim_unrelated = cosine_similarity(v1, v3)

    assert sim_related > sim_unrelated
    assert sim_related > 0.20

import pytest
from app.services.retrieval.hybrid_retriever import HybridRetriever

class MockCollection:
    def __init__(self, data):
        self.data = data

    def find(self, query=None):
        results = []
        for item in self.data:
            match = True
            if query:
                for k, v in query.items():
                    if item.get(k) != v:
                        match = False
                        break
            if match:
                results.append(item)
        return results

    def find_one(self, query=None):
        res = self.find(query)
        return res[0] if res else None


class MockDB:
    def __init__(self, schemes, versions, sources):
        self.schemes = MockCollection(schemes)
        self.scheme_versions = MockCollection(versions)
        self.sources = MockCollection(sources)

    def __getitem__(self, name):
        if name == "schemes":
            return self.schemes
        elif name == "scheme_versions":
            return self.scheme_versions
        elif name == "sources":
            return self.sources
        raise KeyError(name)


def test_retriever_defense_in_depth_filters():
    # Only 1 scheme is fully PUBLISHED + APPROVED + VERIFIED_OFFICIAL
    schemes = [
        {
            "_id": "s1",
            "schemeCode": "PMKISAN",
            "name": "PM Kisan",
            "status": "PUBLISHED",
            "currentVersionId": "v1",
        },
        {
            "_id": "s2",
            "schemeCode": "DRAFT_01",
            "name": "Draft Scheme",
            "status": "DRAFT",
            "currentVersionId": "v2",
        },
        {
            "_id": "s3",
            "schemeCode": "ARCH_01",
            "name": "Archived Scheme",
            "status": "ARCHIVED",
            "currentVersionId": "v3",
        }
    ]

    versions = [
        {
            "_id": "v1",
            "schemeId": "s1",
            "status": "APPROVED",
            "officialSources": [{"sourceId": "src1"}],
            "eligibility": {"occupation": ["farmer"], "specialConditions": ["Small and marginal farmers"]},
        },
        {
            "_id": "v2",
            "schemeId": "s2",
            "status": "APPROVED",
            "officialSources": [{"sourceId": "src1"}],
            "eligibility": {"occupation": ["farmer"]},
        },
        {
            "_id": "v3",
            "schemeId": "s3",
            "status": "APPROVED",
            "officialSources": [{"sourceId": "src1"}],
            "eligibility": {"occupation": ["farmer"]},
        }
    ]

    sources = [
        {
            "_id": "src1",
            "sourceId": "src1",
            "status": "VERIFIED_OFFICIAL",
            "officialUrl": "https://pmkisan.gov.in"
        }
    ]

    mock_db = MockDB(schemes, versions, sources)
    retriever = HybridRetriever(db_override=mock_db)

    # Search for farmers
    results = retriever.retrieve("farmer small marginal", top_k=5)

    assert len(results) > 0
    # Must ONLY retrieve s1
    for chunk, score in results:
        assert chunk.scheme_id == "s1"
        assert chunk.scheme_name == "PM Kisan"
        assert chunk.scheme_id != "s2"
        assert chunk.scheme_id != "s3"


def test_retriever_blocks_unverified_sources():
    schemes = [
        {
            "_id": "s1",
            "schemeCode": "UNVER_01",
            "name": "Unverified Scheme",
            "status": "PUBLISHED",
            "currentVersionId": "v1",
        }
    ]
    versions = [
        {
            "_id": "v1",
            "schemeId": "s1",
            "status": "APPROVED",
            "officialSources": [{"sourceId": "src_fake"}],
            "eligibility": {"occupation": ["anyone"]},
        }
    ]
    sources = [
        {
            "_id": "src_fake",
            "sourceId": "src_fake",
            "status": "PENDING_VERIFICATION",  # Not VERIFIED_OFFICIAL
            "officialUrl": "https://fake-scheme.com"
        }
    ]

    mock_db = MockDB(schemes, versions, sources)
    retriever = HybridRetriever(db_override=mock_db)
    results = retriever.retrieve("anyone", top_k=5)

    # Must be 0 results because source is not verified official
    assert len(results) == 0

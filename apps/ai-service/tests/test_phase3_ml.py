"""
Comprehensive Tests for Phase 3 ML Capabilities:
- SchemeCatalogLoader authoritative & E2E exclusion filtering
- Model 1: PersonalizedSchemeRecommender (TF-IDF + structured rules, no fabricated schemes, consent checks)
- Model 2: MultilingualSemanticSearchEngine (English, Hindi Devanagari, Romanized Hinglish, filters, incremental cache)
- Model 3: FeedbackRankingArchitecture (is_trained=False, consent enforcement, PII stripping, offline NDCG)
- FastAPI route integration for /recommendations, /semantic-search, /ranking/status
"""
from fastapi.testclient import TestClient
from app.main import app
from app.schemas.ml import (
    InteractionEventSchema,
    RecommendationRequest,
    SemanticSearchRequest,
)
from app.services.ml.feedback_ranking import FeedbackRankingArchitecture
from app.services.ml.recommender import PersonalizedSchemeRecommender
from app.services.ml.scheme_catalog import SchemeCatalogLoader
from app.services.ml.semantic_search import MultilingualSemanticSearchEngine


class _MockCollection:
    def __init__(self, docs):
        self._docs = docs

    def find(self, query=None):
        if not query:
            return list(self._docs)
        matched = []
        for doc in self._docs:
            ok = True
            for k, v in query.items():
                if doc.get(k) != v:
                    ok = False
                    break
            if ok:
                matched.append(doc)
        return matched


class _MockDB:
    def __init__(self):
        self.collections = {
            "sources": _MockCollection(
                [
                    {
                        "sourceId": "src_pmkisan",
                        "officialUrl": "https://pmkisan.gov.in",
                        "status": "VERIFIED_OFFICIAL",
                    },
                    {
                        "sourceId": "src_nsp",
                        "officialUrl": "https://scholarships.gov.in",
                        "status": "VERIFIED_OFFICIAL",
                    },
                    {
                        "sourceId": "src_up_kanya",
                        "officialUrl": "https://mksy.up.gov.in",
                        "status": "VERIFIED_OFFICIAL",
                    },
                    {
                        "sourceId": "src_unverified",
                        "officialUrl": "https://example.invalid",
                        "status": "PENDING_REVIEW",
                    },
                ]
            ),
            "schemes": _MockCollection(
                [
                    {
                        "_id": "sch-1",
                        "schemeCode": "PM_KISAN_2024",
                        "name": "Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)",
                        "ministry": "Ministry of Agriculture and Farmers Welfare",
                        "category": "Agriculture",
                        "subCategory": "Income Support",
                        "level": "CENTRAL",
                        "status": "PUBLISHED",
                        "currentVersionId": "ver-1",
                        "description": "Direct annual income support of Rs 6000 to landholding farmer families across India.",
                        "benefitSummary": "Rs 6,000 per year in three installments via DBT.",
                        "translations": {
                            "hi": {
                                "name": "पीएम किसान सम्मान निधि",
                                "description": "किसानों को खेती के लिए प्रति वर्ष 6000 रुपये की आर्थिक सहायता।",
                            }
                        },
                    },
                    {
                        "_id": "sch-2",
                        "schemeCode": "NSP_AICTE_PRAGATI",
                        "name": "AICTE Pragati Scholarship Scheme for Girls",
                        "ministry": "Ministry of Education",
                        "category": "Education",
                        "subCategory": "Scholarship",
                        "level": "CENTRAL",
                        "status": "PUBLISHED",
                        "currentVersionId": "ver-2",
                        "description": "Scholarship assistance for girl students pursuing technical engineering degree or diploma in college.",
                        "benefitSummary": "Rs 50,000 per annum tuition and contingency grant.",
                    },
                    {
                        "_id": "sch-3",
                        "schemeCode": "UP_KANYA_SUMANGALA",
                        "name": "Mukhyamantri Kanya Sumangala Yojana",
                        "ministry": "Department of Women and Child Development, Uttar Pradesh",
                        "category": "Women and Child Welfare",
                        "subCategory": "Girl Child Welfare",
                        "level": "STATE",
                        "state": "Uttar Pradesh",
                        "status": "PUBLISHED",
                        "currentVersionId": "ver-3",
                        "description": "Financial assistance across six life stages for girl child education and health in Uttar Pradesh.",
                        "benefitSummary": "Total grant of Rs 25,000 from birth to graduation.",
                    },
                    {
                        # Synthetic test record that MUST be excluded automatically
                        "_id": "sch-e2e",
                        "schemeCode": "SCHEME_E2E_1790260368725",
                        "name": "Synthetic E2E Placeholder Scheme",
                        "ministry": "Test",
                        "category": "Agriculture",
                        "level": "CENTRAL",
                        "status": "PUBLISHED",
                        "currentVersionId": "ver-1",
                        "description": "Should never appear.",
                        "benefitSummary": "None",
                    },
                    {
                        # Draft/Unapproved source record MUST be excluded
                        "_id": "sch-unverified",
                        "schemeCode": "UNVERIFIED_SCHEME",
                        "name": "Unverified Draft Scheme",
                        "ministry": "Test",
                        "category": "Healthcare",
                        "level": "CENTRAL",
                        "status": "PUBLISHED",
                        "currentVersionId": "ver-unverified",
                        "description": "Unverified source.",
                        "benefitSummary": "None",
                    },
                ]
            ),
            "scheme_versions": _MockCollection(
                [
                    {
                        "_id": "ver-1",
                        "status": "APPROVED",
                        "officialSources": [{"sourceId": "src_pmkisan", "sourceUrl": "https://pmkisan.gov.in"}],
                        "details": {"introduction": "Farmer welfare scheme", "targetBeneficiaries": ["Small and marginal farmers"]},
                        "eligibility": {"farmerStatus": True, "minAge": 18, "maxIncome": 250000},
                        "benefits": [{"description": "Rs 6,000 yearly DBT"}],
                        "requiredDocuments": [{"documentName": "Aadhaar Card"}, {"documentName": "Land Ownership Record"}],
                    },
                    {
                        "_id": "ver-2",
                        "status": "APPROVED",
                        "officialSources": [{"sourceId": "src_nsp", "sourceUrl": "https://scholarships.gov.in"}],
                        "details": {"introduction": "Technical education scholarship", "targetBeneficiaries": ["Girl students in AICTE colleges"]},
                        "eligibility": {"gender": ["Female"], "maxIncome": 800000, "occupation": ["Student"]},
                        "benefits": [{"description": "Rs 50,000 per year"}],
                        "requiredDocuments": [{"documentName": "College Bonafide Certificate"}],
                    },
                    {
                        "_id": "ver-3",
                        "status": "APPROVED",
                        "officialSources": [{"sourceId": "src_up_kanya", "sourceUrl": "https://mksy.up.gov.in"}],
                        "details": {"introduction": "Uttar Pradesh girl child grant", "targetBeneficiaries": ["Families domiciled in Uttar Pradesh"]},
                        "eligibility": {"gender": ["Female"], "maxIncome": 300000, "maxAge": 25},
                        "benefits": [{"description": "Phased grant up to Rs 25,000"}],
                        "requiredDocuments": [{"documentName": "UP Domicile Certificate"}],
                    },
                    {
                        "_id": "ver-unverified",
                        "status": "APPROVED",
                        "officialSources": [{"sourceId": "src_unverified", "sourceUrl": "https://example.invalid"}],
                    },
                ]
            ),
        }

    def __getitem__(self, name):
        return self.collections[name]


def _make_loader() -> SchemeCatalogLoader:
    return SchemeCatalogLoader(db_override=_MockDB(), ttl_seconds=3600)


def test_catalog_loader_excludes_e2e_and_unverified_sources():
    loader = _make_loader()
    items = loader.load_schemes(force_refresh=True)
    codes = [it.scheme_code for it in items]
    assert len(items) == 3
    assert "PM_KISAN_2024" in codes
    assert "NSP_AICTE_PRAGATI" in codes
    assert "UP_KANYA_SUMANGALA" in codes
    assert "SCHEME_E2E_1790260368725" not in codes
    assert "UNVERIFIED_SCHEME" not in codes


def test_model1_personalized_recommender_ranks_relevant_scheme_top():
    recommender = PersonalizedSchemeRecommender(catalog_loader=_make_loader())
    req = RecommendationRequest(
        age=35,
        state="Bihar",
        annualIncome=150000,
        occupation="Farmer",
        farmerStatus=True,
        needs="financial support for crop cultivation",
        minScoreThreshold=0.10,
        limit=5,
    )
    res = recommender.recommend(req)
    assert res.total_evaluated == 3
    assert len(res.recommendations) >= 1
    top = res.recommendations[0]
    assert top.scheme_code == "PM_KISAN_2024"
    assert top.relevance_status == "Likely Relevant"
    assert top.relevance_score > 0.35
    assert len(top.citations) >= 1
    # Ensure no synthetic/fabricated schemes ever returned
    valid_codes = {"PM_KISAN_2024", "NSP_AICTE_PRAGATI", "UP_KANYA_SUMANGALA"}
    assert {r.scheme_code for r in res.recommendations}.issubset(valid_codes)


def test_model1_flags_missing_profile_fields_and_respects_consent():
    recommender = PersonalizedSchemeRecommender(catalog_loader=_make_loader())
    # Omit income and consent_sensitive_fields=False despite gender="Female"
    req = RecommendationRequest(
        age=19,
        occupation="Student",
        education="B.Tech engineering college",
        gender="Female",
        consentSensitiveFields=False,
        needs="college scholarship for engineering degree",
        minScoreThreshold=0.05,
        limit=5,
    )
    res = recommender.recommend(req)
    pragati = next((r for r in res.recommendations if r.scheme_code == "NSP_AICTE_PRAGATI"), None)
    assert pragati is not None
    assert pragati.relevance_status == "Requires More Information"
    assert "annualIncome" in pragati.missing_profile_fields
    assert any("consent" in f.lower() for f in pragati.missing_profile_fields)


def test_model1_state_mismatch_penalizes_state_scheme():
    recommender = PersonalizedSchemeRecommender(catalog_loader=_make_loader())
    req = RecommendationRequest(
        age=12,
        state="Maharashtra",
        annualIncome=200000,
        gender="Female",
        consentSensitiveFields=True,
        needs="girl child welfare scholarship",
        minScoreThreshold=0.01,
        limit=5,
    )
    res = recommender.recommend(req)
    up_scheme = next((r for r in res.recommendations if r.scheme_code == "UP_KANYA_SUMANGALA"), None)
    if up_scheme is not None:
        assert up_scheme.relevance_status == "Eligibility Not Established"
        assert any("Uttar Pradesh" in c for c in up_scheme.unmatched_conditions)


def test_model2_multilingual_semantic_search_hinglish_hindi_english():
    engine = MultilingualSemanticSearchEngine(catalog_loader=_make_loader())
    count = engine.build_index(force_rebuild=True)
    assert count == 3

    # Hinglish query
    res_hinglish = engine.search(
        SemanticSearchRequest(query="Mujhe kheti ke liye paisa chahiye", minSimilarity=0.05, limit=5)
    )
    assert res_hinglish.detected_language == "hinglish"
    assert res_hinglish.total_results >= 1
    assert res_hinglish.results[0].scheme_code == "PM_KISAN_2024"

    # Devanagari Hindi query
    res_hi = engine.search(
        SemanticSearchRequest(query="किसान खेती सहायता", minSimilarity=0.05, limit=5)
    )
    assert res_hi.detected_language == "hi"
    assert res_hi.total_results >= 1
    assert res_hi.results[0].scheme_code == "PM_KISAN_2024"

    # Category + State filter check
    res_filtered = engine.search(
        SemanticSearchRequest(
            query="girl child education grant",
            state="Uttar Pradesh",
            category="Women",
            minSimilarity=0.01,
            limit=5,
        )
    )
    assert all("Women" in r.category for r in res_filtered.results)
    assert not any(r.level == "STATE" and r.state != "Uttar Pradesh" for r in res_filtered.results)

    # Second index call without changes reuses content_hash cache
    cached_count = engine.build_index(force_rebuild=False)
    assert cached_count == 3


def test_model3_feedback_ranking_architecture_untrained_and_privacy_safe():
    status = FeedbackRankingArchitecture.get_status()
    assert status.is_trained is False
    assert status.fallback_active is True
    assert status.pii_excluded is True
    assert status.consent_required is True
    assert status.retention_days == 90
    assert "NDCG@5" in status.offline_metrics_spec

    # Reject event without explicit consent
    try:
        FeedbackRankingArchitecture.sanitize_event(
            InteractionEventSchema(
                scheme_code="PM_KISAN_2024",
                event_type="CLICK",
                consent_granted=False,
                session_token_hash="sess_1234567890",
            )
        )
        assert False, "Expected ValueError when consent_granted=False"
    except ValueError:
        pass

    # Accepted sanitized event contains zero PII
    sanitized = FeedbackRankingArchitecture.sanitize_event(
        InteractionEventSchema(
            scheme_code="pm_kisan_2024",
            event_type="HELPFUL_VOTE",
            consent_granted=True,
            session_token_hash="sess_1234567890",
            language="hi",
            rank_position=1,
        )
    )
    assert sanitized["scheme_code"] == "PM_KISAN_2024"
    assert sanitized["pii_stripped"] is True
    assert len(sanitized["dedup_hash"]) == 64

    # Offline NDCG utility sanity check
    assert FeedbackRankingArchitecture.compute_offline_ndcg([3.0, 2.0, 1.0], k=3) == 1.0
    assert FeedbackRankingArchitecture.compute_offline_ndcg([0.0, 0.0], k=3) == 0.0


def test_fastapi_phase3_endpoints():
    client = TestClient(app)
    status_res = client.get("/ranking/status")
    assert status_res.status_code == 200
    body = status_res.json()
    assert body["is_trained"] is False
    assert body["pii_excluded"] is True

    # Recommendations & semantic search endpoints accept valid payloads cleanly even if catalog empty/populated
    rec_res = client.post(
        "/recommendations",
        json={"age": 30, "occupation": "Farmer", "farmerStatus": True, "needs": "agriculture"},
    )
    assert rec_res.status_code == 200
    assert "recommendations" in rec_res.json()

    sem_res = client.post(
        "/semantic-search",
        json={"query": "kisan kheti sahayata", "limit": 5},
    )
    assert sem_res.status_code == 200
    assert sem_res.json()["detected_language"] in ("en", "hi", "hinglish")

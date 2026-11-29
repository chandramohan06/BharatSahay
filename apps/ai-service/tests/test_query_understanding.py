import pytest
from app.services.query_understanding.normalizer import QueryNormalizer
from app.services.query_understanding.extractor import ProfileExtractor
from app.schemas.query import AttributeProvenance


def test_language_detection():
    assert QueryNormalizer.detect_language("What are the schemes for farmers?") == "en"
    assert QueryNormalizer.detect_language("Mere father Bihar mein farmer hain") == "hinglish"
    assert QueryNormalizer.detect_language("किसान भाइयों के लिए सरकारी योजना") == "hi"


def test_number_normalization():
    norm, lang, extracted = QueryNormalizer.normalize_query("Income 2 lakh hai aur 3 acre land hai")
    assert "200000 INR" in norm
    assert extracted.get("annual_income") == 200000.0


def test_profile_extraction_sample_query():
    query = "Mere father Bihar mein farmer hain. Unke paas 3 acre zameen hai. Annual income 2 lakh hai. Kya government ki koi scheme hai?"
    qu = ProfileExtractor.analyze_query(query)

    assert qu.language == "hinglish"
    assert qu.intent == "SCHEME_DISCOVERY"

    # State check
    assert qu.profile.state is not None
    assert qu.profile.state.value == "Bihar"
    assert qu.profile.state.provenance == AttributeProvenance.USER_STATED

    # Occupation check
    assert qu.profile.occupation is not None
    assert qu.profile.occupation.value == "farmer"
    assert qu.profile.occupation.provenance == AttributeProvenance.USER_STATED
    assert qu.profile.farmer_status is not None
    assert qu.profile.farmer_status.value is True

    # Land holding check
    assert qu.profile.land_holding is not None
    assert qu.profile.land_holding.value is not None
    assert qu.profile.land_holding.value.value == 3.0
    assert qu.profile.land_holding.value.unit == "acre"
    assert qu.profile.land_holding.provenance == AttributeProvenance.USER_STATED

    # Income check
    assert qu.profile.annual_income is not None
    assert qu.profile.annual_income.value == 200000.0
    assert qu.profile.annual_income.provenance == AttributeProvenance.USER_STATED


def test_missing_information_tracking():
    query = "Scholarship schemes in Uttar Pradesh"
    qu = ProfileExtractor.analyze_query(query)

    assert qu.profile.state.value == "Uttar Pradesh"
    assert "Annual household income not specified" in qu.missing_information

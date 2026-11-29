import re
from typing import List, Tuple
from app.schemas.query import (
    QueryUnderstanding,
    ExtractedProfile,
    ProvenanceAttribute,
    AttributeProvenance,
    LandHolding,
)
from app.services.query_understanding.normalizer import (
    QueryNormalizer,
    LAND_ACRE_PATTERN,
    LAND_HECTARE_PATTERN,
    LAND_BIGHA_PATTERN,
)

INDIAN_STATES = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
    "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
    "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
    "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
    "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
    "Delhi", "Jammu and Kashmir", "Ladakh"
]

OCCUPATIONS = {
    "farmer": ["farmer", "kisan", "krishi", "kisanon", "cultivator", "agriculture"],
    "student": ["student", "chhatra", "vidyarthi", "college", "school"],
    "artisan": ["artisan", "karigar", "craftsman", "vishwakarma", "carpenter", "blacksmith", "potter"],
    "street_vendor": ["street vendor", "vendor", "thelawala", "rehri", "patri", "svanidhi", "small seller"],
    "unemployed": ["unemployed", "berojgar", "job seeker"],
    "senior_citizen": ["senior citizen", "elderly", "bujurg", "vriddha", "pensioner"],
    "women": ["women", "woman", "mahila", "girl", "daughter", "beti", "ladki"],
}


class ProfileExtractor:
    @staticmethod
    def extract_state(text: str) -> Tuple[str | None, str | None]:
        text_lower = text.lower()
        for state in INDIAN_STATES:
            if state.lower() in text_lower:
                return state, state
            # Short aliases
            if state == "Uttar Pradesh" and re.search(r'\bup\b', text_lower):
                return "Uttar Pradesh", "UP"
            if state == "Madhya Pradesh" and re.search(r'\bmp\b', text_lower):
                return "Madhya Pradesh", "MP"
        return None, None

    @staticmethod
    def extract_occupation(text: str) -> Tuple[str | None, str | None, bool]:
        text_lower = text.lower()
        is_farmer = False
        for occ, keywords in OCCUPATIONS.items():
            for kw in keywords:
                if re.search(rf'\b{kw}\b', text_lower):
                    if occ == "farmer":
                        is_farmer = True
                    return occ, kw, is_farmer
        return None, None, is_farmer

    @staticmethod
    def extract_land_holding(text: str) -> LandHolding | None:
        # Check Acre
        m = LAND_ACRE_PATTERN.search(text)
        if m:
            return LandHolding(value=float(m.group(1)), unit="acre")

        # Check Hectare
        m = LAND_HECTARE_PATTERN.search(text)
        if m:
            return LandHolding(value=float(m.group(1)), unit="hectare")

        # Check Bigha
        m = LAND_BIGHA_PATTERN.search(text)
        if m:
            return LandHolding(value=float(m.group(1)), unit="bigha")

        return None

    @staticmethod
    def extract_age(text: str) -> int | None:
        m = re.search(r'(?:age|umar|saal|years?\s*old)\s*(?:is|ke|hain|:)?\s*(\d{1,2})', text, re.IGNORECASE)
        if m:
            return int(m.group(1))
        m2 = re.search(r'(\d{1,2})\s*(?:years?\s*old|saal\s*ke|saal\s*ki)', text, re.IGNORECASE)
        if m2:
            return int(m2.group(1))
        return None

    @staticmethod
    def extract_gender(text: str) -> str | None:
        text_lower = text.lower()
        if re.search(r'\b(?:female|woman|women|mahila|aurat|girl|daughter|beti)\b', text_lower):
            return "Female"
        if re.search(r'\b(?:male|man|purush|boy|son|beta|father|pita)\b', text_lower):
            return "Male"
        return None

    @staticmethod
    def extract_social_category(text: str) -> str | None:
        text_upper = text.upper()
        if re.search(r'\bSC\b', text_upper) or "SCHEDULED CASTE" in text_upper:
            return "SC"
        if re.search(r'\bST\b', text_upper) or "SCHEDULED TRIBE" in text_upper:
            return "ST"
        if re.search(r'\bOBC\b', text_upper) or "OTHER BACKWARD" in text_upper:
            return "OBC"
        if re.search(r'\bGENERAL\b', text_upper) or "UR" in text_upper:
            return "General"
        return None

    @staticmethod
    def detect_intent(text: str) -> str:
        text_lower = text.lower()
        if any(w in text_lower for w in ["eligible", "patra", "patrata", "qualify", "eligibility"]):
            return "ELIGIBILITY_CHECK"
        if any(w in text_lower for w in ["benefit", "labh", "amount", "paisa", "rupees", "subsidy"]):
            return "BENEFIT_INQUIRY"
        if any(w in text_lower for w in ["document", "dastavej", "kagaz", "paper", "aadhaar"]):
            return "DOCUMENT_INQUIRY"
        return "SCHEME_DISCOVERY"

    @classmethod
    def analyze_query(cls, raw_query: str) -> QueryUnderstanding:
        normalized_text, language, pre_extracted = QueryNormalizer.normalize_query(raw_query)

        profile = ExtractedProfile()
        missing_info: List[str] = []
        confidences = {}

        # 1. State
        state_val, state_raw = cls.extract_state(raw_query)
        if state_val:
            profile.state = ProvenanceAttribute(
                value=state_val,
                provenance=AttributeProvenance.USER_STATED,
                raw=state_raw,
            )
            confidences["state"] = 0.95
        else:
            profile.state = ProvenanceAttribute(provenance=AttributeProvenance.UNKNOWN)
            missing_info.append("State / Residency not specified")

        # 2. Occupation
        occ_val, occ_raw, is_farmer = cls.extract_occupation(raw_query)
        if occ_val:
            profile.occupation = ProvenanceAttribute(
                value=occ_val,
                provenance=AttributeProvenance.USER_STATED,
                raw=occ_raw,
            )
            confidences["occupation"] = 0.90
            if is_farmer:
                profile.farmer_status = ProvenanceAttribute(
                    value=True,
                    provenance=AttributeProvenance.USER_STATED,
                    raw=occ_raw,
                )
        else:
            profile.occupation = ProvenanceAttribute(provenance=AttributeProvenance.UNKNOWN)
            missing_info.append("Occupation not specified")

        # 3. Land holding
        land_val = cls.extract_land_holding(raw_query)
        if land_val:
            profile.land_holding = ProvenanceAttribute(
                value=land_val,
                provenance=AttributeProvenance.USER_STATED,
                raw=f"{land_val.value} {land_val.unit}",
            )
            confidences["land_holding"] = 0.95
        elif is_farmer:
            profile.land_holding = ProvenanceAttribute(provenance=AttributeProvenance.UNKNOWN)
            missing_info.append("Land holding size not specified for agricultural eligibility")

        # 4. Annual Income
        income_val = pre_extracted.get("annual_income")
        if income_val:
            profile.annual_income = ProvenanceAttribute(
                value=float(income_val),
                provenance=AttributeProvenance.USER_STATED,
                raw=str(income_val),
            )
            confidences["annual_income"] = 0.92
        else:
            # Fallback search for numeric income
            m = re.search(r'(?:income|aamdani|kamai)\s*(?:is|hai|:)?\s*(?:rs\.?|₹)?\s*(\d+(?:,\d+)?)', raw_query, re.IGNORECASE)
            if m:
                clean_num = float(m.group(1).replace(',', ''))
                profile.annual_income = ProvenanceAttribute(
                    value=clean_num,
                    provenance=AttributeProvenance.USER_STATED,
                    raw=m.group(0),
                )
                confidences["annual_income"] = 0.88
            else:
                profile.annual_income = ProvenanceAttribute(provenance=AttributeProvenance.UNKNOWN)
                missing_info.append("Annual household income not specified")

        # 5. Age
        age_val = cls.extract_age(raw_query)
        if age_val:
            profile.age = ProvenanceAttribute(
                value=age_val,
                provenance=AttributeProvenance.USER_STATED,
                raw=str(age_val),
            )
            confidences["age"] = 0.95
        else:
            profile.age = ProvenanceAttribute(provenance=AttributeProvenance.UNKNOWN)

        # 6. Gender
        gender_val = cls.extract_gender(raw_query)
        if gender_val:
            profile.gender = ProvenanceAttribute(
                value=gender_val,
                provenance=AttributeProvenance.USER_STATED,
                raw=gender_val,
            )
            confidences["gender"] = 0.90
        else:
            profile.gender = ProvenanceAttribute(provenance=AttributeProvenance.UNKNOWN)

        # 7. Social Category
        category_val = cls.extract_social_category(raw_query)
        if category_val:
            profile.social_category = ProvenanceAttribute(
                value=category_val,
                provenance=AttributeProvenance.USER_STATED,
                raw=category_val,
            )
            confidences["social_category"] = 0.95
        else:
            profile.social_category = ProvenanceAttribute(provenance=AttributeProvenance.UNKNOWN)

        intent = cls.detect_intent(raw_query)

        return QueryUnderstanding(
            intent=intent,
            language=language,
            normalized_query=normalized_text,
            profile=profile,
            missing_information=missing_info,
            confidence=confidences,
        )

    extract = analyze_query


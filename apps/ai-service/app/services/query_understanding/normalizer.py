import re
from typing import Tuple

# Common Hindi / Hinglish number & unit patterns
LAKH_PATTERN = re.compile(r'(\d+(?:\.\d+)?)\s*(?:lakh|lac|laakh|लाख)', re.IGNORECASE)
CRORE_PATTERN = re.compile(r'(\d+(?:\.\d+)?)\s*(?:crore|cr|करोड़)', re.IGNORECASE)
THOUSAND_PATTERN = re.compile(r'(\d+(?:\.\d+)?)\s*(?:thousand|k|hazaar|hazar|हज़ार)', re.IGNORECASE)
CURRENCY_SYMBOL_PATTERN = re.compile(r'[₹Rs\.]\s*(\d+(?:,\d+)*(?:\.\d+)?)', re.IGNORECASE)

LAND_ACRE_PATTERN = re.compile(r'(\d+(?:\.\d+)?)\s*(?:acre|ekad|एकड़)', re.IGNORECASE)
LAND_HECTARE_PATTERN = re.compile(r'(\d+(?:\.\d+)?)\s*(?:hectare|hector|हेक्टेयर)', re.IGNORECASE)
LAND_BIGHA_PATTERN = re.compile(r'(\d+(?:\.\d+)?)\s*(?:bigha|बीघा)', re.IGNORECASE)

HINGLISH_VOCAB = {
    "kisan": "farmer",
    "kisano": "farmers",
    "kheti": "agriculture",
    "krishi": "agriculture",
    "zameen": "land",
    "zamin": "land",
    "bhoomi": "land",
    "mahila": "women",
    "aurat": "women",
    "chhatra": "student",
    "vidyarthi": "student",
    "vriddha": "elderly",
    "bujurg": "elderly",
    "pension": "pension",
    "bima": "insurance",
    "swasthya": "health",
    "ilaaj": "medical treatment",
    "awas": "housing",
    "makan": "housing",
    "ghar": "housing",
    "rojgar": "employment",
    "naukri": "employment",
    "berojgar": "unemployed",
    "karz": "loan",
    "rin": "credit loan",
    "sahayata": "assistance",
    "madad": "assistance",
    "paisa": "financial grant",
    "paise": "financial grant",
    "yojana": "scheme",
    "yojanayein": "schemes",
    "sarkari": "government",
}


class QueryNormalizer:
    @staticmethod
    def detect_language(text: str) -> str:
        # Check Devanagari script
        devanagari_chars = sum(1 for c in text if '\u0900' <= c <= '\u097F')
        if devanagari_chars > len(text) * 0.2:
            return "hi"

        # Check Hinglish keywords
        words = text.lower().split()
        hinglish_hits = sum(1 for w in words if w in HINGLISH_VOCAB or w in {"mein", "hai", "hain", "ke", "liye", "aur", "unke", "paas", "kya", "ko", "se"})
        if hinglish_hits >= 2 or (len(words) > 0 and hinglish_hits / len(words) >= 0.15):
            return "hinglish"

        return "en"

    @staticmethod
    def normalize_numbers_and_currency(text: str) -> Tuple[str, dict]:
        extracted = {}

        # Handle Crore
        match = CRORE_PATTERN.search(text)
        if match:
            val = float(match.group(1)) * 10000000
            extracted["annual_income"] = val
            text = CRORE_PATTERN.sub(f"{int(val)} INR", text)

        # Handle Lakh
        match = LAKH_PATTERN.search(text)
        if match:
            val = float(match.group(1)) * 100000
            extracted["annual_income"] = val
            text = LAKH_PATTERN.sub(f"{int(val)} INR", text)

        # Handle Thousand
        match = THOUSAND_PATTERN.search(text)
        if match:
            val = float(match.group(1)) * 1000
            if "annual_income" not in extracted:
                extracted["annual_income"] = val
            text = THOUSAND_PATTERN.sub(f"{int(val)} INR", text)

        return text, extracted

    @staticmethod
    def normalize_query(query: str) -> Tuple[str, str, dict]:
        """
        Normalizes a raw user query and returns:
        (normalized_query, detected_language, pre_extracted_values)
        """
        language = QueryNormalizer.detect_language(query)
        normalized, extracted = QueryNormalizer.normalize_numbers_and_currency(query)

        # Clean spaces and symbols
        normalized = re.sub(r'\s+', ' ', normalized).strip()

        return normalized, language, extracted

"""
Authoritative MongoDB / Mock Knowledge Base Loader & Cross-Lingual Civic Lexicon for BharatSahay ML.
Only loads schemes passing strict official defense-in-depth checks:
  - Scheme status == PUBLISHED
  - Active SchemeVersion status == APPROVED
  - At least one Source with status == VERIFIED_OFFICIAL
Maintains an in-memory content hash snapshot to avoid re-embedding unchanged scheme data.
"""
import hashlib
import time
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional
from pymongo import MongoClient
from app.core.config import settings


# Cross-lingual Hindi (Devanagari) & Hinglish -> English semantic expansion terms
MULTILINGUAL_CIVIC_CONCEPTS: Dict[str, List[str]] = {
    "kheti": ["agriculture", "farming", "farmer", "crop", "soil", "irrigation"],
    "kisan": ["farmer", "agriculture", "kisan", "crop", "credit", "kcc"],
    "fasal": ["crop", "harvest", "insurance", "pmfby", "agriculture"],
    "sinchai": ["irrigation", "water", "pump", "drip", "sprinkler"],
    "paani": ["water", "tap", "jal", "drinking", "irrigation"],
    "jal": ["water", "jal jeevan", "amrut", "tap", "watershed"],
    "paisa": ["money", "financial", "assistance", "subsidy", "grant", "loan"],
    "paise": ["money", "financial", "assistance", "subsidy", "loan"],
    "sahayata": ["assistance", "aid", "support", "financial", "grant"],
    "madad": ["help", "support", "assistance", "welfare"],
    "karz": ["loan", "credit", "mudra", "interest", "finance"],
    "loan": ["credit", "loan", "mudra", "subsidy", "finance", "bank"],
    "bima": ["insurance", "cover", "pmfby", "pmjay", "pmsby", "pmjjby"],
    "beema": ["insurance", "cover", "pmfby", "pmjay", "pmsby"],
    "ilaj": ["treatment", "medical", "hospital", "healthcare", "ayushman", "medicine"],
    "dawai": ["medicine", "janaushadhi", "pharmacy", "healthcare"],
    "aspatal": ["hospital", "aiims", "healthcare", "cashless", "treatment"],
    "swasthya": ["health", "healthcare", "medical", "wellness"],
    "garbhvati": ["pregnant", "maternal", "delivery", "jsy", "pmmvy", "matru"],
    "mahila": ["women", "female", "girl", "widow", "shg", "maternal"],
    "mahilaon": ["women", "female", "girl", "widow", "lakhpati"],
    "beti": ["girl", "daughter", "sukanya", "education", "scholarship", "kanya"],
    "ladki": ["girl", "daughter", "women", "kanya"],
    "vidhwa": ["widow", "pension", "ignwps", "destitute", "women"],
    "chhatra": ["student", "scholarship", "fellowship", "college", "school"],
    "chhatravritti": ["scholarship", "tuition", "stipend", "post-matric", "merit"],
    "padhai": ["education", "study", "school", "college", "scholarship", "loan"],
    "engineering": ["technical", "btech", "aicte", "pragati", "nats", "scholarship"],
    "college": ["university", "higher education", "ug", "pg", "degree", "scholarship"],
    "naukri": ["employment", "job", "apprenticeship", "internship", "skill", "mgnrega"],
    "rozgar": ["employment", "self-employment", "livelihood", "pmegp", "mudra", "skill"],
    "rojgar": ["employment", "self-employment", "pmegp", "mudra", "skill"],
    "vyapar": ["business", "msme", "enterprise", "mudra", "svanidhi", "shop"],
    "udyam": ["enterprise", "msme", "business", "startup", "mudra"],
    "bujurg": ["senior citizen", "elderly", "old age", "pension", "ignoaps", "vay vandana"],
    "vriddha": ["old age", "senior citizen", "elderly", "pension", "ignoaps"],
    "vridha": ["old age", "senior citizen", "pension", "ignoaps"],
    "pension": ["pension", "monthly", "retirement", "atal", "ignoaps", "maandhan"],
    "divyang": ["disability", "handicapped", "udid", "adip", "igndps", "saksham"],
    "viklang": ["disability", "divyang", "udid", "adip", "pension"],
    "ghar": ["house", "housing", "awas", "pmay", "home", "construction"],
    "makaan": ["house", "housing", "awas", "pmay", "construction"],
    "awas": ["housing", "pmay", "house", "home"],
    "bijli": ["electricity", "solar", "surya ghar", "saubhagya", "rooftop"],
    "solar": ["solar", "rooftop", "surya ghar", "kusum", "pump"],
    "shauchalaya": ["toilet", "sanitation", "swachh bharat", "sbm"],
    "gas": ["lpg", "ujjwala", "cylinder", "cooking"],
    "cylinder": ["lpg", "ujjwala", "gas"],
    # Devanagari equivalents
    "किसान": ["farmer", "agriculture", "kisan", "crop", "kcc"],
    "खेती": ["agriculture", "farming", "crop", "soil"],
    "फसल": ["crop", "insurance", "pmfby", "harvest"],
    "सिंचाई": ["irrigation", "water", "pump", "drip"],
    "छात्रवृत्ति": ["scholarship", "student", "tuition", "stipend"],
    "पढ़ाई": ["education", "study", "scholarship", "school"],
    "महिला": ["women", "female", "maternal", "shg"],
    "बेटी": ["girl", "daughter", "sukanya", "scholarship"],
    "पेंशन": ["pension", "senior citizen", "old age", "atal", "ignoaps"],
    "बुजुर्ग": ["senior citizen", "elderly", "pension", "vay vandana"],
    "दिव्यांग": ["disability", "divyang", "udid", "adip", "saksham"],
    "इलाज": ["healthcare", "treatment", "hospital", "ayushman"],
    "बीमा": ["insurance", "cover", "pmjay", "pmfby", "pmsby"],
    "आवास": ["housing", "house", "pmay"],
    "घर": ["house", "housing", "pmay"],
    "ऋण": ["loan", "credit", "mudra", "finance"],
    "लोन": ["loan", "credit", "mudra", "finance"],
    "रोजगार": ["employment", "skill", "pmegp", "enterprise"],
    "बिहार": ["bihar", "state"],
    "उत्तर": ["uttar pradesh", "state"],
}


def detect_query_language(text: str) -> str:
    """Detect whether query uses Devanagari Hindi, English, or Romanized Hinglish."""
    if any("\u0900" <= ch <= "\u097f" for ch in text):
        return "hi"
    lowered = set(text.lower().replace("?", " ").replace(",", " ").split())
    hinglish_markers = {
        "mujhe", "mere", "meri", "mera", "kya", "hai", "hain", "ke", "liye", "mein",
        "me", "kheti", "kisan", "paisa", "paise", "madad", "yojana", "yojna", "sarkar",
        "mahilaon", "bujurg", "ghar", "naukri", "rojgar", "chahiye", "milega", "karna",
        "bima", "ilaj", "padhai", "chhatravritti", "vidhwa", "divyang",
    }
    if lowered & hinglish_markers:
        return "hinglish"
    return "en"


def expand_multilingual_text(text: str) -> str:
    """Append cross-lingual English concepts for Hindi/Hinglish citizen terms."""
    tokens = text.lower().replace(",", " ").replace("?", " ").replace(".", " ").split()
    expansions: List[str] = []
    seen = set(tokens)
    for tok in tokens:
        if tok in MULTILINGUAL_CIVIC_CONCEPTS:
            for mapped in MULTILINGUAL_CIVIC_CONCEPTS[tok]:
                if mapped not in seen:
                    expansions.append(mapped)
                    seen.add(mapped)
    if not expansions:
        return text
    return f"{text} {' '.join(expansions)}"


@dataclass
class SchemeCatalogItem:
    scheme_id: str
    scheme_code: str
    name: str
    ministry: str
    department: str
    category: str
    sub_category: str
    level: str
    state: Optional[str]
    description: str
    benefit_summary: str
    introduction: str
    target_beneficiaries: List[str]
    eligibility_structured: Dict[str, Any]
    eligibility_text: str
    benefits_text: str
    documents_text: str
    hindi_text: str
    official_url: str
    source_id: str
    content_hash: str
    corpus_text: str = ""
    raw_scheme: Dict[str, Any] = field(default_factory=dict)


class SchemeCatalogLoader:
    """Loads & caches verified published schemes from MongoDB or injected mock DB."""

    def __init__(self, mongo_uri: str = settings.MONGODB_URI, db_override: Any = None, ttl_seconds: int = 120):
        self.mongo_uri = mongo_uri
        self.db_override = db_override
        self.ttl_seconds = ttl_seconds
        self._cache: List[SchemeCatalogItem] = []
        self._last_loaded_at: float = 0.0
        self._catalog_fingerprint: str = ""

    def load_schemes(self, force_refresh: bool = False) -> List[SchemeCatalogItem]:
        now = time.time()
        if not force_refresh and self._cache and (now - self._last_loaded_at) < self.ttl_seconds:
            return self._cache

        client = None
        if self.db_override is not None:
            db = self.db_override
        else:
            try:
                client = MongoClient(self.mongo_uri, serverSelectionTimeoutMS=2500)
                client.admin.command("ping")
                db = client.get_default_database()
                if db is None or db.name == "admin":
                    db = client["bharatsahay"]
            except Exception:
                return self._cache  # Keep previously cached items safely if DB briefly unreachable

        try:
            sources = list(db["sources"].find({"status": "VERIFIED_OFFICIAL"}))
            source_map = {s.get("sourceId"): s for s in sources}
            schemes = list(db["schemes"].find({"status": "PUBLISHED"}))
            versions = list(db["scheme_versions"].find({"status": "APPROVED"}))
            version_map = {str(v.get("_id")): v for v in versions}

            items: List[SchemeCatalogItem] = []
            seen_codes = set()

            for sch in schemes:
                code = str(sch.get("schemeCode") or "")
                # Exclude synthetic automated test scheme if present
                if not code or code.startswith("SCHEME_E2E_") or code in seen_codes:
                    continue

                ver_id = sch.get("currentVersionId")
                ver = version_map.get(str(ver_id)) if ver_id else None
                if not ver:
                    continue

                official_sources = ver.get("officialSources") or []
                primary_source = None
                for ref in official_sources:
                    sid = ref.get("sourceId")
                    if sid in source_map:
                        primary_source = source_map[sid]
                        break
                if not primary_source:
                    continue

                seen_codes.add(code)
                details = ver.get("details") or {}
                elig = ver.get("eligibility") or {}
                elig_conds = ver.get("eligibilityConditions") or []
                benefits = ver.get("benefits") or []
                bdetail = ver.get("benefitsDetail") or {}
                docs = ver.get("requiredDocuments") or ver.get("documentsRequired") or []
                hi = (sch.get("translations") or {}).get("hi") or {}

                intro = str(details.get("introduction") or "")
                targets = [str(t) for t in (details.get("targetBeneficiaries") or [])]

                elig_parts = []
                if isinstance(elig, str):
                    elig_parts.append(elig)
                elif isinstance(elig, dict):
                    if elig.get("occupation"):
                        elig_parts.append(" ".join(elig["occupation"]) if isinstance(elig["occupation"], list) else str(elig["occupation"]))
                    if elig.get("socialCategory"):
                        elig_parts.append(" ".join(elig["socialCategory"]) if isinstance(elig["socialCategory"], list) else str(elig["socialCategory"]))
                    if elig.get("specialConditions"):
                        elig_parts.append(" ".join(str(x) for x in elig["specialConditions"]))
                    for r in elig.get("rules") or []:
                        if r.get("explanation"):
                            elig_parts.append(str(r["explanation"]))
                for cond in elig_conds:
                    if isinstance(cond, dict):
                        elig_parts.append(f"{cond.get('criterion', '')} {cond.get('requirement', '')}")

                ben_parts = [str(sch.get("benefitSummary") or "")]
                if isinstance(benefits, list):
                    for b in benefits:
                        if isinstance(b, dict) and b.get("description"):
                            ben_parts.append(str(b["description"]))
                elif isinstance(benefits, str):
                    ben_parts.append(benefits)
                for fb in bdetail.get("financialBenefits") or []:
                    ben_parts.append(str(fb))

                doc_parts = []
                for d in docs:
                    if isinstance(d, dict):
                        doc_parts.append(str(d.get("documentName") or ""))
                    else:
                        doc_parts.append(str(d))

                hindi_text = " ".join(
                    filter(None, [str(hi.get("name") or ""), str(hi.get("description") or ""), str(hi.get("benefitSummary") or "")])
                )

                state_val = sch.get("state")
                state_str = ", ".join(str(s) for s in state_val) if isinstance(state_val, list) else (str(state_val) if state_val else None)

                corpus_raw = " ".join(
                    filter(
                        None,
                        [
                            str(sch.get("name") or ""),
                            str(sch.get("category") or ""),
                            str(sch.get("subCategory") or ""),
                            str(sch.get("ministry") or ""),
                            state_str or "",
                            str(sch.get("description") or ""),
                            intro,
                            " ".join(targets),
                            " ".join(elig_parts),
                            " ".join(ben_parts),
                            hindi_text,
                        ],
                    )
                )
                corpus_text = expand_multilingual_text(corpus_raw)
                content_hash = hashlib.sha256(corpus_raw.encode("utf-8")).hexdigest()

                items.append(
                    SchemeCatalogItem(
                        scheme_id=str(sch.get("_id") or code),
                        scheme_code=code,
                        name=str(sch.get("name") or code),
                        ministry=str(sch.get("ministry") or "Government of India"),
                        department=str(sch.get("department") or ""),
                        category=str(sch.get("category") or "General"),
                        sub_category=str(sch.get("subCategory") or ""),
                        level=str(sch.get("level") or "CENTRAL"),
                        state=state_str,
                        description=str(sch.get("description") or ""),
                        benefit_summary=str(sch.get("benefitSummary") or ver.get("benefitSummary") or ""),
                        introduction=intro,
                        target_beneficiaries=targets,
                        eligibility_structured=elig if isinstance(elig, dict) else {},
                        eligibility_text=" ".join(elig_parts),
                        benefits_text=" ".join(ben_parts),
                        documents_text=" ".join(doc_parts),
                        hindi_text=hindi_text,
                        official_url=str(primary_source.get("officialUrl") or official_sources[0].get("sourceUrl") or ""),
                        source_id=str(primary_source.get("sourceId") or ""),
                        content_hash=content_hash,
                        corpus_text=corpus_text,
                        raw_scheme=sch,
                    )
                )

            items.sort(key=lambda x: x.scheme_code)
            fp_input = "|".join(f"{it.scheme_code}:{it.content_hash}" for it in items)
            self._catalog_fingerprint = hashlib.sha256(fp_input.encode("utf-8")).hexdigest()
            self._cache = items
            self._last_loaded_at = now
            return items
        finally:
            if client:
                client.close()

    @property
    def catalog_fingerprint(self) -> str:
        return self._catalog_fingerprint

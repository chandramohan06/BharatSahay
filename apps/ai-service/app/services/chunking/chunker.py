import hashlib
from typing import List, Dict, Any


class SchemeChunk:
    def __init__(
        self,
        chunk_id: str,
        scheme_id: str,
        scheme_code: str,
        scheme_name: str,
        scheme_version_id: str,
        source_id: str,
        source_url: str,
        section: str,
        content: str,
        content_hash: str,
        page_number: int | None = None,
        metadata: Dict[str, Any] | None = None,
    ):
        self.chunk_id = chunk_id
        self.scheme_id = scheme_id
        self.scheme_code = scheme_code
        self.scheme_name = scheme_name
        self.scheme_version_id = scheme_version_id
        self.source_id = source_id
        self.source_url = source_url
        self.section = section
        self.content = content
        self.content_hash = content_hash
        self.page_number = page_number
        self.metadata = metadata or {}
        self.embedding: List[float] = []

    def to_dict(self) -> Dict[str, Any]:
        return {
            "chunk_id": self.chunk_id,
            "scheme_id": self.scheme_id,
            "scheme_code": self.scheme_code,
            "scheme_name": self.scheme_name,
            "scheme_version_id": self.scheme_version_id,
            "source_id": self.source_id,
            "source_url": self.source_url,
            "section": self.section,
            "content": self.content,
            "content_hash": self.content_hash,
            "page_number": self.page_number,
            "metadata": self.metadata,
        }


class DeterministicChunker:
    @staticmethod
    def compute_sha256(text: str) -> str:
        return hashlib.sha256(text.strip().encode("utf-8")).hexdigest()

    @classmethod
    def chunk_scheme(
        cls,
        scheme: Dict[str, Any],
        version: Dict[str, Any],
        source: Dict[str, Any]
    ) -> List[SchemeChunk]:
        """
        Converts a verified scheme and approved version into deterministic,
        provenance-preserving semantic chunks.
        """
        chunks: List[SchemeChunk] = []

        scheme_id = str(scheme.get("_id") or scheme.get("id", ""))
        scheme_code = scheme.get("schemeCode", "")
        scheme_name = scheme.get("name", "")
        version_id = str(version.get("_id") or version.get("id", ""))
        source_id = source.get("sourceId", "")
        source_url = source.get("officialUrl", "")

        # 1. Overview Chunk
        overview_text = (
            f"Scheme: {scheme_name} ({scheme_code})\n"
            f"Ministry: {scheme.get('ministry', '')}\n"
            f"Category: {scheme.get('category', '')} (Level: {scheme.get('level', '')})\n"
            f"Description: {scheme.get('description', '')}\n"
            f"Benefit Summary: {scheme.get('benefitSummary', '')}\n"
            f"Official Source URL: {source_url}"
        )
        chunk_id = f"{scheme_code}_overview_v{version.get('versionNumber', 1)}"
        chunks.append(
            SchemeChunk(
                chunk_id=chunk_id,
                scheme_id=scheme_id,
                scheme_code=scheme_code,
                scheme_name=scheme_name,
                scheme_version_id=version_id,
                source_id=source_id,
                source_url=source_url,
                section="Overview",
                content=overview_text,
                content_hash=cls.compute_sha256(overview_text),
                metadata={
                    "ministry": scheme.get("ministry"),
                    "category": scheme.get("category"),
                    "level": scheme.get("level"),
                    "state": scheme.get("state"),
                },
            )
        )

        # 2. Eligibility Criteria Chunk
        eligibility = version.get("eligibility", {})
        if isinstance(eligibility, str):
            eligibility_text = f"Eligibility Criteria for {scheme_name}:\n{eligibility}"
            elig_meta = {"raw": eligibility}
        elif isinstance(eligibility, dict):
            eligibility_lines = [f"Eligibility Criteria for {scheme_name}:"]
            if eligibility.get("minAge") or eligibility.get("maxAge"):
                eligibility_lines.append(f"- Age Range: {eligibility.get('minAge', 0)} to {eligibility.get('maxAge', 100)} years")
            if eligibility.get("occupation"):
                eligibility_lines.append(f"- Eligible Occupations: {', '.join(eligibility['occupation'])}")
            if eligibility.get("landHoldingMax") is not None:
                eligibility_lines.append(f"- Maximum Land Holding: {eligibility['landHoldingMax']} acres/hectares")
            if eligibility.get("maxIncome") is not None:
                eligibility_lines.append(f"- Maximum Annual Income: ₹{eligibility['maxIncome']:,}")
            if eligibility.get("gender"):
                eligibility_lines.append(f"- Target Gender: {', '.join(eligibility['gender'])}")
            if eligibility.get("socialCategory"):
                eligibility_lines.append(f"- Social Category: {', '.join(eligibility['socialCategory'])}")
            if eligibility.get("state"):
                eligibility_lines.append(f"- Applicable States: {', '.join(eligibility['state'])}")
            if eligibility.get("specialConditions"):
                eligibility_lines.append(f"- Special Conditions: {'; '.join(eligibility['specialConditions'])}")
            eligibility_text = "\n".join(eligibility_lines)
            elig_meta = eligibility
        else:
            eligibility_text = f"Eligibility Criteria for {scheme_name}:\n{str(eligibility)}"
            elig_meta = {}

        elig_chunk_id = f"{scheme_code}_eligibility_v{version.get('versionNumber', 1)}"
        chunks.append(
            SchemeChunk(
                chunk_id=elig_chunk_id,
                scheme_id=scheme_id,
                scheme_code=scheme_code,
                scheme_name=scheme_name,
                scheme_version_id=version_id,
                source_id=source_id,
                source_url=source_url,
                section="Eligibility",
                content=eligibility_text,
                content_hash=cls.compute_sha256(eligibility_text),
                metadata=elig_meta,
            )
        )

        # 3. Benefits Chunk
        benefits = version.get("benefits", []) or version.get("benefitSummary", "")
        if isinstance(benefits, str):
            benefits_text = f"Benefits and Financial Support for {scheme_name}:\n{benefits}"
            ben_count = 1 if benefits else 0
        elif isinstance(benefits, list):
            benefit_lines = [f"Benefits and Financial Support for {scheme_name}:"]
            for b in benefits:
                if isinstance(b, dict):
                    amount_str = f" of ₹{b.get('amount'):,}" if b.get("amount") else ""
                    freq_str = f" ({b.get('frequency')})" if b.get("frequency") else ""
                    benefit_lines.append(f"- {b.get('benefitType', 'Benefit')}{amount_str}{freq_str}: {b.get('description', '')}")
                else:
                    benefit_lines.append(f"- {str(b)}")
            benefits_text = "\n".join(benefit_lines)
            ben_count = len(benefits)
        else:
            benefits_text = f"Benefits for {scheme_name}:\n{str(benefits)}"
            ben_count = 1

        ben_chunk_id = f"{scheme_code}_benefits_v{version.get('versionNumber', 1)}"
        chunks.append(
            SchemeChunk(
                chunk_id=ben_chunk_id,
                scheme_id=scheme_id,
                scheme_code=scheme_code,
                scheme_name=scheme_name,
                scheme_version_id=version_id,
                source_id=source_id,
                source_url=source_url,
                section="Benefits",
                content=benefits_text,
                content_hash=cls.compute_sha256(benefits_text),
                metadata={"benefit_count": ben_count},
            )
        )

        # 4. Required Documents Chunk
        documents = version.get("requiredDocuments", []) or version.get("documentsRequired", [])
        if isinstance(documents, str):
            docs_text = f"Required Verification Documents for {scheme_name}:\n{documents}"
            doc_count = 1 if documents else 0
        elif isinstance(documents, list):
            doc_lines = [f"Required Verification Documents for {scheme_name}:"]
            for d in documents:
                if isinstance(d, dict):
                    mandatory_str = "[Mandatory]" if d.get("mandatory", True) else "[Optional]"
                    doc_lines.append(f"- {d.get('documentName', 'Document')} {mandatory_str}: {d.get('description', '')}")
                else:
                    doc_lines.append(f"- {str(d)}")
            docs_text = "\n".join(doc_lines)
            doc_count = len(documents)
        else:
            docs_text = f"Required Documents for {scheme_name}:\n{str(documents)}"
            doc_count = 1

        doc_chunk_id = f"{scheme_code}_documents_v{version.get('versionNumber', 1)}"
        chunks.append(
            SchemeChunk(
                chunk_id=doc_chunk_id,
                scheme_id=scheme_id,
                scheme_code=scheme_code,
                scheme_name=scheme_name,
                scheme_version_id=version_id,
                source_id=source_id,
                source_url=source_url,
                section="Documents Required",
                content=docs_text,
                content_hash=cls.compute_sha256(docs_text),
                metadata={"document_count": doc_count},
            )
        )

        # 5. Application Process Chunk
        process_steps = version.get("applicationProcess", [])
        if process_steps:
            if isinstance(process_steps, str):
                proc_text = f"Application Procedure for {scheme_name}:\n{process_steps}\nOfficial Application Portal: {source_url}"
            else:
                proc_lines = [f"Application Procedure for {scheme_name}:"]
                for idx, step in enumerate(process_steps, 1):
                    proc_lines.append(f"{idx}. {step}")
                proc_lines.append(f"Official Application Portal: {source_url}")
                proc_text = "\n".join(proc_lines)

            proc_chunk_id = f"{scheme_code}_application_v{version.get('versionNumber', 1)}"
            chunks.append(
                SchemeChunk(
                    chunk_id=proc_chunk_id,
                    scheme_id=scheme_id,
                    scheme_code=scheme_code,
                    scheme_name=scheme_name,
                    scheme_version_id=version_id,
                    source_id=source_id,
                    source_url=source_url,
                    section="Application Process",
                    content=proc_text,
                    content_hash=cls.compute_sha256(proc_text),
                    metadata={"step_count": len(process_steps) if isinstance(process_steps, list) else 1},
                )
            )

        return chunks

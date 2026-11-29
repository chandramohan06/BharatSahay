"""
LLM Provider Abstraction for BharatSahay.
Supports Mock (Deterministic offline), Gemini, and OpenAI providers.
Never crashes if API key is not present; falls back cleanly.
"""
import abc
import os
import re
import urllib.request
import json
from typing import Dict, Any, Optional
from app.core.config import settings


class LLMProvider(abc.ABC):
    """Abstract base class for all LLM providers."""

    @abc.abstractmethod
    def generate(self, system_prompt: str, user_prompt: str) -> str:
        """Generate grounded text response."""
        pass

    @abc.abstractmethod
    def health_check(self) -> bool:
        """Check provider connectivity."""
        pass

    @abc.abstractmethod
    def get_model_info(self) -> Dict[str, Any]:
        """Return model metadata."""
        pass


class MockLLMProvider(LLMProvider):
    """
    Deterministic Grounded Mock Provider.
    Extracts statements directly from context blocks, creating high-fidelity,
    provably grounded responses with authentic citation anchors without hallucinations.
    Ideal for unit tests, offline development, and zero-cost fallback.
    """

    def generate(self, system_prompt: str, user_prompt: str) -> str:
        # Check if context contains evidence blocks
        evidence_blocks = re.findall(r"\[(cite-\d+)\]\s*Scheme:\s*([^\n\(]+).*?Verified Text:\s*([^\n\-\-]+)", user_prompt, re.DOTALL)
        
        if not evidence_blocks:
            return (
                "Based on the verified government records currently available in BharatSahay, "
                "no matching government schemes were found for your query. "
                "The available verified information does not establish any applicable benefits. "
                "Please verify directly with the relevant district or state department."
            )

        # Check for query context (Hindi/Hinglish detection)
        is_hindi_hinglish = any(term in user_prompt.lower() for term in ["kisan", "zameen", "mein", "hain", "ke liye", "kya", "unke", "father"])

        response_lines = []
        if is_hindi_hinglish:
            response_lines.append("Aapke dwara batayi gayi jaankari ke aadhar par, BharatSahay ke verified government record mein nimnlikhit yojanaayein mili hain:\n")
        else:
            response_lines.append("Based on the verified government records in the BharatSahay knowledge base, here are the matching schemes:\n")

        cited_schemes = set()
        for cite_id, scheme_name, text in evidence_blocks:
            scheme_key = scheme_name.strip()
            if scheme_key not in cited_schemes:
                cited_schemes.add(scheme_key)
                clean_text = text.strip().replace("\n", " ")
                # Truncate summary if long
                if len(clean_text) > 250:
                    clean_text = clean_text[:247] + "..."
                
                response_lines.append(f"**{scheme_key}** [{cite_id}]:")
                response_lines.append(f"- Verified Provision: {clean_text}")

        response_lines.append("\n**Important Notice:**")
        response_lines.append(
            "Final eligibility and benefit disbursal are subject to verification of original physical documents "
            "by designated government authorities. Please refer to the official citations provided above for complete details."
        )

        return "\n".join(response_lines)

    def health_check(self) -> bool:
        return True

    def get_model_info(self) -> Dict[str, Any]:
        return {
            "provider": "mock",
            "model": "bharatsahay-grounded-deterministic-v1",
            "status": "healthy",
            "deterministic": True
        }


class GeminiLLMProvider(LLMProvider):
    """Google Gemini LLM provider using REST endpoint without heavy dependencies."""

    def __init__(self, api_key: str, model: str = "gemini-1.5-flash"):
        self.api_key = api_key
        self.model = model

    def generate(self, system_prompt: str, user_prompt: str) -> str:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent?key={self.api_key}"
        payload = {
            "system_instruction": {
                "parts": [{"text": system_prompt}]
            },
            "contents": [
                {
                    "parts": [{"text": user_prompt}]
                }
            ],
            "generationConfig": {
                "temperature": 0.1,
                "maxOutputTokens": 1024,
            }
        }
        
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"}
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data["candidates"][0]["content"]["parts"][0]["text"]

    def health_check(self) -> bool:
        return bool(self.api_key)

    def get_model_info(self) -> Dict[str, Any]:
        return {
            "provider": "gemini",
            "model": self.model,
            "status": "active" if self.api_key else "missing_key"
        }


class OpenAILLMProvider(LLMProvider):
    """OpenAI LLM provider using REST endpoint."""

    def __init__(self, api_key: str, model: str = "gpt-4o-mini"):
        self.api_key = api_key
        self.model = model

    def generate(self, system_prompt: str, user_prompt: str) -> str:
        url = "https://api.openai.com/v1/chat/completions"
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            "temperature": 0.1,
            "max_tokens": 1024
        }
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {self.api_key}"
            }
        )
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data["choices"][0]["message"]["content"]

    def health_check(self) -> bool:
        return bool(self.api_key)

    def get_model_info(self) -> Dict[str, Any]:
        return {
            "provider": "openai",
            "model": self.model,
            "status": "active" if self.api_key else "missing_key"
        }


def get_llm_provider() -> LLMProvider:
    """Factory to retrieve configured LLM provider or fallback to deterministic mock."""
    provider_name = (settings.LLM_PROVIDER or "mock").lower()
    api_key = settings.LLM_API_KEY

    if provider_name == "gemini" and api_key:
        return GeminiLLMProvider(api_key=api_key, model=settings.LLM_MODEL or "gemini-1.5-flash")
    elif provider_name == "openai" and api_key:
        return OpenAILLMProvider(api_key=api_key, model=settings.LLM_MODEL or "gpt-4o-mini")
    
    # Safe deterministic fallback
    return MockLLMProvider()

# BharatSahay AI Service

FastAPI-based microservice responsible for natural language query processing, embeddings, RAG operations, and eligibility reasoning.

## Phase 1 Scope
In Phase 1, this service acts solely as a lightweight FastAPI service exposing health monitoring endpoints. No LLM models or vector databases are connected yet.

## Development Setup
```bash
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

## Endpoints
- `GET /health` - Health check status

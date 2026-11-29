# BharatSahay — AI Service Architecture (`apps/ai-service`)

## Technology Stack
- **Framework**: Python 3.11 + FastAPI
- **ASGI Server**: Uvicorn
- **Data Validation**: Pydantic v2 & Pydantic-Settings
- **Testing**: Pytest & HTTPX TestClient

## Directory Structure
```text
apps/ai-service/
├── app/
│   ├── api/          # FastAPI route handlers (/health)
│   ├── core/         # Pydantic configuration & environment settings
│   ├── schemas/      # Request & Response Pydantic models
│   ├── services/     # NLP & ML business logic (Phase 2+)
│   ├── utils/        # Helper utilities
│   └── main.py       # FastAPI application entry point
├── tests/            # Pytest test suite
├── requirements.txt  # Python package dependencies
└── README.md         # Component overview
```

## Phase 1 Scope
In Phase 1, the AI service acts as a standalone microservice exposing:
- `GET /health` returning `{"success": true, "service": "bharatsahay-ai-service", "status": "healthy"}`.

No LLM API keys or vector databases are enabled in Phase 1 to maintain architectural purity.

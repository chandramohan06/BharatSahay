from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "bharatsahay-ai-service"
    VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    PORT: int = 8000
    
    # Knowledge Base / MongoDB Connection
    MONGODB_URI: str = "mongodb://localhost:27017/bharatsahay"
    
    # LLM & Embedding Settings
    LLM_PROVIDER: str = "mock"  # mock | gemini | openai
    LLM_API_KEY: str = ""
    LLM_MODEL: str = "gemini-1.5-flash"
    EMBEDDING_MODEL: str = "sentence-transformers/all-MiniLM-L6-v2"
    VECTOR_STORE: str = "memory"  # memory | mongodb
    
    # Retrieval & ML Tuning
    TOP_K_RETRIEVAL: int = 6
    SIMILARITY_THRESHOLD: float = 0.25
    AI_REQUEST_TIMEOUT_SECONDS: float = 15.0
    ML_RECOMMENDATION_THRESHOLD: float = 0.15
    ML_INFERENCE_TIMEOUT_SECONDS: float = 10.0
    ENABLE_TRANSFORMER_EMBEDDINGS: bool = False  # Set true when >=2GB RAM + HuggingFace weights available
    EMBEDDING_CACHE_MAX_SIZE: int = 2000
    FEEDBACK_RANKING_TRAINED: bool = False  # Model 3 explicitly untrained until real signals accrue

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()

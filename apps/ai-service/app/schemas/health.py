from pydantic import BaseModel


class HealthResponse(BaseModel):
    success: bool
    service: str
    status: str

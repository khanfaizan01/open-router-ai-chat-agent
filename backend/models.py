from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field


class ReasoningConfig(BaseModel):
    enabled: bool | None = None
    effort: Literal["no_think", "low", "high"] | None = None


class ChatSettings(BaseModel):
    reasoning_effort: Literal["no_think", "low", "high"] = "low"
    temperature: float = Field(default=0.9, ge=0, le=2)
    max_tokens: int | None = Field(default=None, ge=1, le=32000)
    top_p: float = Field(default=1.0, ge=0, le=1)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=32000)
    session_id: str | None = None
    settings: ChatSettings | None = None


class ChatMessage(BaseModel):
    role: Literal["user", "assistant", "system"]
    content: str | None = None
    reasoning_details: list[Any] | None = None


class ChatResponse(BaseModel):
    session_id: str
    message: ChatMessage
    reasoning_text: str | None = None


class SessionResponse(BaseModel):
    session_id: str
    messages: list[ChatMessage]
    settings: ChatSettings


class CreateSessionRequest(BaseModel):
    settings: ChatSettings | None = None


class CreateSessionResponse(BaseModel):
    session_id: str
    settings: ChatSettings


class SessionSummary(BaseModel):
    session_id: str
    title: str
    created_at: datetime
    updated_at: datetime
    settings: ChatSettings


class ErrorResponse(BaseModel):
    detail: str

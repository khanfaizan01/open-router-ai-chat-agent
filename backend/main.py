import json
from typing import Any

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from config import settings
from models import (
    ChatMessage,
    ChatRequest,
    ChatResponse,
    ChatSettings,
    CreateSessionRequest,
    CreateSessionResponse,
    SessionResponse,
    SessionSummary,
)
from openrouter_client import openrouter_client
from session_store import session_store

app = FastAPI(title="HY3 Agent API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _resolve_settings(
    session_settings: ChatSettings,
    request_settings: ChatSettings | None,
) -> ChatSettings:
    if request_settings:
        return request_settings
    return session_settings


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "model": settings.openrouter_model,
        "api_key_configured": bool(settings.openrouter_api_key),
    }


@app.post("/api/sessions", response_model=CreateSessionResponse)
async def create_session(body: CreateSessionRequest | None = None):
    settings_obj = body.settings if body else None
    session = session_store.create(settings_obj)
    return CreateSessionResponse(
        session_id=session.session_id,
        settings=session.settings,
    )


@app.get("/api/sessions", response_model=list[SessionSummary])
async def list_sessions():
    return [session.to_summary() for session in session_store.list()]


@app.get("/api/sessions/{session_id}", response_model=SessionResponse)
async def get_session(session_id: str):
    session = session_store.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return SessionResponse(
        session_id=session.session_id,
        messages=session.to_chat_messages(),
        settings=session.settings,
    )


@app.delete("/api/sessions/{session_id}")
async def delete_session(session_id: str):
    removed = session_store.delete(session_id)
    if not removed:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"deleted": True, "session_id": session_id}


@app.post("/api/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    if not settings.openrouter_api_key:
        raise HTTPException(
            status_code=503,
            detail="OpenRouter API key is not configured. Add OPENROUTER_API_KEY to backend/.env",
        )

    session = session_store.get_or_create(request.session_id, request.settings)
    chat_settings = _resolve_settings(session.settings, request.settings)
    session.settings = chat_settings

    session.append_user(request.message)
    messages = session.get_messages()

    try:
        result = await openrouter_client.chat_completions(messages, chat_settings)
    except ValueError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except httpx.HTTPStatusError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    session.append_assistant(
        result.get("content"),
        result.get("reasoning_details"),
    )

    return ChatResponse(
        session_id=session.session_id,
        message=ChatMessage(
            role="assistant",
            content=result.get("content"),
            reasoning_details=result.get("reasoning_details"),
        ),
        reasoning_text=result.get("reasoning_text"),
    )


@app.post("/api/chat/stream")
async def chat_stream(request: ChatRequest):
    if not settings.openrouter_api_key:
        raise HTTPException(
            status_code=503,
            detail="OpenRouter API key is not configured. Add OPENROUTER_API_KEY to backend/.env",
        )

    session = session_store.get_or_create(request.session_id, request.settings)
    chat_settings = _resolve_settings(session.settings, request.settings)
    session.settings = chat_settings

    session.append_user(request.message)
    messages = session.get_messages()

    async def event_generator():
        content_parts: list[str] = []
        reasoning_details: list[Any] | None = None
        reasoning_text_parts: list[str] = []

        yield f"data: {json.dumps({'type': 'session', 'session_id': session.session_id})}\n\n"

        try:
            async for chunk in openrouter_client.chat_completions_stream(
                messages, chat_settings
            ):
                if chunk.get("content"):
                    content_parts.append(chunk["content"])
                if chunk.get("reasoning"):
                    reasoning_text_parts.append(chunk["reasoning"])
                if chunk.get("reasoning_details"):
                    reasoning_details = chunk["reasoning_details"]
                if chunk.get("reasoning_text"):
                    reasoning_text_parts.append(chunk["reasoning_text"])

                payload = {"type": "chunk", **chunk}
                yield f"data: {json.dumps(payload)}\n\n"

            full_content = "".join(content_parts) if content_parts else None
            full_reasoning_text = (
                "".join(reasoning_text_parts) if reasoning_text_parts else None
            )

            session.append_assistant(full_content, reasoning_details)

            done_payload = {
                "type": "done",
                "content": full_content,
                "reasoning_details": reasoning_details,
                "reasoning_text": full_reasoning_text,
            }
            yield f"data: {json.dumps(done_payload)}\n\n"
        except ValueError as exc:
            yield f"data: {json.dumps({'type': 'error', 'detail': str(exc)})}\n\n"
        except httpx.HTTPStatusError as exc:
            yield f"data: {json.dumps({'type': 'error', 'detail': str(exc)})}\n\n"
        except Exception as exc:
            yield f"data: {json.dumps({'type': 'error', 'detail': 'An unexpected error occurred'})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )

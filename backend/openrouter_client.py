import json
from typing import Any, AsyncIterator

import httpx

from config import settings
from models import ChatSettings


def _build_reasoning(settings: ChatSettings) -> dict[str, Any]:
    if settings.reasoning_effort == "no_think":
        return {"enabled": False}
    return {"enabled": True, "effort": settings.reasoning_effort}


def _extract_reasoning_text(reasoning_details: list[Any] | None) -> str | None:
    if not reasoning_details:
        return None

    parts: list[str] = []
    for item in reasoning_details:
        if isinstance(item, dict):
            if item.get("type") == "reasoning.text" and item.get("text"):
                parts.append(str(item["text"]))
            elif item.get("text"):
                parts.append(str(item["text"]))
            elif item.get("summary"):
                parts.append(str(item["summary"]))
        elif isinstance(item, str):
            parts.append(item)

    return "\n".join(parts) if parts else None


class OpenRouterClient:
    def __init__(self) -> None:
        self.base_url = settings.openrouter_base_url.rstrip("/")
        self.model = settings.openrouter_model
        self.api_key = settings.openrouter_api_key

    def _headers(self) -> dict[str, str]:
        return {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": settings.app_referer,
            "X-Title": settings.app_title,
        }

    def _build_payload(
        self,
        messages: list[dict[str, Any]],
        chat_settings: ChatSettings,
        stream: bool = False,
    ) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "model": self.model,
            "messages": messages,
            "reasoning": _build_reasoning(chat_settings),
            "temperature": chat_settings.temperature,
            "top_p": chat_settings.top_p,
        }
        if chat_settings.max_tokens is not None:
            payload["max_tokens"] = chat_settings.max_tokens
        if stream:
            payload["stream"] = True
        return payload

    async def chat_completions(
        self,
        messages: list[dict[str, Any]],
        chat_settings: ChatSettings,
    ) -> dict[str, Any]:
        if not self.api_key:
            raise ValueError("OPENROUTER_API_KEY is not configured")

        payload = self._build_payload(messages, chat_settings, stream=False)

        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(
                f"{self.base_url}/chat/completions",
                headers=self._headers(),
                json=payload,
            )
            if response.status_code >= 400:
                raise httpx.HTTPStatusError(
                    f"OpenRouter error: {response.text}",
                    request=response.request,
                    response=response,
                )
            data = response.json()

        choice = data["choices"][0]["message"]
        reasoning_details = choice.get("reasoning_details")
        return {
            "content": choice.get("content"),
            "reasoning_details": reasoning_details,
            "reasoning_text": _extract_reasoning_text(reasoning_details),
        }

    async def chat_completions_stream(
        self,
        messages: list[dict[str, Any]],
        chat_settings: ChatSettings,
    ) -> AsyncIterator[dict[str, Any]]:
        if not self.api_key:
            raise ValueError("OPENROUTER_API_KEY is not configured")

        payload = self._build_payload(messages, chat_settings, stream=True)

        async with httpx.AsyncClient(timeout=120.0) as client:
            async with client.stream(
                "POST",
                f"{self.base_url}/chat/completions",
                headers=self._headers(),
                json=payload,
            ) as response:
                if response.status_code >= 400:
                    body = await response.aread()
                    raise httpx.HTTPStatusError(
                        f"OpenRouter error: {body.decode()}",
                        request=response.request,
                        response=response,
                    )

                async for line in response.aiter_lines():
                    if not line or not line.startswith("data: "):
                        continue
                    data_str = line[6:].strip()
                    if data_str == "[DONE]":
                        break
                    try:
                        chunk = json.loads(data_str)
                    except json.JSONDecodeError:
                        continue

                    choice = chunk.get("choices", [{}])[0]
                    delta = choice.get("delta", {})
                    if delta:
                        yield {
                            "content": delta.get("content"),
                            "reasoning_details": delta.get("reasoning_details"),
                            "reasoning": delta.get("reasoning"),
                        }

                    message = choice.get("message")
                    if message:
                        yield {
                            "content": message.get("content"),
                            "reasoning_details": message.get("reasoning_details"),
                            "reasoning_text": _extract_reasoning_text(
                                message.get("reasoning_details")
                            ),
                            "done": True,
                        }


openrouter_client = OpenRouterClient()

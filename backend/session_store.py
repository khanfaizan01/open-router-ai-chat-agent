import uuid
from copy import deepcopy
from datetime import datetime, timezone
from itertools import count
from typing import Any

from models import ChatMessage, ChatSettings, SessionSummary


_session_order_counter = count(0)


class Session:
    def __init__(self, session_id: str, settings: ChatSettings | None = None):
        self.session_id = session_id
        self.settings = settings or ChatSettings()
        self._messages: list[dict[str, Any]] = []
        self.created_at = datetime.now(timezone.utc)
        self.updated_at = self.created_at
        self._sort_key = next(_session_order_counter)

    @property
    def title(self) -> str:
        for message in reversed(self._messages):
            if message.get("role") == "user" and message.get("content"):
                content = str(message["content"]).strip()
                if len(content) > 60:
                    return f"{content[:57]}..."
                return content
        return "New chat"

    def get_messages(self) -> list[dict[str, Any]]:
        return deepcopy(self._messages)

    def _touch(self) -> None:
        self.updated_at = datetime.now(timezone.utc)
        self._sort_key = next(_session_order_counter)

    def append_user(self, content: str) -> None:
        self._messages.append({"role": "user", "content": content})
        self._touch()

    def append_assistant(
        self,
        content: str | None,
        reasoning_details: list[Any] | None = None,
    ) -> None:
        message: dict[str, Any] = {"role": "assistant", "content": content}
        if reasoning_details is not None:
            message["reasoning_details"] = reasoning_details
        self._messages.append(message)
        self._touch()

    def to_chat_messages(self) -> list[ChatMessage]:
        return [
            ChatMessage(
                role=msg["role"],
                content=msg.get("content"),
                reasoning_details=msg.get("reasoning_details"),
            )
            for msg in self._messages
        ]

    def to_summary(self) -> SessionSummary:
        return SessionSummary(
            session_id=self.session_id,
            title=self.title,
            created_at=self.created_at,
            updated_at=self.updated_at,
            settings=self.settings,
        )


class InMemorySessionStore:
    def __init__(self) -> None:
        self._sessions: dict[str, Session] = {}

    def create(self, settings: ChatSettings | None = None) -> Session:
        session_id = str(uuid.uuid4())
        session = Session(session_id, settings)
        self._sessions[session_id] = session
        return session

    def get(self, session_id: str) -> Session | None:
        return self._sessions.get(session_id)

    def delete(self, session_id: str) -> bool:
        return self._sessions.pop(session_id, None) is not None

    def list(self) -> list[Session]:
        return sorted(self._sessions.values(), key=lambda item: item._sort_key, reverse=True)

    def get_or_create(
        self,
        session_id: str | None,
        settings: ChatSettings | None = None,
    ) -> Session:
        if session_id:
            existing = self.get(session_id)
            if existing:
                if settings:
                    existing.settings = settings
                return existing
        return self.create(settings)


session_store = InMemorySessionStore()

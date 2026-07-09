# HY3 OpenRouter Agent — Plan

## Layman explanation (how this works)

Think of this project as building your own **private ChatGPT-style app**, but powered by Tencent's **HY3** brain via **OpenRouter** (a service that lets you call many AI models through one API).

```mermaid
flowchart LR
    User[You in browser] --> AngularUI[Angular chat UI]
    AngularUI --> FastAPI[Python backend on your PC]
    FastAPI --> OpenRouter[OpenRouter API]
    OpenRouter --> HY3[tencent/hy3:free model]
    HY3 --> OpenRouter
    OpenRouter --> FastAPI
    FastAPI --> AngularUI
```

**In plain terms:**

1. **You type a question** in the Angular chat screen (like Copilot or ChatGPT).
2. **Angular sends your message to your own backend** — not directly to OpenRouter. This keeps your API key secret.
3. **The Python backend** packages your message, turns on HY3's "thinking" mode, and calls OpenRouter.
4. **HY3 thinks step-by-step** (reasoning) and writes an answer. The backend streams or returns that reply.
5. **The UI shows two things:** the model's **thinking trace** (collapsible panel) and the **final answer** in chat bubbles.
6. **On follow-up messages**, the backend **remembers the full conversation**, including `reasoning_details`, so HY3 can continue thinking from where it left off.

**Why a backend?** Your OpenRouter API key is like a password. If Angular called OpenRouter directly, anyone could steal it from browser DevTools. The backend is the safe middleman.

**Why HY3 free?** OpenRouter hosts `tencent/hy3:free` at $0 cost (subject to rate limits). It is a large reasoning model good for coding, analysis, and multi-step tasks.

---

## What capabilities the agent will have

### Phase 1 (MVP)

| Capability | What it means for you |
|---|---|
| **Multi-turn chat** | Back-and-forth conversation with memory of prior messages |
| **Visible reasoning** | See HY3's internal "thinking" before the final answer (toggle expand/collapse) |
| **Reasoning continuity** | Follow-up questions preserve `reasoning_details` so the model doesn't "forget" its thought process |
| **Streaming responses** | Answer appears word-by-word (typing effect) for a modern chat feel |
| **Configurable reasoning effort** | `no_think` / `low` / `high` — fast replies vs deep thinking |
| **Model parameters** | Temperature, max tokens, top_p — adjustable in a settings drawer |
| **Conversation sessions** | Start new chat, switch between recent chats (in-memory first) |
| **Secure API key handling** | Key in `.env` on server only; never sent to browser |

### Phase 2+ (future)

| Capability | Notes |
|---|---|
| **Tool calling** | HY3 supports `tools` / `tool_choice` — web search, calculators, custom functions |
| **File / image input** | OpenRouter `/messages` endpoint supports PDFs/images |
| **Persistent chat history** | SQLite or browser localStorage |
| **Export chat** | Download conversation as Markdown/JSON |

---

## Architecture

```mermaid
flowchart TB
    subgraph frontend [Angular Frontend - port 4200]
        ChatComponent[ChatComponent]
        ReasoningPanel[ReasoningPanel]
        SettingsDrawer[SettingsDrawer]
        ChatService[ChatService]
        ChatComponent --> ChatService
        ReasoningPanel --> ChatService
        SettingsDrawer --> ChatService
    end

    subgraph backend [FastAPI Backend - port 8000]
        ChatRouter["/api/chat"]
        StreamRouter["/api/chat/stream"]
        OpenRouterClient[OpenRouterClient]
        SessionStore[InMemorySessionStore]
        ChatRouter --> OpenRouterClient
        StreamRouter --> OpenRouterClient
        OpenRouterClient --> SessionStore
    end

    ChatService -->|HTTP SSE| StreamRouter
    ChatService -->|REST| ChatRouter
    OpenRouterClient -->|HTTPS| OR[openrouter.ai/api/v1/chat/completions]
```

### Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | **Angular 19+** + **Tailwind CSS** | Component model fits chat UI well |
| Animations | **@angular/animations** + Tailwind transitions | Message slide-in, typing dots, panel expand |
| Backend | **Python 3.11+ / FastAPI** | Async-friendly for streaming |
| HTTP client | `httpx` (async) | Streaming SSE from OpenRouter |
| Config | `python-dotenv` | `OPENROUTER_API_KEY` in `.env` |
| CORS | FastAPI middleware | Allow Angular dev origin |

---

## UI design (Copilot-style, animated)

**Layout:**
- Centered chat column (max-width ~768px) on a soft gradient background
- Top bar: app title, "New chat" button, settings gear
- Message area: user bubbles (right, accent color), assistant bubbles (left, neutral)
- Below assistant messages: **"Thinking" accordion** with monospace trace and fade-in animation
- Bottom: sticky input bar with send button, reasoning-effort dropdown
- Streaming: blinking cursor / pulse on last token; three-dot typing indicator while waiting

**Color palette:** Dark mode default — slate-900 background, indigo/violet accents.

---

## OpenRouter integration (core logic)

```python
messages = session.get_messages()  # includes prior reasoning_details
messages.append({"role": "user", "content": user_input})

response = await openrouter.chat_completions(
    model="tencent/hy3:free",
    messages=messages,
    reasoning={"enabled": True},
    stream=True,
)

session.append({
    "role": "assistant",
    "content": content,
    "reasoning_details": reasoning_details,
})
```

**Streaming:** Backend opens OpenRouter stream, forwards chunks to Angular via **Server-Sent Events (SSE)**.

---

## Implementation chunks

| Chunk | Status | Description |
|-------|--------|-------------|
| 1 | Done | Documentation, scaffold backend + frontend |
| 2 | Done | OpenRouterClient, session store, POST /api/chat |
| 3 | Done | Streaming SSE endpoint |
| 4 | Done | Angular chat UI core |
| 5 | Done | Reasoning panel, settings drawer |
| 6 | Done | Animations, error handling, polish |

---

## Environment setup

1. OpenRouter account at [openrouter.ai](https://openrouter.ai)
2. API key from OpenRouter dashboard
3. Create `backend/.env`:
   ```
   OPENROUTER_API_KEY=sk-or-v1-your-key-here
   OPENROUTER_MODEL=tencent/hy3:free
   ```
4. Python 3.11+ and Node.js 20+ installed locally

---

## Security notes

- Never commit `.env` or API keys
- CORS restricted to `http://localhost:4200` in dev
- Rate limits apply on OpenRouter free tier

---

## Success criteria

- Open `http://localhost:4200`, ask HY3 a question, watch it **think** and **answer** (streamed)
- Follow-up questions work with preserved reasoning context
- API key never appears in browser network tab

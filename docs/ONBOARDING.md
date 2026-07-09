# Onboarding — HY3 OpenRouter Agent

New here? This guide gets you from a clean checkout to a running app in about five
minutes, then shows the two most common ways to extend the project. For the full
architecture, read [`WORKSPACE.md`](../WORKSPACE.md); for the original plan, see
[`HY3-AGENT-PLAN.md`](HY3-AGENT-PLAN.md).

## What you're building

A private, ChatGPT-style chat app. The **Angular** UI sends messages to a **FastAPI**
backend, which calls Tencent's **HY3** reasoning model through **OpenRouter**. The
backend is the safe middleman — your OpenRouter API key never leaves the server, so it
never shows up in the browser's network tab.

```
Browser (Angular) → FastAPI (:8000) → OpenRouter → HY3 model
```

## Quick start (5 minutes)

### Prerequisites
- Python 3.11+
- Node.js 20+
- An OpenRouter API key (https://openrouter.ai/keys)

### 1. Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Windows — on Unix/macOS use: source venv/bin/activate
pip install -r requirements.txt
copy .env.example .env         # then open .env and paste your OPENROUTER_API_KEY
uvicorn main:app --reload --port 8000
```
Verify it's up: `curl http://localhost:8000/health` → should report `"status":"ok"`.

### 2. Frontend (separate terminal)
```bash
cd frontend
npm install
npm start                      # runs `ng serve`
```
Open http://localhost:4200. Ask HY3 a question and watch it think, then answer.

> Tip: the one file you must set up is `backend/.env`. Without `OPENROUTER_API_KEY`
> the backend starts but chat returns HTTP 503. The `.env` is gitignored — don't
> commit it.

## Project layout

```
backend/
  main.py              # All HTTP routes
  config.py            # Env-var settings (pydantic-settings)
  models.py            # Request/response/session models
  openrouter_client.py # Calls OpenRouter (normal + streaming)
  session_store.py     # In-memory chat history
  .env.example         # Copy to .env and fill in your key
frontend/src/app/
  core/services/chat.service.ts   # Every backend HTTP call
  core/models/chat.models.ts      # Shared TypeScript types
  features/chat/chat.component.ts  # Main chat screen
  shared/components/              # reasoning-panel, settings-drawer, typing-indicator
```

## How to add a backend endpoint

1. (Optional) Add a request/response model in `backend/models.py`.
2. Add a route function in `backend/main.py`, e.g.:
   ```python
   @app.get("/api/ping")
   async def ping():
       return {"pong": True}
   ```
3. If it needs the model, reuse `openrouter_client.py`; if it needs history, reuse
   `session_store.py`.
4. Test it: `curl http://localhost:8000/api/ping`.
5. If the frontend should call it, expose a method in `chat.service.ts`.

## How to add a frontend feature

1. Add/update types in `frontend/src/app/core/models/chat.models.ts`.
2. Add a method to `frontend/src/app/core/services/chat.service.ts` that calls the
   backend with `fetch` (see the existing `sendMessage` / `listSessions`).
3. Build a standalone component under `features/` or `shared/components/` and use it
   from `features/chat/chat.component.ts`.
4. Run `npm start` and try it in the browser.

## Where to change model & settings

| I want to change… | Edit |
|---|---|
| Which model is used | `OPENROUTER_MODEL` in `backend/.env` (default `tencent/hy3:free`) |
| My API key | `OPENROUTER_API_KEY` in `backend/.env` |
| Default temperature / reasoning effort / tokens | `ChatSettings` defaults in `backend/models.py` |
| Allowed frontend origin (CORS) | `CORS_ORIGINS` in `backend/.env` |
| UI app title / theme | `frontend/src/styles.css`, `app.component.*` |

## Troubleshooting

- **Backend won't start / chat 503**: your `OPENROUTER_API_KEY` in `backend/.env` is
  missing or empty.
- **CORS error in the browser**: ensure `CORS_ORIGINS` in `backend/.env` includes the
  URL you serve the frontend from (default `http://localhost:4200`).
- **Frontend can't reach backend**: the backend must be running on `:8000`; the URL is
  hard-coded as `API_BASE` in `chat.service.ts`.

## Where to go next

- Architecture & data models: [`WORKSPACE.md`](../WORKSPACE.md)
- Original feature plan: [`HY3-AGENT-PLAN.md`](HY3-AGENT-PLAN.md)
- AI-assistant guidance: [`../CLAUDE.md`](../CLAUDE.md)

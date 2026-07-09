# CLAUDE.md

Guidance for Claude Code when working in this repo. Keep commands and file paths
verified against the actual code — the human-facing onboarding guide is
[`docs/ONBOARDING.md`](docs/ONBOARDING.md).

## AI-assisted workflow

This repo ships a configured Claude Code setup — see [`.claude/README.md`](.claude/README.md)
for the full description. In short:
- **Permissions**: file reads/edits, read-only git, and running the app/tests are
  auto-approved. Mutating git, dependency installs, and deletions ask first. Secret
  files (`.env`, `.claude/settings.local.json`) are denied. **Never create commits** —
  prepare changes and leave committing to the user.
- **Hooks**: `protect-secrets.py` (blocks secret files), `format-on-edit.py`
  (formats edits if ruff/prettier are installed), `stop-reminder.sh` (pre-commit
  checklist).
- **Sub-agents**: `backend-dev`, `frontend-dev`, `code-reviewer`, `docs-maintainer`.
- **Commands**: `/run-dev` (start servers), `/sync-docs` (reconcile docs with code).
- After changing routes, env vars, models, or structure, run `/sync-docs`.

## Project at a glance

A private ChatGPT-style chat app: an **Angular** frontend talks to a **Python FastAPI**
backend, which proxies requests to Tencent's **HY3** model through **OpenRouter**. The
backend keeps the OpenRouter API key server-side so it never reaches the browser.

```
Browser (Angular) → FastAPI (:8000) → OpenRouter API → HY3 model
```

## Commands

### Backend (run from `backend/`)
- Create venv & install: `python -m venv venv`, then `venv\Scripts\activate` (Windows)
  or `source venv/bin/activate` (Unix), then `pip install -r requirements.txt`
- Run dev server: `uvicorn main:app --reload --port 8000`
- Health check: `curl http://localhost:8000/health`
- Create a session: `curl -X POST http://localhost:8000/api/sessions`
- Tests: `pytest` (in `backend/tests/`)

### Frontend (run from `frontend/`)
- Install: `npm install`
- Dev server: `npm start` (alias for `ng serve`) → http://localhost:4200
- Build: `npm run build`
- Tests: `npm test` (`ng test`, needs a browser/karma runner)

Note: there is **no** `ng lint` and **no** Flask in this project — do not suggest
`flask format/lint` or `ng lint`. Linting is not configured.

## Configuration

Copy `backend/.env.example` to `backend/.env` and set `OPENROUTER_API_KEY`. Variables
are loaded by `backend/config.py` via pydantic-settings (`.env` file, no prefix):

| Variable | Default | Notes |
|----------|---------|-------|
| `OPENROUTER_API_KEY` | — | Required; never committed |
| `OPENROUTER_MODEL` | `tencent/hy3:free` | Model slug |
| `OPENROUTER_BASE_URL` | `https://openrouter.ai/api/v1` | |
| `CORS_ORIGINS` | `http://localhost:4200` | Comma-separated list of origins |
| `APP_TITLE` | `HY3 Agent` | |
| `APP_REFERER` | `http://localhost:4200` | Sent to OpenRouter as referer |

## Architecture / key files (verified paths)

**backend/**
- `backend/main.py` — FastAPI app and all routes (`/health`, `/api/sessions*` CRUD,
  `/api/chat`, `/api/chat/stream`)
- `backend/config.py` — pydantic-settings `Settings` (env vars)
- `backend/models.py` — request/response/session Pydantic models
- `backend/openrouter_client.py` — OpenRouter HTTP client (normal + streaming)
- `backend/session_store.py` — in-memory session store (UUID ids, title, history)

**frontend/src/app/**
- `core/services/chat.service.ts` — all backend HTTP calls (fetch-based)
- `core/models/chat.models.ts` — shared TypeScript types
- `features/chat/chat.component.ts` — main chat screen
- `shared/components/reasoning-panel|settings-drawer|typing-indicator` — UI widgets

## Conventions
- Backend is async FastAPI; chat streaming uses Server-Sent Events
  (`text/event-stream`).
- Frontend uses standalone Angular components (no NgModules) + Tailwind CSS.
- Sessions are in-memory only (lost on restart) — see WORKSPACE.md "Future
  Enhancements".
- Reasoning is surfaced to the user via the `reasoning-panel` component.

## Security
- API key lives only in `backend/.env` (gitignored) — never commit it.
- `.claude/settings.local.json` holds a local OpenRouter key for Claude Code itself;
  it is gitignored — do not read or echo its contents into the repo or into output.
- CORS is restricted to the frontend origin(s) in `CORS_ORIGINS`.
- `session_id` is validated server-side before use (see `main.py`).

## Common tasks
- **Add a backend endpoint**: define a Pydantic model in `models.py`, add a route in
  `main.py`, and call supporting logic in `openrouter_client.py` / `session_store.py`.
- **Add a frontend call**: extend `core/services/chat.service.ts` and the types in
  `core/models/chat.models.ts`, then consume from a component.
- **Change the model or defaults**: edit `backend/.env` (model/key) or the field
  defaults in `backend/models.py` (`ChatSettings`) and `backend/config.py`.

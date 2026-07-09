# HY3 OpenRouter Agent

A private ChatGPT-style agent powered by Tencent's **HY3** model via [OpenRouter](https://openrouter.ai). Angular frontend + Python FastAPI backend.

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 20+
- OpenRouter API key ([get one here](https://openrouter.ai/keys))

### 1. Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
pip install -r requirements.txt
copy .env.example .env       # then add your API key
uvicorn main:app --reload --port 8000
```

### 2. Frontend

```bash
cd frontend
npm install
ng serve
```

Open [http://localhost:4200](http://localhost:4200).

## Architecture

```
Browser (Angular) → FastAPI (localhost:8000) → OpenRouter API → HY3 model
```

The API key stays on the server. The browser never sees it.

## Documentation

- [docs/ONBOARDING.md](docs/ONBOARDING.md) — set up the project and learn how to extend it (start here as a new dev)
- [docs/HY3-AGENT-PLAN.md](docs/HY3-AGENT-PLAN.md) — the full plan, capabilities, and implementation chunks
- [WORKSPACE.md](WORKSPACE.md) — architecture, data models, configuration, and security

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| POST | `/api/chat` | Non-streaming chat |
| POST | `/api/chat/stream` | Streaming chat (SSE) |
| POST | `/api/sessions` | Create new session |
| GET | `/api/sessions` | List all sessions |
| GET | `/api/sessions/{id}` | Get session messages |
| DELETE | `/api/sessions/{id}` | Delete a session |

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `OPENROUTER_API_KEY` | — | Your OpenRouter API key |
| `OPENROUTER_MODEL` | `tencent/hy3:free` | Model slug |
| `CORS_ORIGINS` | `http://localhost:4200` | Allowed frontend origins |

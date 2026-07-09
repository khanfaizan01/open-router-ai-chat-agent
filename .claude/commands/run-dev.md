---
description: Start the backend (FastAPI) and frontend (Angular) dev servers for local testing, with health checks.
argument-hint: "[backend | frontend | both]  (default: both)"
allowed-tools: Bash, Read
---

Start the local development environment for the HY3 OpenRouter Agent.

Target: **$1** (if empty, treat as `both`).

## Steps

1. **Preflight**
   - Confirm `backend/.env` exists. If not, tell the user to run
     `copy backend/.env.example backend/.env` and add `OPENROUTER_API_KEY`
     (do NOT read the .env contents — a hook blocks it).
   - Confirm `frontend/node_modules` exists; if not, note that `npm install` is
     needed (this requires their approval).

2. **Backend** (if target is `backend` or `both`)
   - From `backend/`, start: `uvicorn main:app --reload --port 8000`
     (run it in the background).
   - Health check: `curl http://localhost:8000/health` — expect
     `"status":"ok"`. If `api_key_configured` is false, warn the user.

3. **Frontend** (if target is `frontend` or `both`)
   - From `frontend/`, start: `npm start` (ng serve) in the background.
   - Tell the user to open http://localhost:4200.

4. **Report** the running URLs and how to stop the servers. Summarize any
   preflight problems found.

## Notes
- Both servers run under already-allowed permissions (`uvicorn`, `npm start`) — no
  prompt needed. Dependency installs are NOT auto-approved; propose the command and
  let the user approve.
- Do not commit anything.

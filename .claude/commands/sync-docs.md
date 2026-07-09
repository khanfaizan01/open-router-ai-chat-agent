---
description: Verify and update the documentation set (README, WORKSPACE, ONBOARDING, CLAUDE) against the actual code.
allowed-tools: Read, Edit, Grep, Glob, Bash, Task
---

Bring the docs back in sync with the code for the HY3 OpenRouter Agent.

Delegate this to the **docs-maintainer** sub-agent (it knows the doc set and the
sources of truth). If delegating, launch it; otherwise perform the steps yourself.

## What to verify (code is the source of truth)

1. **Endpoints** — extract every route from `backend/main.py` and confirm the
   tables in `README.md` and `WORKSPACE.md` list exactly those (method + path).
2. **Environment variables** — compare `backend/config.py` `Settings` and
   `backend/.env.example` against the env-var tables in `README.md`, `WORKSPACE.md`,
   and `CLAUDE.md`.
3. **Project structure** — check the tree in `WORKSPACE.md` and the paths in
   `CLAUDE.md` against the real `backend/` and `frontend/src/app/` layout.
4. **Models / defaults** — confirm `ChatSettings` defaults in `WORKSPACE.md` match
   `backend/models.py`.
5. **Commands** — confirm documented commands match `frontend/package.json` scripts
   and `backend/requirements.txt` (e.g. no `ng lint`/Flask references).

## Output
- Apply edits so all four docs agree with the code.
- Summarize each change (file + what drifted). If everything was already accurate,
  say so explicitly.
- Do not commit — leave that to the user.

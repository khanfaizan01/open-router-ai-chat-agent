# AI-Assisted Development Workflow

This folder configures how Claude Code works in the HY3 OpenRouter Agent repo:
permissions, automated hooks, specialist sub-agents, and slash commands. It is
committed so every contributor gets the same setup. Personal secrets live in
`settings.local.json`, which is gitignored.

## Contents

```
.claude/
├── settings.json          # Permissions + hook wiring (committed, team-wide)
├── settings.local.json    # Personal env/secrets (gitignored — never commit)
├── hooks/
│   ├── protect-secrets.py # PreToolUse: block reads/edits of .env & local settings
│   ├── format-on-edit.py  # PostToolUse: auto-format edited files (graceful skip)
│   └── stop-reminder.sh   # Stop: end-of-turn checklist
├── agents/
│   ├── backend-dev.md     # FastAPI/Python specialist
│   ├── frontend-dev.md    # Angular/TypeScript specialist
│   ├── code-reviewer.md   # Diff review: correctness + secret-leak checks
│   └── docs-maintainer.md # Keeps README/WORKSPACE/ONBOARDING/CLAUDE in sync
└── commands/
    ├── run-dev.md         # /run-dev  — start backend + frontend
    └── sync-docs.md       # /sync-docs — reconcile docs with code
```

## Permissions model

Auto-approved (no prompt):
- Reading/searching files and editing/writing files (`Read`, `Grep`, `Glob`,
  `Edit`, `Write`).
- Read-only git: `status`, `diff`, `log`, `show`, `branch`, `fetch`, `ls-files`.
- Running the app and tests: `uvicorn`, `pytest`, `npm start`, `npm run build`,
  `ng serve/build/test`, and local `curl` health checks.

Always asks first:
- Any mutating git — `add`, `commit`, `push`, `pull`, `merge`, `rebase`, `reset`,
  `checkout`, `stash`, `clean`, etc.
- Dependency changes — `pip install`, `npm install`/`ci`, uninstalls.
- File deletion / moves — `rm`, `rmdir`, `mv`.

Hard-denied:
- Reading or editing `backend/.env`, any `.env`, and `.claude/settings.local.json`
  (defense-in-depth alongside the secret-protection hook).

Claude never creates commits — it prepares changes and leaves committing to you.

## Hooks (run automatically by the harness)

- **protect-secrets.py** (PreToolUse on Read/Edit/Write/Grep/Glob): denies any
  operation targeting `.env`, `.env.*`, or `.claude/settings.local.json`.
- **format-on-edit.py** (PostToolUse on Write/Edit): formats the edited file with
  ruff (`.py`) or prettier (web files) **only if installed** — otherwise skips
  silently. No new dependencies are required.
- **stop-reminder.sh** (Stop): prints a pre-commit checklist (review diff, run
  tests, run `/sync-docs` if the API surface changed).

Manage or disable these anytime via the `/hooks` menu.

## Sub-agents

Invoke by asking for them (e.g. "use backend-dev to add an endpoint") or let Claude
delegate automatically:
- **backend-dev** — add/modify FastAPI endpoints, Pydantic models, OpenRouter/session
  logic, backend tests.
- **frontend-dev** — standalone Angular components, `ChatService` calls, Tailwind UI,
  streaming.
- **code-reviewer** — reviews the diff for correctness and secret leaks before you
  commit (read-only).
- **docs-maintainer** — reconciles the doc set with the code.

## Slash commands

- **/run-dev [backend|frontend|both]** — preflight checks + start the dev servers.
- **/sync-docs** — verify and update docs against the code (delegates to
  docs-maintainer).

## Typical feature loop

1. `/run-dev` to bring the app up.
2. Ask **backend-dev** and/or **frontend-dev** to implement the change.
3. Ask **code-reviewer** to review the diff.
4. `/sync-docs` if endpoints, env vars, models, or structure changed.
5. Review and commit yourself (Claude will not commit).

## Dependencies

- Hooks require **Python 3** (present in this environment) and **bash**. They do not
  require `jq`.
- Formatting is optional: install `ruff` in the backend venv and/or `prettier` in
  the frontend to activate `format-on-edit.py`.

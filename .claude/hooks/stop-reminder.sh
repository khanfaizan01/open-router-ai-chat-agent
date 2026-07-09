#!/usr/bin/env bash
# Stop hook: show a short end-of-turn checklist reminder to the user.
# Outputs JSON with a systemMessage field (displayed in the UI, not to the model).
set -uo pipefail
cat <<'JSON'
{"systemMessage": "Turn complete. Before committing: (1) review the diff, (2) run backend `pytest` / frontend `npm test` if code changed, (3) run /sync-docs if endpoints, env vars, or structure changed. Git commits are left to you."}
JSON
exit 0

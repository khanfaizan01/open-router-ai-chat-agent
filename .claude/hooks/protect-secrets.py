#!/usr/bin/env python3
"""PreToolUse hook: block any read/edit of secret files.

Reads the tool-call JSON from stdin. If the target file matches a secret
pattern (.env, .env.*, or .claude/settings.local.json), denies the call so
API keys and local secrets can never be surfaced or modified by the agent.
"""
import json
import os
import re
import sys

SECRET_PATTERNS = [
    re.compile(r"(^|[/\\])\.env$"),
    re.compile(r"(^|[/\\])\.env\.[A-Za-z0-9_]+$"),
    re.compile(r"(^|[/\\])\.claude[/\\]settings\.local\.json$"),
]


def main() -> int:
    raw = sys.stdin.read()
    try:
        data = json.loads(raw) if raw.strip() else {}
    except json.JSONDecodeError:
        return 0

    tool_name = data.get("tool_name", "")
    if tool_name not in ("Read", "Edit", "Write", "Grep", "Glob", "MultiEdit"):
        return 0

    path = ""
    inp = data.get("tool_input", {}) or {}
    path = inp.get("file_path") or inp.get("path") or inp.get("pattern") or ""

    # Normalize and strip a leading project dir prefix if present.
    path = path.replace("\\", "/")
    norm = path
    cwd = os.getcwd().replace("\\", "/")
    if norm.startswith(cwd + "/"):
        norm = norm[len(cwd) + 1:]

    for pat in SECRET_PATTERNS:
        if pat.search(norm):
            out = {
                "decision": "deny",
                "reason": (
                    f"Refusing to touch secret file '{norm}'. "
                    "Edit it manually and keep it out of version control."
                ),
            }
            print(json.dumps(out))
            return 0

    return 0


if __name__ == "__main__":
    sys.exit(main())

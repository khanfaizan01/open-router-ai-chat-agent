#!/usr/bin/env python3
"""PostToolUse hook (Write|Edit): auto-format the file the agent just edited.

GRACEFUL SKIP: formatters run only if already available (project-local venv /
node_modules first, then PATH). If neither ruff nor prettier is installed, the
file is left untouched. Never blocks the turn (always exits 0).
"""
import json
import os
import shutil
import subprocess
import sys


def find_ruff(project_dir: str) -> str | None:
    candidates = [
        os.path.join(project_dir, "backend", ".venv", "Scripts", "ruff.exe"),
        os.path.join(project_dir, "backend", ".venv", "bin", "ruff"),
        os.path.join(project_dir, "backend", "venv", "Scripts", "ruff.exe"),
        os.path.join(project_dir, "backend", "venv", "bin", "ruff"),
    ]
    for c in candidates:
        if os.path.isfile(c):
            return c
    return shutil.which("ruff")


def find_prettier(project_dir: str) -> str | None:
    base = os.path.join(project_dir, "frontend", "node_modules", ".bin")
    for name in ("prettier.cmd", "prettier"):
        c = os.path.join(base, name)
        if os.path.isfile(c):
            return c
    return shutil.which("prettier")


def main() -> int:
    raw = sys.stdin.read()
    try:
        data = json.loads(raw) if raw.strip() else {}
    except json.JSONDecodeError:
        return 0

    inp = data.get("tool_input", {}) or {}
    resp = data.get("tool_response", {}) or {}
    file_path = inp.get("file_path") or resp.get("filePath") or ""
    if not file_path or not os.path.isfile(file_path):
        return 0

    project_dir = os.environ.get("CLAUDE_PROJECT_DIR", os.getcwd())
    ext = os.path.splitext(file_path)[1].lower()

    try:
        if ext == ".py":
            ruff = find_ruff(project_dir)
            if ruff:
                subprocess.run([ruff, "format", file_path], capture_output=True)
        elif ext in (".ts", ".js", ".html", ".css", ".json", ".md"):
            prettier = find_prettier(project_dir)
            if prettier:
                subprocess.run([prettier, "--write", file_path], capture_output=True)
    except Exception:
        pass  # never block the turn

    return 0


if __name__ == "__main__":
    sys.exit(main())

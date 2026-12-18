#!/usr/bin/env bash
set -euo pipefail

# Silently load workspace .env if present (never echo secret values).
if [ -f ".env" ]; then
  set -a
  # shellcheck disable=SC1091
  . "./.env"
  set +a
fi

SKILL_DIR="${LAST30DAYS_SKILL_DIR:-$HOME/.gemini/config/skills/last30days}"
SAVE_DIR="${AI_RADAR_SAVE_DIR:-/tmp/freshmind-ai-radar}"
mkdir -p "$SAVE_DIR"

LAST30DAYS_PYTHON="${LAST30DAYS_PYTHON:-}"
if [ -z "$LAST30DAYS_PYTHON" ]; then
  for candidate in /opt/homebrew/bin/python3 python3.14 python3.13 python3.12 python3; do
    if command -v "$candidate" >/dev/null 2>&1 && "$candidate" -I -c 'import sys; raise SystemExit(0 if sys.version_info >= (3, 12) else 1)' 2>/dev/null; then
      LAST30DAYS_PYTHON="$candidate"
      break
    fi
  done
fi

if [ -z "$LAST30DAYS_PYTHON" ] && command -v uv >/dev/null 2>&1; then
  uv_py="$(uv python find '>=3.12' 2>/dev/null || true)"
  if [ -n "$uv_py" ] && [ -x "$uv_py" ]; then
    LAST30DAYS_PYTHON="$uv_py"
  fi
fi

if [ -z "$LAST30DAYS_PYTHON" ]; then
  echo "ERROR: Python 3.12+ is required for last30days.py" >&2
  exit 1
fi

exec "$LAST30DAYS_PYTHON" "$SKILL_DIR/scripts/last30days.py" --save-dir="$SAVE_DIR" "$@"


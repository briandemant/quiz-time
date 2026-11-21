#!/usr/bin/env bash

set -euo pipefail

if ! command -v node >/dev/null 2>&1 || ! command -v pnpm >/dev/null 2>&1; then
  echo "Error: Install Node.js and pnpm before running this script." >&2
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

if [[ ! -x node_modules/.bin/next ]]; then
  echo "Error: Run npm ci to install the project dependencies first." >&2
  exit 1
fi

mkdir -p ".data/audio"

# Use the installed dependencies without creating a pnpm lockfile.
export pnpm_config_verify_deps_before_run=false

echo "Starting development server on http://localhost:3000 (reloads on code changes)"
echo "Press Ctrl-C to stop."
echo "Put sound files in: $SCRIPT_DIR/.data/audio"

exec pnpm run dev --port 3000

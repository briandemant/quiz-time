#!/usr/bin/env bash

set -euo pipefail

if ! command -v docker >/dev/null 2>&1; then
  echo "Error: Docker is not installed or not in PATH." >&2
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

mkdir -p ".data/audio"

if docker compose version >/dev/null 2>&1; then
  COMPOSE_CMD=(docker compose)
elif command -v docker-compose >/dev/null 2>&1; then
  COMPOSE_CMD=(docker-compose)
else
  echo "Error: Docker Compose is not available." >&2
  echo "Install Docker Compose v2 (docker compose) or v1 (docker-compose)." >&2
  exit 1
fi

echo "Starting server in foreground on http://localhost:3000"
echo "Press Ctrl-C to stop."
echo "Put sound files in: $SCRIPT_DIR/.data/audio"

"${COMPOSE_CMD[@]}" up --build

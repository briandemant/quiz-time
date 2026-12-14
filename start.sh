#!/usr/bin/env bash

set -euo pipefail

if ! command -v node >/dev/null 2>&1 || ! command -v docker >/dev/null 2>&1; then
  echo "Error: Install Node.js and Docker before running this script." >&2
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

if [[ ! -x node_modules/.bin/next ]]; then
  echo "Error: Run npm ci to install the project dependencies first." >&2
  exit 1
fi

mkdir -p ".data/audio"

redis_name="quiz-time-redis-$$"
server_pid=

# Stop only the processes started by this run, including on startup failure.
cleanup() {
  if [[ -n "$server_pid" ]]; then
    kill "$server_pid" 2>/dev/null || true
    wait "$server_pid" 2>/dev/null || true
  fi
  docker stop "$redis_name" >/dev/null 2>&1 || true
}
trap cleanup EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

docker run --detach --rm --name "$redis_name" --publish 127.0.0.1::6379 \
  --tmpfs /data redis:7-alpine redis-server --save '' --appendonly no >/dev/null

for attempt in {1..50}; do
  if [[ "$(docker exec "$redis_name" redis-cli ping 2>/dev/null)" == PONG ]]; then
    break
  fi
  if [[ "$attempt" == 50 ]]; then
    echo "Error: The local Redis container did not become ready." >&2
    exit 1
  fi
  sleep 0.1
done

redis_address=$(docker port "$redis_name" 6379/tcp)
export QUIZ_LOCAL_REDIS_URL="redis://$redis_address"
port=${PORT:-3000}

echo "Starting development server on http://localhost:$port (reloads on code changes)"
echo "Press Ctrl-C to stop."
echo "Put sound files in: $SCRIPT_DIR/.data/audio"

node node_modules/next/dist/bin/next dev --port "$port" &
server_pid=$!
wait "$server_pid"

#!/usr/bin/env bash
set -euo pipefail

for tool in node ffmpeg; do
  if ! command -v "$tool" >/dev/null 2>&1; then
    printf 'Missing required tool: %s\n' "$tool" >&2
    exit 1
  fi
done

cd "$(dirname "${BASH_SOURCE[0]}")"
folder=.data/quiz-downloads
clips=$(node -e 'for (const [points, times] of Object.entries(require("./src/lib/speedrun-durations.json"))) for (const seconds of times) console.log(points, seconds, Math.round(seconds * 1000))')

while read -r points seconds milliseconds; do
  track="$folder/cat-1-$points.mp3"
  clip="$folder/cat-1-$points-clip-$milliseconds.wav"
  if [[ ! -s "$track" ]]; then
    printf 'Missing Speedrun track: %s\n' "$track" >&2
    exit 1
  fi
  # Publish each clip only after FFmpeg has finished writing it.
  ffmpeg -hide_banner -loglevel error -nostdin -y -i "$track" -map 0:a:0 \
    -t "$seconds" -c:a pcm_s16le "$clip.$$.tmp.wav"
  mv "$clip.$$.tmp.wav" "$clip"
done <<< "$clips"

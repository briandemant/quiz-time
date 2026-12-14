#!/usr/bin/env bash
set -euo pipefail
trap 'exit 130' INT

for tool in yt-dlp ffmpeg ffprobe; do
  if ! command -v "$tool" >/dev/null 2>&1; then
    printf 'Missing required tool: %s\n' "$tool" >&2
    exit 1
  fi
done

repo_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
output_dir="$repo_dir/.data/quiz-downloads"
mkdir -p "$output_dir"
failed=0

# Use the quiz question IDs and keep the two Karaoke versions separate.
while read -r name video_id; do
  mp3="$output_dir/$name.mp3"
  if [[ -s "$mp3" ]]; then
    printf 'Already downloaded: %s.mp3\n' "$name"
    continue
  fi
  if [[ -e "$mp3" ]]; then
    printf 'Empty file: move %s aside before retrying.\n' "$mp3" >&2
    failed=1
    continue
  fi
  download_dir="$output_dir"
  if [[ "$name" == cat-2-* ]]; then
    download_dir=$(mktemp -d "$output_dir/$name-source.XXXXXX")
  fi
  downloaded_mp3="$download_dir/$name.mp3"
  if ! yt-dlp --no-playlist --no-overwrites --extract-audio --audio-format mp3 \
    --embed-metadata --output "$download_dir/$name.%(ext)s" "https://www.youtube.com/watch?v=$video_id" </dev/null \
    || [[ ! -s "$downloaded_mp3" ]]; then
    printf 'Download failed: %s (%s)\n' "$name" "$video_id" >&2
    failed=1
    continue
  fi
  if [[ "$name" == cat-2-* ]]; then
    seek=0
    filters=()
    case "$name" in
      cat-2-100-original) seek=13; filters=(-af 'afade=t=in:st=0:d=2') ;;
      cat-2-500-original) seek=10; filters=(-af 'afade=t=in:st=0:d=3') ;;
    esac
    if ffmpeg -hide_banner -loglevel error -nostdin -n -ss "$seek" -i "$downloaded_mp3" \
      -map 0:a:0 -t 60 ${filters[@]+"${filters[@]}"} -c:a libmp3lame -q:a 2 "$download_dir/trimmed.mp3"; then
      mv "$download_dir/trimmed.mp3" "$mp3"
    else
      printf 'Trim failed: %s\n' "$name" >&2
      failed=1
    fi
  fi
done <<'SONGS'
cat-1-100 E8gmARGvPlI
cat-1-200 fRyhqobl0sk
cat-1-300 InirRv-mJOs
cat-1-400 dlfo7DnTE2Y
cat-1-500 5w9Vv_US_xE
cat-2-100-karaoke 7BsPUa56WTU
cat-2-200-karaoke KPef-TD9Iuk
cat-2-300-karaoke 6MMJU3l1UyI
cat-2-400-karaoke ht4y5YbmZf0
cat-2-500-karaoke IuRFu-PtvXw
cat-2-100-original ZnDmmiiFSUU
cat-2-200-original nlR0MkrRklg
cat-2-300-original 0bhsXykXxfg
cat-2-400-original LUjn3RpkcKY
cat-2-500-original EM2Fnp_qnE8
SONGS

printf 'Download folder: %s\n' "$output_dir"
exit "$failed"

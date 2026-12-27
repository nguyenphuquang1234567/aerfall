#!/bin/sh
set -eu
if [ -n "${POLAR:-}${SHOWCASE:-}" ]; then
  export ICE_TAKE="${ICE_TAKE:-work/record/ice-hard/live}"
  ICE_FILM="${ICE_FILM:-Aerfall-Ice-Queen-Hard.mp4}"
fi
dir=${ICE_TAKE:-work/record/ice}
VIDEO=1 node qa/ice/play.mjs
ffmpeg -y -loglevel error -f concat -safe 0 -i "$dir/list.txt" -ss "$(cat "$dir/offset.txt")" -i "$dir/audio.webm" -vf "fps=60,format=yuv420p" -c:v libx264 -threads 5 -preset veryfast -crf 16 -maxrate 16000k -bufsize 26M -c:a aac -b:a 192k -movflags +faststart -shortest "${ICE_FILM:-Aerfall-Ice-Queen.mp4}"

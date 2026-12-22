#!/bin/sh
set -eu
node qa/sayo/record.mjs "$@"
dir=work/record/sayo/video
out=Aerfall-Sayo.mp4
if [ "${1:-}" = --ink ]; then
  dir=work/record/sayo/ink
  out=Aerfall-Sayo-Ink.mp4
  if [ "${2:-}" = --touch ]; then
    dir=work/record/sayo/ink-touch
    out=Aerfall-Sayo-Ink-Touch.mp4
  fi
fi
ffmpeg -y -loglevel error -f concat -safe 0 -i "$dir/list.txt" -ss "$(cat "$dir/offset.txt")" -i "$dir/audio.webm" -vf "fps=60,format=yuv420p" -c:v libx264 -threads 4 -preset veryfast -crf 18 -maxrate 7100k -bufsize 10M -c:a aac -b:a 192k -movflags +faststart -shortest "$out"
ffprobe -v error -show_entries stream=codec_name,duration,width,height -of compact "$out"

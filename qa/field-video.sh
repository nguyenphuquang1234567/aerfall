#!/bin/sh
set -eu
node qa/record-field.mjs "$@"
dir=work/record/expedition
out=Aerfall-Expeditions.mp4
if [ "${1-}" = "--creatures" ]; then
  dir=work/record/monsters
  out=Aerfall-Monsters.mp4
fi
if [ "${1-}" = "--falls" ]; then
  dir=work/record/defeat
  out=Aerfall-Falls.mp4
fi
ffmpeg -y -loglevel error -f concat -safe 0 -i "$dir/list.txt" -ss "$(cat "$dir/offset.txt")" -i "$dir/audio.webm" -vf "fps=60,format=yuv420p" -c:v libx264 -threads 4 -preset veryfast -crf 17 -c:a aac -b:a 192k -movflags +faststart -shortest "$out"
ffprobe -v error -show_entries stream=codec_name,duration,width,height -of compact "$out"

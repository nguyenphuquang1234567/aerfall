#!/bin/sh
set -eu
dir=work/record/veyra/video
out=Aerfall-Veyra.mp4
rate=7100k
buf=10M
if [ "${1:-}" = "--orrery" ]; then
  dir=work/record/veyra/orbit/take
  out=Aerfall-Veyra-Midnight-Orrery.mp4
  rate=26000k
  buf=40M
  node qa/veyra/record.mjs --orrery
else
  node qa/veyra/record.mjs
fi
ffmpeg -y -loglevel error -f concat -safe 0 -i "$dir/list.txt" -ss "$(cat "$dir/offset.txt")" -i "$dir/audio.webm" -vf "fps=60,format=yuv420p" -c:v libx264 -threads 4 -preset veryfast -crf 18 -maxrate "$rate" -bufsize "$buf" -c:a aac -b:a 192k -movflags +faststart -shortest "$out"
ffprobe -v error -show_entries stream=codec_name,duration,width,height -of compact "$out"

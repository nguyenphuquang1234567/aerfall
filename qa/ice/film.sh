#!/bin/sh
set -eu
dir=work/record/ice
VIDEO=1 node qa/ice/play.mjs
ffmpeg -y -loglevel error -f concat -safe 0 -i "$dir/list.txt" -ss "$(cat "$dir/offset.txt")" -i "$dir/audio.webm" -vf "fps=60,format=yuv420p" -c:v libx264 -threads 5 -preset veryfast -crf 17 -maxrate 12500k -bufsize 22M -c:a aac -b:a 192k -movflags +faststart -shortest Aerfall-Ice-Queen.mp4

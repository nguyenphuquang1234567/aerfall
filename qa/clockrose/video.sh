#!/bin/sh
set -eu
node qa/clockrose/record.mjs
dir=work/record/clockrose/video
out=Aerfall-Mirelle.mp4
ffmpeg -y -loglevel error -f concat -safe 0 -i "$dir/list.txt" -ss "$(cat "$dir/offset.txt")" -i "$dir/audio.webm" -vf "fps=60,format=yuv420p" -c:v libx264 -threads 4 -preset fast -crf 18 -maxrate 11M -bufsize 16M -c:a aac -b:a 192k -movflags +faststart -shortest "$out"
ffprobe -v error -show_entries stream=codec_name,duration,width,height -of compact "$out"

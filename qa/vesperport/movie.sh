#!/bin/sh
set -eu
dir=work/record/port/movie
out=Vesperport.mp4
PORTURL="file://$PWD/Vesperport.html?qa" node qa/vesperport/live.mjs record
ffmpeg -y -loglevel error -f concat -safe 0 -i "$dir/list.txt" -ss "$(cat "$dir/offset.txt")" -i "$dir/audio.webm" -vf "fps=60,format=yuv420p" -c:v libx264 -threads 4 -preset veryfast -crf 17 -maxrate 9500k -bufsize 14M -c:a aac -b:a 192k -movflags +faststart -shortest "$out"
ffprobe -v error -show_entries stream=codec_name,duration,width,height -of compact "$out"

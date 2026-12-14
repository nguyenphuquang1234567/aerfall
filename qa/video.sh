#!/bin/sh
set -eu
clip=Aerfall.mp4
if [ "${1:-}" = --viridia ]; then clip=Aerfall-Viridia.mp4; fi
if [ "${1:-}" = --vesper ]; then clip=Aerfall-Vesper.mp4; fi
if [ "${1:-}" = --tide ]; then clip=Aerfall-Tideglass.mp4; fi
if [ "${1:-}" = --running ]; then clip=Aerfall-Run.mp4; fi
if [ "${1:-}" = --sword ]; then clip=Aerfall-Nightbloom.mp4; fi
node qa/record.mjs "$@"
ffmpeg -y -loglevel error -f concat -safe 0 -i work/record/list.txt -ss "$(cat work/record/offset.txt)" -i work/record/audio.webm -vf "fps=60,format=yuv420p" -c:v libx264 -threads 4 -preset veryfast -crf 16 -c:a aac -b:a 192k -movflags +faststart -shortest "$clip"
ffprobe -hide_banner "$clip"

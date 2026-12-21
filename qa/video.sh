#!/bin/sh
set -eu
clip=Aerfall.mp4
dir=work/record
if [ "${1:-}" = --aporia-vfx ]; then
  case "${2:-}" in
    --touch) clip=Aerfall-Aporia-VFX-Touch.mp4; dir=work/record/aporia/vfx/mobile-film ;;
    --portrait) clip=Aerfall-Aporia-VFX-Portrait.mp4; dir=work/record/aporia/vfx/portrait-film ;;
    *) clip=Aerfall-Aporia-VFX.mp4; dir=work/record/aporia/vfx/film ;;
  esac
fi
if [ "${1:-}" = --kasane-duel ]; then clip=Aerfall-Kasane-Duel.mp4; dir=work/record/kasane/duel; fi
if [ "${1:-}" = --kasane ]; then
  clip=Aerfall-Kasane.mp4; dir=work/record/kasane/film
  if [ "${2:-}" = --touch ]; then clip=Aerfall-Kasane-Touch.mp4; dir=work/record/kasane/mobile-film; fi
fi
if [ "${1:-}" = --aporia ]; then
  clip=Aerfall-Aporia.mp4; dir=work/record/aporia/film
  if [ "${2:-}" = --touch ]; then clip=Aerfall-Aporia-Touch.mp4; dir=work/record/aporia/mobile-film; fi
fi
if [ "${1:-}" = --cindermaw ]; then clip=Aerfall-Cindermaw.mp4; dir=work/record/cinder/film; fi
if [ "${1:-}" = --viridia ]; then clip=Aerfall-Viridia.mp4; fi
if [ "${1:-}" = --vesper ]; then clip=Aerfall-Vesper.mp4; fi
if [ "${1:-}" = --tide ]; then clip=Aerfall-Tideglass.mp4; fi
if [ "${1:-}" = --running ]; then clip=Aerfall-Run.mp4; fi
if [ "${1:-}" = --sword ]; then clip=Aerfall-Nightbloom.mp4; fi
node qa/record.mjs "$@"
ffmpeg -y -loglevel error -f concat -safe 0 -i "$dir/list.txt" -ss "$(cat "$dir/offset.txt")" -i "$dir/audio.webm" -vf "fps=60,format=yuv420p" -c:v libx264 -threads 4 -preset veryfast -crf 16 -c:a aac -b:a 192k -movflags +faststart -shortest "$clip"
ffprobe -hide_banner "$clip"

#!/bin/sh
set -eu
clip=Aerfall.mp4
dir=work/record
case "${1:-}" in
  --fulmen-run|--fulmen|--fulmen-finale|--fulmen-duel|--fulmen-clear)
    stem=Aerfall-Fulmen
    dir=work/record/fulmen
    case "$1" in
      --fulmen-run) stem=$stem-Run; dir=$dir/stride ;;
      --fulmen-finale) stem=$stem-Finale; dir=$dir/finale ;;
      --fulmen-clear) stem=$stem-Ilyra; dir=$dir/clear ;;
      --fulmen-duel) stem=$stem-Duel; dir=$dir/duel ;;
      *) dir=$dir/film ;;
    esac
    case "${2:-}" in
      --portrait) stem=$stem-Portrait; dir=$dir-portrait ;;
      --touch) stem=$stem-Touch; dir=$dir-touch ;;
      *) if [ -n "${NOBLOOM:-}" ]; then stem=$stem-Ink; dir=$dir-ink; fi ;;
    esac
    clip=$stem.mp4 ;;
esac
if [ "${1:-}" = --vela-clear ]; then clip=Aerfall-Vela-Ilyra.mp4; dir=work/record/vela/clear; fi
if [ "${1:-}" = --vela-finale ]; then
  case "${2:-}" in
    --touch) clip=Aerfall-Vela-Finale-Touch.mp4; dir=work/record/vela/finale-touch ;;
    --portrait) clip=Aerfall-Vela-Finale-Portrait.mp4; dir=work/record/vela/finale-portrait ;;
    *)
      clip=Aerfall-Vela-Finale.mp4; dir=work/record/vela/finale
      if [ -n "${NOBLOOM:-}" ]; then clip=Aerfall-Vela-Finale-Ink.mp4; dir=work/record/vela/finale-ink; fi
      ;;
  esac
fi
if [ "${1:-}" = --vela-run ]; then clip=Aerfall-Vela-Run.mp4; dir=work/record/vela/running; fi
if [ "${1:-}" = --vela-field ]; then clip=Aerfall-Vela-Field.mp4; dir=work/record/vela/field-film; fi
if [ "${1:-}" = --vela-duel ]; then clip=Aerfall-Vela-Duel.mp4; dir=work/record/vela/duel; fi
if [ "${1:-}" = --vela ]; then
  case "${2:-}" in
    --touch) clip=Aerfall-Vela-Touch.mp4; dir=work/record/vela/mobile-film ;;
    --portrait) clip=Aerfall-Vela-Portrait.mp4; dir=work/record/vela/portrait-film ;;
    *) clip=Aerfall-Vela.mp4; dir=work/record/vela/film ;;
  esac
fi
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

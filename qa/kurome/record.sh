set -eu
if [ -n "${MUSICBOX:-}${NEEDLES:-}${MASQUE:-}${KINGDOM:-}" ]; then export THREADCUT=1; fi
dir=work/record/kurome/take
video=Aerfall-Kurome-Requiem.mp4
if [ -n "${THREADCUT:-}" ]; then
  revision=carmine
  label=Carmine
  if [ -n "${MUSICBOX:-}" ]; then revision=musicbox; label=Musicbox; fi
  if [ -n "${BASELINE:-}" ] && [ -n "${MUSICBOX:-}" ]; then revision=before-box; label=BeforeBox; fi
  if [ -n "${NEEDLES:-}" ]; then
    revision=needles; label=Needles
    if [ -n "${BASELINE:-}" ]; then revision=before-needles; label=BeforeNeedles; fi
  fi
  if [ -n "${MASQUE:-}" ]; then revision=masque; label=Masque; fi
  if [ -n "${KINGDOM:-}" ]; then revision=kingdom; label=Kingdom-of-the-Dead; fi
  if [ -n "${TOUCH:-}" ]; then revision=$revision-mobile; fi
  dir=work/record/kurome/$revision-take
  video=Aerfall-Kurome-$label${TOUCH:+-Mobile}.mp4
fi
node qa/kurome/record.mjs
set --
if [ -n "${THREADCUT:-}" ]; then
  # End before the director starts the next normal attack.
  stop=$(node -p "require('./qa/kurome/$revision-metrics.json').kingdom.first + 17.05")
  set -- -t "$stop"
fi
ffmpeg -y -loglevel error -f concat -safe 0 -i "$dir/list.txt" -ss "$(cat "$dir/offset.txt")" -i "$dir/audio.webm" "$@" -vf fps=60 -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -shortest "$video"

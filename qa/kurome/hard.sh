set -e
if [ -n "$ALL_HITS" ] && { [ -z "$RETAINERS" ] || [ -n "$CONTACT$TOUCH" ]; }; then
  echo "ALL_HITS requires RETAINERS on desktop without CONTACT" >&2
  exit 1
fi
if [ -n "$CONTACT" ] && { [ -z "$RETAINERS" ] || [ -n "$TOUCH" ]; }; then
  echo "CONTACT requires RETAINERS on desktop" >&2
  exit 1
fi
if [ -n "$RETAINERS" ] && [ -n "$FULL$SISTERS" ]; then
  echo "Choose RETAINERS on its own or with TOUCH" >&2
  exit 1
fi
dir=work/record/kurome/hard-live
out=Aerfall-Kurome-Hard.mp4
if [ -n "$TOUCH" ]; then dir=work/record/kurome/hard-touch;out=Aerfall-Kurome-Hard-Touch.mp4;fi
fps=60
if [ -n "$FULL" ]; then dir=work/record/kurome/hard-duel;out=Aerfall-Kurome-Hard-Duel.mp4;fps=30;fi
node qa/kurome/hard.mjs
start=0
if [ -n "$SWEET" ]; then
  dir=work/record/kurome/sweet-live
  if [ -n "$TOUCH" ]; then dir=work/record/kurome/sweet-touch;fi
  out="Aerfall-Kurome-Sweet-Madness${TOUCH:+-Touch}.mp4"
  if [ -n "$RUN" ] && [ -z "$TOUCH" ]; then dir=work/record/kurome/sweet-run;out=Aerfall-Kurome-Sweet-Madness-Hard.mp4;fi
  start=$(node -p "Math.max(0, require('./'+process.argv[1]+'.json').heir.first-.14)" "$dir")
fi
if [ -n "$PHANTOM" ]; then
  dir=work/record/kurome/phantom-live
  if [ -n "$TOUCH" ]; then dir=work/record/kurome/phantom-touch;fi
  out="Aerfall-Kurome-Phantom-Requiem${TOUCH:+-Touch}.mp4"
  start=$(node -p "Math.max(0, require('./'+process.argv[1]+'.json').phantom.first-.09)" "$dir")
fi
if [ -n "$RETAINERS" ]; then
  dir=work/record/kurome/retainers-live
  if [ -n "$TOUCH" ]; then dir=work/record/kurome/retainers-touch;fi
  out="Aerfall-Kurome-Three-Before-Me${TOUCH:+-Touch}.mp4"
  if [ -n "$CONTACT" ]; then dir=work/record/kurome/retainers-contact; out=Aerfall-Kurome-Three-Before-Me-Contact.mp4; fi
  if [ -n "$ALL_HITS" ]; then dir=work/record/kurome/retainers-all; out=Aerfall-Kurome-Three-Before-Me-All.mp4; fi
  start=$(node -p "Math.max(0, require('./'+process.argv[1]+'.json').retainers.first-.09)" "$dir")
fi
if [ -n "$SISTERS" ] && [ -z "$FULL" ]; then
  # Keep the first half-second of runway and the entire recovery in sync.
  start=$(node -p "Math.max(0, require('./'+process.argv[1]+'.json').sisters.first-.55)" "$dir")
  out="Aerfall-Eternal-Sisterhood-V4${TOUCH:+-Touch}.mp4"
fi
ffmpeg -nostdin -y -loglevel error -f concat -safe 0 -i "$dir/list.txt" -ss "$(cat "$dir/offset.txt")" -i "$dir/audio.webm" -ss "$start" -vf fps=$fps -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -shortest "$out"

set -e
if [ -n "$STANDING" ] && { [ -z "$MOTH" ] || [ -n "$CONTACT$TOUCH" ]; }; then
  echo "STANDING requires MOTH on desktop without CONTACT" >&2
  exit 1
fi
if [ -n "$CONTACT" ] && { [ -z "$MOTH" ] || [ -n "$TOUCH" ]; }; then
  echo "CONTACT requires MOTH on desktop" >&2
  exit 1
fi
if [ -n "$MOTH" ] && [ -n "$FULL$SISTERS" ]; then
  echo "Choose MOTH on its own or with TOUCH" >&2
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
if [ -n "$MOTH" ]; then
  dir=work/record/kurome/moth-live
  if [ -n "$TOUCH" ]; then dir=work/record/kurome/moth-touch;fi
  out="Aerfall-Kurome-Deaths-Head-Silk${TOUCH:+-Touch}.mp4"
  if [ -n "$CONTACT" ]; then dir=work/record/kurome/moth-contact; out=Aerfall-Kurome-Deaths-Head-Silk-Contact.mp4; fi
  if [ -n "$STANDING" ]; then dir=work/record/kurome/moth-still; out=Aerfall-Kurome-Deaths-Head-Silk-Hit.mp4; fi
  start=$(node -p "Math.max(0, require('./'+process.argv[1]+'.json').moth.first-.09)" "$dir")
fi
if [ -n "$SISTERS" ] && [ -z "$FULL" ]; then
  # Keep the first half-second of runway and the entire recovery in sync.
  start=$(node -p "Math.max(0, require('./'+process.argv[1]+'.json').sisters.first-.55)" "$dir")
  out="Aerfall-Eternal-Sisterhood-V4${TOUCH:+-Touch}.mp4"
fi
ffmpeg -nostdin -y -loglevel error -f concat -safe 0 -i "$dir/list.txt" -ss "$(cat "$dir/offset.txt")" -i "$dir/audio.webm" -ss "$start" -vf fps=$fps -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -shortest "$out"

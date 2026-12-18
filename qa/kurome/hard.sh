set -e
dir=work/record/kurome/hard-live
out=Aerfall-Kurome-Hard.mp4
if [ -n "$TOUCH" ]; then dir=work/record/kurome/hard-touch;out=Aerfall-Kurome-Hard-Touch.mp4;fi
fps=60
if [ -n "$FULL" ]; then dir=work/record/kurome/hard-duel;out=Aerfall-Kurome-Hard-Duel.mp4;fps=30;fi
node qa/kurome/hard.mjs
start=0
if [ -n "$SISTERS" ] && [ -z "$FULL" ]; then
  # Keep the first half-second of runway and the entire recovery in sync.
  start=$(node -p "Math.max(0, require('./'+process.argv[1]+'.json').sisters.first-.55)" "$dir")
  out="Aerfall-Eternal-Sisterhood-V4${TOUCH:+-Touch}.mp4"
fi
ffmpeg -nostdin -y -loglevel error -f concat -safe 0 -i "$dir/list.txt" -ss "$(cat "$dir/offset.txt")" -i "$dir/audio.webm" -ss "$start" -vf fps=$fps -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -shortest "$out"

set -e
dir=work/record/kurome/hard-live
out=Aerfall-Kurome-Hard.mp4
if [ -n "$TOUCH" ]; then dir=work/record/kurome/hard-touch;out=Aerfall-Kurome-Hard-Touch.mp4;fi
fps=60
if [ -n "$FULL" ]; then dir=work/record/kurome/hard-duel;out=Aerfall-Kurome-Hard-Duel.mp4;fps=30;fi
node qa/kurome/hard.mjs
ffmpeg -nostdin -y -loglevel error -f concat -safe 0 -i "$dir/list.txt" -ss "$(cat "$dir/offset.txt")" -i "$dir/audio.webm" -vf fps=$fps -c:v libx264 -preset fast -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -shortest "$out"

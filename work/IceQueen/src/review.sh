#!/bin/zsh
set -e
cd "$(dirname "$0")/.."
blender=/Applications/Blender.app/Contents/MacOS/Blender
skill="$HOME/.codex/skills/blender-asset-qa/scripts"
mkdir -p qa/review preview
for mode in random wire; do
  "$blender" -b --factory-startup --python-exit-code 1 'Ice Queen.blend' -P "$skill/review_shots.py" -- --objects Body Head Hair --views front right back three_quarter --mode "$mode" --res 530 --out "$PWD/qa/review/$mode.png" > "qa/review/$mode.log" 2>&1
done
"$blender" -b --factory-startup --python-exit-code 1 'Ice Queen.blend' -P src/orbit.py -- roll > qa/orbit.log 2>&1
ffmpeg -hide_banner -loglevel error -y -framerate 30 -i 'qa/motion/Full%04d.png' -framerate 30 -i 'qa/motion/Close%04d.png' -filter_complex '[0:v][1:v]hstack=inputs=2,scale=out_color_matrix=bt709,format=yuv420p' -c:v libx264 -preset fast -crf 14 -pix_fmt yuv420p -movflags +faststart -colorspace bt709 -color_primaries bt709 -color_trc bt709 -an 'preview/Ice Queen 360.mp4'
ffprobe -v error -show_entries stream=width,height,codec_name,duration,nb_frames -of json 'preview/Ice Queen 360.mp4'
ffmpeg -v error -i 'preview/Ice Queen 360.mp4' -f null -

#!/bin/zsh
set -e
cd "$(dirname "$0")/.."
blender=/Applications/Blender.app/Contents/MacOS/Blender
skill="$HOME/.codex/skills/blender-asset-qa/scripts"
mkdir -p qa/review preview qa/frames
for mode in random wire; do
  "$blender" -b --factory-startup --python-exit-code 1 'Ice Queen v2.blend' -P "$skill/review_shots.py" -- --objects Body Head Hair --views front right back three_quarter --mode "$mode" --res 440 --out "$PWD/qa/review/$mode.png" > "qa/review/$mode.log" 2>&1
done
for n in before after; do
  file="../Ice Queen.blend"
  if [[ "$n" == after ]];then file="Ice Queen v2.blend";fi
  "$blender" -b --factory-startup --python-exit-code 1 "$file" -P src/views.py -- "$n" full shot1 shot2 neck chin temple back lowSide front under bend > "qa/$n-show.log" 2>&1
done
for n in shot1 shot2 neck chin temple back bend;do
  ffmpeg -v error -y -i "qa/before/$n.png" -i "qa/after/$n.png" -filter_complex "[0:v]pad=iw+6:ih:0:0:color=0x142033[orig];[orig][1:v]hstack=inputs=2" -frames:v 1 "preview/${n/back/Nape}.png"
done
ffmpeg -v error -y -i preview/shot1.png -i preview/shot2.png -i preview/neck.png -filter_complex "[0:v]pad=iw:ih+6:0:0:color=0x142033[one];[1:v]pad=iw:ih+6:0:0:color=0x142033[two];[one][two][2:v]vstack=inputs=3,scale=1320:-2:flags=lanczos" -frames:v 1 'preview/Before and After.png'
"$blender" -b --factory-startup --python-exit-code 1 'Ice Queen v2.blend' -P src/proof.py -- video > qa/proof.log 2>&1
ffmpeg -loglevel error -y -framerate 30 -i 'qa/frames/view%04d.png' -vf 'scale=out_color_matrix=bt709,format=yuv420p' -c:v libx264 -preset fast -crf 14 -pix_fmt yuv420p -movflags +faststart -colorspace bt709 -color_primaries bt709 -color_trc bt709 -an 'preview/Ice Queen v2.mp4'
ffmpeg -v error -i 'preview/Ice Queen v2.mp4' -f null -
ffmpeg -v error -y -i 'preview/Ice Queen v2.mp4' -vf "select='not(mod(n,30))',scale=336:-2,tile=4x3" -frames:v 1 qa/video.png
ffprobe -v error -show_entries stream=width,height,codec_name,duration,nb_frames -of json 'preview/Ice Queen v2.mp4'

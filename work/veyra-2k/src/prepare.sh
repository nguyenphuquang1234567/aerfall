#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
mkdir -p bake qa
ffmpeg -loglevel error -y -pattern_type glob -i 'clay/*.png' -filter_complex "color=white:s=384x384,format=rgb24[bg];[0:v]scale=384:384:flags=lanczos[fg];[bg][fg]overlay=shortest=1:format=rgb,tile=8x6" -frames:v 1 qa/Clay-48.png
sips -Z 2048 qa/Clay-48.png --out bake/survey.png >/dev/null
sips -Z 1152 qa/Clay-48.png --out bake/survey-sm.png >/dev/null
for f in clay/{00,04,08,12,16,32}_*.png; do
 j=$(basename "$f" | cut -c1-2)
 ffmpeg -loglevel error -y -i "$f" -filter_complex "color=white:s=2048x2048,format=rgb24[bg];[bg][0:v]overlay=shortest=1:format=rgb" -frames:v 1 bake/base-$j.png
 ffmpeg -loglevel error -y -i "$f" -vf "alphaextract,lut=y='if(gt(val,127),255,0)'" -frames:v 1 bake/mask-$j.png
done

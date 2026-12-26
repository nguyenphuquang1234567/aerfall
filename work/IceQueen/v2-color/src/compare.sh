#!/bin/zsh
set -e
cd "$(dirname "$0")/.."
dir=qa/shape
ffmpeg -loglevel error -y -i "$dir/before-three.png" -i "$dir/after-three.png" -i "$dir/before-profile.png" -i "$dir/after-profile.png" -filter_complex '[0:v][1:v][2:v][3:v]xstack=inputs=4:layout=0_0|718_0|0_718|718_718:fill=0x29374c[grid]' -map '[grid]' -frames:v 1 'preview/Nose - Before and After.png'
ffmpeg -loglevel error -y -i "$dir/before-face.png" -i "$dir/after-face.png" -i "$dir/before-silhouette.png" -i "$dir/after-silhouette.png" -filter_complex '[0:v][1:v][2:v][3:v]xstack=inputs=4:layout=0_0|902_0|0_902|902_902:fill=0x29374c[grid]' -map '[grid]' -frames:v 1 'preview/Face - Before and After.png'

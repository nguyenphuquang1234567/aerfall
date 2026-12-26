#!/bin/zsh
set -e
cd "$(dirname "$0")/.."
mkdir -p qa/frames preview
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 'Ice Queen v3.blend' -P src/orbit3.py -- final >qa/orbit.log 2>&1
ffmpeg -v error -y -framerate 30 -i qa/frames/Hair%04d.png -framerate 30 -i qa/frames/Look%04d.png -filter_complex "[0:v]pad=iw+4:ih:0:0:color=0x101b2f[p];[p][1:v]hstack=inputs=2,scale=out_color_matrix=bt709,format=yuv420p" -c:v libx264 -threads 6 -crf 14 -preset fast -pix_fmt yuv420p -movflags +faststart -colorspace bt709 -color_primaries bt709 -color_trc bt709 -an 'preview/Hair 360.mp4'
ffmpeg -v error -i 'preview/Hair 360.mp4' -f null -
ffmpeg -v error -y -i 'preview/Hair 360.mp4' -vf "select='not(mod(n,30))',scale=396:-2,tile=3x4" -frames:v 1 qa/video.png
ffprobe -v error -show_entries stream=width,height,codec_name,duration,nb_frames -of json 'preview/Hair 360.mp4'

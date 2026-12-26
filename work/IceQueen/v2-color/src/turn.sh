#!/bin/zsh
set -e
cd "$(dirname "$0")/.."
mkdir -p cache/orbit
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 'Ice Queen v2 Color.blend' -P src/turn.py >qa/orbit.log 2>&1
ffmpeg -v error -y -framerate 30 -i cache/orbit/Full%04d.png -framerate 30 -i cache/orbit/Detail%04d.png -filter_complex '[0:v]pad=iw+2:ih:0:0:color=0x152039[p];[p][1:v]hstack=inputs=2,crop=1920:1080,scale=out_color_matrix=bt709,format=yuv420p' -c:v libx264 -threads 5 -crf 14 -preset fast -pix_fmt yuv420p -movflags +faststart -colorspace bt709 -color_primaries bt709 -color_trc bt709 -an 'preview/Ice Queen v2 Color.mp4'
ffmpeg -v error -i 'preview/Ice Queen v2 Color.mp4' -f null -
ffmpeg -v error -y -i 'preview/Ice Queen v2 Color.mp4' -vf "select='not(mod(n,25))',scale=408:-2,tile=3x4" -frames:v 1 qa/video.png
ffprobe -v error -show_entries stream=width,height,codec_name,duration,nb_frames -of json 'preview/Ice Queen v2 Color.mp4' |tee qa/movie.json

#!/bin/sh
set -eu
"${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --factory-startup --python-exit-code 1 -P work/skymeasure/studio.py
"${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --factory-startup work/skymeasure/Thien-Xich.blend --python-exit-code 1 -P qa/skymeasure/check_blend.py
node_modules/.bin/prettier --write src/skymeasure/plant.js

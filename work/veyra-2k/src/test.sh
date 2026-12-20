#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
python3 src/export.py --quick
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P src/shoot.py -- after "$@" > bake/after.log 2>&1
for f in "$@"; do
 n=$(printf "%02d" "$f")
 sips -Z 960 "qa/after-$n.png" --out "bake/after-$n.png" >/dev/null
done

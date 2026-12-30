#!/bin/sh
set -eu
blender=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
"$blender" -b --factory-startup --python-exit-code 1 -P work/undertow/studio.py -- zephyr
"$blender" -b --factory-startup --python-exit-code 1 -P work/zephyr/wake.py

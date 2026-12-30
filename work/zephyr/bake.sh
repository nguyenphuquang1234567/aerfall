#!/bin/sh
set -eu
"${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --factory-startup --python-exit-code 1 -P work/undertow/studio.py -- zephyr

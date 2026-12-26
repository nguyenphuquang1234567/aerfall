#!/bin/zsh
set -e
cd "$(dirname "$0")/.."
blender=/Applications/Blender.app/Contents/MacOS/Blender
function run_color_job() {
 "$blender" -b --factory-startup --python-exit-code 1 'Ice Queen v2 Color.blend' "$@"
}
"$blender" -b --factory-startup --python-exit-code 1 'Ice Queen v2 - Nose Fix.blend' -P src/finish.py >qa/save.log 2>&1
run_color_job -P src/export.py >qa/export.log 2>&1
run_color_job -P src/show.py -- test flat Low Neck 'No Hair' Hand 'Other Hand' Boots Above Dress Profile Close >qa/checks.log 2>&1
run_color_job -P src/show.py -- Portrait Front Rear Angle Profile Close Look 'No Hair' >qa/renders.log 2>&1

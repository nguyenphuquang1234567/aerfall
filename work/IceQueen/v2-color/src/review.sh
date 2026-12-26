#!/bin/zsh
set -e
cd "$(dirname "$0")/.."
function run_color_job() {
 /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 'Ice Queen v2 Color.blend' "$@"
}
run_color_job -P src/verify_color.py >qa/verify.log 2>&1
head -10 qa/validation.json
for mode in random wire;do
run_color_job -P "$HOME/.codex/skills/blender-asset-qa/scripts/review_shots.py" -- --objects Body Head Hair --views front right back three_quarter --mode "$mode" --res 480 --out "$PWD/qa/review/$mode.png" > "qa/review/$mode.log" 2>&1
done

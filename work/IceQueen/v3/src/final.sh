#!/bin/zsh
set -e
cd "$(dirname "$0")/.."
function run_b3() {
  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 'Ice Queen v3.blend' "$@"
}
run_b3 -P src/audit.py > qa/audit.log 2>&1
head -8 qa/validation.json
tail -10 qa/audit.log
run_b3 -P src/verify_parts.py >qa/obj.log 2>&1
cmp ../v2/parts/Body.obj parts/Body.obj
cmp ../v2/parts/Head.obj parts/Head.obj
tail -8 qa/obj.log
for mode in random wire; do
  run_b3 -P "$HOME/.codex/skills/blender-asset-qa/scripts/review_shots.py" -- --objects Body Head Hair --views front right back three_quarter --mode "$mode" --res 500 --out "$PWD/qa/review/$mode.png" > "qa/review/$mode.log" 2>&1
done
run_b3 -P src/views.py -- now full side back flow angle three fullside stem cap face view rear low under front >qa/now.log 2>&1
run_b3 -P src/edgeview.py -- now >qa/nowwire.log 2>&1
run_b3 -P src/studio.py -- Portrait Front Rear >qa/studio.log 2>&1
tail -6 qa/studio.log

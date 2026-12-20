#!/bin/bash
# Build a preview from the installed assets. Leave the originals in place.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p bake/soft-fringe/staged
python3 src/geometry.py > bake/geometry.txt
python3 src/chart.py > bake/charts.txt
python3 src/fringe.py
bash src/build.sh fringe-finish output/Veyra-BaseColor-2K.png bake/soft-fringe/staged/Veyra-BaseColor-2K.png
python3 src/stage-fringe.py
node src/game-arms.mjs --stage-fringe

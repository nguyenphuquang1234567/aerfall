#!/bin/bash
# Local rebuild from archived Gemini outputs. Never issues API requests.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p bake output qa
python3 src/geometry.py > bake/geometry.txt
python3 src/chart.py > bake/charts.txt
bash src/build.sh inspect | tee bake/accuracy.txt
python3 src/fringe.py
node src/hair-sources.mjs
bash src/build.sh harmonize
bash src/build.sh layers
node src/layers.mjs
bash src/build.sh locks-project
bash src/build.sh locks
cp bake/hair48/colors.bin bake/hair48/guide.bin
bash src/build.sh transfer
bash src/build.sh paint 3
bash src/build.sh fringe-finish output/Veyra-BaseColor-2K.png output/Veyra-BaseColor-2K.png
python3 src/export.py
node src/pack.mjs
node src/pack-splats.mjs

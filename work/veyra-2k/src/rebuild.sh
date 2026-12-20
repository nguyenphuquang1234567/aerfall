#!/bin/bash
# Local rebuild from the six archived Gemini outputs. Never issues API requests.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p bake output qa
python3 src/geometry.py > bake/geometry.txt
python3 src/chart.py > bake/charts.txt
bash src/build.sh inspect | tee bake/accuracy.txt
bash src/build.sh paint 3
python3 src/export.py
node src/pack.mjs

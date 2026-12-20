#!/bin/sh
set -eu
mkdir -p work/record/port
export APP=${APP:-http://127.0.0.1:5191/}
export PORTURL="${APP}?mode=sandbox&qa"
node qa/vesperport/route.mjs
node qa/vesperport/live.mjs
node qa/vesperport/live.mjs touch
node qa/vesperport/live.mjs raw
node qa/vesperport/dawn.mjs
node qa/vesperport/hunt.mjs
node qa/vesperport/voices.mjs
node qa/vesperport/citizens.mjs
PORTURL="" node qa/vesperport/aim.mjs
node qa/vesperport/witness.mjs
node qa/vesperport/endurance.mjs > work/record/port/endurance.json

#!/bin/bash
# tools/dev/houses/win.sh: how long Microsoft's compiler (Direct3D) needs for the shaders of the houses, in ms; the browsers of Windows use it.
# Needs what tools/windows-shaders/run.sh needs, and Xvfb.
cd "$(dirname "$0")/../../.." || exit 1
S=${THAI:-$HOME/thai}
node tools/dev/houses/glsl.mjs --win | grep -v ' ok '
pgrep -f 'Xvfb :9 ' >/dev/null || { Xvfb :9 -ac -screen 0 800x600x24 >/dev/null 2>&1 & sleep 1; }
DISPLAY=:9 JOBS=1 SHADERS=$S/work/houses-glsl/win LIMIT=${LIMIT:-3000} bash tools/windows-shaders/run.sh 2>&1 | grep -v -i authoriz

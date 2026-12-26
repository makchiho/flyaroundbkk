#!/bin/bash
# Several kinds in one pose, each filling its frame: tools/dev/animals/kinds.sh out.png "yaw,pitch" DIST pose kind kind ...
# DIST in lengths of the animal (2.2 shows all of it), pose may be ''. SET=1: another coat.
cd "$(dirname "$0")/../../.." || exit 1
T=$(mktemp -d); O=$1; A=$2; Q=$3; P=$4; shift 4; F=()
for k in "$@"; do
  V=$(node -e "import('$PWD/js/th/animals/kinds/index.js').then((m) => { const K = m.KINDS['$k']; console.log('$A,' + K.size * $Q + ',0,' + K.height * .5 + ',0'); })")
  nice node tools/animals/look.mjs "$k" "$T/$k.png" --set "${SET:-0}" --pose "$P" --n 1 --w 460 --h 380 "$V" >/dev/null || echo "FAIL $k"; F+=("$T/$k.png")
done
python3 tools/dev/animals/tile.py "$O" "${F[@]}"; rm -r "$T"

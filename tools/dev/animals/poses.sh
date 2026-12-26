#!/bin/bash
# One kind in several poses, side by side, without a browser: tools/dev/animals/poses.sh KIND out.png "yaw,pitch,dist,x,y,z" pose pose ...
# pose: a name from the kind's `poses`, "v1.2@.25" (walking at 1.2 m/s, phase .25) or "{ y: -.5, neck: .1 }". SET=2 another coat, LOD=1 coarser.
cd "$(dirname "$0")/../../.." || exit 1
T=$(mktemp -d); K=$1; O=$2; V=$3; shift 3; i=0; F=()
for p in "$@"; do nice node tools/animals/look.mjs "$K" "$T/$i.png" --lod "${LOD:-0}" --set "${SET:-0}" --pose "$p" --n 1 --w 460 --h 380 "$V" >/dev/null; F+=("$T/$i.png"); i=$((i + 1)); done
python3 tools/dev/animals/tile.py "$O" "${F[@]}"; rm -r "$T"

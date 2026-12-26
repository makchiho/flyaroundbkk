#!/bin/bash
# tools/dev/ayutthaya/sketch.sh PLACE OUT.png [--level 0|1|2] [--w --h --n] [--solids 1] "eye(x,y,z, tx,ty,tz, field)" "look(x,y,z, dist,turn,tilt,field)" ...
# A drawing of one place without a browser; prints the triangles of every part.
cd "$(dirname "$0")/../../.." && p=$1 o=$(realpath -m "$2") && shift 2 && exec node tools/sketch.mjs "$p" "$o" "$@"

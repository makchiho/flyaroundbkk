#!/bin/bash
# triangles of places at levels 0 and 1, parts and copies: tools/dev/andaman/count.sh railay phi-phi ...
cd "$(dirname "$0")"
for p in "$@"; do for l in 0 1; do echo -n "$p $l: "; node sketch.mjs $p /dev/null --level $l | sed 's/ | all.*//; s/, /\n/g' | awk -F': ' '{split($2,a," "); n=1; if (match($1,/ x[0-9]+$/)) {n=substr($1,RSTART+2); k+=a[1]*n; q++} else {s+=a[1]; c++; if(a[1]>m){m=a[1];w=$1}}} END{print s, "in", c, "parts, most", w, m, "| copies", k, "in", q}'; done; done

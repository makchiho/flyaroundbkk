#!/bin/bash
# tools/dev/ayutthaya/count.sh PLACE... : triangles in parts and in copies at levels 0 and 1, and the seven dearest.
# What a place costs with the eye inside it, level 2 included, says node tools/test/place.mjs PLACE.
cd "$(dirname "$0")/../../.." && T=$(mktemp -d)
for p in "$@"; do for l in 0 1; do
  node tools/sketch.mjs "$p" "$T/a.png" --level $l --w 300 --h 200 --n 1 "eye(0,3,150,0,8,0,50)" > "$T/l.txt"
  python3 -I - "$p" $l "$T/l.txt" <<'P'
import re, sys
a = b = 0
L = []
for n, x, v in re.findall(r'([^,:|]+?)(?: x(\d+))?: (\d+)', open(sys.argv[3]).read()):
    if x: b += int(x) * int(v)
    else: a += int(v)
    L.append((int(v) * int(x or 1), n.strip()))
print(sys.argv[1], 'level', sys.argv[2], 'parts', a, 'copies', b, sorted(L)[::-1][:7])
P
done; done
rm -r "$T"

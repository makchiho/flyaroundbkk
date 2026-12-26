#!/bin/bash
# mem.sh OUT: what the page holds in a real browser: Chiang Mai, Phuket and Bangkok, twice each; lines that begin with MEM. The second round
# must not be larger than the first. tools/test/memory.mjs asks the same in Node.
D=$(cd "$(dirname "$0")" && pwd)
"$D/look.sh" "$1" "100.5398,13.7440,300,20,20,10 @10.5 memory #$(grep -v '^//' "$D/mem.js" | tr '\n' ' ')"

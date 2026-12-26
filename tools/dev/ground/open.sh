#!/bin/sh
# open.sh: a fresh stage.cjs in the background (LITE=0, PHONE=1, W, H as there)
S=${THAI:-$HOME/thai}
[ -f "$S/stage.pid" ] && kill "$(cat "$S/stage.pid")" 2>/dev/null && sleep 1
cd "$S" && { setsid nohup node "$S/ground/tools/dev/ground/stage.cjs" >"$S/stage.log" 2>&1 & echo $! >"$S/stage.pid"; }
sleep 2

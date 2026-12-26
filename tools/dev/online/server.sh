#!/bin/bash
# The world of the other players on this machine, in the background: tools/dev/online/server.sh start ['{"limits":...}'] | stop | log | day
# Port 8791. Gets wrangler by itself the first time (into $THAI/work/wr, outside the repository). Local only: it never asks for an account.
S=${THAI:-$HOME/thai}
R=$(cd "$(dirname "$0")/../../.." && pwd)
W=$S/work/wr
mkdir -p "$W"
export WRANGLER=$W/node_modules/.bin/wrangler STATE=$W/state WRANGLER_SEND_METRICS=false CI=1
case ${1:-start} in
  tools) [ -x "$WRANGLER" ] || (cd "$W" && { [ -f package.json ] || npm init -y >/dev/null; } && npm i --silent wrangler ws) ;;
  start)
    "$0" tools || exit 1
    "$0" stop
    limits=${2:-'{"address":100,"door":false}'} # many players from one address, no limit on how often one may knock
    setsid nohup "$R/server/dev.sh" 8791 "$limits" </dev/null >"$W/dev.log" 2>&1 &
    echo $! >"$W/dev.pid"
    for _ in $(seq 60); do curl -s -m 2 -o /dev/null localhost:8791/day && echo "ready on 8791" && exit; sleep 1; done
    tail -5 "$W/dev.log"
    exit 1
    ;;
  stop) # only what start has started: the whole group of that one process
    [ -f "$W/dev.pid" ] && kill -- "-$(cat "$W/dev.pid")" 2>/dev/null && sleep 2
    rm -f "$W/dev.pid"
    ;;
  log) tail -40 "$W/dev.log" ;;
  day) curl -s -m 5 localhost:8791/day ;;
esac
true

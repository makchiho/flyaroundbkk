#!/bin/sh
# (re)starts the browser that stays open: tools/dev/transit/live.sh [port] [options of live.cjs serve]
port=${1:-8811}; [ $# -gt 0 ] && shift
f=${THAI:-$HOME/thai}/work/live-$port
[ -f $f.pid ] && kill -KILL -$(cat $f.pid) 2>/dev/null && sleep 1
setsid nohup node "$(dirname "$0")/live.cjs" serve --port $port "$@" >$f.log 2>&1 </dev/null &
echo $! >$f.pid

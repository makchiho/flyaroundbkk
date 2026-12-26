#!/bin/bash
# Many players at once and what they cost: tools/dev/online/many.sh [200 players] [6000 m apart at most] [0.2 of them far from everybody]
# Halls of 60 as on the paid plan. Says messages, bytes and units of each, and the seconds of processor the server took.
S=${THAI:-$HOME/thai}
H=$(cd "$(dirname "$0")" && pwd)
cpu() { for p in $(pgrep -x workerd); do awk '{print ($14+$15)/100}' "/proc/$p/stat"; done | awk '{s+=$1} END {print s}'; }
rm -rf "$S/work/wr/state"
"$H/server.sh" start '{"players":240,"halls":5,"hall":60,"fill":45,"address":1000,"door":false,"units":1e9,"awake":1e9,"visits":1e9}' || exit 1
a=$(cpu)
(cd "$H/../../.." && node server/bots.mjs "${1:-200}" 60 --spread "${2:-6000}" --idle 0.4 --alone "${3:-0.2}")
echo "processor: $a s before, $(cpu) s after"
"$H/server.sh" day
"$H/server.sh" stop

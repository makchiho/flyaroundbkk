#!/bin/bash
# Everything that can be tried without a picture, side by side, about two minutes: tools/dev/online/test.sh [node|server|pages [a word of one part that needs no other: train]]
# Each part that needs a server has its own, on a port and with a store of its own, so they do not hear each other.
S=${THAI:-$HOME/thai}
H=$(cd "$(dirname "$0")" && pwd)
cd "$H/../../.." || exit 1
"$H/server.sh" tools
export WRANGLER=$S/work/wr/node_modules/.bin/wrangler WRANGLER_SEND_METRICS=false
L=$(mktemp -d)
trap 'rm -rf "$L"' EXIT
say() { # name of the log, then the command
  local t=$SECONDS log=$L/$1 e; shift
  "$@" >"$log" 2>&1; e=$?
  { echo "$([ $e = 0 ] && echo ok || echo FAILED) $* ($((SECONDS - t)) s)"; [ $e = 0 ] || tail -25 "$log"; } | tee -a "$L/all"
}
server() { PORT=$2 STATE=$L/state$2 say "$1" node server/test.mjs "$1"; } # starts and stops its own server
pages() {
  WPORT=8794 "$H/server.sh" start >"$L/start" 2>&1 || { echo "FAILED pages: no server" | tee -a "$L/all"; cat "$L/start"; return; }
  PORT=8794 say pages node server/pages.mjs $2
  WPORT=8794 "$H/server.sh" stop
}
rooms() { # as it goes out: no open world
  WPORT=8796 WORLD=no "$H/server.sh" start >"$L/start6" 2>&1 || { echo "FAILED rooms: no server" | tee -a "$L/all"; cat "$L/start6"; return; }
  PORT=8796 say pages6 node server/pages.mjs rooms
  WPORT=8796 "$H/server.sh" stop
}
case ${1:-all} in server | all) server open 8792 & server full 8793 & server halls 8795 & server rooms 8797 & server closing 8798 & ;; esac
case ${1:-all} in pages | all) pages "" "$2" & [ -n "$2" ] || rooms & ;; esac
wait # those above measure times to the hundredth of a second; the sums below would take the processor from them
case ${1:-all} in node | all) for t in words names crash pace evening track bodies same aboard apart gone stride gate; do say $t node tools/test/online-$t.mjs & done; say map node tools/test/online-same.mjs map & ;; esac
wait
! grep -q ^FAILED "$L/all"

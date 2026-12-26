#!/bin/bash
# Everything that can be tried without a picture, one after the other, about 12 minutes: tools/dev/online/test.sh [node|server|pages]
S=${THAI:-$HOME/thai}
H=$(cd "$(dirname "$0")" && pwd)
cd "$H/../../.." || exit 1
"$H/server.sh" tools
export WRANGLER=$S/work/wr/node_modules/.bin/wrangler WRANGLER_SEND_METRICS=false
say() { local t=$SECONDS; "$@" >"$S/work/wr/t.log" 2>&1; local e=$?; echo "$([ $e = 0 ] && echo ok || echo FAILED) $* ($((SECONDS - t)) s)"; [ $e = 0 ] || tail -15 "$S/work/wr/t.log"; }
case ${1:-all} in node | all) for t in words track bodies same; do say node tools/test/online-$t.mjs; done; say node tools/test/online-same.mjs map ;; esac
# these start a server of their own on 8791
case ${1:-all} in server | all) "$H/server.sh" stop; for p in open full halls; do say node server/test.mjs $p; done ;; esac
case ${1:-all} in pages | all) "$H/server.sh" start && say node server/pages.mjs; "$H/server.sh" stop ;; esac

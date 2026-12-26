#!/bin/bash
# live.cjs with the browser found; "serve" goes to the background. The head of live.cjs says what it can do.
export NODE_PATH=${NODE_PATH:-$(npm root -g)}
D=$(dirname "$(readlink -f "$0")")
if [ "$1" = serve ]; then setsid nohup node "$D/live.cjs" "$@" </dev/null >>"${THAI:-$HOME/thai}/work/live.log" 2>&1 &
else node "$D/live.cjs" "$@"; fi

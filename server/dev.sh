#!/bin/bash
# The world of the other players on this machine: server/dev.sh [port 8791] ['{"players":300,...}' other limits, for tests with many]
# WORLD=yes before it: with the open world, not only rooms. Needs wrangler (npm i wrangler, or set WRANGLER). The page finds it with ?online=8791. Stop it with Ctrl C.
export X_LOCAL_OBSERVABILITY=false X_LOCAL_EXPLORER=false # no records of its own, they take more time than the game
cd "$(dirname "$0")" && exec ${WRANGLER:-npx wrangler} dev --port ${1:-8791} --inspector-port $((${1:-8791} + 1000)) --ip 127.0.0.1 --local --var DEBUG:1 --var "WORLD:${WORLD:-no}" --var ORIGINS:http://localhost:8800 --var "LIMITS:${2:-{\}}" --persist-to "${STATE:-/tmp/flyaround-online}" --show-interactive-dev-session=false --log-level "${LOG:-warn}"

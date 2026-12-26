#!/bin/bash
# The sound of the page with a pretended country round it (tools/sound/bench.mjs): bench.sh NAME "js" ["js" ...] -> $W/NAME.wav, and how much
# is heard in front of the background. NEAR=1000 plays a phone. A morning in a street:
#   tools/dev/sound/bench.sh street "city.hour = 7.5; ground(6, 3, 40); cam(0, 7, 0); await wait(30)"
. "$(dirname "$0")/env.sh"
n=$1; shift
cd "$R" && timeout "${MAX:-115}" node tools/sound/bench.mjs "$W/$n.wav" "$@" && python3 tools/dev/sound/alive.py "$W/$n.wav"

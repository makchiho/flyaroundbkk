#!/bin/bash
# A machine of your own for work on Thailand: tools/dev/setup.sh NAME
# Lays out the workshop S ($HOME/thai, or $THAI): tools, Bangkok's data, samples of the country, a server on http://localhost:8800/NAME/.
# Safe to run again: it brings the tools and the samples up to date and starts the server if it is not there.
set -e
name=${1:?which part? e.g. tools/dev/setup.sh ground}
R=$(cd "$(dirname "$0")/../.." && pwd -P) # the checkout itself, also when called through a link of the workshop
S=${THAI:-$HOME/thai}
mkdir -p "$S/tools/slots/q" "$S/shots" "$S/work/wr" "$S/work/map" "$S/fmt"
find "$R/tools/dev" -maxdepth 1 -type f -exec cp {} "$S/tools/" \;
chmod +x "$S"/tools/*.sh
for n in "$name" main; do ln -sfn "$R" "$S/$n"; done
fetch() { # branch, folder: one commit of it, beside the checkout
  git -C "$R" fetch -q --depth 1 origin "$1"
  local c; c=$(git -C "$R" rev-parse FETCH_HEAD) # by its number: every worktree has a FETCH_HEAD of its own
  if [ -d "$2" ]; then git -C "$2" checkout -q --detach "$c"; else git -C "$R" worktree add -q --detach "$2" "$c"; fi
}
fetch main "$S/bkk"
fetch th-samples "$S/th"
ln -sfn "$S/bkk/data" "$R/data"
ln -sfn "$S/th" "$R/th"
(python3 -c 'import numpy, shapely, PIL, pyarrow, duckdb, pyproj, rasterio, scipy, cv2' 2>/dev/null ||
  python3 -m pip install -q --break-system-packages numpy shapely pillow pyarrow duckdb pyproj rasterio scipy opencv-python-headless ||
  python3 -m pip install -q numpy shapely pillow pyarrow duckdb pyproj rasterio scipy opencv-python-headless) &
([ -x "$S/work/wr/node_modules/@esbuild/linux-x64/bin/esbuild" ] || (cd "$S/work/wr" && npm init -y >/dev/null && npm i --silent esbuild ws)) &
([ -x "$S/fmt/node_modules/.bin/prettier" ] || (cd "$S/fmt" && npm init -y >/dev/null && npm i --silent prettier)) &
wait
# whatever th-samples lacks the server fetches from the test page (serve.py); `TH=samples tools/dev/setup.sh NAME` keeps it to the samples
want=true; [ "$TH" = samples ] && want=false
if ! curl -s http://localhost:8800/workshop | grep -q "\"country\": $want"; then
  pkill -f '^[^ ]*python3 -m http.server 8800 --bind 127.0.0.1' || true # the plain one this script used to start
  pkill -f "^[^ ]*python3 $S/tools/serve.py" || true # ours, with the switch the other way
  sleep 1
  # all output away from ours, or `setup.sh | tail` never ends
  (cd "$S" && exec setsid nohup python3 "$S/tools/serve.py" $([ "$want" = true ] || echo --samples)) </dev/null >"$S/server.log" 2>&1 &
fi
sleep 1
echo "workshop: $S   page: http://localhost:8800/$name/index.html   $(curl -s -o /dev/null -w '%{http_code}' "http://localhost:8800/$name/index.html")"

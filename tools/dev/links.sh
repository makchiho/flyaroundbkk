#!/bin/sh
# Does every import find its export? links.sh NAME [entry.js ...]: follows the modules of a checkout from js/main.js and js/worker.js in about
# three seconds, without a browser. Says nothing when all is well, else file, line and the missing name. Run it before asking for a picture.
S=$(cd "$(dirname "$0")/.." && pwd)
cd "$S/$1" || exit 2
shift
bad=0
for f in ${@:-js/main.js js/worker.js}; do
  "$S/work/wr/node_modules/@esbuild/linux-x64/bin/esbuild" "$f" --bundle --format=esm --external:three '--external:three/*' --outfile=/dev/null --allow-overwrite --log-level=warning 2>&1 | grep . && bad=1
done
exit $bad

#!/bin/bash
# Pictures in the browser, taken from a copy of the checkout, so that work can go on meanwhile: tools/dev/sky/look.sh NAME view view ...
#   PAGE=js/sky/test.html (default; made-up plain, valley, range, sea with trees and houses for scale)    "await view({ at: 'plain', hour: 17.6, yaw: 250 })"
#   PAGE=js/sky/country.html (the real land)    "await view({ lon: 98.49, lat: 18.59, up: 40, yaw: 90, hour: 6.8, day: [2026, 1, 10], say: 1 })"
#   CITY="--rain --lite" (the whole page, one view a job)    "100.5300,13.7460,540,-62,13,26 @18.7 siam"
R=$(cd "$(dirname "$0")/../../.." && pwd); S=${THAI:-$HOME/thai}; n=$1; shift; c=$S/work/sky/snap
mkdir -p $c && rm -rf $c/js && cp -r $R/js $c/js && cp -r $R/lib $R/index.html $R/style.css $c/ && ln -sfn $(readlink -f $R/data) $c/data && ln -sfn $(readlink -f $R/th) $c/th
rm -f $S/shots/$n.png
if [ -n "$CITY" ]; then node $S/tools/render.js work/sky/snap $S/shots/$n.png $CITY --w ${W:-800} --h ${H:-450} --n ${N:-2} "$@" > $S/shots/$n.log 2>&1
else node $S/tools/page.js work/sky/snap $S/shots/$n.png ${PAGE:-js/sky/test.html} --w ${W:-640} --h ${H:-360} --n ${N:-3} --max ${MAX:-300} "$@" > $S/shots/$n.log 2>&1; fi
grep -v "^queue" $S/shots/$n.log | cut -c1-1500 | tail -30

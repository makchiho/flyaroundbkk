#!/bin/bash
# tools/dev/ayutthaya/page.sh PLACE NAME "js" "js" ... : pictures of one place with the light of the game -> S/shots/ayutthaya-NAME.png. At most four views to a job.
S=${THAI:-$HOME/thai}; p=$1 o=$2; shift 2
exec node "$S/tools/page.js" ayutthaya "$S/shots/ayutthaya-$o.png" "js/th/view.html?place=$p" --w 900 --h 520 --n 2 --max 300 "$@"

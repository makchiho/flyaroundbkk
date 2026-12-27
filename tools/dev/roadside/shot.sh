#!/bin/bash
# Pictures of the test page, one for each piece of js:   tools/dev/roadside/shot.sh NAME "S.row(['cartNoodle', 'somtam'], 3); S.look(0,1,0,6)" ...
# env: W, H, N (across), MAX (seconds), PAGE (another page). What S can do stands at the head of js/th/roadside/test.js
S=${THAI:-$HOME/thai}
n=$1; shift
node "$S/tools/page.js" roadside "$S/shots/roadside-$n.png" ${PAGE:-js/th/roadside/test.html} --w ${W:-960} --h ${H:-600} --n ${N:-2} --max ${MAX:-240} "$@" 2>&1 | grep -v "^queue"

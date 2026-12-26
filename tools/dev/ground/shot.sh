#!/bin/sh
# shot.sh NAME "js" "js" ... : pictures of the land alone (js/land/test.html), one for each piece of js, into $S/shots/ground-NAME.png. Up to four a job.
#   W=640 H=360 C=2 M=300 tools/dev/ground/shot.sh beach "await look({E:-243034,N:-646597,up:1.7,yaw:-60,pit:-6,h:15,n:4})"
# W, H: size; C: pictures across; M: seconds at most; Q: more for the address (&phone); LITE=0: full quality
S=${THAI:-$HOME/thai}
n=$1
shift
[ "${LITE:-1}" = 1 ] && l=lite || l=full
cd "$S" && node tools/page.js ground "$S/shots/ground-$n.png" "js/land/test.html?$l${Q:-}" --w ${W:-800} --h ${H:-450} --n ${C:-2} --max ${M:-200} "$@"

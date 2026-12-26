#!/bin/bash
# edge.sh OUT: does anything move when the scene is measured from another frame? Picture 1 and 2 (Bangkok, before and after going away and
# coming back) must be the same, and so must 3 and 4 (the rim north of it, seen from its own frame and from the next).
W='const w=(n)=>new Promise(r=>setTimeout(r,n)),quiet=async()=>{for(let i=0;i<200;i++){B.E.stream(B.E.camera.position,B.C.t);await w(40);if(i>8&&!B.E.stat.want&&B.E.idle())break}};'
V="100.5398,13.7440,420,30,18,20 @${HOUR:-10.5}"
P="100.605,14.125,300,60,22,8 @${HOUR:-16}"
"$(dirname "$0")/look.sh" "$1" "$V home" "$V back #$W await quiet();B.E.shift(80000,-80000);tickStill(0.02);B.E.shift(0,0);" \
  "$P rim" "$P rim-other-frame #$W await quiet();B.E.shift(0,-80000);"

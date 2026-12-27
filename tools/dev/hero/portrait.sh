#!/bin/bash
# The face as in a portrait, 0.7 m away: a man above, a woman below; sun from the front, from the side, from behind (the face in the shade), dusk
# under a lamp. tools/dev/hero/portrait.sh OUT -> OUT.png in the folder of pictures (see stay.cjs). TURN=35 looks from the side, SIZE=.12 with Y=-.07 at the mouth
T=${TURN:-0}
P="const by=async(wear,off,h,lamp)=>{E.setHour(h);await shot({wear,h,n:1,t:0});const q=E.G.uSun.value,a=(lamp?0:Math.atan2(q.x,q.z)*180/Math.PI)+off,r=a*Math.PI/180;
E.G.uHere.value.x=lamp?1:0;E.G.uCloud.value.w=0;await shot({wear,h,face:-a,yaw:a+$T,pit:1,at:[0,(wear.sex?1.5:1.585)+${Y:-0},0],size:+(('${SIZE:-.36}')),n:8,t:1.6,state:{camera:{x:Math.sin(r)*.7,y:wear.sex?1.51:1.6,z:Math.cos(r)*.7,shots:1}}})};"
M="'day'"; F="{id:'day',sex:'f',hair:'long',face:'c',topc:'white'}"
J=()
for w in "$M" "$F"; do J+=("$P await by($w,12,16)" "$P await by($w,75,16)" "$P await by($w,170,16)" "$P await by($w,0,19,1)"); done
W=${W:-600} H=${H:-600} N=4 R=1 "$(dirname "$0")/s.sh" "$1" "${J[@]}" </dev/null

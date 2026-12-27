#!/bin/bash
# pictures of the people in the game's light: tools/people/see.sh OUT "{who:'man',yaw:35,light:'side'}" ... (see js/th/humans/test.js; many{n:400} for a crowd), shared
# between two browsers: node tools/dev/hero/stay.cjs 8811 & and 8812 &
o=$1; shift; A=(); B=(); i=0; h=$(( ($# + 1) / 2 )); for q in "$@"; do f=show; case "$q" in many*) f=many; q=${q#many};; esac; if [ $i -lt $h ]; then A+=("return await $f($q)"); else B+=("return await $f($q)"); fi; i=$((i+1)); done
export R=${R:-1} W=${W:-420} H=${H:-500} PAGE=js/th/humans/test.html; s="$(dirname "$0")/../dev/hero/s.sh"; S=${THAI:-~/thai}/shots
N=1 PORT=8811 $s $o-a "${A[@]}" > /tmp/see-a & [ ${#B[@]} -gt 0 ] && N=1 PORT=8812 $s $o-b "${B[@]}" > /tmp/see-b || : > /tmp/see-b; wait
grep -hE 'ERR|rror|FAIL|^[0-9.]+s$' /tmp/see-a /tmp/see-b | cut -c1-900
python3 - $S/$o $h ${#B[@]} $H ${N:-4} <<'P'
import sys,os
from PIL import Image
o,a,b,H,N=sys.argv[1],*map(int,sys.argv[2:]);L=[]
for k,n in(('-a',a),('-b',b)):
    if n: im=Image.open(o+k+'.png').convert('RGB');L+=[im.crop((0,i*H,im.width,i*H+H)) for i in range(n)];os.remove(o+k+'.png')
w=L[0].width;c=Image.new('RGB',(w*min(N,len(L)),H*((len(L)+N-1)//N)));[c.paste(q,(i%N*w,i//N*H)) for i,q in enumerate(L)];c.save(o+'.png')
P

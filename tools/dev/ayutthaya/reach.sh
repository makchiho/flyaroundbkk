#!/bin/sh
# Where can one get to on foot in a place, over what is really solid there and the real land? Needs the stage (stage.mjs serve).
#   [NEW=--new] reach.sh PLACE "x,z" REACH "[[name,x,y,z],...]"     from the point x,z of the place; says how near one gets to each target and to every point of the place
js="-await settle_();const F=await import('/ayutthaya/tools/test/flood.mjs'),S=await import('/ayutthaya/js/play/solid.js');const [X,Z]=P.toScene($2);S.load(X,Z,$3*1.45+20);const f=F.flood(X,Z,$3,{d:.5,most:4e5});const L=f.cells.map(([x,z,y])=>[...P.toLocal(x,z),y-P.y0]);const T=[...$4,...P.rows.points.filter(p=>p.kind!=='perch').map(p=>[p.id,p.x,p.y,p.z])];return [L.length*.25+' m2, drops '+f.edges,...T.map(([n,x,y,z])=>{let b=9e9,w;for(const q of L){const d=Math.hypot(q[0]-x,q[1]-z,(q[2]-y)*2);if(d<b){b=d;w=q}}return n+': '+b.toFixed(1)+' m off, at '+w.map(v=>v.toFixed(1)).join(' ')})]"
js=$(echo "$js" | sed 's/await settle_();/await level(1);/')
cd "$(dirname "$0")/../../.." && node tools/dev/ayutthaya/stage.mjs "$1" x --land $NEW --w 320 --h 200 "$js" | sed 's/","/\n   /g'

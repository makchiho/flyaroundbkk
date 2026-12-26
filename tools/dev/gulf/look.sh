#!/bin/bash
# A few views of one place: tools/dev/gulf/look.sh PLACE out.png [--wide] [--small] [--land | --train] "js" "js" ...
# --train: with the land and the real trains (train.js). At hand in the js besides those of js/th/view.html: calls() = what one picture costs (draw calls and triangles of the place itself).
S=${THAI:-$HOME/thai}
p=$1 out=$2; shift 2
w=860 h=500 train= more= max=300
while :; do case $1 in --wide) w=1600 h=900; shift ;; --land) more='&land=1'; shift ;; --train) more='&land=1' train='await (await import("/gulf/tools/dev/gulf/train.js")).default(P);'; shift ;; --small) w=640 h=360; shift ;; *) break ;; esac; done
first=$1; shift
pre='window.calls=()=>{const F=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(E.camera.projectionMatrix,E.camera.matrixWorldInverse)),who=new Map();P.parts.forEach(p=>p.m.forEach((m,l)=>m&&who.set(m[0],p.name+"/"+l)));P.sets.forEach(c=>c.lists.forEach((q,l)=>q&&who.set(q.m[0],c.name+"/"+l)));let n=0,t=0,L=[];for(const m of P.meshes){if(m.parent!==E.scene||!m.visible)continue;const g=m.geometry,k=g.instanceCount;if(k===0||!F.intersectsObject(m))continue;n++;const q=Math.round(g.index.count/3*(Number.isFinite(k)?k:1));t+=q;L.push((who.get(m)||"?")+" "+q)}console.log("calls "+n+" triangles "+Math.round(t/1000)+"k: ");for(let i=0;i<L.length;i+=9)console.log(L.slice(i,i+9).join(", "))};'
# the viewer stops as soon as the models are there; they still have to come in
pre+='for(const k of ["eye","look","walkTo","hour"]){const f=window[k];window[k]=async(...a)=>{await f(...a);for(let i=0;i<4;i++)P.update(0.6,E.camera.position,0);E.shadowsDirty();for(let i=0;i<3;i++)tick(0.0001)}};'
exec node "$S/tools/page.js" gulf "$out" "js/th/view.html?place=$p$more" --w $w --h $h --n 2 --max 300 "$pre$train$first" "$@"

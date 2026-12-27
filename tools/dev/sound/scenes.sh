#!/bin/bash
# The scenes by which the sound is judged, in the running city: scenes.sh [names ...]; needs pages opened by live.mjs on ports 8811 and 8812
# (half of the scenes each, side by side). Tapes: $W/live-NAME.wav, a picture of all of them: $HOME/thai/shots/sound-scenes.png
. "$(dirname "$0")/env.sh"; cd "$R"
declare -A S
S[yaowarat]='{"en":[-2292,-458,60],"hour":20.5,"sec":25}'
S[tuktuk]='{"at":[100.5035,13.7566],"mode":"drive","how":{"ride":"tuktuk"},"hour":22.5,"sec":25,"warm":4,"do":[[2,""],[12,"auto=13"],[1,"auto=13 horn"],[4,"auto=4"],[6,"auto=16"]]}'
S[train]='{"at":[100.5830,14.2200],"hour":17.5,"sec":25,"warm":3,"js":"const T=await get(\"js/th/transit/index.js\"),R=await get(\"js/th/transit/ride.js\"),W=(s)=>new Promise(r=>setTimeout(r,s*1000));const d=new Date(clock.now());d.setUTCHours(10,20,0,0);clock.set(+d,0,\"page\");let best=null;for(let k=0;k<50&&!best;k++){await W(1);const [E0,N0]=frame.toCountry(play.me.x,play.me.z);T.passing(E0,N0,9000,clock.time(),(what,l,no,way,w)=>{if(what===\"train\"&&Math.abs(w.v)>5&&(!best||Math.abs(w.v)<Math.abs(best.v)))best={l,no,way,v:w.v}})}if(!best)return \"no train\";const ok=R.aboard(R.train(best.l,best.no,best.way),{seat:true});return {ok,line:best.l.id,v:best.v}"}'
S[platform]='{"at":[100.5170,13.7400],"hour":9,"sec":25}'
S[park]='{"at":[100.5413,13.7306],"hour":6.3,"sec":25}'
S[beach]='{"at":[98.2950,7.8960],"hour":17.3,"sec":25}'
S[forest]='{"en":[-184128,550591,60],"hour":6.1,"sec":25}'
S[forestnight]='{"en":[-184128,550591,60],"hour":22,"sec":25}'
S[paddy]='{"en":[216458,170591,60],"hour":20.5,"sec":25}'
S[village]='{"at":[98.9870,18.7880],"hour":6.2,"sec":25}'
S[north]='{"at":[98.9890,18.7885],"hour":17.5,"sec":25}'
S[longtail]='{"at":[100.4902,13.7420,0],"mode":"drive","free":true,"how":{"ride":"longtail"},"hour":9,"sec":28,"warm":2,"do":[[3,""],[14,"gas=1"],[4,"gas=1 steer=0.4"],[7,""]]}'
S[bus]='{"at":[100.5035,13.7566],"mode":"drive","how":{"ride":"bus"},"hour":3,"sec":32,"warm":2,"do":[[2,""],[16,"auto=14"],[1,"auto=14 horn"],[5,"auto=3"],[8,"auto=14"]]}'
S[scooter]='{"at":[100.5035,13.7566],"mode":"drive","how":{"ride":"scooter"},"hour":3,"sec":32,"warm":2,"do":[[2,""],[16,"auto=18"],[1,"auto=18 horn"],[5,"auto=3"],[8,"auto=18"]]}'
# somebody stands nine metres from the rails, ten seconds before the next train comes by
S[passing]='{"at":[100.5830,14.2200],"hour":17.5,"sec":40,"warm":0,"js":"const T=await get(\"js/th/transit/index.js\"),W=(s)=>new Promise(r=>setTimeout(r,s*1000));await W(3);const t0=clock.time();let q=null;for(let t=t0;t<t0+14400&&!q;t+=10){const [E0,N0]=frame.toCountry(play.me.x,play.me.z);T.passing(E0,N0,2500,t,(what,l,no,way,w)=>{if(!q&&what===\"train\"&&Math.abs(w.v)>12)q={l,no,way,s:w.s,v:w.v,t,long:w.long}})}if(!q)return \"no train\";const sg=Math.sign(q.v),P=[0,0,0,0],Q=[0,0,0,0],s1=q.s+sg*Math.abs(q.v)*22;q.l.course.at(s1,P);q.l.course.at(s1+5,Q);const a=Math.hypot(Q[0]-P[0],Q[1]-P[1]),e=P[0]+(Q[1]-P[1])/a*9,n=P[1]-(Q[0]-P[0])/a*9;const [x,z]=frame.toScene(e,n);play.enter(\"foot\",{x,z});await W(6);{const [x,z]=frame.toScene(e,n);play.enter(\"map\");await W(0.3);play.enter(\"foot\",{x,z})}await W(1);clock.set(clock.now()+(q.t-clock.time()+4)*1000,0,\"page\");await W(1);const [e1,n1]=frame.toCountry(play.me.x,play.me.z);return {line:q.l.id,v:q.v,long:q.long,off:Math.hypot(e1-e,n1-n)}"}'
# on the platform when a train calls: twenty seconds before it stands until it has gone
S[station]='{"at":[100.5835,14.3565],"hour":9,"sec":95,"warm":0,"js":"const T=await get(\"js/th/transit/index.js\"),K=await get(\"js/th/transit/waiting.js\"),W=(s)=>new Promise(r=>setTimeout(r,s*1000)),go=async(e,n,y)=>{for(let k=0;k<2;k++){const [x,z]=frame.toScene(e,n);play.enter(\"map\");await W(0.3);play.enter(\"foot\",{x,z,...(y===undefined?{}:{y})});await W(k?1:5)}},far=(e,n)=>{const [a,b]=frame.toCountry(play.me.x,play.me.z);return Math.round(Math.hypot(a-e,b-n))},at=(t,b)=>clock.set(clock.now()+(t-clock.time()-b)*1000,0,\"page\");await W(3);const [E0,N0]=frame.toCountry(play.me.x,play.me.z);let q=null;for(const l of T.transit.lines)if(!l.city&&l.plan&&l.course)for(const p of l.stations)if(p.E!==undefined&&p.rank<=4){const d=Math.hypot(p.E-E0,p.N-N0);if(!q||d<q.d)q={p,d}}if(!q)return \"no station\";const c=q.p.line.arrivals(q.p,clock.time()+60,6).find(a=>q.p.line.kindOf(a.no)!==\"freight\"),t=clock.time()+60+c.in,[e,n]=K.spot(q.p,K.sideOf(q.p,c.way),4,3);await go(e,n,T.railTop(q.p.line,q.p.s)+T.rise(q.p));at(t,20);await W(0.5);const g=q.p.line.departures(q.p,t-5,6).find(d=>d.no===c.no&&d.way===c.way);return {name:q.p.en,rank:q.p.rank,d:Math.round(q.d),kind:q.p.line.kindOf(c.no),stays:g&&Math.round(g.in-5),off:far(e,n),doors:K.doors(q.p,c.no,c.way).length}"}'
# below the way of the aeroplanes at Don Mueang, and on the pontoon of a pier where a boat calls
S[plane]='{"at":[100.6060,13.9130],"hour":10,"sec":40,"warm":0,"js":"const T=await get(\"js/th/transit/index.js\"),K=await get(\"js/th/transit/waiting.js\"),W=(s)=>new Promise(r=>setTimeout(r,s*1000)),go=async(e,n,y)=>{for(let k=0;k<2;k++){const [x,z]=frame.toScene(e,n);play.enter(\"map\");await W(0.3);play.enter(\"foot\",{x,z,...(y===undefined?{}:{y})});await W(k?1:5)}},far=(e,n)=>{const [a,b]=frame.toCountry(play.me.x,play.me.z);return Math.round(Math.hypot(a-e,b-n))},at=(t,b)=>clock.set(clock.now()+(t-clock.time()-b)*1000,0,\"page\");await W(3);const [E0,N0]=frame.toCountry(play.me.x,play.me.z);let q=null;const t0=clock.time();for(let t=t0+30;t<t0+7200&&!q;t+=4)T.passing(E0,N0,2500,t,(what,l,no,way,w)=>{if(!q&&what===\"plane\"&&w.h>90&&w.h<500)q={E:w.E,N:w.N,h:w.h,v:w.v,kind:w.kind,stage:w.stage,t}});if(!q)return \"no plane\";await go(q.E,q.N);at(q.t,17);await W(0.5);return {...q,off:far(q.E,q.N)}"}'
S[boat]='{"at":[100.4905,13.7390],"hour":9,"sec":40,"warm":0,"js":"const T=await get(\"js/th/transit/index.js\"),K=await get(\"js/th/transit/waiting.js\"),W=(s)=>new Promise(r=>setTimeout(r,s*1000)),go=async(e,n,y)=>{for(let k=0;k<2;k++){const [x,z]=frame.toScene(e,n);play.enter(\"map\");await W(0.3);play.enter(\"foot\",{x,z,...(y===undefined?{}:{y})});await W(k?1:5)}},far=(e,n)=>{const [a,b]=frame.toCountry(play.me.x,play.me.z);return Math.round(Math.hypot(a-e,b-n))},at=(t,b)=>clock.set(clock.now()+(t-clock.time()-b)*1000,0,\"page\");await W(3);const [E0,N0]=frame.toCountry(play.me.x,play.me.z);let q=null;for(const l of T.transit.boats)for(const c of l.calls)if(!c.last){const p=c.station,d=Math.hypot(p.E-E0,p.N-N0);if(p.E0!==undefined&&(!q||d<q.d))q={p,d,l}}if(!q)return \"no pier\";const n=K.calling(q.p,clock.time()+60).next,t=clock.time()+60+n.in,[e,m]=K.deck(q.p,3,1.6);const F=await get(\"js/th/transit/afloat.js\");await go(e,m,F.level(q.p.E,q.p.N)+0.7);at(t,14);await W(0.5);return {id:q.l.id,name:q.p.en,d:Math.round(q.d),off:far(e,m),y:play.me.y}"}'
# the player's own: five grounds underfoot in a quiet lane, a real walk down the beach into the water, a pickup pulling and coasting, its door
S[grounds]='{"at":[100.5480,13.7265],"hour":3,"sec":32,"warm":20,"js":"const G=[\"tile\",\"earth\",\"sand\",\"wood\",\"water\",\"grass\"];let n=0;const go=()=>{const k=G[Math.floor(n/10)];if(!k)return;n++;sound.step(k,{x:play.me.x+(n%2?0.12:-0.12),y:play.me.y,z:play.me.z,gain:0.85});setTimeout(go,500+30*Math.sin(n*7))};setTimeout(go,21000);return 1"}'
S[walk]='{"at":[98.2950,7.8960],"hour":17.3,"sec":45,"warm":12,"do":[[2,""],[20,"w yaw=270"],[18,"w run yaw=270"],[5,""]]}'
S[pickup]='{"at":[100.5035,13.7566],"mode":"drive","how":{"ride":"pickup"},"hour":3,"sec":32,"warm":4,"do":[[2,""],[8,"auto=22"],[5,""],[6,"auto=22"],[5,"brake"],[6,""]],"js":"const h=await get(\"js/play/horn.js\");setTimeout(()=>h.door({kind:\"car\",id:\"pickup\"},play.me,true),33000);setTimeout(()=>h.door({kind:\"car\",id:\"pickup\"},play.me,false),34500);return 1"}'
# the six regions one after the other, each after the ear has got used to it: how loud is one beside the next?   scenes.sh regions
S[bangkok]='{"at":[100.5130,13.7400],"hour":17.4,"sec":30,"warm":25}'
S[central]='{"at":[100.5835,14.3565],"hour":9,"sec":30,"warm":25}'
S[chiangmai]='{"at":[98.9870,18.7880],"hour":9,"sec":30,"warm":25}'
S[khaoyai]='{"en":[-184128,550591,60],"hour":9,"sec":30,"warm":25}'
S[phuket]='{"at":[98.2950,7.8960],"hour":17,"sec":30,"warm":25}'
S[isan]='{"at":[103.6500,16.0500],"hour":21,"sec":30,"warm":25}'
S[paddylong]='{"en":[216458,170591,60],"hour":20.5,"sec":30,"warm":25}'
[ "$1" = regions ] && set -- bangkok central chiangmai khaoyai phuket isan paddylong
A=(yaowarat tuktuk train park longtail bus station) B=(beach forest forestnight village north scooter passing plane boat)
[ $# -gt 0 ] && { A=(); B=(); i=0; for n in "$@"; do ((i++ % 2)) && B+=("$n") || A+=("$n"); done; }
run() { local port=$1; shift; for n in "$@"; do node tools/dev/sound/live.mjs "$n" "${S[$n]}" "$port" >"$W/live-$n.log" 2>&1; done; }
run 8811 "${A[@]}" & run 8812 "${B[@]}" & wait
for n in "${A[@]}" "${B[@]}"; do echo "== $n"; grep -vE '^  (clock|dropped|bad: \[\]|MB)' "$W/live-$n.log" | cut -c1-560; done
F=(); for n in "${A[@]}" "${B[@]}"; do F+=("$W/live-$n.wav"); done
python3 tools/dev/sound/report.py -o "$HOME/thai/shots/sound-scenes.png" "${F[@]}"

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
A=(yaowarat tuktuk train park longtail bus) B=(beach forest forestnight village north scooter passing)
[ $# -gt 0 ] && { A=(); B=(); i=0; for n in "$@"; do ((i++ % 2)) && B+=("$n") || A+=("$n"); done; }
run() { local port=$1; shift; for n in "$@"; do node tools/dev/sound/live.mjs "$n" "${S[$n]}" "$port" >"$W/live-$n.log" 2>&1; done; }
run 8811 "${A[@]}" & run 8812 "${B[@]}" & wait
for n in "${A[@]}" "${B[@]}"; do echo "== $n"; grep -vE '^  (clock|dropped|bad: \[\]|MB)' "$W/live-$n.log" | cut -c1-560; done
F=(); for n in "${A[@]}" "${B[@]}"; do F+=("$W/live-$n.wav"); done
python3 tools/dev/sound/report.py -o "$HOME/thai/shots/sound-scenes.png" "${F[@]}"

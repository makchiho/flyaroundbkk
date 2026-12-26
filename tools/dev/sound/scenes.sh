#!/bin/bash
# The scenes by which the sound is judged, in the running city: scenes.sh [names ...]; needs pages opened by live.mjs on ports 8811 and 8812
# (half of the scenes each, side by side). Tapes: $W/live-NAME.wav, a picture of all of them: $HOME/thai/shots/sound-scenes.png
. "$(dirname "$0")/env.sh"; cd "$R"
declare -A S
S[yaowarat]='{"en":[-2292,-458,60],"hour":20.5,"sec":25}'
S[tuktuk]='{"at":[100.5185,13.7385],"mode":"drive","how":{"ride":"tuktuk"},"hour":17.5,"sec":25,"warm":4,"do":[[3,""],[7,"gas=1"],[2,"gas=0.3"],[4,"gas=1"],[2,"brake"],[1,"horn"],[6,"gas=0.8"]]}'
S[train]='{"at":[100.5170,13.7400],"hour":17.5,"sec":25,"warm":3,"js":"const T=await get(\"js/th/transit/index.js\"),R=await get(\"js/th/transit/ride.js\"),W=(s)=>new Promise(r=>setTimeout(r,s*1000));const d=new Date(clock.now());d.setUTCHours(10,20,0,0);clock.set(+d,0,\"page\");let best=null;for(let k=0;k<50&&!best;k++){await W(1);const [E0,N0]=frame.toCountry(play.me.x,play.me.z);T.passing(E0,N0,9000,clock.time(),(what,l,no,way,w)=>{if(what===\"train\"&&Math.abs(w.v)>5&&(!best||Math.abs(w.v)<Math.abs(best.v)))best={l,no,way,v:w.v}})}if(!best)return \"no train\";const ok=R.aboard(R.train(best.l,best.no,best.way),{seat:true});return {ok,line:best.l.id,v:best.v}"}'
S[platform]='{"at":[100.5170,13.7400],"hour":9,"sec":25}'
S[park]='{"at":[100.5413,13.7306],"hour":6.3,"sec":25}'
S[beach]='{"at":[98.2950,7.8960],"hour":17.3,"sec":25}'
S[forest]='{"en":[-184128,550591,60],"hour":6.1,"sec":25}'
S[forestnight]='{"en":[-184128,550591,60],"hour":22,"sec":25}'
S[paddy]='{"en":[216458,170591,60],"hour":20.5,"sec":25}'
S[village]='{"at":[98.9870,18.7880],"hour":6.2,"sec":25}'
A=(yaowarat tuktuk train park) B=(beach forest forestnight village)
[ $# -gt 0 ] && { A=(); B=(); i=0; for n in "$@"; do ((i++ % 2)) && B+=("$n") || A+=("$n"); done; }
run() { local port=$1; shift; for n in "$@"; do node tools/dev/sound/live.mjs "$n" "${S[$n]}" "$port" >"$W/live-$n.log" 2>&1; done; }
run 8811 "${A[@]}" & run 8812 "${B[@]}" & wait
for n in "${A[@]}" "${B[@]}"; do echo "== $n"; grep -vE '^  (clock|dropped|bad: \[\]|MB)' "$W/live-$n.log" | cut -c1-560; done
F=(); for n in "${A[@]}" "${B[@]}"; do F+=("$W/live-$n.wav"); done
python3 tools/dev/sound/report.py -o "$HOME/thai/shots/sound-scenes.png" "${F[@]}"

#!/bin/bash
# Short sounds for the ear of a person, taken from the running city: postcards.sh [names ...] -> docs/thailand/sounds/NAME.mp3, each far below 1 MB.
# Needs pages opened by live.mjs on ports 8811 and 8812, as scenes.sh does.
. "$(dirname "$0")/env.sh"; cd "$R"
declare -A S
S[ridge-at-six]='{"en":[-184128,550591,60],"hour":6.6,"sec":30,"js":"for(const [s,f] of [[3,260],[12,420],[19,180]])setTimeout(()=>sound.play(\"gibbon\",{x:play.me.x+f*0.8,y:play.me.y+40,z:play.me.z-f*0.6}),(s+8)*1000)"}'
S[storm-over-a-soi]='{"at":[100.5480,13.7265],"hour":18.3,"sec":40,"warm":0,"js":"const w=await get(\"js/mod/weather.js\");w.set(\"clear\");setTimeout(()=>w.set(\"rain\"),2000);setTimeout(()=>w.set(\"storm\"),14000);for(const [t,d] of [[4,5200],[13,3300],[20,2100],[27,1300],[33,520]])setTimeout(()=>w.strike({dist:d}),t*1000)"}'
S[night-drive]='{"at":[100.5035,13.7566],"mode":"drive","how":{"ride":"taxi"},"hour":22.5,"sec":35,"warm":1,"js":"sound.radio.on(\"car\");sound.radio.tune(1)","do":[[1,""],[30,"auto=13"]]}'
S[yaowarat-night]='{"en":[-2292,-458,60],"hour":20.5,"sec":30}'
S[beach-evening]='{"at":[98.2950,7.8960],"hour":17.3,"sec":30}'
S[third-class]="$(grep '^S\[train\]' tools/dev/sound/scenes.sh | sed "s/^S\[train\]='//; s/'\$//; s/\"sec\":25/\"sec\":30/")"
S[tuktuk]="$(grep '^S\[tuktuk\]' tools/dev/sound/scenes.sh | sed "s/^S\[tuktuk\]='//; s/'\$//; s/\"sec\":25/\"sec\":30/")"
S[paddy-night]='{"en":[216458,170591,60],"hour":20.5,"sec":25}'
S[train-passing]="$(grep '^S\[passing\]' tools/dev/sound/scenes.sh | sed "s/^S\[passing\]='//; s/'\$//; s/\"sec\":40/\"sec\":30/")"
S[longtail]="$(grep '^S\[longtail\]' tools/dev/sound/scenes.sh | sed "s/^S\[longtail\]='//; s/'\$//")"
S[platform]="$(grep '^S\[station\]' tools/dev/sound/scenes.sh | sed "s/^S\[station\]='//; s/'\$//; s/\"sec\":95/\"sec\":50/")"
S[aeroplane]="$(grep '^S\[plane\]' tools/dev/sound/scenes.sh | sed "s/^S\[plane\]='//; s/'\$//")"
S[pier]="$(grep '^S\[boat\]' tools/dev/sound/scenes.sh | sed "s/^S\[boat\]='//; s/'\$//")"
S[into-the-sea]='{"at":[98.2950,7.8960],"hour":17.3,"sec":30,"warm":25,"do":[[1,""],[14,"w yaw=270"],[14,"w run yaw=270"],[5,""]]}'
S[six-oclock-village]="$(grep '^S\[mast\]' tools/dev/sound/scenes.sh | sed "s/^S\[mast\]='//; s/'\$//; s/\"sec\":62/\"sec\":40/")"
S[rain-on-roofs]="$(grep '^S\[roofs\]' tools/dev/sound/scenes.sh | sed "s/^S\[roofs\]='//; s/'\$//")"
S[rain-in-the-car]="$(grep '^S\[raincar\]' tools/dev/sound/scenes.sh | sed "s/^S\[raincar\]='//; s/'\$//")"
S[market-on-the-rails]="$(grep '^S\[maeklong\]' tools/dev/sound/scenes.sh | sed "s/^S\[maeklong\]='//; s/'\$//; s/\"sec\":90/\"sec\":72/")"
S[beach-bar]="$(grep '^S\[beachbar\]' tools/dev/sound/scenes.sh | sed "s/^S\[beachbar\]='//; s/'\$//; s/\"sec\":60/\"sec\":45/")"
S[rain-in-the-market]="$(grep '^S\[hall\]' tools/dev/sound/scenes.sh | sed "s/^S\[hall\]='//; s/'\$//")"
S[village-at-dawn]="$(grep '^S\[village-dawn\]' tools/dev/sound/scenes.sh | sed "s/^S\[village-dawn\]='//; s/'\$//; s/\"sec\":80/\"sec\":70/")"
S[khao-yai-after-rain]="$(grep '^S\[khaoyai-night\]' tools/dev/sound/scenes.sh | sed "s/^S\[khaoyai-night\]='//; s/'\$//")"
A=(ridge-at-six night-drive beach-evening tuktuk longtail platform into-the-sea six-oclock-village market-on-the-rails village-at-dawn) B=(beach-bar yaowarat-night train-passing third-class paddy-night aeroplane pier storm-over-a-soi rain-in-the-car rain-on-roofs rain-in-the-market khao-yai-after-rain) # the weather last
[ $# -gt 0 ] && { A=(); B=(); i=0; for n in "$@"; do ((i++ % 2)) && B+=("$n") || A+=("$n"); done; }
mkdir -p docs/thailand/sounds
run() {
  local port=$1; shift
  for n in "$@"; do
    node tools/dev/sound/live.mjs "$n" "${S[$n]}" "$port" >"$W/live-$n.log" 2>&1
    # to one loudness, as a record would be: places that whisper would be lost on a telephone. What it really was: report.py
    ffmpeg -v error -y -i "$W/live-$n.wav" -af "loudnorm=I=-22:TP=-2:LRA=20,afade=t=in:d=0.6,areverse,afade=t=in:d=1.5,areverse" -ar 44100 -b:a 96k "docs/thailand/sounds/$n.mp3"
  done
}
run 8811 "${A[@]}" & run 8812 "${B[@]}" & wait
python3 tools/dev/sound/report.py -o "$HOME/thai/shots/postcards.png" $(for n in "${A[@]}" "${B[@]}"; do echo "$W/live-$n.wav"; done)
ls -l docs/thailand/sounds

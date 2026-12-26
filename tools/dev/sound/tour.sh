#!/bin/bash
# A tour of the stations the stories give, five minutes, as somebody would hear them: tour.sh -> $W/tour/gifts.mp3
. "$(dirname "$0")/env.sh"
cd "$R" && mkdir -p "$W/tour" && i=0
# station, number of the programme, seconds before it begins (negative: after), how many
for q in "77.7 4 -14 40" "forest 4 -8 44" "morlam 3 6 38" "baba 3 16 44" "i-saew 4 -28 40" "khaen 2 30 34" "77.7-live 6 -108 44"; do
  set -- $q; node tools/dev/sound/seam.mjs $1 $2 "$W/tour/$i.wav" $3 $4 | head -4; i=$((i + 1))
done
F=(); for k in 0 1 2 3 4 5 6; do F+=(-i "$W/tour/$k.wav"); done
X="acrossfade=d=1.5"
ffmpeg -y -loglevel error "${F[@]}" -filter_complex "[0][1]$X[a];[a][2]$X[b];[b][3]$X[c];[c][4]$X[d];[d][5]$X[e];[e][6]$X,loudnorm=I=-16:TP=-1.5:LRA=9,aresample=48000" -q:a 3 "$W/tour/gifts.mp3" && ls -la "$W/tour/gifts.mp3"

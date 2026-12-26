#!/bin/bash
# A test page that stays open, for quick looks. First: (setsid nohup node tools/dev/phuket/live.cjs &). Then
# live.sh open "place&opts" [w h]  |  lv.sh out "js" ["js" ...]  (pictures out.0.png ...)  | lv.sh js "js"
c() { curl -s --max-time ${T:-100} "$@"; }
if [ "$1" = open ]; then c "localhost:8811/open?w=${3:-800}&h=${4:-450}" --data-binary "http://localhost:8800/phuket/js/th/view.html?place=$2"; for i in $(seq 24); do sleep 3; t=$(c localhost:8811/run --data-binary "return document.title+' '+(performance.now()|0)"); case "$t" in *ready*|*failed*) break;; esac; done; echo "$t"
elif [ "$1" = re ]; then c localhost:8811/run --data-binary "window.N_=(window.N_||0)+1;await show('$2~'+N_);return N_"
elif [ "$1" = js ]; then c localhost:8811/run --data-binary "$2"
else o=$1; shift; i=0; for j in "$@"; do c "localhost:8811/run?out=$HOME/thai/shots/$o.$i.png" --data-binary "$j"; i=$((i+1)); done; python3 - $HOME/thai/shots/$o $i ${N:-2} <<'P'
import sys,os
from PIL import Image
o,n,k=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);F=[f'{o}.{i}.png' for i in range(n) if os.path.exists(f'{o}.{i}.png')];I=[Image.open(f).convert('RGB') for f in F]
if I:
  w,h=I[0].size;k=min(k,len(I));c=Image.new('RGB',(w*k,h*((len(I)+k-1)//k)))
  for i,q in enumerate(I):c.paste(q,(i%k*w,i//k*h))
  c.save(o+'.jpg',quality=88);[os.remove(f) for f in F]
P
fi

#!/bin/sh
# favourites.sh: the views of the land that must never get worse, taken anew and laid beside the ones kept: kept left, new right -> $S/shots/favourites.png
# Always 15 February, or the rains would change the fields.
# To be run, and looked at, before every push that touches land, sea or sand. KEEP=1: the new ones become the ones kept, only when they are better.
#   tools/dev/ground/favourites.sh [surf|fields|road ...]
S=${THAI:-$HOME/thai}
here=$(cd "$(dirname "$0")" && pwd)
kept=$here/../../../docs/thailand/shots
[ $# = 0 ] && set -- surf fields road
for n in "$@"; do
  case $n in
    surf) at=98.296269,7.901210 v="E:-243071,N:-646558,up:1.2,yaw:255,pit:-16,h:16.8" ;;
    fields) at=98.993383,18.869116 v="E:-166196.95,N:566345.5,up:1.4,yaw:268,pit:-5,h:18" ;;
    road) at=98.937734,18.807571 v="E:-172061,N:559537,up:1.7,yaw:${YAW:-260},pit:${PIT:--8},h:17.2" ;;
  esac
  LITE=0 W=1600 H=900 GAME=$at "$here/open.sh"
  M=590 C=1 "$here/see.sh" "favourite-$n" "const {clock}=await import(new URL('js/play/online/clock.js',document.baseURI));clock.date=()=>({year:2026,month:2,day:15,weekday:0});await look({$v,n:6})" | tail -1
done
kill "$(cat "$S/stage.pid")"
python3 - "$S/shots" "$kept" "${KEEP:-0}" "$@" <<'P'
import os,sys
from PIL import Image
shots,kept,keep,*names=sys.argv[1:]
W,H=1200,675
c=Image.new('RGB',(2*W+8,len(names)*(H+8)),'white')
for i,n in enumerate(names):
    new=Image.open(f'{shots}/favourite-{n}.png').convert('RGB'); f=f'{kept}/ground-kept-{n}.jpg'
    if os.path.exists(f): c.paste(Image.open(f).convert('RGB').resize((W,H),Image.LANCZOS),(0,i*(H+8)))
    c.paste(new.resize((W,H),Image.LANCZOS),(W+8,i*(H+8)))
    if keep=='1': new.save(f,quality=84,optimize=True,progressive=True)
c.save(f'{shots}/favourites.png'); print(f'{shots}/favourites.png')
P

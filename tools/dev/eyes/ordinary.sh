#!/bin/bash
# The same walk through ordinary Thailand every time: same spots, hours and views, so that the sheets of two days can be laid side by side.
#   tools/dev/eyes/ordinary.sh CHECKOUT [NAME ...]      walk (all, or the ones named); CHECKOUT is a name in the workshop, e.g. eyes
#   HOUR=18.5 tools/dev/eyes/ordinary.sh CHECKOUT ...   the same at another hour: the run is then called COMMIT@18.5
#   tools/dev/eyes/ordinary.sh compare RUN RUN [NAME ...]  the older left, the newer right, one sheet for each name
#   tools/dev/eyes/ordinary.sh list                     the names
# Pictures: S/shots/ordinary/RUN/NAME.png, RUN is the commit of the checkout (with + if it has changes); sheets: S/shots/ordinary/OLD-NEW/NAME.jpg
# About three minutes a walk, one after the other: run it in the background. S is $THAI or ~/thai, laid out by tools/dev/setup.sh.
S=${THAI:-$HOME/thai}
O=$S/shots/ordinary
# on foot: ahead, to the right, behind to the left; then 3 and 6 seconds of driving. RIDE and the heading are filled in
ride='3; shot=1; 5 w; look=60,0 0.6; shot=2; look=-130,0 0.6; shot=3; look=70,0 0.6; yaw=YAW 0.2; js=play.enter("drive",{ride:"RIDE",x:play.me.x,z:play.me.z,yaw:play.me.yaw}); 3 gas; shot=4; 3 gas; shot=5'
sea='3; shot=1; 5 w; shot=2; look=90,0 0.6; shot=3; look=-180,0 1; shot=4'
lane='3; shot=1; look=-150,0 0.8; shot=2; yaw=248 0.2; 6 w; shot=3; 6 w; shot=4; look=90,0 0.6; shot=5'
# name | lon,lat,heading | hour | ride (or the name of a walk) | more | what it is
walks() {
  cat <<'L'
isan|103.454004,14.928031,186|16.5|pickup||village road in Isan
paddy|103.440882,14.929740,110|7.5|scooter||track among rice fields in Isan
nan|100.774041,18.776558,281|8.5|pickup||side street in Nan
khaolak|98.249939,8.657996,106|10|pickup||road behind the beach, Khao Lak
lane|98.246374,8.661730,68|17|lane||lane at the beach, Khao Lak
sea|98.245400,8.661698,180|17|sea||the beach itself, Khao Lak
hatyai|100.474306,7.008253,350|18.4|pickup||main street in Hat Yai at dusk
1095|98.598599,19.271983,172|14|pickup|--rain|mountain road 1095 in the rain
korat|102.089673,14.970461,326|11|pickup||side street in Korat
highway|99.403241,18.158408,12|7.5|scooter||main road 1 with a petrol station, Lampang
highway-n|99.403241,18.158408,12|19.5|scooter||the same after dark
fishers|98.273094,8.862731,60|7.5|scooter||fishing village Ban Nam Khem, Phang Nga
fishers-n|98.273094,8.862731,60|19.5|scooter||the same after dark
town|100.735849,6.913214,224|7.5|scooter||market town Chana in the South
town-n|100.735849,6.913214,224|19.5|scooter||the same after dark
phayao|99.8925,19.1665,200|17|scooter||Phayao, near the lake
phayao-n|99.8925,19.1665,200|19.5|scooter||the same after dark
phrae|100.1403,18.1452,120|8|scooter||old town of Phrae
phrae-n|100.1403,18.1452,120|19.5|scooter||the same after dark
trang|99.6095,7.5575,90|8.5|scooter||middle of Trang
trang-n|99.6095,7.5575,90|19.5|scooter||the same after dark
phatthalung|100.0815,7.6170,60|16.5|scooter||middle of Phatthalung
phatthalung-n|100.0815,7.6170,60|19.5|scooter||the same after dark
estate|100.403691,13.923148,286|7.5|scooter||housing at the edge of Bangkok, Bang Bua Thong
estate-n|100.403691,13.923148,286|19.5|scooter||the same after dark
L
}
if [ "$1" = list ]; then walks | awk -F'|' '{printf "%-12s %-28s %5s  %s\n", $1, $2, $3, $6}'; exit; fi
if [ "$1" = compare ]; then
  a=${2:?older run} b=${3:?newer run}; shift 3
  mkdir -p "$O/$a-$b"
  for n in $(walks | cut -d'|' -f1); do
    [ $# -gt 0 ] && [[ " $* " != *" $n "* ]] && continue
    [ -f "$O/$a/$n.png" ] && [ -f "$O/$b/$n.png" ] || continue
    python3 - "$O/$a" "$O/$b" "$n" "$O/$a-$b/$n.jpg" <<'P'
import sys
from PIL import Image
a, b, n, out = sys.argv[1:]
W, H = 960, 540
def views(d): # the sheet of play.js: two columns, the rest black
    s = Image.open(f'{d}/{n}.png').convert('RGB')
    v = [s.crop((x, y, x + W, y + H)) for y in range(0, s.height, H) for x in range(0, s.width, W)]
    return [q for q in v if q.getbbox()]
rows = list(zip(views(a), views(b)))
s = Image.new('RGB', (2 * W + 10, (H + 10) * len(rows)))
for i, r in enumerate(rows):
    for k, q in enumerate(r):
        s.paste(q, (k * (W + 10), i * (H + 10)))
s.save(out, quality=80)
print(out)
P
  done
  exit
fi
co=${1:?which checkout? e.g. ordinary.sh eyes}; shift
[ -e "$S/$co" ] || { echo "no $S/$co"; exit 1; }
run=$(git -C "$S/$co/" rev-parse --short=8 HEAD)
[ -n "$(git -C "$S/$co/" status --porcelain -- js index.html | head -1)" ] && run=$run+
run=$run${HOUR:+@$HOUR}
mkdir -p "$O/$run"
bad=0
while IFS='|' read -r n at h r more what; do
  [ $# -gt 0 ] && [[ " $* " != *" $n "* ]] && continue
  case $r in sea) w=$sea ;; lane) w=$lane ;; *) w=${ride//RIDE/$r} w=${w//YAW/${at##*,}} ;; esac
  # shellcheck disable=SC2086
  if (cd "$S/tools" && node play.js "$co" "$O/$run/$n.png" --at "$at" --mode foot --hour "${HOUR:-$h}" $more --full --most 8 --w 960 --h 540 "$w" </dev/null >"$O/$run/$n.log" 2>&1); then
    echo "$run $n: $what$(grep -c 'CONSOLE\|FAIL' "$O/$run/$n.log" | sed 's/^0$//;s/^\([1-9].*\)/, \1 errors in the log/')"
  else
    echo "$run $n: FAILED, see $O/$run/$n.log"; bad=1
  fi
done < <(walks)
exit $bad

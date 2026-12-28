#!/bin/sh
# clip.sh NAME "E:..,N:..,up:1.2,yaw:255,pit:-16,h:16.8" [SECONDS] [WAIT]: a film from the whole page that open.sh keeps open (GAME=lon,lat LITE=0 W=1920
# H=1080), its clock stepped by 1/30 a picture, the eye moving forward by a hand's breadth a second -> $S/shots/NAME.mp4. WAIT: seconds let go by first.
# FROM: the first picture to take, when one was cut off. CRF: 18
S=${THAI:-$HOME/thai}
n=$1 v=$2 s=${3:-6} w=${4:-0}
here=$(dirname "$0")
mkdir -p "$S/shots/$n"
last=$(awk "BEGIN{print int($s*30)-1}")
if [ -z "$FROM" ]; then
  M=600 C=1 "$here/see.sh" "$n/start" "window.mods_=await import(new URL('js/mods.js',document.baseURI));await look({$v});const p=E.camera.position.clone(),f=new THREE.Vector3();E.camera.getWorldDirection(f);window.film_={p,f,at:p.clone().addScaledVector(f,8)};window.step_=(i)=>{const F=window.film_,k=i/30*.08;E.camera.position.copy(F.p).add(new THREE.Vector3(F.f.x*k,0,F.f.z*k));E.camera.updateMatrixWorld();mods_.updateMods(1/30,E.camera.position);E.frame(1/30,F.at,8)};for(let i=0;i<$w*30;i++){mods_.updateMods(1/30,E.camera.position);if(i%15==0||i>$w*30-6)E.frame(i%15||i==0?1/30:.5,film_.at,8)}" || exit 1
fi
for i in $(seq ${FROM:-0} $last); do
  M=300 C=1 "$here/see.sh" "$n/$(printf %04d $i)" "step_($i)" | grep -i fail && exit 1
done
ffmpeg -y -loglevel error -framerate 30 -i "$S/shots/$n/%04d.png" -c:v libx264 -preset slow -crf ${CRF:-18} -pix_fmt yuv420p -movflags +faststart "$S/shots/$n.mp4"

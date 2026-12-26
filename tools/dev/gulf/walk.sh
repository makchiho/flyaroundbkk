#!/bin/bash
# Walks through a place in the whole game and says where the player stood in the metres of the place:
#   walk.sh PLACE x,z,yaw HOUR "script of play.js"      x, z: where to begin, in metres of the place (the game moves it to the nearest way of the map)
# In the script  put=x,z,yaw[,height]  sets the player down exactly there, in metres of the place, looking to
# yaw degrees clockwise from the -z of the place, that much above the bare ground.
# yaw: compass degrees. The picture lies in $HOME/thai/shots/walk/PLACE.png. 2 to 4 minutes; one at a time.
cd "$(dirname "$0")/../../.."
export PLACE=$1
at=$(node --input-type=module -e "
const {site}=await import('$PWD/js/th/site.js'),{place}=await import('$PWD/js/th/$1/place.js'),[x,z,t]='$2'.split(',').map(Number);
console.log([...site(place).toCountry(x,z),t].join())")
steps=$(S="$4" node --input-type=module -e "
const {site}=await import('$PWD/js/th/site.js'),{place}=await import('$PWD/js/th/$1/place.js'),s=site(place);
console.log(process.env.S.replace(/put=([^;]+)/g,(_,q)=>{const [x,z,yaw,h]=q.split(',').map(Number),[E,N]=s.toCountry(x,z);
return 'js=const F=await import(\"/gulf/js/land/frame.js\"),W=await import(\"/gulf/js/play/walk.js\"),S=await import(\"/gulf/js/play/solid.js\"),x='+E+'-F.O.x,z='+-N+'-F.O.z,y='+(h===undefined?'null':'S.bare(x,z)+'+h)+'%W.put(x,z,'+(yaw*Math.PI/180-s.turn)+',y),(await import(\"/gulf/js/play/camera.js\")).cut('+(yaw*Math.PI/180-s.turn)+')%return [W.body.x-x,W.body.y,W.body.z-z]'}))" | tr '%' '\n')
mkdir -p ~/thai/shots/walk
node ~/thai/tools/play.js gulf ~/thai/shots/walk/$1.png --en $at --hour $3 --w 640 --h 360 --cols 3 $5 "$steps" 2>&1 | node --input-type=module -e "
import readline from 'node:readline';
const {site}=await import('$PWD/js/th/site.js'),{place}=await import('$PWD/js/th/$1/place.js'),s=site(place),near=(v,w)=>v+Math.round((w-v)/80000)*80000;
for await (const l of readline.createInterface({input:process.stdin})) {
  const m=l.match(/^(start|shot \d+ \S+).*\"at\":\[([-\d.]+),([-\d.]+),([-\d.]+)\](.*)/);
  if (m) { const [x,z]=s.toPlace(near(+m[2],s.E),near(-m[4],s.N)); console.log(m[1],'x',x.toFixed(1),'z',z.toFixed(1),'height',m[3],m[5].slice(0,110)); }
  else if (!/^queue|^city|CONSOLE.*GPU/.test(l)) console.log(l.slice(0,200));
}"

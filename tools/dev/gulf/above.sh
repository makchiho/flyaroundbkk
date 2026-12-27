#!/bin/bash
# Looks down on a place in the whole game:  above.sh PLACE HOUR x,z,distance[,yaw[,pitch]] ...
# x, z in metres of the place; the picture lies in $HOME/thai/shots/above/PLACE.png. One at a time.
cd "$(dirname "$0")/../../.."
P=$1 H=$2; shift 2
mapfile -t V < <(node --input-type=module -e "
const {site}=await import('$PWD/js/th/site.js'),{place}=await import('$PWD/js/th/$P/place.js'),s=site(place);
process.argv.slice(1).forEach((q,i)=>{const [x,z,d,yaw=0,pitch=85]=q.split(',').map(Number);console.log([...s.toCountry(x,z).map((v)=>v.toFixed(1)),d,yaw,pitch,4].join()+' @$H v'+i)})" -- "$@")
mkdir -p ~/thai/shots/above
node ~/thai/tools/render.js gulf ~/thai/shots/above/$P.png --w 860 --h 640 "${V[@]}" 2>&1 | grep -iE "console|fail|stop|saved" | cut -c1-200

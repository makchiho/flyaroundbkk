#!/bin/bash
# tools/dev/houses/shot.sh NAME W H N "view" "view" ...: pictures of the test page (js/th/houses/test.html), N across, -> $S/shots/houses-NAME.png
# a view: street:'row',x:0,z:0,h:1.65,yaw:30,pitch:0,fov:60,hour:10,w:'rain'   streets: row lane old homes village south works civic; yaw 0 north, clockwise
S=${THAI:-$HOME/thai}; name=$1; w=$2; h=$3; n=$4; shift 4
a=(); for v in "$@"; do a+=("await view({$v})"); done
exec node "$S/tools/page.js" houses "$S/shots/houses-$name.png" js/th/houses/test.html --w "$w" --h "$h" --n "$n" --max 400 "${a[@]}"

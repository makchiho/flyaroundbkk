#!/bin/sh
# The yard without the city: get in, drive, look from the seat, get out. road.sh NAME, picture in S/shots/NAME-yard.png
S=${THAI:-$HOME/thai}
cd "$S" || exit 2
exec node tools/page.js "$1" "$S/shots/$1-yard.png" js/play/garage/road.html --w 640 --h 360 --n 2 --max 300 \
  "put('taxi',6,0,90,{variant:1});put('pickup',14,6,90);put('scooter',4,5,90);put('tuktuk',12,-5,90);at(0,1.6,80);await run(.4);console.log(await run(1.4,{use:true}))" \
  "console.log(await run(1.6));console.log(await run(1.8,{gas:1,steer:.2}))" \
  "await run(.1,{view:true});console.log(await run(.1,{view:true}))" \
  "await run(.1,{view:true});await run(1.8,{back:1});console.log(await run(2.4,{use:true}))"

#!/bin/bash
# Pictures with materials and light of the places of Phuket, one job after the other: tools/dev/phuket/pages.sh [old bb pa ch pt sa]
# They go to $THAI/shots/phuket-KEY.png, what the page says to phuket-KEY.log beside it. Run it in the background: a minute or more for each.
S=${THAI:-$HOME/thai}; R=$(cd "$(dirname "$0")/../../.." && pwd); cd "$R" && node tools/places.mjs
job() { echo "$1"; node "$S/tools/page.js" phuket "$S/shots/phuket-$1.png" "js/th/view.html?place=$2" --w 800 --h 450 --n 2 --max 420 "${@:3}" >"$S/shots/phuket-$1.log" 2>&1; }
ST='console.log(JSON.stringify(stats()).slice(0,280))'
for k in ${@:-old bb pa ch pt sa}; do case $k in
old) job old "phuket-old-town" "await walkTo(-100,18.5,-60,20.5)" "await walkTo(-3,-30,-2,-80)" "await eye(-50,2,24.5,-62,3.4,10,60)" "await eye(-79,1.9,12.2,-60,1.8,13.8,60)" "await look(176,8,158,48,45,10)" "await look(0,3,0,260,-20,30)" "await hour(18.9);await walkTo(-3,-30,-2,-80)" "await walkTo(-100,18.5,-60,20.5);$ST" ;;
bb) job bb "big-buddha&land=1" "await look(0,22,0,95,60,8)" "await look(0,15,0,230,120,18)" "await eye(20,6,-3,1,14,-3,60)" "await walkTo(30,-3,0,-3)" "await hour(18.2);await look(0,20,0,150,75,6)" "await hour(19.2);await look(0,20,0,90,40,8);$ST" ;;
pa) job pa "patong&land=1" "await look(0,4,0,120,-70,20)" "await walkTo(20,-3,60,-10)" "await look(-20,1,30,70,-60,14)" "await hour(18.3);await walkTo(-10,40,-60,20)" "await hour(19.6);await walkTo(16,-2,60,-9)" "await walkTo(60,-9,110,-22)" "await look(60,4,-10,60,-60,25)" "await look(0,4,0,260,-70,30);$ST" ;;
ch) job ch "chalong" "await look(45,20,-21,105,-15,10)" "await walkTo(35,14,44,-20)" "await walkTo(-22,-4,-10,-33)" "await eye(41,4.5,-13,44,5,-24,70)" "await eye(-6,3,-26,-13,3.2,-41,75)" "await walkTo(100,38,94,9)" "await hour(19.2);await look(45,18,-21,100,20,10)" "await walkTo(0,0,-10,-33);$ST" ;;
pt) job pt "promthep&land=1" "await look(36,13,48,46,-60,10)" "await look(0,-2,-25,30,20,20)" "await look(-120,-20,240,420,150,20)" "await eye(-2,17.4,95,-120,0,280,65)" "await look(-290,-36,460,130,-150,12)" "await hour(18.1);await walkTo(20,74,-60,130)" "await eye(31,10.2,48,42,9.5,48,75)" "await hour(19.2);await look(36,13,48,60,-120,12);$ST" ;;
sa) job sa "sarasin&land=1" "await look(0,8,0,190,-65,10)" "await look(0,9,50,42,30,12)" "await walkTo(0,110,0,40)" "await eye(0,13,40,0,12.6,-10,70)" "await look(-10,4,318,60,-40,20)" "await hour(18.2);await look(0,9,0,120,70,8)" "await hour(19.3);await walkTo(0,95,0,40)" "await look(0,9,30,70,-50,12);$ST" ;;
esac; done

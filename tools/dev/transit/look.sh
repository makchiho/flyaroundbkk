#!/bin/sh
# Pictures on the light page, a round at a time: tools/dev/transit/look.sh 1|2|3 (needs the workshop of tools/dev/setup.sh, checkout `transit`)
S=${THAI:-$HOME/thai}; P="node $S/tools/page.js transit $S/shots/transit-$1.png js/th/transit/test.html --w 960 --h 540 --n 2 --max 700"
case $1 in
1) $P "show(['engine','third','third:red','sleeper'],{x:X,z:Z}); await look({x:X-4,z:Z+13,up:2.6,yaw:-28,pit:2,h:16.2})" \
  "show(['third'],{x:X,z:Z,flags:5}); await look({x:X-18,z:Z,up:3.2,yaw:90,pit:-6,far:8,h:9})" \
  "await line('namtok','Tham Krasae Bridge',{left:14,up:3,turn:-35,on:-60,t:await meet('namtok','Tham Krasae Bridge'),h:16})" ;;
2) $P "await line('south','Hua Hin',{left:9,up:2.8,turn:-22,on:-70,t:await meet('south','Hua Hin')+20,h:16.5})" \
  "await field('cnx',{s:620,left:75,up:3,turn:128,t:landing('cnx',1.5),h:17})" \
  "await port('phiphi',1,{off:45,along:50,up:4,turn:-40,t:berth('phiphi',1),h:10})" ;;
3) $P "const f=T.transit.fields.find(q=>q.id==='cnx'),q=f.stands[0].at;await field('cnx',{at:[q[0]+45,q[1]-30],up:3,turn:150,t:landing('cnx',900),h:18.4})" \
  "await port('yao',0,{off:30,along:-20,up:3,turn:25,t:berth('yao',0),h:17.5})" ;;
esac

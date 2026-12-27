#!/bin/bash
# The interface over a still picture, one file for each: shots.sh OUT NAME ...   e.g. shots.sh a cm ask card  ->  $THAI/shots/a-cm.png ...
# Without names: all of them (some ten minutes on a quiet machine). What each shows is in its line: name|size[@scale]|query|js|wait ms.
# STUBS: made-up players, clothes and vehicles (stubs.js); STORY: a made-up mission (story.js) whose texts are set by hand.
S=${THAI:-$HOME/thai}; R=$(cd "$(dirname "$0")/../../.." && pwd); export NODE_PATH=$(npm root -g)
[ -f "$S/work/fonts/kanit.css" ] || bash "$R/tools/dev/hud/fonts.sh"
F=$([ -f "$S/work/fonts/kanit.css" ] && echo /work/fonts/kanit.css)
B="bg=/hud/docs/thailand/shots/hud-bg.jpg"; CM="at=-168200,557400"; J="$B&touch&yaw=60"; MENU="T.hud.hud.showMenu"
STUBS="eval('(async()=>{'+await (await fetch('/hud/tools/dev/hud/stubs.js')).text()+'})()');await new Promise(r=>setTimeout(r,300));"
RADIO="window.H=T.hud.hud;const {list}=await import('/hud/js/play/radio/list.js');T.ctx.mods.sound={radio:{list,station:1,playing:false,on(w){this.where=w;this.playing=true},off(){this.playing=false},tune(i){this.station=i},volume(){},now(){const s=list[this.station];return this.playing?{station:s.name,th:s.th,at:s.at,title:'Last Boat Home',titleTh:'เรือเที่ยวสุดท้าย',by:'Dao Rung',byTh:'ดาวรุ่ง'}:null}}};"
STORY="eval(await (await fetch('/hud/tools/dev/hud/story.js')).text());"
ALL=(
  "pass|1280x720|$B|$STUBS $MENU('passport')|2500"
  "passphone|390x844@2|$J|$STUBS $MENU('passport')|2500"
  "jobs|1280x720|$B&mode=drive|$STUBS await new Promise(r=>setTimeout(r,9000));$MENU('jobs')|1200"
  "garage|844x390@2|$J&mode=drive|$STUBS $MENU('garage')|1200"
  "together|1280x720|$B|$STUBS $MENU('together')|1200"
  "togetherth|390x844@2|$J&lang=th|$STUBS T.play.online.makeRoom();$MENU('together')|1200"
  "folk|1280x720|$B&yaw=60|$STUBS T.hud.hud.goal(-3000,-100,{en:'Wat Pho',th:'วัดโพธิ์'});|4000"
  "phrases|390x844@2|$J|$STUBS document.querySelector('.h-say').click()|1500"
  "slip|844x390@2|$J&mode=drive&speed=8|$STUBS T.hud.hud.S.slip({title:'Ratchawong Pier',rows:[['Fare','฿80'],['Tip','฿20'],['Distance','2.4 km']],total:'฿100'});N.purse.add(100)|1500"
  "fold|884x1104|$J&mode=drive&speed=8|$STUBS T.hud.hud.goal(-3000,-100,{en:'Wat Pho',th:'วัดโพธิ์'})|5000"
  "foldmap|884x1104|$J|$STUBS T.hud.hud.showMap()|7000"
  "south|1280x720|$B|T.hud.hud.showMap({name:'Krabi',th:'กระบี่',E:-179000,N:-630000,kind:'c',size:9000})|8000"
  "settingsth|1280x720|$B&lang=th|$STUBS $MENU('settings')|1000"
  "cm|1280x720|$B&mode=drive&yaw=60&$CM|T.hud.hud.showMap()|9000"
  "cmphone|390x844@2|touch&mode=drive&speed=9&yaw=60&$CM&$B|T.hud.hud.goal(-173750,559231,{en:'Doi Suthep',th:'ดอยสุเทพ'})|6000"
  "phuket|390x844@2|touch&$B&at=-233000,-622000|T.hud.hud.showMap({name:'Phang Nga Bay',th:'อ่าวพังงา',E:-232000,N:-621000,kind:'b',size:9000,k:24})|7000"
  "talk|1280x720|$B&mode=drive&yaw=60&speed=6|$STORY U.line={who:'noi',th:'หม้อนี้เดือดมาตั้งแต่ก่อนเธอเกิด อย่าทำหก',en:'This pot has been boiling since before you were born. Do not spill it.',side:'scene',t:0,of:4}|3500"
  "ask|390x844@2|touch&$B&mode=drive&yaw=60&speed=6|$STORY U.ask={who:'noi',th:'ไปทางไหนดี',en:'Which way shall we go?',of:[{th:'ทางตลาด',en:'Through the market',i:0},{th:'ริมคลอง',en:'Along the canal',i:1},{th:'แล้วแต่ป้า',en:'You decide, Auntie',i:2}]}|3500"
  "wide|1280x720|$B&yaw=60|$STORY U.wide=true;U.title={th:'ก๋วยเตี๋ยวเที่ยงคืน',en:'Midnight noodles',sub:['เยาวราช','Yaowarat'],t:0,of:4}|2500"
  "card|844x390@2|touch&$B&yaw=60|$STORY U.card={name:['ก๋วยเตี๋ยวเที่ยงคืน','Midnight noodles'],baht:480,stamp:['ท่าเรือราชวงศ์','Ratchawong Pier'],items:[],time:187,best:172}|2500"
  "beat|390x844@2|touch&$B&yaw=60&lang=th|$STORY U.beat={t:2,score:0,of:9,notes:[{at:2.05,key:'left',th:'ใส่เส้น',en:'Noodles in',hit:false},{at:2.8,key:'up',th:'ลวก',en:'Lift',hit:false},{at:3.6,key:'use',th:'ใส่น้ำซุป',en:'Broth',hit:false}]}|2500"
  "all|1280x720|$B&yaw=60|T.hud.hud.showMap();document.querySelector('[data-do=all]').click()|7000"
  "allphone|390x844@2|touch&$B&yaw=60|T.hud.hud.showMap()|7000"
  "allside|844x390@2|touch&$B&yaw=60|T.hud.hud.showMap()|7000"
  "allfold|884x1104|touch&$B&yaw=60|T.hud.hud.showMap()|7000"
  "card7|1600x900|$B&yaw=60|const {kept}=await import('/hud/js/play/hud/save.js'),{PROVINCES}=await import('/hud/js/play/hud/thailand.js');for(const p of PROVINCES.filter((p,i)=>i%4==0))kept.stamps[p[0]]='2026-12-26';T.hud.hud.showMap();await new Promise(r=>setTimeout(r,2500));document.querySelector('.a-wish button:nth-child(2)').click()|7000"
  "seven|1600x900|$B&yaw=60|const {kept}=await import('/hud/js/play/hud/save.js'),{PROVINCES}=await import('/hud/js/play/hud/thailand.js');for(const p of PROVINCES.filter((p,i)=>i%4==0))kept.stamps[p[0]]='2026-12-26';T.hud.hud.showMap(null,{whole:true})|7000"
  "sevenphone|390x844@2|touch&$B&yaw=60|const {kept}=await import('/hud/js/play/hud/save.js'),{PROVINCES}=await import('/hud/js/play/hud/thailand.js');for(const p of PROVINCES.filter((p,i)=>i%4==0))kept.stamps[p[0]]='2026-12-26';T.hud.hud.showMap(null,{whole:true})|7000"
  "half|1600x900|$B&yaw=60|const {kept}=await import('/hud/js/play/hud/save.js'),{PROVINCES}=await import('/hud/js/play/hud/thailand.js');for(const p of PROVINCES.filter((p,i)=>i%4==0))kept.stamps[p[0]]='2026-12-26';T.hud.hud.showMap({name:'Surat Thani',th:'สุราษฎร์ธานี',E:-150000,N:-560000,kind:'c',size:9000,k:950})|7000"
  "wild|1280x720|$B&yaw=60|T.hud.hud.showMap({name:'Doi Inthanon',E:-211397,N:535622,kind:'m',k:6})|12000"
  "seam|1600x900|$B&yaw=60|T.hud.hud.showMap({name:'Doi Inthanon',E:-211397,N:535622,kind:'m',k:32})|9000"
  "journey|1600x900|$B&yaw=60|const {kept}=await import('/hud/js/play/hud/save.js'),{PROVINCES}=await import('/hud/js/play/hud/thailand.js'),{geo}=await import('/hud/js/land/frame.js');for(const p of PROVINCES.filter((p,i)=>i%4==0))kept.stamps[p[0]]='2026-12-26';const [E,N]=geo(97.9654,19.302);T.hud.hud.goal(E,N,{en:'Mae Hong Son',th:'แม่ฮ่องสอน'});await new Promise(r=>setTimeout(r,6000));T.hud.hud.showMap()|9000"
  "radio|1280x720|$B&mode=drive&yaw=60&speed=9|$RADIO H.radio.turn(1);H.radio.turn(1)|2500"
  "radiophone|390x844@2|$J&mode=drive&speed=9|$RADIO H.radio.turn(1);H.radio.turn(1)|2500"
  "radioside|844x390@2|$J&mode=drive&speed=9|$RADIO H.radio.turn(1)|9000"
  "radiopage|1280x720|$B|$RADIO H.radio.turn(1);H.showMenu('radio')|2000"
  "radiopagephone|390x844@2|$J|$RADIO H.radio.turn(1);H.showMenu('radio')|2000"
)
o=$1; shift; L=()
for s in "${ALL[@]}"; do [ $# = 0 ] && L+=("$s"); for n in "$@"; do [ "${s%%|*}" = "$n" ] && L+=("$s"); done; done
cd "$R" && node tools/hud-shots.mjs "$S/shots/$o.png" --lock "$S/tools/queue.js" ${F:+--fonts $F} "${L[@]}"

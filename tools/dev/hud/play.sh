#!/bin/bash
# play.sh NAME "js after the interface is up" options... "script": the real city with the interface on it (?still leaves it out).
# Picture and log: $THAI/shots/NAME.png, .log. Example: play.sh a "" --at 100.5095,13.7408,90 --hour 17 "1 w; js=hud.goal(-3000,-100,{en:'Wat Pho'}); 3 w; shot"
S=${THAI:-$HOME/thai}; export NODE_PATH=$(npm root -g); n=$1; js=$2; shift 2
cd $S/hud || exit 1
exec node $S/tools/play.js hud $S/shots/$n.png --js "localStorage.clear();const r=play.read,h=await import(new URL('js/play/hud/index.js',document.baseURI).href),ip=await import(new URL('js/play/input.js',document.baseURI).href),{kept}=await import(new URL('js/play/hud/save.js',document.baseURI).href);for(const m of ['foot','drive'])kept.told['how-'+m+'-keys']=1;await h.init({E:B.E,C:B.C,Tr:B.Tr,mods:B.mods});play.read=(dt)=>{ip.read(dt);r()};window.hud=h.hud;window.kept=kept;window.H=h;document.getElementById('hud').classList.add('shown');const f=document.createElement('link');f.rel='stylesheet';f.href='/work/fonts/kanit.css';document.head.append(f);$js" "$@" > $S/shots/$n.log 2>&1

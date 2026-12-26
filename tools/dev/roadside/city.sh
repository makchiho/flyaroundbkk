#!/bin/bash
# Pictures of the whole city or country that wait until js/th/roadside has furnished its cells; prints a line "RS {...}" with its numbers.
#   tools/dev/roadside/city.sh NAME "lon,lat,dist,yaw,pitch,targetY @hour name #await RS()" ...      env: W, H, FULL=1 (not --lite)
# Keep "#await RS()" at the end of every view. Result: S/shots/roadside-NAME.png
S=${THAI:-$HOME/thai}
n=$1; shift
JS='const u=(f)=>new URL(f,document.baseURI).href,p=await import(u("js/th/roadside/pile.js")),r=await import(u("js/th/roadside/index.js")),h=await import(u("js/hooks.js"));window.RS=async()=>{let q=0;for(let i=0;i<400;i++){h.runJobs?.(8);r.update(B.E.camera.position);await new Promise(f=>setTimeout(f,30));q=r.idle()&&p.settled()&&p.stats.copies>0&&!h.jobs.length?q+1:0;if(q>12)break}console.warn("RS",JSON.stringify({...p.stats,...r.stats}))};'
node "$S/tools/render.js" roadside "$S/shots/roadside-$n.png" $([ -n "$FULL" ] || echo --lite) --w ${W:-960} --h ${H:-540} --js "$JS" "$@" 2>&1 | grep -v "^queue"

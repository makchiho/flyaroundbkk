# A clumsy, stubborn player at the wheel: real keys or fingers, badly on purpose, for so many seconds of the game; what happened, on one line.
#   node tools/dev/player/roam.mjs CHECKOUT [--phone] --port 8900        in the background; with --phone first tap Drive on the start screen
#   python3 tools/dev/drive/clumsy.py 8900 VEHICLE SECONDS SEED [--phone] [--at X,Z]
# jump: [second, metres, from, how it stood, pedals]: carried to a free place (the first may be the change of vehicle); hang: stood 2 s with
# the pedal down; watch: vehicles that came or went in the picture nearer than 150 m
import sys,json,random,urllib.request,math
P,vid,secs,seed=sys.argv[1],sys.argv[2],float(sys.argv[3]),int(sys.argv[4]); phone='--phone' in sys.argv
R=random.Random(seed)
def do(*c): return urllib.request.urlopen('http://localhost:%s'%P,json.dumps(c).encode(),timeout=900).read().decode()
def js(c):
    o=do('js '+c.replace('\n',' ')); i=o.rfind(' ('); 
    j=o.find(': ',60); 
    try: return json.loads(o[o.index(': ',min(70,len(c)))+2:o.rfind(' (')])
    except Exception: return o[:400]
SET='''const {play}=await import(new URL('js/play/index.js',document.baseURI).href); window.play=play; window.D??=await import(new URL('js/play/drive.js',document.baseURI).href); const F=await import(new URL('js/land/frame.js',document.baseURI).href);
 const [x,z]=F.fromLonLat?F.fromLonLat(%s):[%s]; if(play.mode==='drive'){play.enter('foot',{x,z});} await new Promise(r=>setTimeout(r,0)); play.enter('drive',{ride:'%s',x:%s,z:%s,sudden:true}); window.LOG={jump:[],hang:[],person:0,crash:0,knock:0,bump:0,flung:0,dist:0,top:0}; if(!window.LON){window.LON=true;
 play.on('knock',e=>{LOG.knock++; if(e.what==='person')LOG.person++}); play.on('crash',()=>LOG.crash++); play.on('bump',()=>LOG.bump++);
 let was=null,stand=0,n=0; const old=window.EACH; window.EACH=()=>{ old?.(); const m=play.me; const L=window.LOG; if(!L)return; n++; if(was){const d=Math.hypot(m.x-was[0],m.z-was[1]); if(d>4&&play.mode==='drive'&&was[2]==='drive')L.jump.push([+(n/60).toFixed(1),+d.toFixed(1),was.slice(0,2).map(v=>+v.toFixed(1)).join(),window.WHY,JSON.stringify(window.INP)]); else L.dist+=d; if(was[2]==='drive'&&play.mode==='foot'&&play.body.mode==='down')L.flung++;
  const gas=(play.input.gas>.5||play.input.back>.5)&&!play.input.brake&&play.mode==='drive'; stand=gas&&d<.004?stand+1/60:0; if(stand>2&&stand<2.018)L.hang.push([+(n/60).toFixed(1),+m.x.toFixed(1),+m.z.toFixed(1)]);}
  {const r=window.D?.state_()?.rig; if(r&&play.mode==='drive'){window.WHY='yaw '+(r.body.heading*57.3|0)+' press '+(r.press||0).toFixed(1)+' wall '+(r.wall||[]).map(v=>v.toFixed(1)).join()+' on '+(r.wheels||[]).map(w=>w.on?1:0).join('')+' up '+r.body.R[4].toFixed(2)+' v '+r.speed.toFixed(1)+' hung '+(window.D.state_().hung?.t||0).toFixed(1); window.INP=[play.input.gas,play.input.back,play.input.steer]}} L.top=Math.max(L.top,(play.ride?.kmh||0)|0); was=[m.x,m.z,play.mode]; }; } return play.mode'''
X,Z=(sys.argv[sys.argv.index('--at')+1].split(',') if '--at' in sys.argv else ['350','-118'])
print(vid,js(SET%('0','0,0',vid,X,Z)),end=' ')
do('run 3','watch')
PAD=js("const o={}; for(const b of document.querySelectorAll('.pads > *')){const r=b.getBoundingClientRect(); if(r.width&&b.checkVisibility()) o[(b.className.match(/p-(\\w+)/)||[0,b.className])[1]]=[Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)];} o.h=innerHeight; o.w=innerWidth; return o") if phone else {}
if phone: H=PAD['h']; print(PAD)
t=0; held=set()
def keys(want):
    c=[]
    for k in list(held):
        if k not in want: c.append('up '+k); held.discard(k)
    for k in want:
        if k not in held: c.append('down '+k); held.add(k)
    return c
W,H0=750,340 # the glass of an iPhone 14 on its side
def fingers(gas,back,steer,brake):
    return []
while t<secs:
    d=R.uniform(.3,2.6); q=R.random()
    if q<.55: want={'KeyW'}
    elif q<.68: want={'KeyW','Space'}
    elif q<.82: want={'KeyS'}
    elif q<.9: want={'Space'}
    else: want=set()
    s=R.random()
    if s<.3: want.add('KeyA')
    elif s<.6: want.add('KeyD')
    if R.random()<.05: want.add('KeyH')
    if phone:
        steer=-1 if 'KeyA' in want else 1 if 'KeyD' in want else 0; steer*=R.uniform(.3,1.2)
        c=['finger 1 %d %d'%(110+55*steer,H-100+R.uniform(-8,8))]
        b=PAD.get('gas' if 'KeyW' in want else 'back' if 'KeyS' in want else '');
        if 'Space' in want and 'brake' in PAD: b=PAD['brake']
        c+=['finger 2 %d %d'%tuple(b)] if b else ['lift 2']
        c+=['run %.2f'%d]+(['lift 2'] if b else [])
    else: c=keys(want)+['run %.2f'%d]
    o=do(*c); t+=d
    if 'PAGEERROR' in o or 'CONSOLE' in o: print('\n!!',[l for l in o.split('\n') if 'ERROR' in l or 'CONSOLE' in l][:3])
    if 'foot/' in o.strip().split('\n')[-1] and '/down' not in o:
        do(*(['lift'] if phone else keys(set())),'run 3.5'); t+=6
        b=js("const b=document.querySelector('.pads .use'), r=b&&b.checkVisibility()&&b.getBoundingClientRect(); return r?[Math.round(r.x+r.width/2),Math.round(r.y+r.height/2)]:[]") if phone else 0
        r=do(*(['finger 1 %d %d'%tuple(b),'run .1','lift'] if b and len(b)==2 else [] if phone else ['tap KeyE']),'run 2.5')
        if 'foot/' in r.strip().split('\n')[-1]: js("play.enter('drive',{ride:'%s',x:play.me.x,z:play.me.z,sudden:true}); return 1"%vid); do('run 2')
do(*(['lift'] if phone else keys(set())+['run 0.1']))
r=js('const L=LOG; L.dist=Math.round(L.dist); return L'); print(json.dumps(r))
w=do('watch').split('\n'); print('   watch',len(w)-1 if 'nothing' not in w[0] else 0,' '.join(w[:3])[:260])

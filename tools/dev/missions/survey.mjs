// Is there room for every scene? Goes to its place in the open page (live.cjs open), waits until everything stands there, and looks whether
// anybody would be in a wall, in the water or shut in; if so it says where near by there is room.
//   node tools/dev/missions/survey.mjs [part of a mission's id] [--all]     --all: also those that are well
import { execFileSync } from 'node:child_process';
import P from '../../../js/play/missions/places.js';
const part = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? '',
  all = process.argv.includes('--all'),
  { MISSIONS } = await import('../../../js/play/missions/book.js'),
  at = new Map();
for (const m of MISSIONS) {
  if (!m.id.includes(part)) continue;
  let last = m.at;
  for (const [i, s] of m.steps.entries()) {
    const spec = s.spec ?? s.scene ?? (s.do === 'meet' ? {} : null),
      place = spec?.at ?? s.at ?? null;
    if (spec && typeof place === 'string' && P[place]) {
      const them = [spec.you ?? [0, 0], ...Object.values(spec.cast ?? {})]
        .filter(Array.isArray)
        .map((c) => [+c[0] || 0, +c[1] || 0]);
      (at.get(place) ?? at.set(place, []).get(place)).push({ id: m.id, i, them });
    }
    last = place ?? last;
  }
}
const look = (place, them) => `
const W=(await import(new URL('js/play/missions/world.js',document.baseURI).href)).W;
const {toScene}=await import(new URL('js/land/frame.js',document.baseURI).href);
if(story.run)story.quit();
const at=W.at('${place}');W.move('${place}',{ride:null,leap:true});
let n=0;await T.run(1);while(!W.settled()&&n++<40)await T.run(.5);
const {sin,cos,PI,hypot}=Math,G={fixed:true},here=W.at('${place}'),base=W.me.up!==undefined?play.me.y:0;
const one=(E,N,y0)=>{const [x,z]=toScene(E,N),g=solid.ground(x,z,y0+.5,{...G}),y=g.y;if(g.water!==null&&g.kind==='water')return{bad:'water',y};
 if(Math.abs(y-y0)>.7)return{bad:'step '+(y-y0).toFixed(1),y};
 if(solid.inside(x,z,.28,y+.4,1.3).length)return{bad:'wall',y};
 let free=0;for(let k=0;k<12;k++){const a=k*PI/6;free+=solid.ray(x,y+1.5,z,x+sin(a)*4,y+1.6,z+cos(a)*4)>.95}
 // whatever is overhead or underfoot by mistake: seen from above the feet
 return{y,free:free/12}};
const stand=(E,N,yaw,y0)=>{let w=1;for(const [r,a] of ${JSON.stringify(them)}){const q=one(E+sin(yaw)*a+cos(yaw)*r,N+cos(yaw)*a-sin(yaw)*r,y0);if(q.bad)return{bad:q.bad+' ['+r+','+a+']'};w=Math.min(w,q.free)}return{free:w}};
const y0=solid.ground(...toScene(here.E,here.N),base+.5,{...G}).y,now=stand(here.E,here.N,here.yaw??0,y0);
let best=null;
if(now.bad||now.free<.4)for(let r=2;r<46&&!best;r+=2)for(let k=0;k<16&&!best;k++){const E=here.E+sin(k*PI/8)*r,N=here.N+cos(k*PI/8)*r,[x,z]=toScene(E,N),g=solid.ground(x,z,y0+1,{...G});
 if(g.kind==='water'||(solid.street&&(s=>s&&s.off!==undefined&&s.off<0)(solid.street(x,z,8))))continue;
 for(const d of [0,90,180,270]){const yaw=(here.yaw??0)+d*PI/180,q=stand(E,N,yaw,g.y);if(!q.bad&&q.free>.6){best=[+E.toFixed(1),+N.toFixed(1),((yaw*180/PI)%360+360|0)%360,r];break}}}
return {n,kind:here.kind,y:+y0.toFixed(2),...now,best}`;
let bad = 0;
for (const [place, scenes] of at)
  for (const s of scenes) {
    let o;
    try {
      o = JSON.parse(
        execFileSync('node', ['tools/dev/missions/live.cjs', 'js', look(place, s.them)], { encoding: 'utf8', timeout: 240000 }),
      );
    } catch (e) {
      o = { bad: 'no answer: ' + String(e.message).slice(0, 80) };
    }
    const poor = o.bad || o.free < 0.4;
    if (poor) bad++;
    if (poor || all)
      console.log(
        `${poor ? '!!' : 'ok'} ${s.id} #${s.i} ${place} ${o.bad ?? 'free ' + o.free?.toFixed(2)}  y ${o.y} (waited ${o.n})${o.best ? '  room at ' + JSON.stringify(o.best) : ''}`,
      );
  }
console.log(`survey: ${[...at.values()].flat().length} scenes at ${at.size} places, ${bad} without room`);

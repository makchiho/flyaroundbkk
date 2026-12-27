// Can one get there? From every goal of a mission near which one is on foot or at the wheel it walks outwards over the ground, a metre at a
// time, in the open page (live.cjs open), until it comes to a street. A goal shut in by walls or water is told, with the size of its prison.
//   node tools/dev/missions/reach.mjs [part of a mission's id] [--all]
import { execFileSync } from 'node:child_process';
import P from '../../../js/play/missions/places.js';
import { MISSIONS } from '../../../js/play/missions/book.js';
const part = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? '',
  all = process.argv.includes('--all'),
  goals = new Map();
for (const m of MISSIONS) {
  if (!m.id.includes(part)) continue;
  JSON.stringify([{ at: m.at }, ...m.steps], (k, v) => {
    if (typeof v === 'string' && P[v] && P[v][2] !== 'water' && !/^air/.test(v))
      (goals.get(v) ?? goals.set(v, new Set()).get(v)).add(m.id);
    return v;
  });
}
const walk = (place) => `
const W=(await import(new URL('js/play/missions/world.js',document.baseURI).href)).W;
const {toScene}=await import(new URL('js/land/frame.js',document.baseURI).href);
if(story.run)story.quit();W.move('${place}',{ride:null,leap:true});
let n=0;await T.run(1);while(!W.settled()&&n++<60)await T.run(.5);
{const h=W.at('${place}'),[x,z]=toScene(h.E,h.N),walk=await import(new URL('js/play/walk.js',document.baseURI).href);
// without a story nobody puts one exactly there: the game itself looks for the nearest pavement
walk.put(x,z,0,h.y??solid.ground(x,z,play.me.y+1,{fixed:true}).y);let k=0;await T.run(1);while(!W.settled()&&k++<40)await T.run(.5)}
const h=W.at('${place}'),[x0,z0]=toScene(h.E,h.N),R=90,S=2*R+1,seen=new Uint8Array(S*S);
const y0=h.y??solid.ground(x0,z0,play.me.y+.6,{fixed:true}).y;
let list=[[0,0,y0]],most=0,cells=0;seen[R*S+R]=1;
while(list.length){const next=[];for(const [i,j,y] of list){cells++;const x=x0+i,z=z0+j;most=Math.max(most,Math.hypot(i,j));
 const s=solid.street(x,z,8);if(s&&s.off<s.half)return{ok:true,d:Math.round(Math.hypot(i,j)),n};
 for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=i+a,v=j+b;if(Math.abs(u)>R||Math.abs(v)>R)continue;const k=(v+R)*S+u+R;if(seen[k])continue;
  const g=solid.ground(x0+u,z0+v,y,{fixed:true});if(g.kind==='water'||g.y>y+.55||g.y<y-1.6)continue;
  if(solid.ray(x,y+.7,z,x0+u,g.y+.7,z0+v,.05)<.98)continue;
  if(solid.push(x0+u,z0+v,.25,g.y+.4,1.2,[0,0,0],false)[2]&&Math.hypot(...solid.push(x0+u,z0+v,.25,g.y+.4,1.2,[0,0,0],false).slice(0,2))>.3)continue;
  seen[k]=1;next.push([u,v,g.y])}}list=next}
return{ok:most>R-2,open:most>R-2,most:Math.round(most),cells,n}`;
let bad = 0;
for (const [place, ids] of goals) {
  let o;
  try {
    o = JSON.parse(
      execFileSync('node', ['tools/dev/missions/live.cjs', 'js', walk(place)], { encoding: 'utf8', timeout: 240000 }),
    );
  } catch (e) {
    o = { ok: false, fault: String(e.message).slice(0, 90) };
  }
  if (!o.ok) bad++;
  if (!o.ok || all)
    console.log(
      `${o.ok ? 'ok' : '!!'} ${place} (${P[place][2]}) ${[...ids].join(' ')}  ${o.fault ?? (o.open ? 'open country' : o.ok ? `street ${o.d} m away` : `shut in: ${o.cells} square metres, ${o.most} m`)}  waited ${o.n}`,
    );
}
console.log(`reach: ${goals.size} goals, ${bad} shut in`);

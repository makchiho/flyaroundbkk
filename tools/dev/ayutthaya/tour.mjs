// node tools/dev/ayutthaya/tour.mjs [ayutthaya-round] : the timetabled boat round Ayutthaya by the numbers: its depth, its stops, and how near it comes to other boats
import { readFile } from 'node:fs/promises';
import { tile, shore, setRoot, TILE, WEST, SOUTH } from '../../../js/land/files.js';
import { Voyage } from '../../../js/th/transit/water.js';
setRoot(new URL('../../../th/land/', import.meta.url).href);
globalThis.fetch = async (u) => { const b = await readFile(new URL(u)).catch(() => null); return new Response(b, { status: b ? 200 : 404 }); };
const W=JSON.parse(await readFile(new URL('../../../js/th/transit/data/water.json', import.meta.url),'utf8'));const r=W.routes.find(r=>r.id===(process.argv[2]||'ayutthaya'));
const v=new Voyage(r);
const E0=400,N0=65000,SZ=5000,n=1251,A=Math.floor((E0-WEST)/TILE),B=Math.floor((N0-SOUTH)/TILE),T=await tile(A,B),D=shore(T,{n,x:E0-WEST-A*TILE,y:N0-SOUTH-B*TILE,size:SZ,nodes:true});
const deep=(E,N)=>D[Math.round((N-N0)/4)*n+Math.round((E-E0)/4)]/10;
console.log('round',v.round.toFixed(0),'boats',v.boats,'up',v.up.table.total.toFixed(0),'len',v.len.toFixed(0));
for(const k of ['up','down']){const c=v[k].course;let low=[];const p=[0,0,0,0,0];let turn=0,pa=null;for(let s=0;s<c.len;s+=5){c.at(s,p);const d=deep(p[0],p[1]);low.push([d,s,p[0],p[1]]);const a=Math.atan2(p[3],p[2]);if(pa!==null)turn=Math.max(turn,Math.abs(Math.atan2(Math.sin(a-pa),Math.cos(a-pa)))/5);pa=a}low.sort((a,b)=>a[0]-b[0]);console.log(k,'tightest circle',(1/turn).toFixed(0),'m; nearest to land',low.slice(0,6).map(q=>q.map(x=>x.toFixed(0)).join('/')).join(' '),'below 6 m:',low.filter(q=>q[0]<6).length)}
console.log(v.calls.map(c=>c.station.en+' '+c.way+' '+c.come.toFixed(0)+'-'+c.go.toFixed(0)).join('\n'));
// two tour boats against each other
let least=1e9,when;for(let t=0;t<v.round;t+=1){const P=[];v.each(t,(no,way,k,s)=>P.push(v.place(way,s,{v:v})));for(let i=0;i<P.length;i++)for(let j=0;j<i;j++){const d=Math.hypot(P[i].E-P[j].E,P[i].N-P[j].N);if(d<least)[least,when]=[d,[t,P[i].E|0,P[i].N|0]]}}console.log('tour boats nearest',least.toFixed(1),when);

// against the ferry and the long-tails of the place
import { readFileSync } from 'node:fs';
import { ferry, longtails } from '../../../js/th/ayutthaya/life.js';
import { place } from '../../../js/th/chaiwatthanaram/place.js';
import { site } from '../../../js/th/site.js';
const src=readFileSync(new URL('../../../js/th/chaiwatthanaram/index.js',import.meta.url),'utf8');
const C=eval(src.match(/const COURSE = (\[.*\]);/)[1]),line=eval(src.match(/longtails\(P, (\[\[.*?\]\]), -2/)[1]),list=eval(src.match(/longtails\(P, .*?, -2, (\[\[.*\]\])\);/)[1]);
const P={moves:()=>({}),here(){}},F=ferry(P,C,11,-2,{id:'x',label:{},stops:[{},{}],colours:[1,2]}),L=longtails(P,line,-2,list);
const S=site(place),to=([x,,z])=>S.toCountry(x,z),[oE,oN]=to([0,0,0]);
console.log('landing of the place in the country',to([.8,0,138.6]).map(Math.round),'depth',deep(...to([.8,0,138.6])).toFixed(0),deep(...to([8.5,0,214.4])).toFixed(0));
const all=[...L,...F.boats],res=[];
for(let ph=0;ph<250;ph+=10){v.phase=ph;const m=all.map(()=>1e9);for(let t=0;t<750;t+=1){const Q=[];v.each(t,(no,way,k,s)=>{const p=v.place(way,s,{v});if(Math.hypot(p.E-oE,p.N-oN)<900)Q.push(p)});all.forEach((b,i)=>{const o=b.pose(t);if(o.p[1]<-20)return;const q=to(o.p);for(const p of Q)m[i]=Math.min(m[i],Math.hypot(p.E-q[0],p.N-q[1]))})}res.push([Math.min(...m),ph,m.map(x=>x.toFixed(0)).join(' ')])}
res.sort((a,b)=>b[0]-a[0]);console.log('phase: nearest to '+all.map(b=>b.key).join(', '));for(const r of res.slice(0,5))console.log(r[1],r[2]);
// where the nearest meetings are: seconds of the round, metres between the middles, both boats in metres of the place, speed of the tour boat
v.phase = r.phase;
all.forEach((b) => {
  const M = [];
  for (let t = 0; t < v.round; t++) v.each(t, (no, way, k, s, sp) => { const p = v.place(way, s, { v }), q = b.pose(t); if (q.p[1] < -20) return; const [x, y] = to(q.p), d = Math.hypot(p.E - x, p.N - y); if (d < 24) M.push([+d.toFixed(1), t, no, S.toPlace(p.E, p.N).map(Math.round), [q.p[0], q.p[2]].map(Math.round), +sp.toFixed(1)]); }); // prettier-ignore
  M.sort((a, b) => a[0] - b[0]);
  console.log(b.key, 'below 24 m:', M.length, 's;', JSON.stringify(M.slice(0, 3)));
});
// the long-tails: metres to the nearest land along their way, and between the two
{
  let near = 1e9, two = 1e9; // prettier-ignore
  const low = {};
  for (let t = 0; t < 250; t += 0.5) {
    const Q = L.map((b) => b.pose(t).p);
    Q.forEach((q, i) => { if (q[1] > -20) { const k = i + ' x ' + Math.round(q[0] / 40) * 40, d = deep(...to(q)); low[k] = +Math.min(low[k] ?? 1e9, d).toFixed(0); near = Math.min(near, d); } }); // prettier-ignore
    if (Q[0][1] > -20 && Q[1][1] > -20) two = Math.min(two, Math.hypot(Q[0][0] - Q[1][0], Q[0][2] - Q[1][2]));
  }
  console.log('long-tails: to land', near.toFixed(1), 'between them', two.toFixed(1), JSON.stringify(low).replaceAll('"', ''));
}
if (process.argv[2]) for (let x = -420; x <= -140; x += 20) console.log(x, Array.from({ length: 26 }, (_, i) => { const z = 150 + i * 5; return z + ':' + deep(...to([x, 0, z])).toFixed(0); }).filter((s) => !/:-/.test(s)).join(' ')); // the river across the place
{
  // every two boats of the place itself
  const out = [];
  all.forEach((a, i) => all.slice(0, i).forEach((b) => { let m = [1e9]; for (let t = 0; t < 250; t += 0.5) { const p = a.pose(t).p, q = b.pose(t).p, d = Math.hypot(p[0] - q[0], p[2] - q[2]); if (p[1] > -20 && q[1] > -20 && d < m[0]) m = [+d.toFixed(1), t]; } out.push(`${a.key} - ${b.key}: ${m}`); })); // prettier-ignore
  console.log(out.join('; '));
}

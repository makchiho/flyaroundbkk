// node tools/dev/transit/pace.mjs [n=600] [NAME ...] : milliseconds of JavaScript a frame that js/th/transit takes, by part, on the page that live.cjs
// serves on port 8811 (its size, and phone or not, as it was started). At each place the eye moves on at the pace given there, the clock by 1/60 s; the
// first two seconds are not counted. middle, slowest hundredth, slowest. Only the page's own work: nothing is drawn meanwhile.
import { request } from 'node:http';
export const PLACES = {
  // lon, lat, metres up, metres a second, degrees from north
  siam: [100.5342, 13.7457, 1.7, 1.4, 90],
  nana: [100.5553, 13.7405, 1.7, 1.4, 120],
  river: [100.5133, 13.7187, 1.7, 6, 0],
  hualamphong: [100.5168, 13.7385, 1.7, 1.4, 90],
  suvarnabhumi: [100.7501, 13.69, 1.7, 14, 0],
  above: [100.534, 13.746, 260, 60, 40],
  chiangmai: [99.0168, 18.7836, 1.7, 1.4, 180],
  hatyai: [100.4672, 7.0036, 1.7, 1.4, 180],
  lopburi: [100.6151, 14.7992, 1.7, 14, 10],
  rice: [100.45, 15.6, 1.7, 25, 0],
  phuketsea: [98.4, 7.83, 3, 14, 120],
  lake: [101.072, 14.857, 6, 4, 30],
};
const args = process.argv.slice(2),
  n = /^\d+$/.test(args[0]) ? +args.shift() : 600,
  names = args.length ? args : Object.keys(PLACES);
const run = (js) =>
  new Promise((good, bad) => {
    const q = request({ port: 8811, method: 'POST', path: '/do' }, (r) => {
      let s = '';
      r.setEncoding('utf8');
      r.on('data', (d) => (s += d));
      r.on('end', () => good(s));
    });
    q.on('error', bad);
    q.end(JSON.stringify({ js: [js], n: 1 }));
  });
const js = (
  P,
) => `const P=${JSON.stringify(P)},tr=await import('/js/th/transit/index.js'),[e,m]=frame.geo(P[0],P[1]);T.hour(9);T.free=null;
await T.goto(e,m,0);await T.settle(300);const g=land.at(play.me.x,play.me.z),c=B.E.camera.position,a=P[4]*Math.PI/180;let x=play.me.x,z=play.me.z;
const by={},all=[];let last=0,on=false,k=0,seen=null;
tr.timed((name)=>{const t=performance.now();if(name===''){k=0}else{const q=name==='part'||name==='actor'?name+' '+k++:name;if(on)(by[q]??=[]).push(t-last)}last=performance.now()});
for(let i=-120;i<${n};i++){on=i>=0;x+=Math.sin(a)*P[3]/60;z-=Math.cos(a)*P[3]/60;c.set(x,Math.max(g,land.at(x,z),land.water(x,z)??-99)+P[2],z);T.clock+=1/60;const t=performance.now();B.mods.transit.update(1/60,c);if(on)all.push(performance.now()-t);await new Promise(r=>setTimeout(r,on&&i%4?0:4))}
tr.timed(null);const f=(v)=>{v.sort((p,q)=>p-q);return [v[v.length>>1],v[Math.floor(v.length*.99)],v[v.length-1]].map(q=>+q.toFixed(2))};
return JSON.stringify({all:f(all),by:Object.entries(by).map(([q,v])=>[q,...f(v)]).sort((p,q)=>q[1]-p[1]||q[2]-p[2]),stat:tr.transit.stat})`;
if (process.argv[1]?.endsWith('pace.mjs'))
  for (const name of names) {
    const t = await run(js(PLACES[name]));
    let d;
    try {
      d = JSON.parse(
        JSON.parse(
          t
            .slice(0, t.lastIndexOf('"') + 1)
            .split('\n')
            .find((l) => l.startsWith('"')),
        ),
      );
    } catch {
      console.log(name, t.slice(0, 400));
      continue;
    }
    console.log(name.padEnd(13), d.all.join(' / '), JSON.stringify(d.stat));
    for (const [q, ...v] of d.by) if (v[0] >= 0.03 || v[1] >= 0.3 || v[2] >= 3) console.log('   ', q.padEnd(34), v.join(' / '));
  }

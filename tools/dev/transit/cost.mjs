// node tools/dev/transit/cost.mjs [NAME ...] : triangles and draw calls of a frame at the places of pace.mjs, all of it and what js/th/transit has of it,
// on the page live.cjs serves on port 8811 (its size, and phone or not, as it was started). On foot, looking the way pace.mjs goes; 30 frames, average.
import { request } from 'node:http';
import { PLACES } from './pace.mjs';
const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PLACES);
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
for (const name of names) {
  const P = PLACES[name],
    t =
      await run(`const P=${JSON.stringify(P)},[e,m]=frame.geo(P[0],P[1]);T.hour(9);T.free=null;await T.goto(e,m,P[4]);await T.settle(400);await T.run(2);
const b=await T.bill(30,4000),o={};let K=[0,0];for(const q of b.by){if(!/ transit/.test(q))continue;const [,a,c]=q.match(/: (\\d+)k ([\\d.]+)$/);K[0]+=a/1000;K[1]+=+c}
return JSON.stringify({all:b.average,worst:b.worst,passes:b.passes,ours:K,first:b.by.filter(q=>/ transit/.test(q)).slice(0,6)})`);
  const l = t.split('\n').find((l) => l.startsWith('"'));
  if (!l) {
    console.log(name, t.slice(0, 500));
    continue;
  }
  const d = JSON.parse(JSON.parse(l));
  console.log(
    name.padEnd(13),
    'all',
    d.all.join(' M '),
    '| ours',
    d.ours.map((v) => +v.toFixed(3)).join(' / '),
    '|',
    JSON.stringify(d.passes),
  );
  console.log('     ', d.first.map((q) => q.replace('transit ', '')).join(', '));
}

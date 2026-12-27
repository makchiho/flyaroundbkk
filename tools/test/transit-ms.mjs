// node tools/test/transit-ms.mjs [lon,lat lon,lat] [--kmh 80] [--up 6] [--seconds 40] : what the railways, boats and planes take of a frame while one comes to
// a station (by default Chiang Mai's), with the names of what took longest in the slow ones. Only the page's own work: there is no graphics card here.
import { Session } from 'node:inspector/promises';
import './dummy/files.mjs';
import { open } from './dummy/page.mjs';
const a = process.argv.slice(2),
  opt = (k, d) => (a.includes('--' + k) ? +a[a.indexOf('--' + k) + 1] : d),
  P = a.filter((q) => /^\d+(\.\d+)?,/.test(q)),
  [from, to] = (P.length === 2 ? P : ['99.0128,18.7700', '99.0170,18.7850']).map((q) => q.split(',').map(Number)),
  yaw = Math.atan2((to[0] - from[0]) * Math.cos(from[1] / 57.3), to[1] - from[1]),
  B = await open(`?still&live&n=1&lite&at=${from},${opt('up', 6) * 2},${((yaw * 180) / Math.PI).toFixed(1)},25,0&h=12`),
  { C } = B,
  { life, settled } = await import('../../js/th/transit/index.js'),
  { jobs } = await import('../../js/hooks.js'),
  T = [],
  DT = 1 / 30,
  step = (opt('kmh', 80) / 3.6) * DT,
  s = new Session();
let ms = 0;
const was = life.update;
life.update = (dt, eye) => {
  const t = performance.now();
  was(dt, eye);
  ms += performance.now() - t;
};
// and the jobs it leaves for later
const push = jobs.push.bind(jobs);
jobs.push = (j) => {
  const mine = /transit\/(index|ride|street|aloft|afloat)\.js/.test(new Error().stack.split('\n').slice(3, 4).join()),
    f = j.f;
  if (mine)
    j.f = () => {
      const t = performance.now();
      f();
      ms += performance.now() - t;
    };
  return push(j);
};
s.connect();
await s.post('Profiler.enable');
await s.post('Profiler.setSamplingInterval', { interval: 250 });
await s.post('Profiler.start');
for (let i = 0; i < opt('seconds', 40) * 30; i++) {
  for (const q of [C.t, C.g]) {
    q.x += Math.sin(yaw) * step;
    q.z -= Math.cos(yaw) * step;
  }
  ms = 0;
  const t0 = process.hrtime.bigint() / 1000n;
  window.tick(DT);
  T.push({ i, ms, t0: Number(t0), t1: Number(process.hrtime.bigint() / 1000n) });
  await new Promise((r) => setTimeout(r, 12));
}
const { profile: p } = await s.post('Profiler.stop'),
  node = new Map(p.nodes.map((n) => [n.id, n]));
for (const n of p.nodes) for (const c of n.children || []) node.get(c).up = n;
const L = T.map((q) => q.ms).sort((x, y) => x - y);
console.log(`transit: half ${L[L.length >> 1].toFixed(1)}  95 of 100 ${L[Math.floor(L.length * 0.95)].toFixed(1)}  99 of 100 ${L[Math.floor(L.length * 0.99)].toFixed(1)}  worst ${L.at(-1).toFixed(1)} ms; over 6 ms: ${L.filter((q) => q > 6).length} of ${L.length}${settled() ? '' : '; not everything has arrived'}`); // prettier-ignore
for (const f of [...T].sort((x, y) => y.ms - x.ms).slice(0, opt('list', 12))) {
  const by = new Map();
  let t = p.startTime;
  p.samples.forEach((id, k) => {
    t += p.timeDeltas[k];
    if (t < f.t0 || t > f.t1) return;
    const seen = new Set();
    let ours = false;
    const names = [];
    for (let n = node.get(id); n; n = n.up) {
      const { url, functionName: w, lineNumber } = n.callFrame,
        file = url.split('/js/')[1];
      if (/th\/transit/.test(url)) ours = true;
      if (file && w && !seen.has(w + file)) (seen.add(w + file), names.push(`${w} ${file}:${lineNumber + 1}`));
    }
    if (ours) for (const w of names) by.set(w, (by.get(w) || 0) + p.timeDeltas[k] / 1000);
  });
  console.log(`${(f.i / 30).toFixed(1).padStart(5)} s ${f.ms.toFixed(1).padStart(5)} ms  ` + [...by].filter(([w]) => !/^(tick|frame|update|updateMods|go|call|run\w*) /.test(w)).sort((x, y) => y[1] - x[1]).slice(0, 7).map(([w, v]) => `${w} ${v.toFixed(0)}`).join(', ')); // prettier-ignore
}
process.exit(0);

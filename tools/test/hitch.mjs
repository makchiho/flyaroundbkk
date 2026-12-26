// node --expose-gc tools/test/hitch.mjs [lon,lat lon,lat] [--kmh 900] [--up 300] [--seconds 60] [--h 12] [--phone] : does the picture stand still on the way?
// It travels in real time, 30 frames a second, by default from Bangkok to Ayutthaya, over the edge of a frame. What is measured is the page's own
// work, for there is no graphics card here: what a frame takes, and what comes between two frames (tiles that arrive, jobs). A frame has
// 33 ms with everything in it. (With ?still some landmarks are built in one go that come in steps in play: js/lm/bridges.) The slow ones are listed with the place and what was going on.
import './dummy/files.mjs';
import { open, said } from './dummy/page.mjs';
const a = process.argv.slice(2),
  opt = (k, d) => (a.includes('--' + k) ? +a[a.indexOf('--' + k) + 1] : d),
  [from, to] = [...a.filter((q) => /^-?\d+(\.\d+)?,/.test(q)), '100.5398,13.7440', '100.5700,14.3550'].map((q) =>
    q.split(',').map(Number),
  ),
  kmh = opt('kmh', 900),
  up = opt('up', 300),
  seconds = opt('seconds', 60),
  yaw = (Math.atan2((to[0] - from[0]) * 0.97, to[1] - from[1]) * 180) / Math.PI,
  B = await open(
    `?still&live&n=1&lite&at=${from},${up * 2},${yaw.toFixed(1)},25,0&h=${opt('h', 12)}${a.includes('--phone') ? '&phone' : ''}`,
  ),
  { E, C } = B,
  { O } = await import('../../js/land/frame.js'),
  { performance } = globalThis,
  wait = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 400 && (i < 9 || E.stat.want || !E.idle()); i++) {
  E.stream(E.camera.position, C.t);
  await wait(5);
}
const DT = 1 / 30,
  rad = (yaw * Math.PI) / 180,
  step = (kmh / 3.6) * DT,
  L = [];
// whatever runs between two frames: a turn of the loop that takes long is seen by the next one
let last = performance.now(),
  gap = 0,
  going = true;
(function look() {
  const t = performance.now();
  gap = Math.max(gap, t - last);
  last = t;
  if (going) setImmediate(look);
})();
globalThis.gc?.();
let frame = O.x + ',' + O.z,
  files = E.stat.files,
  bytes = E.stat.bytes;
for (let i = 0; i < seconds * 30; i++) {
  const t0 = performance.now();
  // the place looked at follows its goal, g: moved alone it would glide back
  for (const q of [C.t, C.g]) {
    q.x += Math.sin(rad) * step;
    q.z -= Math.cos(rad) * step;
  }
  window.tick(DT);
  const ms = performance.now() - t0,
    now = O.x + ',' + O.z;
  last = performance.now();
  const between = gap;
  gap = 0;
  L.push({ s: i / 30, ms, between, E: C.t.x + O.x, N: -(C.t.z + O.z), jump: now !== frame, files: E.stat.files - files, kB: (E.stat.bytes - bytes) >> 10 }); // prettier-ignore
  [frame, files, bytes] = [now, E.stat.files, E.stat.bytes];
  await wait(Math.max(0, 33 - ms));
}
going = false;
const at = (k, p) => L.map((q) => q[k]).sort((x, y) => x - y)[Math.floor((L.length - 1) * p)].toFixed(1),
  one = (q) => `${q.s.toFixed(1).padStart(6)} s  E ${(q.E / 1000).toFixed(1)} N ${(q.N / 1000).toFixed(1)} km  frame ${q.ms.toFixed(0).padStart(4)} ms, before it ${q.between.toFixed(0).padStart(4)} ms${q.jump ? '  FRAME CHANGES' : ''}${q.files > 0 ? '  files ' + q.files : ''}${q.kB > 0 ? '  ' + q.kB + ' kB' : ''}`; // prettier-ignore
const way = Math.hypot(L[0].E - L.at(-1).E, L[0].N - L.at(-1).N);
if (way < step * L.length * 0.8) throw new Error(`it went ${way.toFixed(0)} m only`);
console.log(`${(way / 1000).toFixed(1)} km travelled`);
for (const k of ['ms', 'between'])
  console.log(k === 'ms' ? 'a frame      ' : 'between two  ', `half ${at(k, 0.5)}  95 of 100 ${at(k, 0.95)}  99 of 100 ${at(k, 0.99)}  worst ${at(k, 1)} ms`); // prettier-ignore
console.log(
  `${L.filter((q) => q.ms + q.between > 33).length} of ${L.length} frames take longer than 33 ms, ${L.filter((q) => q.ms + q.between > 100).length} longer than 100`,
);
for (const q of L.filter((q) => q.jump)) console.log(one(q));
console.log('the slowest:');
for (const q of [...L].sort((x, y) => y.ms + y.between - x.ms - x.between).slice(0, 15)) console.log(one(q));
if (said.length) console.log(said.slice(0, 5).map((q) => q.join(' ').slice(0, 200)).join('\n')); // prettier-ignore
process.exit(0);

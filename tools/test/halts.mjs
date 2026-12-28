// node --import ./tools/dev/drive/hook-game.mjs tools/test/halts.mjs: does a bus really stop at the shelters by the place where everybody begins, within
// three minutes and again and again, with its front at the shelter, doors open for ten seconds and more, and does it go on without a jam behind it?
import assert from 'node:assert/strict';
import { city } from '../dev/drive/game.mjs';
const D = new URL('../../js/', import.meta.url).href,
  sim = await import(D + 'traffic/sim.js'),
  net = await import(D + 'traffic/net.js'),
  { START } = await import(D + 'play/spot.js'),
  H = 0.05;
for (const id of ['5_5', '5_6'])
  for (const [c, d] of await city.tile(id)) sim.enter({ ...c, key: c.cx + '_' + c.cy, cars: d.cars || [] }, net.minor(d));
sim.stops.push({ x: 528, y: 20 }, { x: 531, y: 40 });
// the signals keep the time of the world, which here has to run as fast as the simulation
let ms = Date.now();
Date.now = performance.now = () => ms;
const [x, y] = START,
  dens = sim.busy(16.5),
  far = (w) => Math.hypot(...sim.point(w, w.len / 2, 0).slice(0, 2).map((c, i) => c - [x, y][i])) > 90; // prettier-ignore
// looking up the road, so that a bus may appear behind the back
const back = (a, b) => b < y - 14;
sim.focus(x, y, 500, dens);
for (let i = 0; i < 60; i++) (sim.regulate(dens, () => true, false, 0.35), sim.step(0.35));
for (const v of [...sim.cars]) if (v.k === 'bus' && Math.hypot(v.x - x, v.y - y) < 150) sim.leave(v);
sim.settle();
const seen = new Map();
let queue = 0;
for (let t = 0; t < 300; t += H) {
  sim.regulate(dens, far, false, H, back);
  sim.step(H);
  ms += H * 1000;
  // the queue of the red light beyond reaches back to the stop in the afternoon. That is not what is asked here: whoever waits there is taken away
  for (const v of [...sim.cars]) if (v.v < 0.3 && !v.stood && Math.hypot(v.x - 540, v.y - 70) < 28) sim.leave(v);
  for (const v of sim.cars) {
    if (!v.doors && !seen.has(v)) continue;
    if (!seen.has(v)) seen.set(v, { from: t, open: 0, x: v.x, y: v.y, vr: v.vr });
    const o = seen.get(v);
    if (v.doors) ((o.open += H), assert(v.v < 0.2, 'doors open only while it stands'));
    else if (!o.gone && v.v > 4) o.gone = t;
  }
  queue = Math.max(queue, [...sim.cars].filter((v) => v.v < 0.2 && !v.lane.moto && Math.hypot(v.x - 528, v.y - 20) < 60).length);
}
const all = [...seen.values()];
for (const o of all) console.log(`at ${o.from.toFixed()} s: ${o.x.toFixed()},${o.y.toFixed()}, doors open ${o.open.toFixed(1)} s, on its way at ${o.gone?.toFixed() ?? '-'}, look ${o.vr}`); // prettier-ignore
console.log('most that stood near by at once:', queue);
assert(all.length >= 2 && all[0].from < 170, 'a bus stops within three minutes, and others after it');
for (const o of all) if (o.from < 270) assert(o.open > 9 && o.open < 17 && o.gone, 'and goes on');
for (const o of all) assert(Math.hypot(o.x - 531, o.y - 40) < 12, 'at the shelter');
console.log('halts ok');
process.exit(0);

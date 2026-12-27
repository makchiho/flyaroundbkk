// node --import ./tools/dev/drive/hook-game.mjs tools/test/nudge.mjs: somebody keeps the gas down against the tail of the car in front.
// The light touches at every step must not hold it there: with a free road before it, it drives off. A hard hit still stops it for a moment.
import assert from 'node:assert/strict';
import { city } from '../dev/drive/game.mjs';
const D = new URL('../../js/', import.meta.url).href,
  sim = await import(D + 'traffic/sim.js'),
  net = await import(D + 'traffic/net.js'),
  { geo } = await import(D + 'land/frame.js'),
  H = 1 / 30;
for (const id of ['4_5', '5_5', '4_6', '5_6'])
  for (const [c, d] of await city.tile(id)) sim.enter({ ...c, key: c.cx + '_' + c.cy, cars: d.cars || [] }, net.minor(d));
sim.focus(...geo(100.5353, 13.7383), 430, sim.busy(17));
for (let i = 0; i < 60; i++) sim.step(0.35);
// one car to each long street
const streets = new Map(
    [...sim.cars].filter((v) => !v.lane.moto && v.lane.way.len > 90 && v.an !== undefined).map((v) => [v.lane.way, v]),
  ),
  tries = [...streets.values()].slice(0, 12);
assert.ok(tries.length > 3, 'streets with cars');
/** metres a car makes in 4 s from a stand on a free road, touched like that at every step */
/** metres a car makes in 4 s from a stand on a free road, touched like that at every step */
const run = (v, touch) => {
  const { lane } = v;
  for (const q of lane.way.lanes) for (const u of [...q.q]) if (u !== v) sim.leave(u);
  v.p = 12;
  v.v = 0;
  v.daze = v.wait = 0;
  v.run = 0;
  for (let t = 0; t < 4; t += H) {
    touch(v);
    sim.step(H);
  }
  return sim.cars.has(v) ? v.run : -1; // the traffic may have sent it away between two runs
};
const push = (m, hard) => (v) => sim.knock(v, Math.cos(v.an) * m, Math.sin(v.an) * m, hard);
const mid = (all) => {
  const list = all.filter((m) => m >= 0).sort((a, b) => a - b);
  assert.ok(list.length > 2, 'enough of them are left');
  return list[list.length >> 1];
};
const free = mid(tries.map((v) => run(v, () => {}))),
  nudged = mid(tries.map((v) => run(v, push(0.002, 0.3)))),
  struck = mid(tries.map((v) => run(v, push(0.002, 3))));
console.log(
  `4 s from a stand: ${free.toFixed(1)} m, nudged from behind ${nudged.toFixed(1)} m, struck hard ${struck.toFixed(1)} m`,
);
assert.ok(free > 6, 'the road is free');
assert.ok(nudged > free * 0.8, 'whoever is nudged drives off');
assert.ok(struck < free * 0.3, 'whoever is struck hard stops');
console.log('nudge ok');

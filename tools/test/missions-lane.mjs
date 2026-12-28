// The narrow raised path of Bang Kachao, with the bicycle of the game itself: somebody who steers late and too hard, as one does at first, is led
// along its rim (js/play/rim.js) instead of falling over it at every bend. And whoever did go over the edge is set up again, even if they ride on right
// beside the way, down on the ground.
//   node tools/test/missions-lane.mjs
import assert from 'node:assert/strict';
import { DO, onto, round } from '../../js/play/missions/engine.js';
import WAYS from '../../js/play/missions/ways.js';
import { SPECS } from '../../js/play/vehicles-specs.js';
import { Rig } from '../../js/play/wheels.js';
import { rim } from '../../js/play/rim.js';
const EDGE = 0.78, // half the width
  HIGH = 1.2,
  way = (name) => {
    const w = WAYS[name];
    return Array.from({ length: w.length / 2 }, (_, i) => [w[2 * i], w[2 * i + 1]]);
  },
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** rides along w with W, A and D; how often over the edge. late: seconds until the eyes reach the hands */
function ride(w, { held, late = 0.25, dt = 1 / 60 }) {
  const path = round(w), // as it is built
    at = (x, z) => onto(path, { E: x, N: -z }),
    flat = { nx: 0, ny: 1, nz: 0, kind: 'concrete' },
    world = { ground: (x, z) => ({ y: at(x, z).d < EDGE ? HIGH : 0, ...flat }), others: () => [], wet: 0 },
    rig = new Rig(SPECS.bicycle),
    set = (q) => rig.place(q.E, HIGH + 0.02, -q.N, Math.PI / 2 - q.yaw),
    seen = [];
  let falls = 0,
    quick = 0,
    t = 0;
  set(onto(w, { E: w[3][0], N: w[3][1] }));
  for (; t < 240; t += dt) {
    const p = rig.body.p,
      q = at(p[0], p[2]),
      { i } = onto(w, { E: p[0], N: -p[2] });
    if (i >= w.length - 4) break;
    if (q.d > EDGE + 0.4) {
      falls++;
      set(q);
      seen.length = 0;
    }
    const m = w[Math.min(w.length - 1, i + 2)],
      yaw = Math.PI / 2 - rig.body.heading;
    seen.push(wrap(Math.atan2(m[0] - p[0], m[1] + p[2]) - yaw));
    const a = seen[Math.max(0, seen.length - 1 - Math.round(late / dt))];
    rig.step(
      dt,
      {
        steer: a > 0.07 ? 1 : a < -0.07 ? -1 : 0,
        gas: Math.abs(a) < 0.5 || rig.speed < 2 ? 1 : 0,
        back: 0,
        brake: false,
        kind: 'keys',
      },
      world,
    );
    if (held) rim(rig.body, { x: q.E, z: -q.N, a: Math.PI / 2 - q.yaw }, 0.4, dt);
    quick = Math.max(quick, rig.speed);
  }
  return { falls, t, quick };
}
for (const name of ['kachao-gate>kachao-mid', 'kachao-mid>kachao-end'])
  for (const w of [way(name), way(name).reverse()]) {
    const [alone, held, slow] = [ride(w, { held: false }), ride(w, { held: true }), ride(w, { held: true, dt: 1 / 25 })];
    console.log(
      name,
      ...[alone, held, slow].map((r) => `${r.falls} falls in ${r.t.toFixed(0)} s, up to ${(r.quick * 3.6).toFixed(0)} km/h`),
    );
    for (const r of [held, slow]) assert.ok(r.falls <= 1, name + ': over the edge ' + r.falls + ' times');
    assert.ok(held.t < 120, name + ': it takes too long');
  }
{
  const w = way('kachao-gate>kachao-mid'),
    s = { to: 'mid', lane: 'gate', by: 'bicycle', r: 5 },
    m = {},
    me = { E: 0, N: 0, y: 1.2, yaw: 0, v: 4, ride: { name: 'bicycle' } },
    W = {
      me,
      at: (n) => ({ ...(n === 'mid' ? { E: w.at(-1)[0], N: w.at(-1)[1] } : { E: w[0][0], N: w[0][1] }), kind: 'road' }),
      path: (a, b, f) => f(w),
    },
    run = { W, ui: { meters: [] }, groups: [], back: {}, m, aboard: () => true, mark() {}, there: () => false },
    ride = (i, y, side) => {
      const a = Math.atan2(w[i + 1][0] - w[i][0], w[i + 1][1] - w[i][1]);
      Object.assign(me, { E: w[i][0] + Math.cos(a) * side, N: w[i][1] - Math.sin(a) * side, y, yaw: a });
      return DO.go.step(run, s, m, 0.2);
    };
  let r;
  for (let i = 5; i < 9; i++) assert.ok(!(r = ride(i, 1.2, 0))?.fail);
  for (let i = 9; i < 15 && !r?.fail; i++) r = ride(i, 0, i % 2 ? 1 : 0.3); // on the ground, half under it
  assert.equal(r?.fail, 'edge', 'one rides on down beside the way and nobody helps one up');
  assert.ok(run.back.exact);
  // just before its end, still up on posts: no less
  W.floor = () => 1.15;
  Object.assign(m, { over: 0, good: null, high: undefined });
  for (let i = 5; i < 9; i++) assert.ok(!(r = ride(i, 1.15, 0))?.fail);
  for (let k = 0; k < 6 && !r?.fail; k++) r = ride(w.length - 2, 0, 2.5);
  assert.equal(r?.fail, 'edge', 'one circles under the end of the way and nobody helps one up');
  // and where it has come down to the ground nobody is fetched back
  W.floor = () => 0;
  Object.assign(m, { over: 0 });
  for (let k = 0; k < 6; k++) assert.ok(!ride(w.length - 2, 0, 0.3)?.fail);
}
console.log('missions-lane: all well');

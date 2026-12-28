// node tools/test/rounds.mjs : do the rounds of the crowd keep out of stalls, and does it not matter when one came?
import assert from 'node:assert/strict';
import * as solid from '../../js/play/solid.js';
import { hooks } from '../../js/hooks.js';
import { land } from '../../js/land/index.js';
import { fit, lay, openSpots, outOf, skirt, tidy, traffic } from '../../js/mod/rounds.js';
const len = (q) => Math.hypot(q.b[0] - q.a[0], q.b[2] - q.a[2]),
  put = (...boxes) => (solid.add('test', { boxes: boxes.flat() }), solid.load(0, 0, 60)),
  open = (a, b) => {
    for (let t = 0; t <= 1; t += 0.01) if (solid.push(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t, 0.28, 0.4, 1.2, [0, 0, 0], false)[2]) return false;
    return true;
  }; // prettier-ignore
put([50, 50, 0, 1, 1, 0, 2]);
assert.equal(fit([0, 0, 0], [20, 0, 0]), null, 'a free way stays');
put([10, 0, 0, 1, 0.3, 0, 1.6]); // a stall at the edge of the way: a step aside is enough
let q = fit([0, 0, 0], [20, 0, 0]);
assert(len(q) > 19 && Math.abs(q.a[2]) > 0.4 && open(q.a, q.b), 'a step aside');
put([14, 0, 0, 1, 4, 0, 1.6]); // right across it
q = fit([0, 0, 0], [20, 0, 0]);
assert(len(q) > 11 && open(q.a, q.b), 'a shorter way');
put([10, 0, 0, 30, 30, 0, 1.6]);
assert.equal(fit([0, 0, 0], [20, 0, 0]).run, 0, 'no room at all');
// a street of 8 m along the way, its middle 3 m to the side: cars drive there, so the walker keeps to its edge
put([50, 50, 0, 1, 1, 0, 2]);
const road = { X: [-50, 50], Y: [3, 3], D: [0, 100], w: 8, c: 3 };
traffic({ edges: new Map([['a', [road]]]), on: (e, x, y) => ({ s: x + 50, o: y - 3 }) });
q = fit([0, 0, 0], [20, 0, 0]);
assert(q.run > 19 && Math.abs(-q.a[2] - 3) >= 4.6 - 1e-6, 'off the lane of the cars');
traffic({ edges: new Map(), on: null });
// two players who came at different times: the same person at the same place
put([14, 0, 0, 1, 4, 0, 1.6]);
const place = (epoch, clock) => {
  const T = 40 + 2 * Math.PI * 0.28,
    a = new Float32Array(24),
    v = 1.2,
    at = 0.3 + (epoch * v) / T,
    was = [0, 0, 0, at - Math.floor(at), 20, 0, 0, v, 0.4, 0, 0, 0];
  lay(a, 0, was, epoch, true);
  const L = Math.hypot(a[4] - a[0], a[6] - a[2]),
    T1 = 2 * L + 2 * Math.PI * 0.28;
  return ((clock - epoch) * v + a[3] * T1) % T1;
};
const [m, n] = [place(1786100000, 1786101234.5), place(1786099000, 1786101234.5)];
assert(Math.abs(m - n) < 0.02, `the same place for both: ${m} ${n}`);
// a spot that is to be left alone from 5:30 to 8:00, and rounds that lead through it: aside then, back again afterwards
{
  put([50, 50, 0, 1, 1, 0, 2]);
  hooks.bare = () => true; // nothing else is to come here
  land.ready = () => true;
  solid.load(0, 0, 200);
  const row = [0, 0, 0, 0.3, 20, 0, 0, 1.2, 0.4, 0, 0, 0],
    a = new Float32Array(48);
  a.set(row, 0);
  a.set(row, 24);
  a.key = '@test';
  a.roles = ['walker', 'monk'];
  const store = new Map([['@test', { a, room: a, x0: 0, x1: 20, z0: 0, z1: 0 }]]),
    away = { x: 10, y: 0, z: 60 }, // far enough for them to change rounds
    look = (h) => { for (let k = 0; k < 4; k++) tidy(store, away, 1, 0, () => [10, 0, 0], h, 50); },
    near = (i) => Math.min(...Array.from({ length: 101 }, (_, k) => Math.hypot(a[i] + ((a[i + 4] - a[i]) * k) / 100 - 10, a[i + 2] + ((a[i + 6] - a[i + 2]) * k) / 100))); // prettier-ignore
  look(12);
  skirt('alms', [{ x: 10, z: 0, r: 2, hours: [5.5, 8] }]);
  look(12);
  assert(near(0) < 0.1, 'at noon straight through');
  look(6);
  assert(near(0) > 2.2 && near(24) < 0.1, `at six the walker keeps away, the monk does not: ${near(0)} ${near(24)}`);
  assert(outOf(10.5, 0) && !outOf(13, 0));
  look(9);
  assert(near(0) < 0.1, 'and at nine through again');
  skirt('alms', [{ x: 10, z: 0, r: 2 }]);
  look(9);
  assert(near(0) > 2.2, 'without hours at any time');
  skirt('alms', []);
  look(9);
  assert(near(0) < 0.1 && !outOf(10.5, 0), 'gone');
  openSpots(9);
}
console.log('rounds ok');

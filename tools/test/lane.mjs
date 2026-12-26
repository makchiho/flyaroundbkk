// node tools/test/lane.mjs: people step off a line for whatever comes along it (js/traffic/lane.js).
import assert from 'node:assert/strict';
import { giveWay, lane } from '../../js/traffic/lane.js';
const person = (mode, a, b, seed = 0.4) => {
  const r = new Float32Array(24);
  r.set([a[0], 0, a[1], 0, b[0], 0, b[1], 1.2, seed, 0, mode, 0]);
  return r;
};
Object.assign(lane, { a: [10, 0], b: [40, 0], wide: 2, k: 1 });
const step = (r, x, z) => {
  const P = [x, 0, z],
    look = giveWay(r, 0, P);
  return [P, look];
};
{
  // who stands in the way goes to the edge, and looks at the line
  for (const z of [-1.9, -0.5, 0.01, 1.2]) {
    const [P, look] = step(person(2, [20, z], [0, 0]), 20, z);
    assert.ok(Math.abs(P[2]) >= 2 && Math.abs(P[2]) < 2.3 && Math.sign(P[2]) === Math.sign(z), `${z} -> ${P[2]}`);
    assert.ok(Math.abs(P[0] - 20) < 1e-6);
    assert.ok(look[1] * P[2] < 0, 'faces the line');
  }
}
{
  // nobody outside is touched, nor anybody far beyond the ends, nor who is led by others
  for (const [x, z, m] of [
    [20, 2.4, 2],
    [20, -9, 2],
    [3, 0.5, 2],
    [47, 0.5, 2],
    [20, 0.5, 4],
  ]) {
    // prettier-ignore
    const [P] = step(person(m, [x, z], [0, 0]), x, z);
    assert.deepEqual(P, [x, 0, z]);
  }
}
{
  // a walker along the line stays on one side all the way, there and back
  const r = person(0, [0, 0.1], [60, 0.1]),
    sides = new Set();
  for (let x = 10; x < 40; x++) for (const z of [-0.18, 0.38]) sides.add(Math.sign(step(r, x, z)[0][2]));
  assert.equal(sides.size, 1);
}
{
  // who crosses is stopped at the near edge
  const r = person(0, [20, -12], [20, 12]);
  assert.ok(step(r, 20, -1)[0][2] <= -2 && step(r, 20, 1)[0][2] >= 2);
}
{
  // it comes on smoothly along the line and with k
  let was = 0;
  for (let x = 3.9; x < 12; x += 0.1) {
    const z = step(person(2, [x, 0.1], [0, 0]), x, 0.1)[0][2];
    assert.ok(z - was < 0.12, `${x}`);
    was = z;
  }
  lane.k = 0;
  assert.deepEqual(step(person(2, [20, 0], [0, 0]), 20, 0.5)[0], [20, 0, 0.5]);
}
console.log('5 groups of checks passed');

// node tools/test/land.mjs : the windows give the same heights as the function they are filled from, on the page as in the shader's arithmetic
import assert from 'node:assert/strict';
import * as H from '../../js/land/height.js';
import { land, levels, C, N } from '../../js/land/index.js';
import { select } from '../../js/land/quadtree.js';
import { field } from '../../js/land/fields.js';
import { O, toScene } from '../../js/land/frame.js';
const E = -52000,
  N_ = -42000;
await H.need(E - 1500, N_ - 1500, E + 1500, N_ + 1500);
O.x = -80000;
O.z = 80000;
C.E = E;
C.N = N_;
for (const w of levels.slice(0, 2)) {
  w.look(E, N_);
  for (let q, n = 0; (q = w.next()) && n < 99; n++) {
    const [i0, j0, a, b] = q.r;
    assert(w.got(q));
    for (let j = j0; j < j0 + b; j++)
      for (let i = i0; i < i0 + a; i++) {
        const p = ((j & 511) * N + (i & 511)) * 2;
        w.a[p] = H.sample(H.WEST + i * w.step, H.SOUTH + j * w.step, w.step);
        w.a[p + 1] = H.S.near ?? -500;
      }
  }
  assert(w.i1 - w.i0 === 512 && w.j1 - w.j0 === 512, 'full');
  w.reach = w.inside() - 2 * w.step;
  assert(w.reach > w.step * 235);
}
let worst = 0,
  sum = 0;
for (let k = 0; k < 4000; k++) {
  const e = E + (Math.random() - 0.5) * 400,
    n = N_ + (Math.random() - 0.5) * 400,
    d = Math.abs(land.at(...toScene(e, n)) - H.at(e, n));
  worst = Math.max(worst, d);
  sum += d;
}
console.log('page against function, metres: mean', (sum / 4000).toFixed(3), 'worst', worst.toFixed(2));
assert(sum / 4000 < 0.05);
// the squares cover everything once and neighbours differ by one step at most
const S = [],
  [ex, ez] = toScene(E, N_);
// ground that has not arrived yet must not pass for a mountain in the shadow maps: far out here only the empty wide windows know of it
{
  let asked = 0;
  select(
    { x: ex, z: ez },
    1.7,
    2.4,
    () => 2,
    () => assert.fail('unknown ground throws a shadow'),
    { far: 20000, least: 6, want: (rise, s) => (asked++, assert(rise < 2000, 'unknown ground is a mountain of ' + rise), false) },
  );
  assert(asked > 0);
}
select(
  { x: ex, z: ez },
  1.7,
  3.2,
  () => 2,
  (x, z, s, n) => S.push([x, z, s, n]),
  { far: 20000 },
);
let area = 0;
for (const [, , s] of S) area += s * s;
for (const [x, z, s, n] of S)
  for (const [a, b, t, m] of S)
    if (Math.abs(n - m) > 1) assert(x > a + t || a > x + s || z - s > b || b - t > z, 'neighbours two steps apart');
console.log(S.length, 'squares over', (area / 1e6).toFixed(0), 'km2');
// a field is the same whoever asks, and its middle lies in it
let good = 0;
for (let k = 0; k < 2000; k++) {
  const f = { ...field(Math.random() * 9e4, Math.random() * 9e4) },
    g = field(f.e, f.n);
  good += g.id === f.id;
}
assert(good > 1800, good + ' of 2000 middles');
console.log('land ok');

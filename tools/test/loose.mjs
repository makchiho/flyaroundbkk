// node tools/test/loose.mjs : what a car knocks over beside the road (js/th/roadside/tumble.js, weights.js): it flies the way it is hit, comes down on the
// ground and not through it, lies still in the end, as it can lie; it is held by walls; and thirty at once cost next to nothing
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Tumble, corners, packed } from '../../js/th/roadside/tumble.js';
import { WEIGHTS, COLOURS } from '../../js/th/roadside/weights.js';
import { KINDS } from '../../js/th/roadside/catalog.js';
import { MODELS } from '../../js/th/roadside/models/index.js';
import { levels } from '../../js/th/roadside/form.js';
const flat = () => ({ y: 0, nx: 0, ny: 1, nz: 0, water: null }),
  NAMES = KINDS.map((k) => k.name),
  size = new Map();
const of = (name) => {
  if (!size.has(name)) size.set(name, levels(MODELS[name], { ground: true }));
  return size.get(name);
};
for (const [name, [kg, stuff, more]] of Object.entries(WEIGHTS)) {
  assert(NAMES.includes(name), 'no such thing: ' + name);
  assert(kg > 0 && kg <= 160, name);
  assert(['plastic', 'metal', 'wood', 'glass', 'cloth', 'leaves', 'clay', 'water'].includes(stuff), name);
  for (const [what, n, , , , tone] of [...(more.into || []), ...(more.spill || [])]) {
    assert(WEIGHTS[what] && MODELS[what] && !WEIGHTS[what][2].into, `${name} comes apart into ${what}`);
    assert(n > 0 && (tone === null || tone === 'own' || COLOURS[tone]), name);
  }
}
// what holds a street together does not fly
for (const k of ['pole', 'lamp', 'spirit', 'treeShrine', 'gate', 'signal', 'shelter', 'alms', 'jersey', 'wallBlock', 'hall'])
  assert(!WEIGHTS[k], k + ' holds');
// what Bangkok's hand-made furniture comes apart into (sets.js needs a page to run in: its text will do)
{
  const text = await readFile(new URL('../../js/th/roadside/sets.js', import.meta.url), 'utf8'),
    into = [...text.matchAll(/\bp\(\s*'(\w+)'|'(\w+)' : i|: '(scooter)'|(?:shaded)\('(\w+)'/g)].map((m) =>
      m.slice(1).find(Boolean),
    );
  assert(into.length > 30, 'the sets are written otherwise now');
  for (const k of into) assert(WEIGHTS[k] && MODELS[k], 'a set comes apart into ' + k);
}
// a stand that has shut is drawn as another kind, without a shape of its own: loose.js asks stalls.js for the open one, which must have one
{
  const { shapes } = await import('../../js/th/roadside/solids.js'),
    { STANDS, shut } = await import('../../js/th/roadside/stands.js'),
    row = Float32Array.from({ length: 16 }, (_, i) => (i > 3 && i < 7 ? 1 : 0));
  for (const k in STANDS)
    if (shut(k) && shut(k) !== k && WEIGHTS[shut(k)]) {
      const s = shapes(NAMES, [NAMES.indexOf(k)], row, 16);
      assert(s.posts.length + s.boxes.length, 'one drives through ' + k);
      assert(WEIGHTS[k], k + ' holds by day and flies by night');
    }
  assert(
    (await readFile(new URL('../../js/th/roadside/loose.js', import.meta.url), 'utf8')).includes('stalls.kindOf(n.key, n.i)'),
  );
}
export function make(name, at = [0, 0, 0], yaw = 0) {
  const [kg, , more] = WEIGHTS[name],
    { lo, hi } = of(name),
    c = [
      more.points ? 0 : (lo[0] + hi[0]) / 2,
      lo[1] + (hi[1] - lo[1]) * (more.heart ?? 0.45),
      more.points ? 0 : (lo[2] + hi[2]) / 2,
    ],
    points = more.points ? more.points.map((p, i) => (i % 3 === 1 ? p - c[1] : p)) : corners(lo, hi, c, 0.88);
  return new Tumble({ m: kg, x: at[0] + c[0], y: at[1] + c[1], z: at[2] + c[2], yaw, points, half: [0, 1, 2].map((i) => ((hi[i] - lo[i]) / 2) * 0.8), ball: more.ball || 0, bounce: more.bounce ?? 0.25, air: more.air ?? 0.12 }); // prettier-ignore
}
let far = {};
for (const name of Object.keys(WEIGHTS)) {
  if (WEIGHTS[name][2].into) continue;
  for (const dt of [1 / 60, 1 / 24]) {
    const t = make(name);
    t.kick(t.p[0] - 0.1, Math.max(0.1, Math.min(0.5, t.p[1])), t.p[2], 0.97, 0.25, 0, 12, 0.2);
    assert(t.v[0] > 3 && Math.abs(t.v[2]) < 1, `${name} flies the way it is hit: ${t.v}`);
    let s = 0;
    for (; t.awake && s < 12; s += dt) {
      t.step(dt, flat, null);
      assert(t.p.every(Number.isFinite), name);
      assert(t.p[1] + t.low > -0.35, `${name} sinks to ${t.p[1] + t.low}`);
      assert(t.p[1] < 7, `${name} flies as high as ${t.p[1]}`);
    }
    assert(s < 10, name + ' never lies still');
    assert(Math.abs(t.p[1] + t.low) < 0.05, `${name} ends ${(t.p[1] + t.low).toFixed(2)} m above the ground`);
    assert(t.p[0] > 1 && t.p[0] < 45, `${name} flew ${t.p[0]} m`);
    far[name] = [t.p[0].toFixed(1), s.toFixed(1)];
    const q = packed(t.q, []);
    assert(Math.hypot(...q) < 1.0001);
  }
}
// what is tall and thin does not stay on its foot
for (const name of ['signRound', 'umbrella', 'flag', 'signStop', 'scooter']) {
  const t = make(name);
  t.kick(-0.1, 0.5, 0, 0, 0.16, 0.98, 10, 0.1);
  for (let s = 0; t.awake && s < 12; s += 1 / 60) t.step(1 / 60, flat, null);
  assert(Math.abs(t.R[4]) < 0.75, `${name} lies down: ${t.R[4]}`);
}
// on a slope it lies on the slope, and a wall holds it
{
  const n = 1 / Math.hypot(1, 0.2),
    slope = (x) => ({ y: 0.2 * x, nx: -0.2 * n, ny: n, nz: 0, water: null }),
    t = make('bin');
  t.kick(-0.1, 0.4, 0, 0.97, 0.25, 0, 8);
  for (let s = 0; t.awake && s < 12; s += 1 / 60) t.step(1 / 60, slope, null);
  assert(t.p[1] > 0.2 * t.p[0] - 0.05, 'not in the hill');
  const w = make('bin'),
    wall = (x, z, r, y, h, out) => ((out[0] = x > 3 - r ? 3 - r - x : 0), (out[1] = 0), out);
  w.kick(-0.1, 0.4, 0, 0.97, 0.25, 0, 25);
  for (let s = 0; w.awake && s < 12; s += 1 / 60) (w.step(1 / 60, flat, wall), assert(w.p[0] < 3.1, 'through the wall'));
}
// thirty at once
{
  const L = Array.from({ length: 30 }, (_, i) =>
    make(['bin', 'cone', 'signRound', 'scooter', 'bitCrate', 'umbrella'][i % 6], [i * 2, 0, 0]),
  );
  const T = [];
  for (let k = 0; k < 40; k++) {
    for (const t of L) (t.wake(), t.kick(t.p[0] - 0.1, t.p[1], t.p[2], 0.9, 0.4, 0, 9));
    for (let f = 0; f < 10; f++) {
      const a = performance.now();
      for (const t of L) t.step(1 / 60, flat, null);
      T.push(performance.now() - a);
    }
  }
  T.sort((a, b) => a - b);
  const mid = T[T.length >> 1];
  assert(mid < 0.6, `30 of them take ${mid.toFixed(2)} ms`);
  console.log(`30 at once: ${mid.toFixed(3)} ms a picture, the slowest hundredth ${T[Math.floor(T.length * 0.99)].toFixed(3)}`);
}
console.log(
  'ok',
  Object.keys(far).length,
  'kinds; cone, sign, scooter, crate [m, s]:',
  far.cone,
  far.signRound,
  far.scooter,
  far.bitCrate,
);
if (process.env.ALL) console.log(far);

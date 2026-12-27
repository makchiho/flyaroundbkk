// node tools/test/gardens.mjs : in the old gardens of Bangkok (CITY.gardens) coconuts, bananas and a few tall crowns stand among the rest, light falls
// through gaps, and undergrowth is told to grow under the trees, never in a house or on a street; elsewhere nothing changes.
import './dummy/files.mjs';
import assert from 'node:assert/strict';
const { wood, slotOf, kindOf, heightOf } = await import('../../js/species.js'),
  { hooks } = await import('../../js/hooks.js'),
  S = 1250,
  spots = () => {
    const l = [];
    let s = 5;
    const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 9000; i++) l.push([r() * S, r() * S, 3 + 11 * r()]);
    return l;
  },
  // a house on 40 x 40 m and a street along x = 800
  near = (x, y) => [Math.max(0, Math.abs(x - 300) - 20, Math.abs(y - 300) - 20), Math.max(0, Math.abs(x - 800) - 4)],
  share = (w, k) => {
    let n = 0;
    for (let i = 2; i < w.t.length; i += 4) n += kindOf(w.t[i]) === slotOf[k];
    return n / (w.t.length / 4);
  };
const t0 = performance.now(),
  a = wood(spots(), near, 4000, -6600, S),
  t1 = performance.now(),
  b = wood(spots(), near, 0, 0, S),
  t2 = performance.now();
console.log(`garden ${a.t.length / 4} trees in ${(t1 - t0).toFixed()} ms, town ${b.t.length / 4} in ${(t2 - t1).toFixed()} ms`);
assert(!b.grow, 'undergrowth in the town');
assert(share(a, 'coconut') > 0.1 && share(a, 'banana') > 0.05, 'no coconuts or bananas: ' + share(a, 'coconut'));
let tall = 0;
for (let i = 2; i < a.t.length; i += 4) tall += heightOf(a.t[i]) > 18;
assert(tall > 20 && tall < a.t.length / 4 / 5, 'tall crowns: ' + tall);
const { grow } = a,
  at = (x, y) => grow.a[Math.floor(y / grow.step) * grow.n + Math.floor(x / grow.step)] === 2;
assert(!at(300, 300) && !at(801, 500), 'it grows in the house or on the street');
const all = grow.a.reduce((n, v) => n + (v === 2), 0) / grow.a.length;
assert(all > 0.4, 'hardly any undergrowth: ' + all);
// ---- on the page ----
const F = await import('../../js/land/floors.js'),
  { O } = await import('../../js/land/frame.js'),
  c = {};
for (const f of hooks.cell) if (/D\.grow/.test(f)) f(c, a);
assert(F.lush(4100, -6500, 5) && !F.lush(0, 0, 5), 'where the garden is');
const eye = { x: 4500 - O.x, y: 2, z: 6100 - O.z },
  u = F.uniforms;
F.step(eye);
const t3 = performance.now();
F.step({ ...eye, x: eye.x + 100 });
const ms = performance.now() - t3,
  d = u.tFloor.value.image.data;
console.log(`the map round the eye anew: ${ms.toFixed(1)} ms`);
assert(u.uFloor.value.z > 0 && d.some((v) => v === 128), 'the plants are not told');
for (const f of hooks.drop) if (/gardens/.test(f)) f(c);
assert(!F.lush(4100, -6500, 5), 'and it goes with its cell');
console.log('gardens ok');
process.exit(0);

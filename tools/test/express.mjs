// node --import ./tools/dev/drive/hook-game.mjs tools/test/express.mjs [see] : do the boards, gates, posts and walls of the expressways find their place?
import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { city } from '../dev/drive/game.mjs';
import { SPECS } from '../../js/play/vehicles-specs.js';
import { Rig } from '../../js/play/wheels.js';
import { SIGNS, GATES, STONES } from '../../js/next/express.js';
const X = await import(new URL('../../js/traffic/express.js', import.meta.url).href),
  count = {},
  missed = [];
let slow = 0;
const cells = new Map();
for (const f of await readdir(new URL('../../data/', import.meta.url))) {
  const id = /^t(\d+_\d+)\.png$/.exec(f)?.[1];
  if (!id) continue;
  for (const [c, D] of await city.tile(id)) if (D.cars) cells.set(c.cx + '_' + c.cy, { D: { cars: D.cars, a: D.a, b: D.b, poly: D.poly }, X: (c.cx + 0.5) * 1250 - 25500, Y: (c.cy + 0.5) * 1250 - 30000 }); // prettier-ignore
}
const places = new Set();
for (const [k, me] of cells) {
  const [x, y] = k.split('_').map(Number),
    about = [0, 1, -1].flatMap((i) => [0, 1, -1].flatMap((j) => cells.get(x + i + '_' + (y + j)) || [])),
    t = performance.now(),
    o = X.lay(k, me, about);
  slow = Math.max(slow, performance.now() - t);
  o.kinds.forEach((n, i) => {
    count[n] = (count[n] || 0) + 1;
    const at = [n, Math.round(o.rows[i * 16] * 2), Math.round(o.rows[i * 16 + 1]), Math.round(o.rows[i * 16 + 2] * 2)].join();
    if (n !== 'soundWall') assert(!places.has(at), 'twice in one place: ' + at);
    places.add(at);
  });
  missed.push(...o.missed);
  assert(o.rows.every(Number.isFinite) && o.rows.length === o.kinds.length * 16);
  for (const g of o.gates) assert(g.arms.length === (g.w > 2.8 ? 2 : 1));
}
// the houses are read rightly: none lies on the middle of a street, each has a house at its own
let [streets, wrong, homes, right] = [0, 0, 0, 0];
for (const me of [...cells.values()].filter((c, i) => i % 40 === 0)) {
  for (const L of me.D.cars) if (L.c < 5 && !L.h && L.x.length > 2 && Math.abs(L.x[1]) < 600 && Math.abs(L.y[1]) < 600) (streets++, (wrong += X.built([me], me.X, me.Y, L.x[1], L.y[1], 0))); // prettier-ignore
  for (let i = 0; i < (me.D.a?.length || 0); i += 400) (homes++, (right += X.built([me], me.X, me.Y, (me.D.a[i] / 65535 - 0.5) * 1250, (me.D.a[i + 1] / 65535 - 0.5) * 1250, 0))); // prettier-ignore
}
console.log(wrong, 'of', streets, 'streets in a house,', right, 'of', homes, 'houses found');
assert(wrong < streets * 0.01 && right === homes);
// a joint is felt, and no more than that
{
  const S = Array.isArray(SPECS) ? SPECS.find((s) => s.id === 'sedan') : SPECS.sedan,
    world = {
      ground: () => ({ y: 0, nx: 0, ny: 1, nz: 0, kind: 'concrete' }),
      walls: () => [],
      water: () => null,
      push: () => null,
    },
    r = new Rig(S, world);
  let most = 0;
  r.place(0, 0.05, 0, 0);
  for (let k = 0, was = 0; k < 760; k++) {
    if (k === 700) for (const w of r.wheels) if (w.x > 0) w.jolt = 0.028;
    r.step(1 / 60, { steer: 0, gas: 0.6, back: 0, brake: false }, world);
    if (k >= 700) most = Math.max(most, Math.abs(r.body.v[1] - was) * 60);
    was = r.body.v[1];
  }
  console.log('a joint shakes the car by', most.toFixed(1), 'm/s2');
  assert(most > 0.6 && most < 4);
}
const why = {};
for (const m of missed) why[m[0] + ' ' + m[3].replace(/ \d.*/, '')] = (why[m[0] + ' ' + m[3].replace(/ \d.*/, '')] || 0) + 1;
console.log(count, why, 'slowest cell', slow.toFixed(0), 'ms');
if (process.argv.includes('see')) console.log(missed.map((m) => m.join(' ')).join('\n'));
assert(count.overhead > SIGNS.length * 0.8, 'most boards stand');
assert(count.tollRoof > GATES.length * 0.5, 'and most gates');
assert(count.kmPlate > STONES.length * 0.5);
assert(slow < 200);
console.log('express ok');

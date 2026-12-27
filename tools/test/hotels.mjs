// node tools/test/hotels.mjs : no two guest houses and no two beach bars within 300 m of each other have the same name, in the tiles of some beaches
import assert from 'node:assert/strict';
import { country } from './city.mjs';
import { Survey } from '../../js/th/houses/build.js';
import { BARS, NAMES, NEXT, dozenOf } from '../../js/th/houses/names.js';
assert(
  new Set(NAMES.map((n) => n[0])).size === NAMES.length &&
    new Set(NAMES.map((n) => n[1])).size === NAMES.length &&
    NAMES.length === 48,
);
for (const k of [0, 1]) assert(new Set(BARS.map((n) => n[k])).size === 48 && BARS.length === 48);
const S = 1250;
let all = 0,
  same = 0;
for (const [place, lon, lat] of [
  ['Lipe', 99.303, 6.489],
  ['Khao Lak', 98.249939, 8.657996],
  ['Chaweng', 100.0605, 9.531],
  ['Kata', 98.2995, 7.8205],
  ['Ao Nang', 98.8235, 8.0335],
  ['Hua Hin', 99.958, 12.568],
  ['Pattaya', 100.88, 12.93],
  ['Patong', 98.297, 7.896],
]) {
  // prettier-ignore
  const L = [],
    drinks = [];
  let blocks = 0;
  for (const [c, D] of (await country(lon, lat)).cells) {
    if (!D.a) continue;
    const E = (c.cx + 0.5) * S - 25500,
      N = (c.cy + 0.5) * S - 30000,
      v = new Survey({ ...D, roads: [...(D.cars || []), ...(D.lanes || [])] }, S, undefined, dozenOf(E, N, S));
    for (const [at, n] of v.names()) {
      const bar = v.bars.has(at);
      const [x, z] = at.split('_').map(Number);
      if (!bar) blocks++;
      if (n >= 0) (bar ? drinks : L).push([E + x, N - z, n]);
    }
  }
  let twice = 0;
  for (const l of [L, drinks])
    l.forEach((p, i) => l.slice(0, i).forEach((q) => (twice += p[2] === q[2] && Math.hypot(p[0] - q[0], p[1] - q[1]) < NEXT)));
  console.log(
    place,
    blocks,
    'blocks,',
    L.length,
    'with a name,',
    new Set(L.map((p) => p[2])).size,
    'names,',
    twice,
    'pairs too close;',
    drinks.length,
    'bars with a name',
  );
  all += L.length;
  same += twice;
}
assert(all > 100 && !same, same + ' pairs of guest houses share a name');
console.log('hotels ok');

// node tools/test/housecost.mjs [tile or LON,LAT]: what near houses cost all round an eye at many places of a tile: triangles and draw calls of the squares that near.js
// would keep there (110 m, in full within 42 m), against the budget of 500,000 triangles and 40 calls, and the milliseconds a square takes
import assert from 'node:assert/strict';
import { country, tile } from './city.mjs';
import { Survey, build, openAt } from '../../js/th/houses/build.js';
const place = process.argv[2] || '5_6', // a tile of Bangkok, or LON,LAT anywhere in the country
  S = 1250,
  N = 25,
  SIDE = S / N,
  REACH = 110,
  FINE = 42,
  env = openAt(0, 0.5),
  all = [],
  ms = [];
for (const [, D] of (place.includes(',') ? (await country(...place.split(',').map(Number))).cells : await tile(place)).filter(([, D]) => D.a).sort((a, b) => (place.includes(',') ? b[1].a.length - a[1].a.length : 0)).slice(0, 4)) {
  const v = new Survey({ ...D, roads: [...(D.cars || []), ...(D.lanes || [])] }, S),
    made = new Map(),
    cost = (q, detail) => {
      const key = q + ' ' + detail;
      if (!made.has(key)) {
        const t = performance.now(),
          g = v.at.has(q) ? build(v, q, env, detail) : null;
        ms.push(performance.now() - t);
        made.set(key, g ? g.i.length / 3 : 0);
      }
      return made.get(key);
    };
  // eyes on a coarse grid, away from the edge of the cell
  for (let ex = 175; ex < S - 150; ex += 225)
    for (let ey = 175; ey < S - 150; ey += 225) {
      let tris = 0,
        calls = 0;
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const d = Math.hypot(
            Math.max(Math.abs(ex - (i + 0.5) * SIDE) - SIDE / 2, 0),
            Math.max(Math.abs(ey - (j + 0.5) * SIDE) - SIDE / 2, 0),
          );
          if (d > REACH) continue;
          const t = cost(i + N * j, d < FINE ? 2 : 1);
          tris += t;
          if (t) calls++;
        }
      all.push([tris, calls]);
    }
}
all.sort((a, b) => a[0] - b[0]);
ms.sort((a, b) => a - b);
const at = (a, k) => a[Math.min(a.length - 1, Math.floor(a.length * k))];
console.log(`${all.length} places: ${at(all, 0.5)[0]} triangles in the middle, ${at(all, 0.95)[0]} at the 95th of a hundred, ${at(all, 1)[0]} at most; calls up to ${Math.max(...all.map((a) => a[1]))}`); // prettier-ignore
console.log(
  `a square: ${at(ms, 0.5).toFixed(1)} ms in the middle, ${at(ms, 0.95).toFixed(1)} at the 95th, ${at(ms, 1).toFixed(0)} at most`,
);
assert(at(all, 1)[0] < 500000, 'more than 500,000 triangles');
assert(Math.max(...all.map((a) => a[1])) <= 40, 'more than 40 calls');
console.log('house cost ok');

// node tools/test/housecost.mjs [tile or LON,LAT] [--phone]: without a place the ten tiles of Bangkok with the most houses and Silom, three at a time. What near houses cost all round an eye at many places of a tile: triangles and draw calls of the squares that near.js
// would keep there (110 m, in full within 42 m), against the budget of 500,000 triangles and 40 calls, and the milliseconds a square takes
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { country, tile } from './city.mjs';
import { Survey, build, openAt } from '../../js/th/houses/build.js';
import { share } from '../../js/th/houses/share.js';
// how many houses the four fullest cells of a tile have
const full = (cells) => cells.map(([, D]) => D.a?.length || 0).sort((a, b) => b - a).slice(0, 4).reduce((a, b) => a + b, 0) / 4; // prettier-ignore
const phone = process.argv.includes('--phone'), // 60 m, in full within 24 m, as near.js has it with Q.slim
  bytes = (g) => ['p', 'q', 'u', 'c', 'd', 'i'].reduce((n, k) => n + g[k].byteLength, 0);
if (!process.argv[2] || process.argv[2] === '--phone') {
  const ids = readdirSync(fileURLToPath(new URL('../../data/', import.meta.url))).flatMap((f) => /^t(\d+_\d+)\.png$/.exec(f)?.[1] || []),
    size = [];
  for (const id of ids) size.push([id, full(await tile(id))]);
  const todo = size.sort((a, b) => b[1] - a[1]).filter((t, i) => i < 10 || t[0] === '5_5'); // and Silom, whose houses are the largest
  let bad = 0;
  const one = (id) =>
    new Promise((done) => {
      const c = spawn(process.execPath, [fileURLToPath(import.meta.url), id, ...(phone ? ['--phone'] : [])]);
      let out = '';
      c.stdout.on('data', (d) => (out += d));
      c.stderr.resume();
      c.on('close', (code) => {
        bad += code ? 1 : 0;
        console.log(`${id}: ${out.split('\n').filter((l) => !/^house cost|^    at/.test(l)).slice(0, 3).join(' | ')}`); // prettier-ignore
        done();
      });
    });
  await Promise.all([0, 1, 2].map(async () => { for (let t; (t = todo.shift()); ) await one(t[0]); })); // prettier-ignore
  assert(!bad, bad + ' tiles cost too much');
  console.log('house cost ok');
  process.exit();
}
const place = process.argv[2], // a tile of Bangkok, or LON,LAT anywhere in the country
  S = 1250,
  N = 25,
  SIDE = S / N,
  REACH = phone ? 60 : 110,
  FINE = phone ? 24 : 42,
  env = openAt(0, 0.5),
  all = [],
  less = [], // places where not all near squares can be full: how far away the last full one is
  ms = [];
for (const [, D] of (place.includes(',') ? (await country(...place.split(',').map(Number))).cells : await tile(place)).filter(([, D]) => D.a).sort((a, b) => b[1].a.length - a[1].a.length).slice(0, 4)) {
  const v = new Survey({ ...D, roads: [...(D.cars || []), ...(D.lanes || [])] }, S),
    made = new Map(),
    size = new Map(), // MB
    cost = (q, detail) => {
      const key = q + ' ' + detail;
      if (!made.has(key)) {
        const t = performance.now(),
          g = v.at.has(q) ? build(v, q, env, detail) : null;
        ms.push(performance.now() - t);
        made.set(key, g ? g.i.length / 3 : 0);
        size.set(key, g ? bytes(g) / 1e6 : 0);
      }
      return made.get(key);
    };
  // eyes on a coarse grid, away from the edge of the cell
  for (let ex = 175; ex < S - 150; ex += 225)
    for (let ey = 175; ey < S - 150; ey += 225) {
      const seen = [];
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const d = Math.hypot(
            Math.max(Math.abs(ex - (i + 0.5) * SIDE) - SIDE / 2, 0),
            Math.max(Math.abs(ey - (j + 0.5) * SIDE) - SIDE / 2, 0),
          );
          if (d > REACH) continue;
          const q = i + N * j,
            c1 = cost(q, 1);
          if (c1) seen.push({ q, d, c1, c2: d < FINE ? cost(q, 2) : 0, has: 0 });
        }
      const full = share(seen, FINE).filter((s) => s.want > 1);
      if (full.length < seen.filter((s) => s.d < FINE).length) less.push(Math.max(...full.map((s) => s.d)));
      all.push([seen.reduce((n, s) => n + (s.want > 1 ? s.c2 : s.want && s.c1), 0), seen.filter((s) => s.want).length, seen.reduce((n, s) => n + (s.want ? size.get(s.q + ' ' + s.want) : 0), 0)]);
    }
}
all.sort((a, b) => a[0] - b[0]);
ms.sort((a, b) => a - b);
const at = (a, k) => a[Math.min(a.length - 1, Math.floor(a.length * k))];
console.log(`${all.length} places: ${at(all, 0.5)[0]} triangles in the middle, ${at(all, 0.95)[0]} at the 95th of a hundred, ${at(all, 1)[0]} at most; calls up to ${Math.max(...all.map((a) => a[1]))}; ${at(all, 0.5)[2].toFixed(1)} MB in the middle, ${Math.max(...all.map((a) => a[2])).toFixed(1)} at most`); // prettier-ignore
if (less.length) console.log(`plainer than elsewhere at ${less.length} places, full within ${Math.min(...less).toFixed(0)} m`);
console.log(
  `a square: ${at(ms, 0.5).toFixed(1)} ms in the middle, ${at(ms, 0.95).toFixed(1)} at the 95th, ${at(ms, 1).toFixed(0)} at most`,
);
assert(at(all, 1)[0] < 500000, 'more than 500,000 triangles');
assert(Math.max(...all.map((a) => a[1])) <= 40, 'more than 40 calls');
console.log('house cost ok');

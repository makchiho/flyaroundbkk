// node tools/test/houses.mjs [tile]: types of the houses of a real tile, and whether every house has a front
import assert from 'node:assert/strict';
import { CellSource } from '../../js/play/cells.js';
import { tile } from './city.mjs';
import { read, readPoly, rings, S0, S1, S2, S5, typify, region, REGION } from '../../js/th/houses/rules.js';
const name = { 0: S0, 1: S1, 2: S2, 5: S5 },
  say = (k, st) => k + ' ' + (Object.entries(name[k] || {}).find(([, v]) => v === st)?.[0] || st),
  tally = {},
  t0 = performance.now(),
  cells = await tile(process.argv[2] || '5_6');
let bare = 0,
  boxes = 0;
for (const [, D] of cells) {
  if (D.a)
    for (let i = 0; i < D.a.length; i += 4) {
      const h = read(D.b[i + 3]);
      if (![0, 1, 2, 5, 6, 7, 8].includes(h.k)) continue;
      assert(h.typed);
      boxes++;
      if (!h.fronts) bare++;
      tally[say(h.k, h.st)] = (tally[say(h.k, h.st)] || 0) + 1;
    }
  if (D.poly)
    for (const o of rings(D.poly)) {
      const h = readPoly(D.poly.a[o.ring[0] * 5 + 3]);
      if (h.k !== 3 && h.k !== 4) assert(h.typed);
      tally['poly ' + say(h.k, h.st)] = (tally['poly ' + say(h.k, h.st)] || 0) + 1;
    }
}
console.log((performance.now() - t0).toFixed(0), 'ms for the tile;', boxes, 'boxes,', bare, 'without a front');
console.log(tally);
assert.equal(bare, 0);
for (const [w, E, N] of [['BANGKOK', 0, 0], ['NORTH', -160000, 560000], ['ISAN', 230000, 300000], ['SOUTH', -230000, -650000], ['EAST', 60000, -100000], ['CENTRAL', -20000, 100000]]) assert.equal(region(E, N), REGION[w], w); // prettier-ignore
// in the country plain houses wall to wall along a street are rows with shops; with gardens between them, or in Bangkok, they stay houses
const row = (step, land) => {
  const n = 40,
    S = 1250,
    a = new Uint16Array(n * 4),
    b = new Uint16Array(n * 4);
  for (let i = 0; i < n; i++) {
    a.set([Math.round((((i - n / 2) * step) / S + 0.5) * 65535), Math.round((0.5 - -9 / S) * 65535), 9 * 50, 5 * 50], i * 4);
    b.set([32768, 6.5 * 20, 0, 1], i * 4);
  }
  typify({ a, b, lanes: [{ c: 5, w: 6, x: [-300, 300], y: [0, 0] }] }, -230000, -650000, S, land);
  return Array.from({ length: n }, (_, i) => read(b[i * 4 + 3])).filter((h) => h.k === 0).length;
};
{
  const land = () => 1,
    [tight, loose, city] = [row(5, land), row(11, land), row(5, null)];
  console.log('rows of 40:', tight, 'wall to wall,', loose, 'with gardens,', city, 'where the map tells rows itself');
  assert(tight > 20 && loose === 0 && city === 0);
}
// what one bumps into stands on the ground, whatever the bytes of the type say
let low = 0;
for (const [cell, D] of cells)
  if (D.a) {
    const source = new CellSource(cell, D);
    for (let i = 0; i < D.a.length; i += 4) {
      const h = read(D.b[i + 3]);
      if (h.k > 7 || h.k === 3 || h.k === 4) continue;
      source.house(i, (box) => {
        const posts = h.k === 1 && [S1.STILT, S1.TEAK, S1.POLES, S1.GRANARY].includes(h.st);
        assert(box.y0 < (posts ? 3 : 0.5) && box.y1 > box.y0 + 1.5, `${say(h.k, h.st)} from ${box.y0} to ${box.y1} m`);
        low++;
      });
    }
  }
console.log(low, 'houses to bump into');
// and how long the rules alone take
const [, D] = cells.filter(([, D]) => D.a).sort(([, p], [, q]) => q.a.length - p.a.length)[0],
  t1 = performance.now();
typify(D, 0, 0, 1250);
console.log('one cell of', D.a.length / 4, 'boxes:', (performance.now() - t1).toFixed(0), 'ms');

// Nobody gets from a platform of the city's trains onto the rails: at every station somebody walks, climbs and falls everywhere they can from the middle of
// the platforms, and is never found on the bed of the tracks. And who stands on a track when a train comes: aside.js. node tools/test/transit-edges.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { hall, layout } from '../../js/th/transit/halls.js';
import { until, spots, WIDE } from '../../js/th/transit/aside.js';
globalThis.document ??= { baseURI: 'file:///' };
const solid = await import('../../js/play/solid.js'),
  H = JSON.parse(readFileSync(new URL('../../js/th/transit/data/halls.json', import.meta.url))),
  uv = [0, 0, 1, 1, 3.3],
  G = 0.3, // metres between two places one tries
  bad = [];
let tried = 0;
for (const o of H) {
  const S = hall({ ...o, lod: 0, uv }),
    { P, plat, t } = layout(o),
    bend = (x) => (o.bend ? -o.bend[Math.round((Math.max(-120, Math.min(120, x)) + 120) / 20)] : 0);
  solid.add('hall', { x: 0, y: 0, z: 0, yaw: 0, ...S.solid });
  solid.load(0, 0, 130);
  const seen = new Set(),
    todo = plat.flatMap(([a, b]) => [-30, -12, 0, 12, 30].map((x) => [Math.round(x / G), Math.round((a + b) / 2 / G), P])),
    q = {},
    o3 = [0, 0, 0];
  let lost = null;
  while (todo.length && !lost) {
    const [i, j, y] = todo.pop();
    for (const [di, dj] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      // prettier-ignore
      const x = (i + di) * G,
        z = (j + dj) * G;
      if (Math.abs(x) > o.l + 3 || Math.abs(z) > o.w + 1) continue;
      // up to 2.25 m can be climbed (walk.js), and one falls as deep as it goes
      const up = solid.ground(x, z + bend(x), y + 2.25 - 1.2, q).y,
        g = up - y > 2.25 ? solid.ground(x, z + bend(x), y, q).y : up,
        key = `${i + di},${j + dj},${Math.round(g / 2)}`;
      const over = y > P - 0.6 && g < P - 0.6 && Math.abs(x) < o.l && t.some((m) => Math.abs(z - m) < 1.5); // the bed itself belongs to the viaduct
      if ((g < P - 3.2 && !over) || seen.has(key)) continue; // on the concourse or in the street: that is another matter
      // the width of a body, over the step it takes
      solid.push(x, z + bend(x), 0.3, Math.max(y, g) + 0.45, 1.2, o3);
      if (Math.hypot(o3[0], o3[1]) > 0.02) continue;
      seen.add(key);
      tried++;
      if (over) lost = [x, z, g];
      else todo.push([i + di, j + dj, g]);
    }
  }
  if (seen.size < 200) bad.push(`${o.line} ${o.en}: one cannot walk on its platform (${seen.size})`);
  if (lost) bad.push(`${o.line} ${o.en}: onto the rails at ${lost.map((v) => v.toFixed(1))}, platform at ${P.toFixed(1)}`);
  solid.remove('hall');
}
// the train: 100 m long, 10 m/s up the line
assert.equal(until(0, -150, 10, 1, 50), 10);
assert.equal(until(0, 30, 10, 1, 50), 0);
assert.equal(until(0, 60, 10, 1, 50), Infinity); // it has gone by
assert.equal(until(0, 150, 10, -1, 50), 10);
assert.equal(until(0, -150, 0, 1, 50), Infinity); // it stands
for (const off of [-1.7, 0, 1.7]) for (const [, q] of spots(off, 0)) assert.ok(Math.abs(q) > WIDE);
assert.ok(spots(-1, 0)[0][1] < 0 && spots(1, 0)[0][1] > 0); // to the side where they stand
for (const b of bad) console.log('FAULT', b);
console.log(bad.length ? bad.length + ' faults' : `all well: ${H.length} stations, ${tried} places stood on`);
process.exit(bad.length ? 1 : 0);

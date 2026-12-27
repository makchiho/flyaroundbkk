// node tools/test/wild.mjs : the trees of the forest stop one who walks into them, and can be walked round; a square that goes takes its trunks along
import assert from 'node:assert/strict';
import * as solid from '../../js/play/solid.js';
import * as walk from '../../js/play/walk.js';
import { O } from '../../js/land/frame.js';
import { WEST, SOUTH } from '../../js/land/height.js';
import { woods, CELL } from '../../js/land/woods.js';
import { heightOf } from '../../js/species.js';
import { land } from '../../js/land/index.js';
import { country } from './city.mjs';
const { x, z, cells } = await country(98.933, 18.809); // on the way up to Doi Suthep
for (const [c, D] of cells) solid.cell(c, D);
const a = Math.floor((x + O.x - WEST) / CELL),
  b = Math.floor((-(z + O.z) - SOUTH) / CELL),
  r = await woods({ a, b }),
  w = { x: WEST + a * CELL, z: -(SOUTH + b * CELL), side: CELL, t: r.t, y: r.yt };
let t = performance.now();
solid.wild('wild test', w);
const sorted = performance.now() - t;
t = performance.now();
const place = (i) => [w.x + (r.t[i] / 65535) * CELL - O.x, w.z - (r.t[i + 1] / 65535) * CELL - O.z];
let tried = 0,
  hit = 0,
  through = 0,
  float = 0;
for (let i = 0; i < r.t.length && tried < 60; i += 4 * 7) {
  const [tx, tz] = place(i),
    h = heightOf(r.t[i + 2]);
  if (h < 9 || Math.hypot(tx - x, tz - z) > 260) continue;
  solid.load(tx, tz, 30);
  float = Math.max(float, Math.abs(land.at(tx, tz) - r.yt[i / 4]));
  tried++;
  const p = solid.push(tx + 0.05, tz, 0.24, land.at(tx, tz) + 0.5, 1.2);
  if (Math.hypot(p[0], p[1]) > 0.1) hit++;
  // walks straight at it from 4 m away
  walk.put(tx, tz + 4, 0, land.at(tx, tz + 4));
  for (let k = 0; k < 90; k++) {
    walk.step(1 / 30, { move: [0, 1] }, 0);
    if (Math.hypot(walk.body.x - tx, walk.body.z - tz) < 0.2) (through++, (k = 90));
  }
}
console.log(
  `${r.n} trees, sorted in ${sorted.toFixed(1)} ms; ${hit} of ${tried} trunks are solid, ${through} walked through; roots at most ${float.toFixed(2)} m off the ground`,
);
assert(tried > 20 && hit > tried * 0.95 && !through);
const n = solid.stat.shapes;
solid.wild('wild test', null);
assert(solid.stat.shapes < n - 20);
console.log('wild ok');

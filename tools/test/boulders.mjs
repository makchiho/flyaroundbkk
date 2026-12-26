// node tools/test/boulders.mjs : the boulders lie on the ground, off the roads and always in the same places, and stop one who walks into them
import assert from 'node:assert/strict';
import * as solid from '../../js/play/solid.js';
import * as walk from '../../js/play/walk.js';
import * as boulders from '../../js/land/boulders.js';
import { O } from '../../js/land/frame.js';
import { WEST, SOUTH } from '../../js/land/height.js';
import { land } from '../../js/land/index.js';
import { country } from './city.mjs';
const { x, z, cells } = await country(98.933, 18.809); // on the way up to Doi Suthep
for (const [c, D] of cells) solid.cell(c, D);
const I = Math.floor((x + O.x - WEST) / boulders.SIDE),
  J = Math.floor((-(z + O.z) - SOUTH) / boulders.SIDE),
  all = [];
for (let j = J - 3; j <= J + 3; j++)
  for (let i = I - 3; i <= I + 3; i++) {
    const l = boulders.make(i, j);
    assert.deepEqual(l, boulders.make(i, j), 'another time in other places');
    all.push(...l);
    solid.wild(`stones ${i}_${j}`, { x: WEST + i * boulders.SIDE, z: -(SOUTH + j * boulders.SIDE), side: boulders.SIDE, stones: l });
  }
let tried = 0,
  hit = 0,
  through = 0;
for (const s of all) {
  assert(s.size >= boulders.LEAST && s.size < 2.1);
  assert(land.kind(s.E - O.x, -s.N - O.z) < 25, 'on a road or in a house');
  if (tried >= 40 || boulders.crown(s) < 0.6) continue; // lower ones are stepped on
  const sx = s.E - O.x,
    sz = -s.N - O.z;
  solid.load(sx, sz, 30);
  tried++;
  if (Math.hypot(...solid.push(sx + 0.05, sz, 0.24, s.y + 0.1, 1.2).slice(0, 2)) > 0.1) hit++;
  walk.put(sx, sz + 4, 0, land.at(sx, sz + 4));
  for (let k = 0; k < 90; k++) {
    walk.step(1 / 30, { move: [0, 1] }, 0);
    // on top of it is fine, inside is not
    if (Math.hypot(walk.body.x - sx, walk.body.z - sz) < 0.2 && walk.body.y < s.y + boulders.crown(s) - 0.3) (through++, (k = 90));
  }
}
console.log(`${all.length} boulders in ${49 * boulders.SIDE ** 2 / 1e4} ha, ${hit} of ${tried} solid, ${through} walked through`);
assert(tried > 5 && hit === tried && !through);
// a place that is nothing but rock must not have more than the picture can hold: those would be solid and not seen
{
  const kind = land.kind;
  land.kind = () => 13;
  let n = 0;
  for (let j = J - 4; j <= J + 4; j++) for (let i = I - 4; i <= I + 4; i++) if (Math.hypot(i - I, j - J) * boulders.SIDE < 235) n += boulders.make(i, j).length;
  land.kind = kind;
  console.log(n, 'on bare rock');
  assert(n < 900);
}
console.log('boulders ok');

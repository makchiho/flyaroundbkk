// node tools/test/phonetrees.mjs : phones have the models of trees made in two parts (js/trees.js): what is photographed and seen from afar, and what
// is for close up. Both parts must be of the same tree, nothing may be made that was not asked for, and neither may weigh more than it does today.
import assert from 'node:assert/strict';
import { SPECIES } from '../../js/species.js';
const { grow } = await import('../../js/grow.js'),
  { lighten, wanted } = await import('../../js/tree/mesh.js'),
  weigh = (m) => Object.values(m).reduce((n, a) => n + (a?.byteLength || 0), 0) / 1e6,
  part = (slot, weights) => ((wanted.weights = weights), grow(slot));
lighten();
let mid = 0,
  most = [0, ''];
for (const [slot, { id }] of SPECIES.entries()) {
  const far = part(slot, [1, 2]),
    close = part(slot, [0, 1]);
  assert.equal(far.arm, null, id);
  assert.equal(close.mid, null, id);
  assert.deepEqual([far.r, far.y], [close.r, close.y], id + ': two trees of different size');
  assert.equal(far.near.i.length, close.near.i.length, id + ': two different trees');
  mid += weigh(far.mid);
  const w = weigh(close.arm) + weigh(close.near);
  if (w > most[0]) most = [w, id];
}
assert.ok(mid < 2.3, `the models from afar weigh ${mid.toFixed(1)} MB`);
assert.ok(most[0] < 1.5, `${most[1]} weighs ${most[0].toFixed(1)} MB close up`);
console.log(
  `ok: ${SPECIES.length} kinds, from afar ${mid.toFixed(1)} MB together, close up at most ${most[0].toFixed(1)} MB (${most[1]})`,
);

// node tools/test/opening.mjs : which shops are open (js/shade/opening.js): Bangkok as it was, an ordinary town by the hour
import assert from 'node:assert/strict';
import { opening, calm, burning, TURN } from '../../js/shade/opening.js';
import { geo } from '../../js/land/frame.js';
assert.equal(TURN.length, 16);
// one share for all wherever the evening is long; by day as many as at nightfall, or shops would open in the dark
for (const [night, lit] of [[0, 0.35], [1, 1.05], [1, 0.24], [0.4, 0.7]]) for (const h of [0, 9, 21, 23.9]) { // prettier-ignore
  const dark = 0.75 * (1 - night) + (0.22 + 0.6 * lit) * night,
    [a, b, c] = opening(h, night, lit, 0);
  assert(a === b && a <= 0.75 && Math.abs(a - Math.min(0.75, dark)) < 1e-9 && Math.abs(c - Math.max(a, dark)) < 1e-9);
  assert.equal(burning(0.1, lit, 0), 0.25 + 0.75 * lit);
}
for (let h = 12.1; h < 19; h += 0.3) assert.equal(opening(h, Math.max(0, h - 18), 0.95, 0)[0], 0.75);
const at = (lon, lat) => calm(...geo(lon, lat));
assert(at(100.5, 13.75) === 0 && at(100.515, 13.86) === 0 && at(98.297, 7.896) === 0);
assert(at(103.653, 16.054) === 1 && at(100.141, 18.145) === 1);
// all trades but the empty shop and the bar, which have rules of their own
const mean = (h) => TURN.reduce((n, t, i) => n + (i === 8 || i === 14 ? 0 : opening(h, 1, 0.6, 1)[t]), 0) / 14;
assert(mean(13) > 0.7 && mean(19) > 0.6 && mean(21) > 0.35 && mean(21) < 0.55 && mean(24) < 0.1);
assert(opening(21, 1, 0.9, 1)[2] > 0.85, 'the noodle shop is still lit at nine');
for (let h = 9.5; h < 24; h += 0.1) for (const v of opening(h, 1, 0.6, 1)) assert(v >= 0 && v <= 1);
assert(Math.abs(opening(23.999, 1, 0.6, 1)[2] - opening(0, 1, 0.6, 1)[2]) < 0.01, 'a jump at midnight');
console.log('opening ok');

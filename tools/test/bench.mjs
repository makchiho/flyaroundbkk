// node tools/test/bench.mjs : the sums of the speed test (js/bench.js), and that its six places are in the country
import assert from 'node:assert/strict';
import './dummy/files.mjs';
const { sums, FLIGHT } = await import('../../js/bench.js');
const even = sums(Array(600).fill(20));
assert.equal(even.n, 600);
assert(Math.abs(even.mid - 50) < 1e-9 && Math.abs(even.low - 50) < 1e-9);
// 198 quick frames and two slow ones: the middle stays, the slowest hundredth is those two
const odd = sums([...Array(99).fill(10), 100, ...Array(99).fill(10), 50]);
assert(Math.abs(odd.mid - 100) < 1e-9 && Math.abs(odd.low - 2000 / 150) < 1e-9);
assert.deepEqual(sums([]), { n: 0, mid: 0, low: 0 });
for (const [name, lon, lat] of FLIGHT) assert(lon > 97 && lon < 106 && lat > 5 && lat < 21, name);
console.log('bench ok');

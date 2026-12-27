// node tools/test/bench.mjs : the sums of the speed test (js/bench.js), and that its six places are in the country
import assert from 'node:assert/strict';
import './dummy/files.mjs';
const { sums, oneLine, FLIGHT } = await import('../../js/bench.js');
const even = sums(Array(600).fill(20));
assert.equal(even.n, 600);
assert(Math.abs(even.mid - 50) < 1e-9 && Math.abs(even.low - 50) < 1e-9);
// 198 quick frames and two slow ones: the middle stays, the slowest hundredth is those two
const odd = sums([...Array(99).fill(10), 100, ...Array(99).fill(10), 50]);
assert(Math.abs(odd.mid - 100) < 1e-9 && Math.abs(odd.low - 2000 / 150) < 1e-9);
assert(Math.abs(odd.mean - (198 * 10 + 150) / 200) < 1e-9 && odd.worst === 100);
assert.deepEqual(sums([]), { n: 0, mid: 0, low: 0, mean: 0, worst: 0 });
// the line to copy: one line, with everything somebody far away wants to know
const rows = FLIGHT.map(([name]) => ({ name, ...odd, there: true, scale: 0.85, rung: 2 })),
  said = oneLine({ day: '2026-01-01', machine: 'Windows 11, Chrome 140', card: 'ANGLE | Some card', all: odd, rows, size: [1632, 918], page: [1920, 1080], ratio: 1.25, rungs: 9, kind: 'desk' }); // prettier-ignore
assert(!/\n|undefined|NaN/.test(said), said);
for (const part of [
  'Some card',
  'Chrome 140',
  'ms mean/worst 10.7/100',
  'page 1920x1080 at 1.25',
  'quality desk, rung 2 2 2 2 2 2 of 8',
])
  assert(said.includes(part), part + ' not in: ' + said);
for (const [name, lon, lat] of FLIGHT) assert(lon > 97 && lon < 106 && lat > 5 && lat < 21, name);
console.log('bench ok');

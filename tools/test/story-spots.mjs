// Where a story lets people stand nothing is put down by chance: js/th/roadside/standing.js claims the ground before the rules of the roadside do.
//   node tools/test/story-spots.mjs
import assert from 'node:assert/strict';
import { standing } from '../../js/th/roadside/standing.js';
import { furnish } from '../../js/th/roadside/rules.js';
import places from '../../js/play/missions/places.js';
const HALF = 625,
  road = (y) => ({ x: Float32Array.from([-620, 620]), y: Float32Array.from([y, y]), w: 9, c: 3, f: 0, g: null, h: null, name: ['Test Road', 'ถนนทดสอบ', ''], left: null, right: null }); // prettier-ignore
let n = 0;
for (const [name, [E, N, kind]] of Object.entries(places)) {
  const mid = [Math.round(E / 1250) * 1250, Math.round(N / 1250) * 1250],
    own = standing(mid, HALF).some(([x, y]) => Math.hypot(x + mid[0] - E, y + mid[1] - N) < 0.01);
  assert.equal(own, ['side', 'path', 'field', 'beach', 'shore'].includes(kind), name);
  n += own;
}
// a street of shops: wherever something stood before, the shop of the story is put, and it has to have moved off
const [E, N] = places['dimsum-shop'],
  boxes = [];
for (let x = -600; x < 600; x += 6) boxes.push(x, 14, 10, 5, 0, 8, 1);
const street = (mid) => furnish({ mid, half: HALF, old: false, month: 12, roads: [road(0)], next: [], boxes: Float32Array.from(boxes), floors: null, cover: null, points: [], trees: new Float32Array(0), homes: 300, schools: [], bars: [], sea: null }), // prettier-ignore
  things = ({ K, rows }) =>
    Array.from(K, (_, i) => [rows[(i * rows.length) / K.length], -rows[(i * rows.length) / K.length + 2]]),
  before = things(street([900000, 900000])).filter(([x, y]) => Math.abs(x) < 500 && Math.abs(y) > 5.5 && Math.abs(y) < 10);
assert(before.length > 60, 'an empty street proves nothing');
let next = 1e9;
for (let i = 0; i < 40; i++) {
  const [x, y] = before[Math.floor((i * before.length) / 40)],
    d = Math.min(...things(street([E - x, N - y])).map(([a, b]) => Math.hypot(a - x, b - y)));
  next = Math.min(next, d);
}
assert(next > 1.2, 'something stands ' + next.toFixed(1) + ' m from where Hia Tim stands');
console.log(`story-spots: ${n} places kept free; put where 40 things stood, the next one is ${next.toFixed(1)} m away`);

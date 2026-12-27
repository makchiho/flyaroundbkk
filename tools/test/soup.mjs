// Shapes read as walls and floors: a table, a house with a door, a slope. node tools/test/soup.mjs
import assert from 'node:assert/strict';
import { Soup, pack } from '../../js/play/soup.js';
const P = [],
  I = [];
const quad = (...q) => {
  const o = P.length / 3;
  for (const v of q) P.push(...v);
  I.push(o, o + 1, o + 2, o, o + 2, o + 3);
};
const read = (kinds, names, slice = 3) => {
  const s = new Soup(new Float32Array(P), new Uint32Array(I), kinds, names);
  while (!s.run(slice));
  P.length = I.length = 0;
  return s.done();
};
// an upright wall in three courses is one line; the step at its foot is none
quad([0, 0, 0], [4, 0, 0], [4, 1, 0], [0, 1, 0]);
quad([0, 1, 0], [4, 1, 0], [4, 2, 0], [0, 2, 0]);
quad([4, 2, 0.02], [0, 2, 0.02], [0, 3, 0.02], [4, 3, 0.02]);
quad([0, 0, 1], [4, 0, 1], [4, 0.2, 1], [0, 0.2, 1]);
let r = read();
assert.deepEqual([...r.walls], [0, 0, 4, 0, 0, 3]);
assert.equal(r.floors.length, 0);
// a lintel leaves the doorway open
quad([0, 2.2, 0], [1, 2.2, 0], [1, 3, 0], [0, 3, 0]);
quad([1, 0, 0], [3, 0, 0], [3, 3, 0], [1, 3, 0]);
r = read();
assert.equal(r.walls.length, 12);
assert.ok(Math.abs(r.walls[4] - 2.2) < 1e-6);
// floors keep their height, what is soft is left out
quad([0, 5, 0], [0, 5, 3], [3, 5, 3], [3, 5, 0]);
quad([9, 5, 0], [9, 5, 3], [12, 5, 3], [12, 5, 0]);
r = read([0, 0, 0, 0, 6, 6, 6, 6], { soft: new Set([6]) });
assert.equal(r.floors.length, 18);
assert.equal(r.walls.length, 0);
assert.deepEqual(r.box, [0, 5, 0, 3, 5, 3]);
// packed for keeping: the same places again within a centimetre
const small = pack(r),
  back = (v, i) => v * small.step + small.from[i % 3];
assert.ok(small.floors instanceof Int16Array);
r.floors.forEach((v, i) => assert.ok(Math.abs(back(small.floors[i], i) - v) < 0.01));
console.log('soup ok');
import { blocks } from '../../js/play/soup.js';
const box = (x0, y0, z0, x1, y1, z1) => {
  quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]);
  quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
  quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
  quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]);
  quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]);
};
const many = () => {
  const b = blocks(new Float32Array(P), new Uint32Array(I));
  P.length = I.length = 0;
  return b;
};
const at = (b, x, z, y) =>
  b.some(([u, w, hl, hw, lo, hi]) => Math.abs(x - u) <= hl && Math.abs(z - w) <= hw && y >= lo && y <= hi);
// a lamp post is its post, whatever hangs at its top
box(-0.1, 0, -0.1, 0.1, 8, 0.1);
box(-0.1, 7.8, 0, 0.1, 8, 3);
let b = many();
assert.equal(b.length, 1);
assert.ok(b[0][2] < 0.11 && b[0][3] < 0.11);
// a shelter: two posts, a bench, a roof one walks under
box(-2, 0, 0, -1.9, 2.5, 0.1);
box(1.9, 0, 0, 2, 2.5, 0.1);
box(-1, 0, -0.2, 1, 0.45, 0.2);
box(-2.2, 2.5, -1, 2.2, 2.6, 1);
b = many();
assert.ok(at(b, -1.95, 0.05, 1) && at(b, 1.95, 0.05, 1) && at(b, 0, 0, 0.3), 'posts and bench');
assert.ok(!at(b, 0, 0, 1.2) && !at(b, -1.5, 0.7, 1), 'open between them');
assert.ok(b.length < 12, b.length + ' blocks');
// a manhole cover is nothing
box(-0.4, 0, -0.4, 0.4, 0.05, 0.4);
assert.equal(many().length, 0);
console.log('blocks ok');

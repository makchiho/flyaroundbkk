// node tools/test/joined.mjs : a road up a hill whose map line is in two pieces (its lamps end, its name changes) goes on without a step, and
// its asphalt lies nowhere under the ground that is levelled for it
import assert from 'node:assert/strict';
globalThis.self = { name: '', postMessage() {} };
globalThis.document ??= { baseURI: 'file:///' };
const { ribbons, join, beneath } = await import('../../js/worker.js');
const list = () => Object.assign([], { a: null }),
  F = Float32Array.from.bind(Float32Array);
const up = (x) => x * 0.12, // one in eight
  line = (x, y, more = {}) => ({ x: F(x), y: F(y), h: null, g: F(x, up), w: 15.6, c: 3, f: 0, ox: 0, oy: 0, ...more });
const lay = (L) => {
  const g = { p: list(), a: list(), i: list() };
  ribbons(L, { g });
  return Array.from({ length: g.p.length / 3 }, (_, i) => g.p.slice(i * 3, i * 3 + 3));
};
const near = (p, q) => Math.hypot(...p.map((v, i) => v - q[i])) < 0.01;
for (const turned of [false, true]) {
  const A = line([0, 20, 40], [0, 0, 4]),
    B = turned ? line([80, 40], [20, 4]) : line([40, 80], [4, 20]);
  join([A, B]);
  const a = lay(A).slice(-2),
    b = turned ? lay(B).slice(-2).reverse() : lay(B).slice(0, 2);
  assert(near(a[0], b[0]) && near(a[1], b[1]), 'edge to edge');
  assert(Math.abs(a[0][1] - up(40)) < 0.01, 'at the height of the road');
}
// a third road there, or another width: a crossing, where each runs on a little as before
for (const more of [[line([40, 40], [4, 60])], []]) {
  const A = line([0, 40], [0, 4]),
    B = line([40, 80], [4, 20], more.length ? {} : { w: 6 });
  join([A, B, ...more]);
  assert(!A.meet && !B.meet, 'a crossing stays one');
  assert(Math.max(...lay(A).map((p) => p[0])) > 40.5);
}
// a track of earth that meets a paved road goes under it: it was painted right across the asphalt
{
  const paved = { f: 0 },
    earth = { f: 8 },
    lane = { f: 128 };
  assert.deepEqual(beneath([[paved], [earth, 1, 2], [lane]]), [[earth, 1, 2], [paved], [lane]]);
}
console.log('joined ok');
process.exit(0);

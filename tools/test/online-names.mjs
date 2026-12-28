// Friends one behind the other: no name lies on another, sixteen at once either, and none hops to and fro.     node tools/test/online-names.mjs
import assert from 'node:assert/strict';
globalThis.window ??= globalThis;
globalThis.document ??= { documentElement: {}, addEventListener() {}, createElement: () => ({ style: {} }) };
for (const k of ['addEventListener', 'matchMedia']) globalThis[k] ??= () => ({ matches: false, addEventListener() {} });
const { Over } = await import('../../js/play/hud/over.js'),
  O = Object.assign(Object.create(Over.prototype), { raised: new Set() }),
  names = [];
const all = Array.from({ length: 16 }, (_, i) => [
  'Dragonfly Lantern ' + i,
  240 + ((i * 37) % 60),
  140 + (i % 5),
  i < 3 ? 1 : 0.72,
]);
for (const [w, x, y, big] of all) O.above(x, y, w, big, names);
for (const [i, a] of names.entries())
  for (const b of names.slice(0, i))
    assert(Math.abs(a[0] - b[0]) >= a[2] + b[2] || Math.abs(a[1] - b[1]) >= 12, 'two names lie on each other');
assert.equal(O.above(900, 140, 'Alone 1', 1, names), 140, 'a name by itself moved');
// at the edge of touching it changes once, not with every picture
let hops = 0,
  was = null;
for (let k = 0; k < 200; k++) {
  const y = O.above(340 + (k / 200) * 20 + (k % 2) * 2, 140, 'Happy Dreamer 45', 1, [[240, 140, 55]]);
  hops += was !== null && y !== was;
  was = y;
}
assert(hops <= 1, `it hops ${hops} times`);
console.log('ok   names of friends in a row stand above each other');

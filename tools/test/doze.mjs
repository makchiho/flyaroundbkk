// Shapes that sleep packed and come back as they were. node tools/test/doze.mjs
import assert from 'node:assert/strict';
let later = [];
globalThis.setTimeout = (
  (real) =>
  (f, ms, ...a) =>
    ms === 8000 ? (later.push(f), 0) : real(f, ms, ...a)
)(setTimeout);
const { doze, awake } = await import('../../js/doze.js'),
  { comb, uncomb } = await import('../../js/zip.js');
const wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  attr = (array, itemSize) => ({ array, itemSize }),
  N = 9000,
  P = Float32Array.from({ length: N * 3 }, (_, i) => Math.sin(i / 40) * 90),
  C = Uint8Array.from({ length: N * 4 }, (_, i) => (i >> 6) & 255),
  I = Uint32Array.from({ length: N * 3 }, (_, i) => i % N),
  U = Float32Array.from({ length: N * 4 }, (_, i) => i / 7);
for (const w of [1, 3, 12, 16]) {
  const u = Uint8Array.from({ length: w * 50 }, (_, i) => i * 7);
  assert.deepEqual(uncomb(comb(u, w), w), u);
}
const make = () => {
  const data = { array: U.slice(), stride: 4 };
  return {
    index: attr(I.slice(), 1),
    attributes: {
      position: attr(P.slice(), 3),
      aC: attr(C.slice(), 4),
      aW: { isInterleavedBufferAttribute: true, data },
      aS: attr(new Uint8Array(9), 1),
    },
  };
};
const sleep = async () => (later.splice(0).forEach((f) => f()), await wait(400));
const g = make();
doze(g);
await sleep();
assert.equal(g.attributes.position.array, null);
assert.equal(g.attributes.aW.data.array, null);
assert.equal(g.attributes.aS.array.length, 9); // too small to be worth it
assert.equal(awake(g), false);
await wait(300);
assert.equal(awake(g), true);
assert.deepEqual(g.attributes.position.array, P);
assert.deepEqual(g.attributes.aC.array, C);
assert.deepEqual(g.attributes.aW.data.array, U);
assert.deepEqual(g.index.array, I);
// one that was wanted before its turn does not fall asleep, not even half way
const h = make();
doze(h);
assert.equal(awake(h), true);
await sleep();
assert.ok(h.attributes.position.array && h.index.array);
const k = make();
doze(k);
later.splice(0).forEach((f) => f());
assert.equal(awake(k), true);
await wait(400);
assert.ok(k.attributes.position.array && k.index.array && k.attributes.aW.data.array);
// what went to the card meanwhile is left alone, and may be drawn
const s = make();
doze(s);
for (const b of [s.index, s.attributes.position, s.attributes.aC, s.attributes.aW.data]) b.array = null;
await sleep();
assert.equal(awake(s), true);
// two shapes with the same corners: one is wanted while the other falls asleep
const a = make(),
  b = { index: a.index, attributes: a.attributes };
doze(a);
later.splice(0).forEach((f) => f());
assert.equal(awake(b), true);
await wait(400);
assert.ok(b.attributes.position.array && b.index.array);
// rows that are written every frame never sleep
const m = make();
m.attributes.aC.usage = 35048;
doze(m);
await sleep();
assert.ok(m.attributes.aC.array && !m.attributes.position.array);
console.log('doze ok');

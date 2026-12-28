// node --import ./tools/dev/drive/hook-game.mjs tools/test/firm.mjs : a stall of Yaowarat is solid where it is drawn and as large as it is drawn. The
// heaps of its lanes are drawn smaller; solid in full size they were not found when a car knocked them away, and what nobody saw any more stopped it dead
import assert from 'node:assert/strict';
import '../dev/drive/game.mjs';
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
const { hooks } = await import('../../js/hooks.js');
const { shelf, firmly } = await import('../../js/lm/yaowarat/goods.js');
const drawn = {},
  solid = {};
hooks.copies.push((g, rows, name) => (solid[name] = [...rows]));
const put = shelf({
  prop: (name) => (x, y, h, { a = 0, s = 1, size } = {}) => {
    const [sx, sy, sz] = size || [s, s, s]; // as part() in js/hero/kit.js reads it
    (drawn[name] ??= []).push(x, h, -y, a, sx, sy, sz);
  },
});
const KINDS = ['cart', 'ice', 'barrow', 'stock', 'heap', 'table'];
for (const n of KINDS) {
  put(n, 3, 4, 0.1, { a: 1 });
  put(n, 5, 6, 0, { a: 2, s: 0.85 });
  put(n, 7, 8, 0, { size: [1.2, 1, 0.9] });
  put(n, 9, 9, 0);
}
for (const _ of firmly());
for (const n of KINDS)
  for (let k = 0; k < 4; k++) {
    const a = drawn['yw-' + n].slice(k * 7, k * 7 + 7),
      b = solid['yw-' + n].slice(k * 12, k * 12 + 7);
    assert(a.every((v, i) => Math.abs(v - b[i]) < 1e-5), `${n} is drawn at ${a} and solid at ${b}`);
  }
console.log('ok', KINDS.length, 'kinds of stall are solid as large as they are drawn');

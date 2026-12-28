// node tools/test/squares.mjs : the meshes for a square of ground cover it once, without a hole, and all keep every corner of the rim, so that any two fit.
// Says `squares ok`
import assert from 'node:assert/strict';
import { WHOLE, PART, M, W, corners } from '../../js/land/squares.js';
for (const [by, m] of [1, 2, ...WHOLE].map((by) => [by, M]).concat(PART.map((by) => [by, M / 2]))) {
  const I = corners(by, m),
    edges = new Map(),
    at = (k) => [k % W, Math.floor(k / W)];
  let area = 0;
  for (let i = 0; i < I.length; i += 3) {
    const t = I.slice(i, i + 3),
      [a, b, c] = t.map(at),
      s = ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
    assert(s > 0, `every ${by}: a triangle lies the wrong way round`);
    area += s;
    for (let q = 0; q < 3; q++) {
      const e = t[q] + '_' + t[(q + 1) % 3];
      assert(!edges.has(e), `every ${by}: two triangles on one side of ${e}`);
      edges.set(e, 1);
    }
  }
  assert.equal(area, m * m);
  const open = [...edges.keys()].filter((e) => !edges.has(e.split('_').reverse().join('_')));
  assert.equal(open.length, 4 * m, `every ${by}: the rim has ${open.length} pieces`);
  for (const e of open) {
    const [a, b] = e.split('_').map((k) => at(+k));
    assert(
      [0, 1].some((q) => a[q] === b[q] && a[q] % m === 0),
      `every ${by}: a hole at ${a}`,
    );
  }
}
console.log('squares ok');

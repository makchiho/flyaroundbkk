// node tools/test/folkthings.mjs: the things people hold and sit on are whole, light, and their outsides look outwards.
import assert from 'node:assert/strict';
import { SHAPES as COMMON, names as common } from '../../js/th/folk/shapes.js';
import { THINGS } from '../../js/th/dan-sai/mask.js';
// what everybody may hold, and what only one place brings along (js/th/folk/more.js)
const SHAPES = { ...COMMON, ...THINGS },
  names = [...common, ...Object.keys(THINGS)];
let all = 0,
  turned = [];
for (const k of names) {
  const s = SHAPES[k](),
    n = s.pos.length / 3,
    P = (j) => s.pos.slice(j * 3, j * 3 + 3);
  assert.ok(n > 0 && s.nrm.length === n * 3 && s.col.length === n * 4, k);
  assert.ok([...s.pos, ...s.nrm, ...s.col].every(Number.isFinite), k + ': numbers');
  assert.ok(
    s.index.every((i) => Number.isInteger(i) && i >= 0 && i < n),
    k + ': corners',
  );
  let wrong = 0;
  for (let i = 0; i < s.index.length; i += 3) {
    const [a, b, c] = s.index.slice(i, i + 3),
      [A, B, C] = [P(a), P(b), P(c)],
      u = B.map((v, j) => v - A[j]),
      w = C.map((v, j) => v - A[j]),
      f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]],
      m = [0, 1, 2].map((e) => s.nrm[a * 3 + e] + s.nrm[b * 3 + e] + s.nrm[c * 3 + e]);
    // the narrow rim of a bowl is rounded by its shading and may look either way
    const long = Math.max(Math.hypot(...u), Math.hypot(...w), Math.hypot(...B.map((v, j) => v - C[j])));
    if (Math.hypot(...f) / long > 0.007 && f[0] * m[0] + f[1] * m[1] + f[2] * m[2] < 0) wrong++;
  }
  if (wrong) turned.push(`${k}: ${wrong} of ${s.index.length / 3}`);
  assert.ok(s.index.length / 3 < (k === 'cart' || k === 'moped' ? 5000 : 2500), `${k} is heavy: ${s.index.length / 3} triangles`);
  all += s.index.length / 3;
}
assert.deepEqual(turned, []);
console.log(`${names.length} things, ${all} triangles in all`);

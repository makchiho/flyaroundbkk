// node tools/test/flush.mjs : two modelled walls in one plane never fight for the same dots: one is said to stand behind the other (js/hero/flush.js)
import assert from 'node:assert/strict';
import { flush, RANK } from '../../js/hero/flush.js';
/** list: [[[east, north], ...], foot, top, blank?] -> how many walls each one stands behind */
function ranks(list) {
  const p = [],
    g = [],
    walls = [];
  for (const [P, lo, hi, blank = false] of list) {
    walls.push([p.length / 3, P.length, blank]);
    for (const [x, y] of P) for (const h of [lo, hi]) (p.push(x, h, -y), g.push(0.5, 3, 6, 3));
  }
  const W = { p: Float32Array.from(p), g: Float32Array.from(g) },
    it = flush(W, walls);
  while (!it.next().done);
  return walls.map(([b, n]) => {
    const r = Math.floor(W.g[b * 4] / RANK + 0.25);
    for (let i = b; i < b + n * 2; i++) assert.equal(W.g[i * 4], r * RANK + 0.5, 'one wall, one depth');
    return r;
  });
}
const X = 2100, // far from the middle of the map, as the real ones
  A = [X, X],
  B = [X + 48, X - 21],
  out = (d, [x, y]) => [x - (d * 21) / 52.4, y - (d * 48) / 52.4]; // to the right of the way from A to B: out of the wall
const at = (d, a = 0, b = d) => [out(d, A), out(b, B)];
assert.deepEqual(ranks([[at(0), 0, 68], [at(0), 0, 9]]), [1, 0], 'the shops before the tower'); // prettier-ignore
assert.deepEqual(ranks([[at(0), 0, 9], [at(0), 0, 68]]), [0, 1], 'whichever comes first'); // prettier-ignore
assert.deepEqual(ranks([[at(-0.04, 0, 0.09), 0, 68], [at(0), 0, 9]]), [1, 0], 'they cross on the way'); // prettier-ignore
assert.deepEqual(ranks([[at(0.06), 0, 68], [at(0), 0, 9]]), [0, 1], 'a sheet put before a wall stays before it'); // prettier-ignore
assert.deepEqual(ranks([[at(0), 0, 9, true], [at(0), 0, 68]]), [1, 0], 'windows before none'); // prettier-ignore
assert.deepEqual(ranks([[at(0.5), 0, 68], [at(0), 0, 9]]), [0, 0], 'half a metre apart'); // prettier-ignore
assert.deepEqual(ranks([[at(0), 9, 68], [at(0), 0, 9]]), [0, 0], 'one above the other'); // prettier-ignore
assert.deepEqual(ranks([[at(0), 0, 68], [at(0).reverse(), 0, 9]]), [0, 0], 'back to back'); // prettier-ignore
assert.deepEqual(ranks([[at(0), 0, 30], [at(0), 0, 20], [at(0), 0, 10]]), [2, 1, 0], 'three of them'); // prettier-ignore
console.log('walls in one plane: ok');

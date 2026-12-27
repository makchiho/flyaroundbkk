// node tools/test/flyover.mjs : bridges leave room for what drives beneath them (js/flyover.js). Says `flyover ok`
import assert from 'node:assert/strict';
import { raise, gentle, crossings } from '../../js/flyover.js';
// a tile with one bridge along x, 12 points 20 m apart, and streets that cross it; lengths in decimetres round the middle of the first cell
const tile = (cls, streets) => {
  const rows = [{ c: cls, f: 4, P: Array.from({ length: 12 }, (_, i) => [i * 20, 0]) }, ...streets.map(([x, c]) => ({ c, f: 0, P: [[x, -60], [x, 60]] }))]; // prettier-ignore
  const c = Array.from({ length: 16 }, () => [0, 0, 0, 0, 0, 0, 0, 0]);
  c[0][5] = rows.length;
  return {
    c,
    rn: rows.map((r) => r.P.length),
    rf: rows.map((r) => r.f),
    rc: rows.map((r) => r.c),
    rx: rows.flatMap((r) => r.P.map((p) => p[0] * 10)),
    ry: rows.flatMap((r) => r.P.map((p) => p[1] * 10)),
    rh: new Uint8Array(12),
  };
};
const over = (T) => {
  const o = [];
  crossings(T, (L, at, S, j) => {
    const [a, b] = [T.rh[j - 1] / 4, T.rh[j] / 4];
    o.push(a + ((b - a) * (at - L.s[j - 1])) / (L.s[j] - L.s[j - 1]));
  });
  return o;
};
let T = tile(2, [[110, 3]]);
assert.equal(raise(T), 1);
assert(over(T)[0] >= 5.2, 'a lorry fits under the middle of a long bridge');
assert.equal(T.rh[0] + T.rh[11], 0, 'its ends stay on the ground');
for (let i = 1; i < 12; i++) assert(Math.abs(T.rh[i] - T.rh[i - 1]) / 4 / 20 < 0.1, 'no ramp is steeper than such roads are');
T = tile(2, [[30, 3]]);
raise(T);
assert(over(T)[0] < 3, 'near an end there is no room to climb, and no wall is built');
T = tile(2, []);
assert.equal(raise(T), 0, 'over water nothing changes');
T = tile(2, [[110, 5]]);
raise(T);
assert(over(T)[0] >= 4 && over(T)[0] < 5, 'over a small lane it need not be as high');
// a slip road of an old tile that drops by a storey within one piece
{
  const T = { ...tile(0, []), rw: [70], rh: Uint8Array.from([80, 80, 80, 80, 80, 30, 30, 30, 30, 30, 30, 30]) },
    fall = (h) =>
      Math.max(
        ...Array.from(h)
          .slice(1)
          .map((v, i) => Math.abs(v - h[i]) / 4 / 20),
      );
  assert(fall(T.rh) > 0.6);
  assert.equal(gentle(T), 1);
  assert(fall(T.rh) < 0.09, 'its fall is spread along it');
  assert(T.rh[0] === 80 && T.rh[11] === 30, 'both ends stay');
  // beside a road of the same height it stays level as long as that runs beside it
  const U = { ...T, rh: Float32Array.from([80, 80, 80, 80, 80, 30, 30, 30, 30, 30, 30, 30, 80, 80]) };
  U.c = T.c.map((c, k) => (k ? c : c.map((v, i) => (i === 5 ? 2 : v))));
  Object.assign(U, { rn: [12, 2], rf: [4, 4], rc: [0, 0], rw: [70, 70], rx: [...T.rx, 0, 600], ry: [...T.ry, 60, 60] });
  gentle(U);
  assert(U.rh[3] === 80 && fall(U.rh.slice(0, 12)) < 0.13);
}
console.log('flyover ok');

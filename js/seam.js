// Where Bangkok's own files meet the country's map (js/border.js). A road lies in the square of its middle, so one that crosses the border in the
// one map and is cut elsewhere in the other can be in neither: a motorway ended in the air for 180 m. The pieces that were missing are here, taken
// from Bangkok's own files of the squares that are now the country's, and the few bridges whose two halves differ in height.
// Shorter holes in the middle of the city are in js/gaps.js. node tools/test/seam.mjs looks for such holes. No three.js.
import { CITY } from './city.js';
import { own } from './border.js';
import { GAPS } from './gaps.js';
const S = 1250,
  { x: GX, y: GY } = CITY.grid;
// class, width, flags, height, and the corners in country metres
const PIECES = [
  [
    0,
    11.6,
    6,
    20.5,
    [
      9355.6, 24980.1, 9350.7, 25006.7, 9347.5, 25024.4, 9344.3, 25042.1, 9341.1, 25059.8, 9337.8, 25077.6, 9334.6, 25095.3,
      9331.4, 25113.0, 9328.1, 25130.8, 9324.4, 25151.3,
    ],
  ], // 174 m
  [
    0,
    11.6,
    6,
    20.5,
    [
      9430.3, 24653.1, 9435.1, 24635.2, 9438.3, 24623.0, 9439.9, 24617.7, 9445.1, 24600.4, 9450.3, 24583.1, 9455.5, 24565.7,
      9457.0, 24560.7, 9460.5, 24548.4, 9465.5, 24531.0, 9470.5, 24513.6, 9471.6, 24509.8, 9474.1, 24495.9, 9477.4, 24478.1,
      9480.7, 24460.3,
    ],
  ], // 199 m
  [
    0,
    11.6,
    2,
    0,
    [
      -20477.4, 12775.2, -20452.1, 12778.1, -20434.2, 12780.1, -20416.3, 12782.1, -20398.4, 12784.1, -20380.5, 12786.2, -20362.6,
      12788.2, -20344.7, 12790.2, -20326.8, 12792.2, -20308.9, 12794.2, -20291.0, 12796.2, -20273.1, 12798.2, -20255.2, 12800.3,
      -20237.3, 12802.3, -20219.4, 12804.3, -20201.5, 12806.3, -20183.5, 12808.3, -20165.6, 12810.3, -20147.7, 12812.4, -20129.8,
      12814.4, -20111.9, 12816.4, -20094.0, 12818.4, -20076.1, 12820.4, -20058.2, 12822.4, -20040.3, 12824.5, -20022.4, 12826.5,
      -20004.5, 12828.5, -19986.6, 12830.5, -19968.7, 12832.5, -19950.8, 12834.5, -19932.9, 12836.6, -19912.4, 12838.9,
    ],
  ], // 569 m
  [
    1,
    10.6,
    2,
    0,
    [
      -20225.5, -16889.7, -20252.5, -16888.7, -20270.6, -16888.0, -20288.6, -16887.3, -20306.6, -16886.6, -20324.6, -16885.9,
      -20342.6, -16885.2, -20360.6, -16884.5, -20387.0, -16883.0,
    ],
  ], // 162 m
  [
    3,
    9.2,
    2,
    0,
    [
      -20093.9, 3532.4, -20111.9, 3531.3, -20129.9, 3530.2, -20148.0, 3529.1, -20166.0, 3528.0, -20184.0, 3526.9, -20202.0,
      3525.8, -20220.0, 3524.7, -20238.0, 3523.6, -20256.1, 3522.5, -20274.1, 3521.5, -20292.1, 3520.4, -20310.1, 3519.3,
      -20328.1, 3518.2, -20346.2, 3517.1, -20359.8, 3516.3,
    ],
  ], // 266 m
  [
    3,
    9.2,
    2,
    0,
    [
      -20363.5, 3552.8, -20347.8, 3553.7, -20329.6, 3554.8, -20311.4, 3555.8, -20293.2, 3556.9, -20274.9, 3557.9, -20257.0,
      3559.0,
    ],
  ], // 107 m
  [
    4,
    7.6,
    0,
    0,
    [
      -20457.9, 10606.0, -20432.5, 10615.4, -20427.6, 10617.2, -20427.6, 10617.2, -20415.7, 10623.0, -20399.1, 10631.0, -20382.5,
      10639.0, -20365.9, 10647.0,
    ],
  ], // 101 m
];
// a bridge that ends at E, N comes to height h there, over so many metres
const ENDS = [
  [-20378.8, -16882.2, 16.25, 120],
  [-20379.6, -16868.7, 18.25, 80],
  [1992.1, 24987.6, 0, 178], // the streets beyond lie on the ground
];
const home = (E, N) => own(Math.floor((E - GX) / 5000), Math.floor((N - GY) / 5000));
/** a tile of Bangkok (js/data.js) with what it lacks at the border; tx, ty: which. Before anything reads its roads */
export function mend(T, tx, ty) {
  const cell = (E, N) => {
    const i = Math.floor((E - GX) / S) - tx * 4,
      j = Math.floor((N - GY) / S) - ty * 4;
    return i >= 0 && i < 4 && j >= 0 && j < 4 ? j * 4 + i : -1;
  };
  const middle = (k) => [GX + (tx * 4 + (k % 4) + 0.5) * S, GY + (ty * 4 + (k >> 2) + 0.5) * S];
  for (const [c, w, f, high, P] of [...PIECES, ...GAPS]) {
    const n = P.length / 2;
    // it goes to the corner nearest its middle that lies in Bangkok
    let m = n >> 1;
    for (let d = 1; d <= n && !home(P[m * 2], P[m * 2 + 1]); d++)
      m = Math.max(0, Math.min(n - 1, (n >> 1) + (d & 1 ? -1 : 1) * ((d + 1) >> 1)));
    const k = cell(P[m * 2], P[m * 2 + 1]);
    if (k < 0) continue;
    const [mx, my] = middle(k);
    // behind the last road of its cell
    let r = 0,
      v = 0,
      q = 0;
    for (let i = 0; i <= k; i++) for (let m = T.c[i][5]; m--; r++) ((v += T.rn[r]), T.rf[r] & 4 && (q += T.rn[r]));
    const put = (name, at, more) => {
      const a = T[name];
      if (!a) return;
      const b = new a.constructor(a.length + more.length);
      b.set(a.subarray(0, at));
      b.set(more, at);
      b.set(a.subarray(at), at + more.length);
      T[name] = b;
    };
    const each = (o) => Array.from({ length: n }, (_, i) => Math.round((P[i * 2 + o] - (o ? my : mx)) * 10));
    put('rx', v, each(0));
    put('ry', v, each(1));
    if (f & 4) put('rh', q, Array(n).fill(high * 4));
    for (const [name, value] of [['rn', n], ['rc', c], ['rf', f], ['rw', w * 10], ['rq', 0]]) put(name, r, [value]); // prettier-ignore
    T.c = T.c.map((a, i) => (i === k ? a.map((m, j) => m + (j === 5 ? 1 : j === 6 ? n : 0)) : a));
  }
  for (const [E, N, h, reach] of ENDS) {
    if (E < GX + tx * 5000 - S || E > GX + tx * 5000 + 5000 + S || N < GY + ty * 5000 - S || N > GY + ty * 5000 + 5000 + S)
      continue;
    for (let k = 0, r = 0, v = 0, q = 0; k < 16; k++)
      for (let i = 0; i < T.c[k][5]; i++, r++) {
        const n = T.rn[r],
          [mx, my] = middle(k),
          at = (j) => [mx + T.rx[v + j] / 10, my + T.ry[v + j] / 10];
        if (T.rf[r] & 4) {
          for (const from of [0, n - 1]) {
            const p = at(from);
            if (Math.hypot(p[0] - E, p[1] - N) > 1.5) continue;
            const off = h * 4 - T.rh[q + from];
            let s = 0;
            for (let j = from, was = p; j >= 0 && j < n && s < reach; j += from ? -1 : 1) {
              const o = at(j);
              s += Math.hypot(o[0] - was[0], o[1] - was[1]);
              was = o;
              T.rh[q + j] += Math.round(off * Math.max(0, 1 - s / reach));
            }
          }
          q += n;
        }
        v += n;
      }
  }
  return T;
}

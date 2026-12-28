// One sunflower in three finenesses, and where they stand by the Pa Sak lake: rows of them between the line and the water. Pure, runs in Node.
import { Shape } from './shape.js';
import { K } from './kinds.js';
import { dice } from '../../play/online/clock.js';
const { cos, sin, PI, floor, round } = Math;
const PETAL = 0xf5a800,
  HEART = 0x4a2c12,
  GREEN = 0x4d6b1f,
  STEM = 0x6f8436;
// every surface is seen from both sides (skin.js), so there is one of each
/** as tall as a grown-up's chin, its face towards +x; lod 0 to stand among them, 2 for the far end of the field */
export function sunflower(lod) {
  const S = new Shape(),
    top = 1.5,
    q = (r, a, x) => [x, top + r * sin(a), r * cos(a)];
  S.put(0, 0, 0, 0, () => {
    if (lod < 2) S.ink(K.net, STEM).rod([0, 0, 0], [-0.03, top, 0], 0.016, { n: 3, r2: 0.012 });
    // the leaves hang out like hearts
    const n = [6, 3, 2][lod];
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + 0.5,
        y = 0.35 + (i / n) * 0.95,
        l = 0.46 - 0.12 * (i / n),
        w = 0.17,
        [c, s] = [cos(a), sin(a)],
        at = (u, v, h) => [c * u - s * v, h, s * u + c * v],
        L = [at(0.02, 0, y), at(l * 0.55, -w, y + 0.07), at(l, 0, y - 0.1), at(l * 0.55, w, y + 0.07)];
      S.ink(K.net, i % 2 ? GREEN : 0x5a7726);
      S.face(L);
    }
    const R = 0.235, // the petals
      m = [14, 6, 4][lod];
    S.put(0.02, 0, 0, 0, () => {
      S.ink(K.net, PETAL, { light: 0 });
      if (lod === 0)
        for (let i = 0; i < m; i++) {
          const a = (i / m) * 2 * PI,
            d = PI / m,
            r = R * (i % 2 ? 1 : 0.9),
            P = [q(0.085, a - d, 0.02), q(r * 0.75, a - d * 0.8, 0.045), q(r, a, 0.02), q(r * 0.75, a + d * 0.8, 0.045)];
          S.ink(K.net, i % 3 ? PETAL : 0xee9200);
          S.face(P.slice().reverse());
        }
      else {
        const P = Array.from({ length: m }, (_, i) => q(R * 0.93, (i / m) * 2 * PI + 0.4, 0.03));
        S.face(P.slice().reverse());
      }
      if (lod < 2) {
        const h = [9, 4][lod],
          P = Array.from({ length: h }, (_, i) => q(0.095, (i / h) * 2 * PI, 0.05));
        S.ink(K.net, HEART).face(P.slice().reverse());
        if (!lod) S.ink(K.net, 0x7a5a1e).face(Array.from({ length: 6 }, (_, i) => q(0.045, (-i / 6) * 2 * PI, 0.058)));
        if (!lod) S.ink(K.net, GREEN).face(Array.from({ length: 7 }, (_, i) => q(0.1, (i / 7) * 2 * PI, 0.0)));
      }
    });
  });
  return S;
}
/** the fields: [from, to] metres on the line to Bua Yai, [near, far] metres to its right */
export const FIELDS = [
  [58440, 58930, 9, 66],
  [55880, 56240, 9, 46],
];
const ROW = 0.92, // between two rows, which run along the line
  APART = 0.62;
/** calls f(s, right, seed) for every plant of that field, the same for everybody; share: of them all */
export function rows([a, b, near, far], f, share = 1) {
  for (let r = 0; near + r * ROW < far; r++)
    for (let i = 0; a + i * APART < b; i++) {
      const d = dice(a, r, i, 1);
      if (d > share * 0.93) continue; // here and there one did not come up
      // the edge is not cut with a ruler
      const s = a + (i + dice(a, r, i, 2) * 0.5) * APART,
        end = Math.min(s - a, b - s, 14) / 14;
      if (dice(a, r, floor(i / 9), 3) > 0.35 + end) continue;
      f(s, near + r * ROW + (dice(a, r, i, 4) - 0.5) * 0.2, round(d * 1e4));
    }
}

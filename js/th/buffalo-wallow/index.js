// The mud hole itself: brown water, the wet trodden rim, a stack of straw and two posts worn smooth by itching flanks. Buffalo and egrets are of
// js/th/animals (sites.js, habitat.js).
import { dice } from '../kit/ruins.js';
import { place } from './place.js';
export { place };
const { PI, sin, cos, hypot } = Math;
// the outline of a hole, rounded and grown by a share k and a ragged edge of `rag` metres
const outline = (HOLE) => (k, rag, n, seed) =>
  Array.from({ length: n }, (_, i) => {
    const t = (i / n) * HOLE.length,
      j = t | 0,
      u = t - j,
      [a, b, c, d] = [-1, 0, 1, 2].map((o) => HOLE[(j + o + HOLE.length) % HOLE.length]),
      at = (q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u ** 3), // prettier-ignore
      [x, z] = [at(0), at(1)],
      l = hypot(x, z),
      w = (i / n) * 2 * PI,
      g = k + (rag * (0.5 * sin(w * 5 + seed) + 0.3 * sin(w * 11 + seed * 3) + 0.2 * sin(w * 23 + seed * 7))) / l;
    return [x * g, z * g];
  });
// a stack of rice straw round a pole, as it stands beside every byre
function stack(g) {
  const d = dice(11);
  g.ink('teak', 0x6b5136, { age: 0.6 }).tube([[0, 0, 0, 0.06], [0.05, 3.5, 0, 0.045]], g.fine ? 7 : 4); // prettier-ignore
  g.ink('thatch', 0xb39a62, { age: 0.35 });
  const P = [[1.25, 0], [1.5, 0.35], [1.62, 0.9], [1.5, 1.5], [1.15, 2.1], [0.62, 2.65], [0.12, 3.05]]; // prettier-ignore
  g.sheet((u, v) => { const t = v * (P.length - 1), i = Math.min(P.length - 2, t | 0), f = t - i, a = -u * 2 * PI, k = 1 + 0.045 * sin(a * 7 + v * 5) + 0.03 * sin(a * 13 - v * 9), r = (P[i][0] + (P[i + 1][0] - P[i][0]) * f) * k; return [cos(a) * r, P[i][1] + (P[i + 1][1] - P[i][1]) * f, sin(a) * r]; }, g.fine ? 32 : 9, g.fine ? 12 : 4, { E: false }); // prettier-ignore
  if (!g.close) return;
  // what hangs out of it and lies about
  g.solid(false);
  for (let i = 0; i < 90; i++) {
    const a = d() * 2 * PI,
      y = 0.15 + 2 * d(),
      r = 1.6 - 0.32 * Math.max(0, y - 1.2) ** 1.4,
      l = 0.2 + 0.25 * d();
    g.ink('thatch', [0xc2a96c, 0xa88f58][i & 1]);
    g.tri([cos(a) * r, y, sin(a) * r], [cos(a + 0.02) * r, y + 0.02, sin(a + 0.02) * r], [cos(a + 0.1 * d()) * (r + 0.14), y - l, sin(a + 0.05) * (r + 0.14)]); // prettier-ignore
  }
}
/** the hole that `pad` of a place digs, with its mud; js/th/buffalo-wallow-suphan has one too */
export function dig(P, { poly, pool: POOL }) {
  const line = outline(poly);
  P.part('mud', { near: 120, close: 20, solid: false }, (g) => {
    const n = g.close ? 144 : g.fine ? 72 : 20;
    // the wet edge, from under the water up to where they climb out, lies on the ground in several rings and runs out flat into the field; and the
    // brown soup itself: too thick to see the sky in it clearly
    const A = line(1.12, 0, n, 4), B = line(1.42, 0.5, n, 4), C = line(1.56, 0.8, n, 4), m = g.close ? 6 : g.fine ? 3 : 2; // prettier-ignore
    const rings = Array.from({ length: m + 2 }, (_, q) =>
      A.map((a, i) => {
        const [p, b, t] = q > m ? [B[i], C[i], 1] : [a, B[i], q / m],
          x = p[0] + (b[0] - p[0]) * t,
          z = p[1] + (b[1] - p[1]) * t;
        return [x, P.ground(x, z) + (q > m ? -0.035 : 0.022), z];
      }),
    );
    for (let q = 0; q <= m; q++) {
      g.ink('mud', q < m ? 0x43331f : 0x4c3b27, { age: 0.2 });
      for (let i = 0, a = rings[q], b = rings[q + 1]; i < n; i++) g.quad(a[(i + 1) % n], a[i], b[i], b[(i + 1) % n]);
    }
    // its skin is never quite level: a centimetre here and there, from whoever breathes in it
    const W = line(1.34, 0.1, n, 2), R = g.close ? 16 : g.fine ? 5 : 1; // prettier-ignore
    g.ink('glaze', 0x45361f, { age: 0.6 }).sheet((u, v) => { const q = W[Math.round(u * n) % n], k = 1 - v * 0.999, x = q[0] * k, z = q[1] * k; return [x, POOL + (g.close ? 0.001 * (sin(x * 5.1 + sin(z * 3.3)) + sin(z * 6.7 + 1.3 * sin(x * 2.9))) : 0), z]; }, n, R, { E: false }); // prettier-ignore
    if (!g.close) return;
    // clods round the edge
    const d = dice(5);
    for (const [x, z] of line(1.3, 0.6, 64, 7)) {
      if (d() < 0.35) continue;
      const k = 0.94 + 0.3 * d(),
        s = 0.03 + 0.05 * d() ** 2;
      g.ink('mud', [0x4a3926, 0x5a4631, 0x3d2f1e][(d() * 3) | 0], { age: 0.2 });
      g.at(x * k, P.ground(x * k, z * k) + 0.03, z * k, d() * 360, 1, (g) => g.ball(0, 0, 0, s * 1.7, s * 0.55, s * 1.2, 6));
    }
  });
}
export function build(P) {
  dig(P, place.pads[1]);
  P.part('stack', { near: 140, close: 16 }, (g) => g.at(-9.6, P.ground(-9.6, -8.2), -8.2, 30, 1, stack));
  P.part('posts', { near: 90, close: 14 }, (g) => {
    for (const [x, z, h, lean] of [
      [8.8, 1.4, 1.15, 0.09],
      [9.3, -1.6, 0.95, -0.05],
    ]) {
      const y = P.ground(x, z);
      g.ink('teak', 0x6d5539, { age: 0.5 }).tube([[x, y - 0.3, z, 0.1], [x + lean * 0.5, y + h * 0.5, z, 0.078], [x + lean, y + h, z + 0.02, 0.095]], g.close ? 10 : 5); // prettier-ignore
    }
  });
  P.tree('rain', -11.5, 6.5, 12, { wide: 6 });
  P.sound('frogs', 0, 0, 0, { r: 40 });
  P.point({ id: 'wallow', name: 'The wallow', local: 'ปลักควาย', x: 2, y: 0, z: 11, r: 6, kind: 'view', about: { en: 'Come between ten and four, when it is hot. They get up again when the sun is lower.', th: 'มาช่วงสิบโมงถึงบ่ายสี่ตอนแดดแรง พอแดดร่มควายจะลุกขึ้นกินหญ้า' } }); // prettier-ignore
}

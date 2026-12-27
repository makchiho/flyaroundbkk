// A clipped row of tea bushes along points on the land [[x, y, z], ...], a metre apart (rows.js lays them): shared by the tea hills and the market.
import { dice } from '../kit/ruins.js';
const { sin, cos, max, min, floor, hypot, PI } = Math;
const TABLE = [0x4f7430, 0x5a8034, 0x688c36, 0x779938, 0x86a63b, 0x97b440],
  FLANK = [0x36521f, 0x3b5924, 0x416027, 0x48682a, 0x50702b, 0x5a792d];
// a bush is never quite as wide or as high as its neighbour; the same from every side
export const wild = (x, z, k = 1) =>
  0.5 + 0.5 * sin(x * 1.9 * k + 2.1 * sin(z * 1.3 * k)) * cos(z * 2.3 * k + 1.7 * sin(x * 0.9 * k));

/** what one bumps into: the hard wood within a row, hidden by its leaves (a leaf stops nobody). Only the model from which the solids are read has it */
export function wood(g, pts, a, b) {
  g.ink('bark', 0x2c2618, { age: 0.6 });
  const last = b === pts.length - 1 ? b - 3 : b; // short of the ends, which are narrower
  for (let i = a || 3; i < last; i += 4) {
    const p = pts[i], q = pts[min(last, i + 4)], l = hypot(q[0] - p[0], q[2] - p[2]) || 1, u = (-(q[2] - p[2]) / l) * 0.35, v = ((q[0] - p[0]) / l) * 0.35; // prettier-ignore
    const at = (e, s, y) => [e[0] + u * s, e[1] + y, e[2] + v * s];
    for (const s of [1, -1]) g.quad(at(p, s, -0.3), at(q, s, -0.3), at(q, s, 0.68), at(p, s, 0.68));
    g.quad(at(p, 1, 0.68), at(q, 1, 0.68), at(q, -1, 0.68), at(p, -1, 0.68)); // with a run one goes over it, a hand on top
  }
}
/** a clipped row of bushes along pts[a..b]: its table of young shoots light, its flanks dark */
export function hedge(g, pts, a, b) {
  const every = g.close ? 1 : g.fine ? 3 : 15, at = []; // prettier-ignore
  for (let i = a; i < b; i += every) at.push(i);
  at.push(b);
  const cut = at.map((i) => {
    const p = pts[max(0, i - 1)], q = pts[min(pts.length - 1, i + 1)], l = hypot(q[0] - p[0], q[2] - p[2]) || 1; // prettier-ignore
    const [x, y, z] = pts[i], w = 0.5 + 0.12 * wild(x, z) + 0.05 * wild(z, x, 2.3), h = 0.74 + 0.14 * wild(x + 7, z), end = (i === 0 || i === pts.length - 1) && g.fine ? 0.55 : 1; // prettier-ignore
    const on = (s, up) => [x - ((q[2] - p[2]) / l) * s * end, y + up * (0.4 + 0.6 * end), z + ((q[0] - p[0]) / l) * s * end];
    return g.fine ? [on(-w * 0.86, -0.25), on(-w, h * 0.5), on(-w * 0.72, h * 0.94), on(0, h), on(w * 0.72, h * 0.94), on(w, h * 0.5), on(w * 0.86, -0.25)] : [on(-w, -0.2), on(-w * 0.8, h), on(w * 0.8, h), on(w, -0.2)]; // prettier-ignore
  });
  const [x, , z] = pts[a],
    n = cut[0].length - 1;
  // some slopes have just been picked and are dark, on others the new flush stands yellow-green; the one goes over into the other
  const flush = (x, z) => 0.6 * wild(x * 0.021, z * 0.027) + 0.32 * wild(z * 0.06, x * 0.05) + 0.16 * wild(x, z, 0.7);
  const tones = cut.map((c) => floor(max(0, min(5, (flush(c[1][0], c[1][2]) - 0.2) * 9))));
  for (let k = 0; k < n; k++) {
    const flank = k === 0 || k === n - 1;
    for (let i = 0; i + 1 < cut.length; i++) {
      if (!i || tones[i] !== tones[i - 1]) g.ink('leaf', (flank ? FLANK : TABLE)[tones[i]], { age: flank ? 0.35 : 0 });
      g.quad(cut[i][k + 1], cut[i + 1][k + 1], cut[i + 1][k], cut[i][k]);
    }
  }
  // the ends of a row are leafy too
  if (g.fine)
    for (const [c, i, on] of [[cut[0], 0, a === 0], [[...cut[cut.length - 1]].reverse(), cut.length - 1, b === pts.length - 1]]) {
      if (!on) continue;
      g.ink('leaf', FLANK[tones[i]], { age: 0.35 }).quad(c[0], c[1], c[5], c[6]).quad(c[1], c[2], c[4], c[5]).tri(c[2], c[3], c[4]);
    } // prettier-ignore
  if (!g.close) return;
  // young shoots over the table, two leaves and a bud
  const r = dice(floor(x * 13 + z * 7) & 1023);
  g.ink('leaf', tones[0] > 1 ? 0xa9c552 : 0x86a848, { age: 0 });
  for (let i = 0; i + 1 < cut.length; i++)
    for (let k = 0; k < 9; k++) {
      const t = r(), s = 2 + r() * 2, m = floor(min(3, s)), f = s - m, p = [0, 1, 2].map((c) => (cut[i][m][c] * (1 - t) + cut[i + 1][m][c] * t) * (1 - f) + (cut[i][m + 1][c] * (1 - t) + cut[i + 1][m + 1][c] * t) * f), e = r() * 2 * PI, h = 0.05 + 0.07 * r(); // prettier-ignore
      const c = cos(e) * 0.035, d = sin(e) * 0.035; // prettier-ignore
      g.tri([p[0] - c, p[1] - 0.02, p[2] - d], [p[0] + c, p[1] - 0.02, p[2] + d], [p[0] + d * 1.4, p[1] + h, p[2] - c * 1.4]);
      g.tri([p[0] + c, p[1] - 0.02, p[2] + d], [p[0] - c, p[1] - 0.02, p[2] - d], [p[0] - d * 1.4, p[1] + h, p[2] + c * 1.4]);
    }
}

// What use and years leave on level ground: ways trodden into a lawn, slabs that were laid anew at another time, leaves under the trees.
// Close to the eye only; nothing of it is seen from afar.
import { dice } from '../kit/ruins.js';
import { COPY } from '../kit/mats.js';
const { cos, hypot, max, round, sin, PI } = Math;
const shade = (c, k) => [16, 8, 0].reduce((s, b) => s | (Math.min(255, round(((c >> b) & 255) * k)) << b), 0);
/** ways trodden into the grass, or with rim: [mat, colour, colour] into something else. lines: [[x, z], ...]; w: about how wide; y: height over the zero of the place, just above the lawn */
export function trodden(
  P,
  name,
  lines,
  { w = 0.8, y = 0.1, colour = 0x85764f, rim = ['lawn', 0x7f7c48, 0x74773f], seed = 7 } = {},
) {
  P.part(name, { near: 70, solid: 'floor' }, (g) => {
    if (g.level === 0) return;
    const r = dice(seed);
    // a ragged patch, seven-sided, flat on the ground
    const patch = (x, z, R, y) => {
      const ring = Array.from({ length: 7 }, (_, i) => { const a = (i * 2 * PI) / 7, d = R * (0.55 + r() * 0.75); return [x + sin(a) * d, y, z + cos(a) * d]; }); // prettier-ignore
      ring.forEach((p, i) => g.tri([x, y, z], p, ring[(i + 1) % 7]));
    };
    for (const L of lines)
      for (let i = 1; i < L.length; i++) {
        const [p, q] = [L[i - 1], L[i]], l = hypot(q[0] - p[0], q[1] - p[1]), n = max(1, round(l / 0.34)); // prettier-ignore
        for (let j = 0; j <= n; j++) {
          const bend = sin(j * 0.21 + i) * 0.22, x = p[0] + ((q[0] - p[0]) * j) / n + ((q[1] - p[1]) / l) * bend + (r() - 0.5) * w * 0.5, z = p[1] + ((q[1] - p[1]) * j) / n - ((q[0] - p[0]) / l) * bend + (r() - 0.5) * w * 0.5; // prettier-ignore
          // thin dry grass, and the earth where most feet fall
          g.ink(rim[0], r() < 0.5 ? rim[1] : rim[2], { p: 0.9, age: 0.5 });
          patch(x, z, w * (0.4 + r() * 0.3), y + r() * 0.004);
          if (r() < 0.62) patch(x + (r() - 0.5) * 0.2, z + (r() - 0.5) * 0.2, w * (0.14 + r() * 0.2), (g.ink('sand', colour, { p: 0.9, age: 0.6 }), y + 0.006 + r() * 0.003)); // prettier-ignore
        }
      }
  });
}
/** n fields of slabs that were taken up and laid again, in [x0, z0, x1, z1]: along the joints, a little lighter or darker. keep(x, z): where they may lie */
export function relaid(
  P,
  name,
  [x0, z0, x1, z1],
  n,
  { mat = 'slabs', colour, y = 0.064, seed = 3, step = 1.2, keep = () => true } = {},
) {
  P.part(name, { near: 60, solid: false }, (g) => {
    if (g.level === 0) return;
    const r = dice(seed), from = g.i; // prettier-ignore
    for (let i = 0; i < n; i++) {
      const w = step * (1 + ((r() * 3) | 0)), d = step * (1 + ((r() * 3) | 0)), x = x0 + round((r() * (x1 - x0 - w)) / step) * step, z = z0 + round((r() * (z1 - z0 - d)) / step) * step, k = r() < 0.6 ? 0.8 + r() * 0.12 : 1.06 + r() * 0.08; // prettier-ignore
      if (![[x, z], [x + w, z], [x, z + d], [x + w, z + d]].every((p) => keep(...p))) continue; // prettier-ignore
      g.ink(mat, shade(colour, k), { age: 0.3 + r() * 0.6 }).quad([x, y, z + d], [x + w, y, z + d], [x + w, y, z], [x, y, z]);
    }
    g.tread.push([from, g.i]); // it carries, whatever lies under it
  });
}
/** fallen leaves and blossoms. trees: [kind, x, z, height] as for P.tree; y: height of the ground there, or a function of x and z */
export function leaves(P, trees, y = 0.12) {
  const r = dice(911), rows = [], TINT = { frangipani: [0xf4ecd8, 0xf0dca0], trumpet: [0xe0a0b8, 0xd88aa8], shower: [0xe8b830, 0xd8a020] }; // prettier-ignore
  for (const [kind, x, z, h] of trees)
    for (let i = 0, n = 30 + h * 5; i < n; i++) {
      const a = r() * 2 * PI, d = 0.5 + h * 0.5 * r() ** 0.8, X = x + sin(a) * d, Z = z + cos(a) * d; // prettier-ignore
      const c = TINT[kind] && r() < 0.7 ? TINT[kind][(r() * 2) | 0] : [0x9a6a30, 0x7a5228, 0xb08a3a, 0x6a6a34][(r() * 4) | 0];
      rows.push([X, typeof y === 'function' ? y(X, Z) : y, Z, r() * 360, 0.9 + r() * 0.9, c]);
    }
  P.copies('fallen leaves', { near: 32, far: 34 }, (g) => {
    g.ink('plain', COPY).tri([-0.03, 0.012, 0.07], [0.035, 0.02, 0], [0, 0.004, -0.08]).tri([-0.03, 0.012, 0.07], [0, 0.004, -0.08], [-0.04, 0.022, -0.01]); // prettier-ignore
  }, rows); // prettier-ignore
}

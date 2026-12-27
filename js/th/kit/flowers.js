// Flowers by the hundred, for buckets, arches, vases and sacks: no dearer than a ball of the same size, but with petals.
//   bloom(g, x, y, z, r, colour, kind)   a head that looks up; kind: 'mum' (chrysanthemum, marigold), 'rose', 'leaf' (a leaf that points away)
//                                        to let it look another way: g.at(x, y, z, turn, 1, (g) => bloom(g.tilt(a), 0, 0, 0, r, colour))
// The great ones, to be looked at one by one, are in halls.js: marigold(), bud() (lotus)
const { sin, cos, PI, round, max } = Math;
const shade = (c, k) => [16, 8, 0].reduce((s, b) => s | (max(0, Math.min(255, round(((c >> b) & 255) * k))) << b), 0);
// rings: [petals, how steep, from, to, half its width, tone, turned by]
const MUM = [
  [11, -0.35, 0.2, 1.06, 0.24, 0.86, 0],
  [9, 0.12, 0.15, 0.98, 0.24, 0.98, 0.5],
  [7, 0.6, 0.1, 0.8, 0.22, 1.08, 0.2],
  [4, 1.15, 0.05, 0.66, 0.2, 0.9, 0.4],
];
const ROSE = [
  [5, -0.15, 0.1, 1.1, 0.62, 0.92, 0],
  [5, 0.42, 0.1, 0.98, 0.56, 1.04, 0.5],
  [4, 0.9, 0.12, 0.86, 0.46, 0.9, 0.3],
  [3, 1.3, 0.1, 0.78, 0.3, 0.72, 0.6],
];
export function bloom(g, x, y, z, r, colour, kind = 'mum') {
  if (kind === 'leaf') {
    const c = shade(colour, 0.92);
    return g.at(x, y, z, 0, r, (g) =>
      g.ink('plain', colour).quad([0, 0, 0], [0.42, 0.16, 0.8], [0, 0.1, 1.9], [0, 0.02, 0.8], { two: true }).ink('plain', c).quad([0, 0, 0], [0, 0.02, 0.8], [0, 0.1, 1.9], [-0.42, 0.16, 0.8], { two: true }),
    ); // prettier-ignore
  }
  g.ink('plain', colour, { glow: 0.3 });
  if (!g.close || !g.shows(r * 0.25)) return g.ball(x, y, z, r, r * 0.75, r, 5);
  const deep = shade(colour, 0.62);
  // a body in shade, and on it rings of petals from the outside in, each a kite that stands steeper than the last
  g.ink('plain', deep, { glow: 0.2 }).ball(x, y - r * 0.1, z, r * 0.62, r * 0.5, r * 0.62, 6);
  return g.at(x, y, z, 0, r, (g) => {
    for (const [n, lie, from, to, wide, tone, start] of kind === 'rose' ? ROSE : MUM) {
      g.ink('plain', shade(colour, tone), { glow: 0.3 });
      for (let i = 0; i < n; i++) {
        const a = ((i + start) / n) * 2 * PI, [c, s] = [cos(a), sin(a)], [u, v] = [cos(lie), sin(lie)], w = wide, m = from + (to - from) * 0.62; // prettier-ignore
        // l out along the petal, q across, h how far its rim is cupped up
        const p = (l, q, h) => [l * u * c - h * v * c - q * s, l * v + h * u + 0.1, l * u * s - h * v * s + q * c];
        g.quad(p(from, 0, 0), p(m, w, 0.12), p(to, 0, 0.02), p(m, -w, 0.12), { two: true });
      }
    }
  });
}

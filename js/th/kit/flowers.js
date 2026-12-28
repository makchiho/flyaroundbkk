// Flowers by the hundred, for buckets, arches, vases and sacks: no dearer than a ball of the same size, but with petals.
//   mound(g, x, y, z, r, h, colour, n)   a heap or bunch of n heads for whoever stands a few metres off
//   bloom(g, x, y, z, r, colour, kind)   a head that looks up; kind: 'mum' (chrysanthemum, marigold), 'rose', 'leaf' (a leaf that points away)
//                                        to let it look another way: g.at(x, y, z, turn, 1, (g) => bloom(g.tilt(a), 0, 0, 0, r, colour))
// The great ones, to be looked at one by one, are in halls.js: marigold(), bud() (lotus)
import { COPY } from './mats.js';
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
  // the colour of a copy is a mark and no colour: it cannot be mixed, so its tones are made of shadow
  const own = colour === COPY,
    deep = own ? COPY : shade(colour, 0.62);
  // a body in shade, and on it rings of petals from the outside in, each a kite that stands steeper than the last
  g.ink('plain', deep, { glow: 0.2 }).ball(x, y - r * 0.1, z, r * 0.62, r * 0.5, r * 0.62, 6);
  return g.at(x, y, z, 0, r, (g) => {
    for (const [n, lie, from, to, wide, tone, start] of kind === 'rose' ? ROSE : MUM) {
      g.ink('plain', own ? COPY : shade(colour, tone), { glow: 0.3 });
      for (let i = 0; i < n; i++) {
        const a = ((i + start) / n) * 2 * PI, [c, s] = [cos(a), sin(a)], [u, v] = [cos(lie), sin(lie)], w = wide, m = from + (to - from) * 0.62; // prettier-ignore
        // l out along the petal, q across, h how far its rim is cupped up
        const p = (l, q, h) => [l * u * c - h * v * c - q * s, l * v + h * u + 0.1, l * u * s - h * v * s + q * c];
        g.quad(
          p(from, 0, 0),
          p(m, w, 0.12),
          p(to, 0, 0.02),
          p(m, -w, 0.12),
          own ? { two: true, ao: tone / 1.08 } : { two: true },
        );
      }
    }
  });
}
/** many heads seen from a few metres: a dome r wide and h high of small tilted flecks, each in its own tone; four triangles a head and 18 for the shade between them. The colour may be COPY */
export function mound(g, x, y, z, r, h, colour, n = 16) {
  g.ink('plain', colour, { glow: 0.3 });
  // from afar the heap itself is the flowers, with a few heads that break its outline
  const far = !g.level && n > 6;
  if (far) n = Math.ceil(n / 4);
  const size = (1.25 * r) / Math.sqrt(far ? n * 2 : n);
  // what one sees between them: the same flowers in the shade
  for (let k = 0; k < 6; k++) {
    const p = (i, o, u) => [x + r * o * cos((i * PI) / 3), y + h * u, z + r * o * sin((i * PI) / 3)];
    g.tri([x, y + h * 0.88, z], p(k + 1, 0.72, 0.6), p(k, 0.72, 0.6), { ao: far ? 0.9 : 0.5 }).quad(
      p(k, 0.72, 0.6),
      p(k + 1, 0.72, 0.6),
      p(k + 1, 0.95, -0.02),
      p(k, 0.95, -0.02),
      { ao: far ? 0.75 : 0.45 },
    );
  }
  for (let i = 0; i < n; i++) {
    const v = 1 - (0.92 * (i + 0.5)) / n,
      a = i * 2.39996,
      f = Math.sqrt(1 - v * v),
      [cx, cy, cz] = [x + r * f * cos(a), y + h * v, z + r * f * sin(a)],
      tone = 0.68 + (0.32 * ((i * 7) % 5)) / 4,
      rim = [0, 1, 2, 3].map((k) => {
        const b = a + (k * PI) / 2 + i, [out, side] = [cos(b - a), sin(b - a)]; // prettier-ignore
        return [
          cx + size * (out * v * cos(a) - side * sin(a)),
          cy - size * (out * f * (h / r) + 0.42),
          cz + size * (out * v * sin(a) + side * cos(a)),
        ];
      });
    for (let k = 0; k < 4; k++) g.tri([cx, cy, cz], rim[(k + 1) % 4], rim[k], { ao: tone * (k % 2 ? 0.86 : 1) });
  }
  return g;
}

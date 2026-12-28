// The yellow flag of the temples with the wheel of the teaching on it, hanging from its pole in a light wind: folds, and the free end sinks.
// Used at Wat Phra Yai and Wat Plai Laem.
const { sin, cos, PI } = Math;
export function templeFlag(g, h = 6, w = 1.5) {
  const H = w * 0.7,
    // a point of the cloth, a along and b up from 0 to 1, and how far before the cloth it lies
    on = (a, b, out = 0) => [
      0.03 + w * (0.9 * a - 0.05 * a * a),
      h - 0.08 - H * (1 - b) - 0.34 * w * a ** 1.5 - 0.05 * w * a * sin(5 * b + 1),
      0.13 * a ** 0.7 * sin(8.6 * a + 1.5 * b) + out,
    ],
    stir = (a) => 0.85 * a;
  g.push().solid(false).ink('steel').tube([[0, 0, 0, 0.035], [0, h, 0, 0.025]], 6); // prettier-ignore
  g.ink('gold').ball(0, h + 0.05, 0, 0.055, 0.08, 0.055, 8);
  g.ink('cloth', 0xf0b020).sheet((u, v) => on(u, v), 14, 5, { thick: 0.004, p: stir });
  if (g.level) {
    g.ink('cloth', 0xa82418);
    const R = 0.36,
      wheel = (t, r, s) => on(0.5 + (s * r * R * H * sin(t)) / w, 0.5 + r * R * cos(t), s > 0 ? 0.012 : -0.016),
      band = (from, to, r0, r1, n) => {
        for (const s of [1, -1]) {
          const at = (u, v) => [from(v) + (to(v) - from(v)) * u, r0 + (r1 - r0) * v];
          g.sheet((u, v) => wheel(...at(u, v), s), n, 1, {
            E: false,
            p: (u, v) => stir(0.5 + (s * at(u, v)[1] * R * H * sin(at(u, v)[0])) / w),
          });
        }
      };
    band(() => 0, () => 2 * PI, 0.8, 1, 24); // prettier-ignore
    band(() => 0, () => 2 * PI, 0.02, 0.24, 8); // prettier-ignore
    for (let k = 0; k < 8; k++) band((v) => (k * PI) / 4 - 0.05 / (0.2 + 0.62 * v), (v) => (k * PI) / 4 + 0.05 / (0.2 + 0.62 * v), 0.2, 0.82, 1); // prettier-ignore
  }
  return g.pop();
}

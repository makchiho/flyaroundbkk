// Bougainvillea out of a tub: three stems that rise and hang over, with leaves near the stem and paper-thin flowers in bunches at the ends.
const { sin, cos, PI, floor } = Math;
const any = (n, k) => { const x = sin(n * 91.3 + k * 47.7) * 43758.5453; return x - floor(x); }; // prettier-ignore
export function bougainvillea(g, seed = 1) {
  g.solid(false);
  const n = g.close ? 30 : g.fine ? 16 : 7, big = g.close ? 1 : g.fine ? 1.35 : 2.2, PINK = [0xd83a8a, 0xe85aa4, 0xc02a78]; // prettier-ignore
  for (let b = 0; b < 9; b++) {
    const a = b * 2.4 + seed, far = 0.55 + 0.75 * any(b, seed), top = 2.2 + 1.2 * any(b, seed + 1), hang = 0.9 * any(b, seed + 2); // prettier-ignore
    const at = (t) => [cos(a) * far * t * t * 1.1, 0.5 + (top - 0.5) * sin((t * PI) / 1.75) - hang * t * t * t, sin(a) * far * t * t * 0.7]; // prettier-ignore
    if (g.fine) g.ink('teak', 0x6a5238, { age: 0.6 }).tube([0, 0.35, 0.7, 1].map((t) => [...at(t), 0.03 - 0.022 * t]), 4, { caps: false }); // prettier-ignore
    for (let i = 0; i < n; i++) {
      const t = 0.3 + 0.7 * Math.sqrt((i + 0.5) / n), p = at(t), k = b * 40 + i, w = 0.075 * big * (0.8 + 0.6 * any(k, 5)), s = 0.2 + 0.08 * t; // prettier-ignore
      const c = [p[0] + s * (any(k, 1) - 0.5) * 2, p[1] + s * (any(k, 2) - 0.5) * 2, p[2] + s * (any(k, 3) - 0.5) * 2]; // prettier-ignore
      const u = any(k, 6) * 2 * PI, v = (any(k, 7) - 0.3) * 1.4, X = [cos(u) * w, 0, sin(u) * w], Y = [-sin(u) * sin(v) * w * 1.25, cos(v) * w * 1.25, cos(u) * sin(v) * w * 1.25]; // prettier-ignore
      const Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([e, f]) => c.map((q, d) => q + X[d] * e * (f > 0 ? 0.55 : 1) + Y[d] * f)); // prettier-ignore
      const flower = any(k, 8) < t * 0.95;
      g.ink('plain', flower ? PINK[k % 3] : [0x4a7a34, 0x3c6a2c, 0x5a8a3c][k % 3], { glow: flower ? 0.75 : 0.9 });
      g.quad(...Q, { E: false }).quad(...Q.reverse(), { E: false });
    }
  }
  return g.solid(true);
}

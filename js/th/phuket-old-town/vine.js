// Bougainvillea out of a tub: stems that rise and hang over, leaves near the stem and, towards the ends, bunches of thin flowers: three
// bracts each, folded along the middle, so that every one of them has a light and a shaded half.
const { sin, cos, PI, floor, sqrt } = Math;
const any = (n, k) => { const x = sin(n * 91.3 + k * 47.7) * 43758.5453; return x - floor(x); }; // prettier-ignore
export function bougainvillea(g, seed = 1) {
  g.solid(false);
  const bunches = g.close ? 19 : g.fine ? 11 : 5, each = g.close ? 7 : g.fine ? 5 : 3, big = g.close ? 1 : g.fine ? 1.3 : 2.4, PINK = [0xb8286e, 0xc83a82, 0xa81f60, 0xd0508e], LEAF = [0x3f6a2c, 0x345a26, 0x4c7a34]; // prettier-ignore
  // a pointed leaf or bract from o along d, l long and folded by its keel
  const blade = (o, u, v, l, fold) => {
    const D = [cos(u) * cos(v), sin(v), sin(u) * cos(v)], S = [-sin(u), 0, cos(u)], N = [D[1] * S[2], D[2] * S[0] - D[0] * S[2], -D[1] * S[0]]; // prettier-ignore
    const at = (t, s, n) => o.map((q, i) => q + (D[i] * t + S[i] * s + N[i] * n) * l),
      a = at(0, 0, 0), b = at(1, 0, 0), L = at(0.42, 0.33, fold), R = at(0.42, -0.33, fold); // prettier-ignore
    g.tri(a, L, b).tri(a, b, R).tri(a, b, L).tri(a, R, b);
  };
  for (let b = 0; b < 11; b++) {
    const a = b * 2.4 + seed, far = 0.5 + 0.75 * any(b, seed), top = 1.9 + 1.3 * any(b, seed + 1), hang = 1.0 * any(b, seed + 2); // prettier-ignore
    const at = (t) => [cos(a) * far * t * t * 1.1, 0.5 + (top - 0.5) * sin((t * PI) / 1.75) - hang * t * t * t, sin(a) * far * t * t * 0.7]; // prettier-ignore
    if (g.fine) g.ink('teak', 0x6a5238, { age: 0.6 }).tube([0, 0.35, 0.7, 1].map((t) => [...at(t), 0.026 - 0.02 * t]), 4, { caps: false }); // prettier-ignore
    for (let i = 0; i < bunches; i++) {
      const t = 0.26 + 0.74 * sqrt((i + 0.6) / bunches), p = at(t), k = b * 40 + i, s = 0.13 + 0.1 * t; // prettier-ignore
      const c = [p[0] + s * (any(k, 1) - 0.5) * 2, p[1] + s * (any(k, 2) - 0.5) * 2, p[2] + s * (any(k, 3) - 0.5) * 2], bloom = any(k, 8) < t * 1.05 - 0.12; // prettier-ignore
      for (let j = 0; j < each; j++) {
        const q = k * 9 + j, leaf = !bloom || j === each - 1; // prettier-ignore
        g.ink('plain', leaf ? LEAF[q % 3] : PINK[(k + (j >> 1)) % 4], { glow: leaf ? 0.5 : 0.55 });
        const o = c.map((v, i) => v + 0.09 * (any(q, 4 + i) - 0.5) * big);
        blade(o, any(q, 9) * 2 * PI, (any(q, 10) - 0.35) * 1.9, (leaf ? 0.1 : 0.075) * big * (0.75 + 0.5 * any(q, 11)), 0.13);
      }
    }
  }
  return g.solid(true);
}

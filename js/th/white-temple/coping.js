// The stones on the wall of a pond: slabs of white plaster over brick, each a little different, with open joints, a round nose that stands out
// over the water, and the green line the water leaves under it.
//   coping(g, plan, y, wide, long)   plan: outline [[x, z], ...] of the water, y: top of the wall, wide: of the wall, long: of a stone
const { hypot, max, round, sin } = Math;
const THICK = 0.065, OVER = 0.05, GAP = 0.007; // prettier-ignore
export function coping(g, plan, y, wide, long = 1.15) {
  const sum = plan.reduce((a, p, i) => ((q) => a + p[0] * q[1] - q[0] * p[1])(plan[(i + 1) % plan.length]), 0),
    ring = sum > 0 ? plan : [...plan].reverse(),
    n = ring.length;
  // the way out of the pond at each corner, long enough that the stones keep their width there
  const out = ring.map((b, i) => {
    const a = ring[(i + n - 1) % n], c = ring[(i + 1) % n], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], l = hypot(...u) || 1, m = hypot(...v) || 1; // prettier-ignore
    const p = [u[1] / l, -u[0] / l], q = [v[1] / m, -v[0] / m], k = max(0.5, 1 + p[0] * q[0] + p[1] * q[1]); // prettier-ignore
    return [(p[0] + q[0]) / k, (p[1] + q[1]) / k];
  });
  g.push();
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n], d = out[i], e = out[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]), m = max(1, round(l / long)); // prettier-ignore
    if (l < 0.05) continue;
    // t along the edge, s metres out from the water's side of the wall (it stands inside the outline), h over the wall
    const at = (t, s, h) => [a[0] + (b[0] - a[0]) * t + (d[0] + (e[0] - d[0]) * t) * (s - wide), y + h, a[1] + (b[1] - a[1]) * t + (d[1] + (e[1] - d[1]) * t) * (s - wide)]; // prettier-ignore
    g.solid(false).ink('wash', 0xa3a78a, { age: 0.8 });
    g.quad(at(1, -0.025, -0.3), at(0, -0.025, -0.3), at(0, -0.025, -0.012), at(1, -0.025, -0.012));
    g.solid(true);
    for (let k = 0; k < m; k++) {
      const p = k / m + GAP / l, q = (k + 1) / m - GAP / l, r = sin(i * 12.9 + k * 78.2) * 43758.5, h = r - Math.floor(r); // prettier-ignore
      const T = THICK + 0.006 * (h - 0.5), v = 0.9 + 0.1 * h, C = [0xec, 0xe8, 0xdd].reduce((s, c) => s * 256 + round(c * v), 0); // prettier-ignore
      g.ink('wash', C, { age: 0.25 + 0.35 * h });
      const S = g.fine || g.close ? [[-OVER, 0], [-OVER, T * 0.55], [-OVER + 0.012, T * 0.85], [-OVER + 0.035, T], [wide + 0.02, T], [wide + 0.035, T * 0.7], [wide + 0.035, -0.05]] : [[-OVER, 0], [-OVER, T], [wide + 0.035, T], [wide + 0.035, -0.05]]; // prettier-ignore
      for (let j = 1; j < S.length; j++) g.quad(at(q, ...S[j - 1]), at(p, ...S[j - 1]), at(p, ...S[j]), at(q, ...S[j]));
    }
  }
  return g.pop();
}

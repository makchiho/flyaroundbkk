// Water lilies for still ponds of the north: round leaves that lie on the water in families, here and there a flower.
//   lilies(P, name, pond, y, { every, reach, open, seed })   along the edges of an outline [[x, z], ...] whose water lies at y; they grow out to
//   `reach` metres from the bank; open(x, z): true where the water is to stay free
const { cos, sin, hypot, PI, max, min } = Math;
const bank = (x, z, P) => {
  let d = 1e9;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[j], b = P[i], u = b[0] - a[0], v = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1))); // prettier-ignore
    d = min(d, hypot(x - a[0] - u * t, z - a[1] - v * t));
  }
  return d;
};
export const leaf = (g) => {
  // a disc with a notch, its rim lifted a little
  const n = g.fine ? 11 : 5, a = (i) => 0.25 + (i / n) * (2 * PI - 0.5); // prettier-ignore
  g.solid(false).ink('glaze', 0xff00ff, { age: 0.3 });
  for (let i = 0; i < n; i++) {
    const [p, q] = [a(i), a(i + 1)];
    g.tri([0, 0.012, 0], [cos(q) * 0.5, 0.004, sin(q) * 0.5], [cos(p) * 0.5, 0.004, sin(p) * 0.5], { E: false });
    if (g.close) g.quad([cos(p) * 0.5, 0.004, sin(p) * 0.5], [cos(q) * 0.5, 0.004, sin(q) * 0.5], [cos(q) * 0.53, 0.035, sin(q) * 0.53], [cos(p) * 0.53, 0.035, sin(p) * 0.53], { E: false }); // prettier-ignore
  }
  return g;
};
export const flower = (g) => {
  g.solid(false).ink('petal', 0xff00ff, { p: 1, glow: 0.3 });
  if (!g.fine) return g.tri([-0.12, 0.02, 0], [0.12, 0.02, 0], [0, 0.2, 0], { E: false });
  for (const [n, r, h, t] of g.close
    ? [
        [9, 0.17, 0.08, 0],
        [8, 0.13, 0.15, 20],
        [6, 0.07, 0.19, 10],
      ]
    : [
        [6, 0.16, 0.1, 0],
        [5, 0.09, 0.18, 30],
      ])
    // prettier-ignore
    g.ring(n, (g) => g.tri([-0.035, 0.03, 0.02], [0.035, 0.03, 0.02], [0, h, r], { E: false }), t);
  return g.ink('gold', undefined, { age: 0.1 }).ball(0, 0.08, 0, 0.03, 0.04, 0.03, 6);
};
export function lilies(
  P,
  name,
  pond,
  y,
  { every = 0.75, reach = 3.2, open = () => false, seed = 7, tint = [0xf4b8cc, 0xfbf3f0, 0xe87fa8] } = {},
) {
  const pads = [],
    flowers = [];
  P.scatter(pond, every, (x, z, q, r) => {
    const d = bank(x, z, pond),
      family = sin(x * 0.42 + seed) * sin(z * 0.37 + seed * 2) + 0.35 * sin(x * 1.3 + z * 0.9);
    const a = r(), b = r(), c = r(); // prettier-ignore
    if (d < 0.45 || d > reach * (0.5 + 0.5 * a) || family < 0.12 || open(x, z)) return;
    pads.push([x, y, z, b * 360, 0.5 + 0.55 * q, [0x355a2c, 0x446a32, 0x5c6a30, 0x2c5032][(c * 4) | 0], c * 0.3]);
    if (a > 0.84) flowers.push([x + 0.2, y + 0.02, z + 0.12, b * 360, 0.9 + 0.5 * c, tint[(c * 97) % tint.length | 0]]);
  }, { seed }); // prettier-ignore
  P.copies(name, { near: 26, close: 6, far: 200 }, leaf, pads);
  if (flowers.length) P.copies(name + ' in flower', { near: 26, close: 7, far: 160 }, flower, flowers);
}

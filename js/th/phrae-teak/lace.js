// The fretwork of the house: boards sawn through, painted the colour of cream. Each piece looks at +z and hangs from, or stands on, 0.
const { sin, cos, PI, hypot } = Math;
export const CREAM = 0xf1e8d2;
export const cream = (g, o) => g.ink('paint', CREAM, { age: 0.3, glow: 0.8, ...o });
const ring = (x, y, r, n, k = 1) =>
  Array.from({ length: n }, (_, i) => [x + r * cos((i / n) * 2 * PI), y + r * k * sin((i / n) * 2 * PI)]);
/** a drop: round below, pointed above, h high */
const drop = (x, y, h, n = 7) => [[x, y + h], ...Array.from({ length: n }, (_, i) => { const a = PI * (0.86 + (1.28 * i) / (n - 1)); return [x + 0.36 * h * cos(a), y + 0.36 * h + 0.36 * h * sin(a)]; })]; // prettier-ignore
export const PITCH = 0.42; // metres to one piece of the hanging lace
/** one piece of what hangs under the eaves: a pointed tongue between two half ones, pierced */
export function tongue(g, h = 0.36) {
  const a = PITCH / 2;
  cream(g);
  if (!g.fine) return g.plate([[-a, 0], [-a, -h * 0.42], [0, -h], [a, -h * 0.42], [a, 0]], 0, 0.03, { rim: false }); // prettier-ignore
  const P = [[-a, 0], [-a, -h * 0.5], [-a * 0.8, -h * 0.4], [-a * 0.62, -h * 0.5], [-a * 0.55, -h * 0.68], [-a * 0.3, -h * 0.76], [0, -h], [a * 0.3, -h * 0.76], [a * 0.55, -h * 0.68], [a * 0.62, -h * 0.5], [a * 0.8, -h * 0.4], [a, -h * 0.5], [a, 0]]; // prettier-ignore
  const n = g.close ? 8 : 5;
  return g.plate(P, 0, 0.028, { holes: [drop(0, -h * 0.72, h * 0.46, n), ring(-a * 0.62, -h * 0.24, h * 0.085, n), ring(a * 0.62, -h * 0.24, h * 0.085, n)] }); // prettier-ignore
}
/** a flat baluster 0.82 high, sawn from a board */
export function baluster(g) {
  cream(g);
  const h = 0.82;
  if (!g.fine) return g.quad([-0.055, 0, 0], [0.055, 0, 0], [0.055, h, 0], [-0.055, h, 0]).quad([0.055, 0, 0], [-0.055, 0, 0], [-0.055, h, 0], [0.055, h, 0]); // prettier-ignore
  const half = [[0.07, 0], [0.07, 0.07], [0.032, 0.11], [0.036, 0.2], [0.08, 0.3], [0.084, 0.41], [0.05, 0.52], [0.03, 0.6], [0.036, 0.68], [0.07, 0.74], [0.07, h]]; // prettier-ignore
  return g.plate([...half, ...half.map(([x, y]) => [-x, y]).reverse()], 0, 0.026, {
    holes: [drop(0, 0.27, 0.24, g.close ? 7 : 5)],
  });
}
/** what fills the corner between a post (at x = 0) and the beam over it (at y = 0): a quarter arch with a scroll, a wide */
export function corner(g, a = 0.85) {
  cream(g);
  const arc = (r, n) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * (PI / 2); return [a - r * cos(t), -a + r * sin(t)]; }); // prettier-ignore
  if (!g.fine) return g.plate([[0, 0], [0, -a], ...arc(a * 0.94, 3)], 0, 0.03, { rim: false }); // prettier-ignore
  const t = 0.035, line = (P, r) => g.tube(P.map(([x, y, k = 1]) => [x, y, 0, r * k]), g.sides(5, 3), { flat: 0.8, up: [0, 0, 1] }); // prettier-ignore
  line(arc(a * 0.96, 12), t * 0.8);
  const curl = (x, y, r, from, way, n) => line(Array.from({ length: n + 1 }, (_, i) => { const u = i / n, e = from + way * u * 2.9 * PI, k = r * (1 - 0.82 * u); return [x + k * cos(e), y + k * sin(e), 1 - 0.55 * u]; }), t * 0.6); // prettier-ignore
  const n = g.close ? 22 : 11;
  curl(a * 0.2, -a * 0.2, a * 0.17, PI * 1.2, 1, n);
  curl(a * 0.1, -a * 0.56, a * 0.085, 0, -1, n);
  curl(a * 0.56, -a * 0.1, a * 0.085, -PI / 2, 1, n);
  return line([[0, -a * 0.98], [a * 0.06, -a * 0.7], [a * 0.05, -a * 0.4]], t * 0.6); // prettier-ignore
}
/** a panel of open carving in its frame, w wide and h high, its foot at 0 */
export function open(g, w, h) {
  cream(g).ink('lattice', CREAM, { age: 0.2, glow: 0.8 });
  g.quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0]).quad(
    [w / 2, 0, 0],
    [-w / 2, 0, 0],
    [-w / 2, h, 0],
    [w / 2, h, 0],
  );
  cream(g);
  for (const y of [-0.02, h - 0.03]) g.box(0, y, 0, w, 0.05, 0.05, { under: true });
  return g;
}
/** A gable: half its width a, tall at the ridge. A half sun over the beam, its rays sawn slats, open carving round it, a king post with a drop */
export function gable(g, a, tall) {
  const at = (y) => a * (1 - y / tall), R = tall * 0.56, y0 = 0.13; // prettier-ignore
  g.ink('lattice', CREAM, { age: 0.2, glow: 0.85 });
  for (const s of [0, 180]) g.at(0, 0, s ? -0.05 : -0.03, s, 1, (g) => g.tri([-a, 0, 0], [a, 0, 0], [0, tall, 0], { E: false }));
  cream(g).box(0, -0.12, 0, 2 * a, 0.26, 0.12, { under: true });
  if (!g.fine) return g;
  // rays
  const n = g.close ? 17 : 11, b = R * 0.3; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const t = PI * ((i + 0.5) / n), w = (PI * R) / n / 2.9, c = cos(t), s = sin(t), at2 = (r, k) => [r * c - k * s, y0 + r * s + k * c]; // prettier-ignore
    g.plate([at2(b, -w * 0.45), at2(R * 0.9, -w), at2(R * 0.97, -w * 0.7), at2(R * 1.04, 0), at2(R * 0.97, w * 0.7), at2(R * 0.9, w), at2(b, w * 0.45)], 0.02, 0.03, { back: false }); // prettier-ignore
  }
  const bow = (r, w) => g.tube(Array.from({ length: (g.close ? 24 : 12) + 1 }, (_, i, A = g.close ? 24 : 12) => [r * cos((PI * i) / A), y0 + r * sin((PI * i) / A), 0.04, w]), g.sides(6, 4), { up: [0, 0, 1] }); // prettier-ignore
  bow(b, 0.05);
  bow(R * 1.06, 0.045);
  // scrolls in the two corners and over the sun
  const curl = (x, y, r, from, way) => { const m = g.close ? 26 : 12; g.tube(Array.from({ length: m + 1 }, (_, i) => { const u = i / m, e = from + way * u * 3.1 * PI, k = r * (1 - 0.84 * u); return [x + k * cos(e), y + k * sin(e), 0.035, 0.034 * (1 - 0.5 * u)]; }), g.sides(5, 3), { up: [0, 0, 1] }); }; // prettier-ignore
  for (const s of [-1, 1]) {
    const x = R * 1.06 + (a - R * 1.06) * 0.34;
    if (a - R > 0.5) curl(s * x, y0 + at(0) * 0.09, a * 0.085, s > 0 ? PI : 0, -s);
    curl(s * a * 0.16, y0 + R * 1.06 + tall * 0.09, tall * 0.065, s > 0 ? PI : 0, -s);
  }
  // the post down from the ridge, turned, with its drop
  g.at(0, 0, 0.05, 0, 1, (g) => g.round([[0, tall * 0.62], [0.05, tall * 0.65], [0.085, tall * 0.7], [0.04, tall * 0.74], [0.055, tall * 0.8], [0.055, tall * 0.98]], 10)); // prettier-ignore
  return g;
}
/** boards along the two slopes of a gable with lace hanging from them, and the spike on its peak */
export function verge(g, a, tall) {
  const l = hypot(a, tall), turn = (Math.atan2(tall, a) * 180) / PI; // prettier-ignore
  for (const s of [-1, 1]) {
    cream(g).beam([s * a, 0, 0], [0, tall, 0], 0.07, 0.2, { ends: false });
    if (!g.fine) continue;
    const n = Math.round(l / 0.34);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      g.push().move(s * a * (1 - u), tall * u - 0.09, 0.02).roll(-s * turn).size((l / n / PITCH) * 1.02, 0.8, 1); // prettier-ignore
      tongue(g, 0.27);
      g.pop();
    }
  }
  return cream(g).at(0, tall - 0.02, 0, 0, 1, (g) => g.round([[0.07, 0], [0.09, 0.12], [0.04, 0.2], [0.075, 0.34], [0.035, 0.46], [0.02, 0.9], [0, 1.15]], g.sides(9, 4))); // prettier-ignore
}

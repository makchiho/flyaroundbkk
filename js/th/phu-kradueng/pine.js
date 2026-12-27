// The pine at the edge: grown aslant by the wind, its boughs in flat layers towards the drop. Shape guessed.
const { sin, cos, PI, hypot, min } = Math;
const dice = (k) => ((v) => v - Math.floor(v))(sin(k * 127.1 + 11.7) * 43758.5453);
const at = (P, t) => {
  const f = min(P.length - 1.001, t * (P.length - 1)), i = Math.floor(f), u = f - i; // prettier-ignore
  return [0, 1, 2, 3].map((k) => P[i][k] + (P[i + 1][k] - P[i][k]) * u);
};
/** x is the side of the drop */
export function* pine(g) {
  const T = [[0, -0.6, 0, 0.42], [0.1, 0.5, 0, 0.33], [0.5, 2.2, 0.1, 0.27], [0.9, 4.0, 0.3, 0.24], [1.7, 5.8, 0.2, 0.2], [2.1, 7.4, -0.1, 0.17], [2.9, 9.0, 0, 0.12], [3.3, 10.3, 0.2, 0.07], [3.5, 11.2, 0.2, 0.03]]; // prettier-ignore
  g.ink('teak', 0x5a4636, { age: 0.8, q: 1 }).tube(T, g.fine ? 11 : 6);
  if (g.fine)
    for (const a of [0.4, 2.2, 4.1, 5.4])
      g.tube(
        [
          [0, 0.25, 0, 0.2],
          [cos(a) * 0.7, 0.02, sin(a) * 0.7, 0.13],
          [cos(a + 0.3) * 1.7, -0.16, sin(a + 0.3) * 1.7, 0.05],
        ],
        6,
      ); // the roots grip the rock
  const tufts = [];
  for (let i = 0; i < 19; i++) {
    const t = 0.36 + 0.62 * (i / 18), o = at(T, t), a = i * 2.4 + dice(i) * 0.7, lee = 0.72 + 0.5 * cos(a), l = (4.9 - 4.0 * (t - 0.36) / 0.62) * lee * (0.75 + 0.5 * dice(i + 40)); // prettier-ignore
    const B = [0, 0.35, 0.7, 1].map((u) => [o[0] + cos(a + 0.25 * u) * l * u, o[1] + l * (0.1 * u + 0.16 * u * u) - 0.1 * u, o[2] + sin(a + 0.25 * u) * l * u, 0.085 * (1 - 0.8 * u) * (1.3 - t)]); // prettier-ignore
    g.ink('teak', 0x63503e, { age: 0.7, q: 1 }).tube(B, g.fine ? 6 : 4);
    const n = Math.max(3, Math.round(l * 3.6));
    for (let k = 0; k < n; k++) {
      const u = 0.38 + (0.62 * (k + 0.5)) / n, p = at(B, u), s = (k % 2 ? 1 : -1) * (0.35 + 0.75 * (1 - u)) * (0.4 + 0.25 * l), q = [p[0] - sin(a) * s, p[1] + 0.22 + 0.15 * dice(i * 9 + k), p[2] + cos(a) * s]; // prettier-ignore
      if (g.fine) g.tube([p, [...q.slice(0, 3), 0.012]], 3);
      tufts.push(q, [p[0], p[1] + 0.3, p[2]]);
    }
    tufts.push(B[3]);
  }
  yield;
  // tufts of long needles that point up and outward
  let m = 0;
  for (const [x, y, z] of tufts) {
    const n = g.close ? 46 : g.fine ? 22 : 9, l = 0.44 + 0.18 * dice(m), w = g.close ? 0.02 : g.fine ? 0.045 : 0.11; // prettier-ignore
    g.ink('leaf', [0x4c6e34, 0x5c803c, 0x44642f, 0x6b8c42][m % 4]);
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + m, e = -0.15 + 1.35 * ((i + 0.5) / n), c = cos(e) * l * (0.8 + 0.4 * dice(i + m * 7)), Y = sin(e) * l, s = sin(a), k = cos(a); // prettier-ignore
      const bx = x + (dice(i * 3 + m) - 0.5) * 0.5, by = y + (dice(i * 5 + m) - 0.5) * 0.22, bz = z + (dice(i * 7 + m) - 0.5) * 0.5; // prettier-ignore
      const A = [bx - s * w, by, bz + k * w], B = [bx + s * w, by, bz - k * w], C = [bx + k * c, by + Y, bz + s * c]; // prettier-ignore
      g.tri(A, B, C).tri(B, A, C);
    }
    if (++m % 60 === 0) yield;
  }
}
void [PI, hypot];

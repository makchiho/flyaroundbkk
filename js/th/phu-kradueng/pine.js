// The pine at the edge (Pinus kesiya): the wind has bent it towards the drop. A long bare stem, reddish where the bark flakes off, few crooked
// boughs that fork, and the needles in round clumps at their ends, with sky between them. Its shape is guessed.
const { sin, cos, min, max, hypot, round } = Math;
const dice = (k) => ((v) => v - Math.floor(v))(sin(k * 127.1 + 11.7) * 43758.5453);
const at = (P, t) => {
  const f = min(P.length - 1.001, t * (P.length - 1)), i = Math.floor(f), u = f - i; // prettier-ignore
  return [0, 1, 2, 3].map((k) => P[i][k] + (P[i + 1][k] - P[i][k]) * u);
};
// boughs: where on the stem (0..1), the way they go (0 the drop, degrees), how long, how steeply they rise
const BOUGHS = [[0.44, 24, 3.7, 0.16], [0.5, 205, 1.9, 0.3], [0.56, -62, 3.0, 0.3], [0.61, 100, 2.7, 0.24], [0.68, 8, 3.3, 0.42], [0.73, 168, 2.3, 0.5], [0.78, -110, 2.5, 0.5], [0.84, 58, 2.3, 0.62], [0.88, -28, 2.1, 0.75], [0.93, 190, 1.6, 0.9], [0.97, 110, 1.2, 1.1]]; // prettier-ignore
/** x is the side of the drop */
export function* pine(g) {
  const T = [[0, -0.6, 0, 0.44], [0.08, 0.4, 0.02, 0.34], [0.35, 1.7, 0.12, 0.28], [0.95, 3.1, 0.2, 0.255], [1.75, 4.5, 0.05, 0.23], [2.3, 5.9, -0.2, 0.2], [2.55, 7.3, -0.22, 0.17], [3.05, 8.6, 0.02, 0.13], [3.75, 9.7, 0.18, 0.085], [4.2, 10.5, 0.1, 0.04]]; // prettier-ignore
  const sides = g.fine ? 11 : 6;
  // grey and cracked below, rust-red above
  g.ink('bark', 0x5c4a3c, { age: 0.9, q: 1 }).tube(T.slice(0, 5), sides);
  g.ink('bark', 0x8e5636, { age: 0.6, q: 1 }).tube(T.slice(3), sides);
  if (g.fine) {
    for (const a of [0.4, 2.2, 4.1, 5.4]) g.ink('bark', 0x5c4a3c, { age: 0.9, q: 1 }).tube([[0, 0.25, 0, 0.2], [cos(a) * 0.7, 0.02, sin(a) * 0.7, 0.13], [cos(a + 0.3) * 1.7, -0.16, sin(a + 0.3) * 1.7, 0.05]], 6); // prettier-ignore
    // what is left of the lower boughs
    for (const [t, a, l] of [[0.24, 2.6, 0.5], [0.33, -0.8, 0.8], [0.39, 1.9, 0.45]]) { const o = at(T, t); g.tube([[...o.slice(0, 3), 0.06], [o[0] + cos(a) * l, o[1] + 0.12, o[2] + sin(a) * l, 0.025]], 5); } // prettier-ignore
  }
  const clumps = [[4.25, 10.75, 0.1, 0.95]]; // x, y, z, how wide
  BOUGHS.forEach(([t, deg, l, rise], i) => {
    const o = at(T, t), a = (deg * Math.PI) / 180, r = o[3] * 0.5; // prettier-ignore
    // a point of the bough: it sags first, turns up towards the light and never runs straight
    const B = [0, 0.2, 0.45, 0.7, 1].map((u, k) => {
      const w = a + (k ? 0.5 * (dice(i * 7 + k) - 0.5) : 0), d = l * u; // prettier-ignore
      return [o[0] + cos(w) * d, o[1] + d * rise * (0.35 + 0.65 * u) + 0.22 * l * u ** 3 + 0.16 * (dice(i * 5 + k) - 0.5) * u, o[2] + sin(w) * d, max(0.018, r * (1 - 0.75 * u))]; // prettier-ignore
    });
    g.ink('bark', 0x7e5038, { age: 0.6, q: 1 }).tube(B, g.fine ? 6 : 4);
    clumps.push([B[4][0], B[4][1] + 0.12, B[4][2], 0.62 + 0.2 * l * (0.7 + 0.4 * dice(i + 60))]);
    // two or three forks, each with a clump of its own
    const n = l > 2.2 ? 3 : 2;
    for (let k = 0; k < n; k++) {
      const u = 0.42 + 0.42 * (k / n) + 0.1 * dice(i * 3 + k), p = at(B, u), side = (k + i) % 2 ? 1 : -1, w = a + side * (0.45 + 0.4 * dice(i + k * 9)), e = l * (0.3 + 0.2 * dice(i * 11 + k)); // prettier-ignore
      const q = [p[0] + cos(w) * e, p[1] + e * (0.12 + 0.35 * dice(i + k * 13)), p[2] + sin(w) * e];
      g.tube([p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.06, (p[2] + q[2]) / 2, p[3] * 0.6], [...q, 0.014]], g.fine ? 5 : 3);
      clumps.push([q[0], q[1] + 0.1, q[2], 0.5 + 0.35 * dice(i * 17 + k) + 0.05 * l]);
    }
  });
  yield;
  // a clump is a flattened ball of tufts, a tuft a brush of long needles that points away from the middle and up
  let m = 0;
  for (const [X, Y, Z, R] of clumps) {
    const many = max(4, round(R * R * (g.fine ? 34 : 17)));
    for (let j = 0; j < many; j++, m++) {
      const h = 1 - 1.35 * ((j + 0.5) / many), s0 = Math.sqrt(1 - h * h), b = j * 2.39996 + X * 9, d = R * (0.62 + 0.38 * dice(m)); // prettier-ignore
      const o = [cos(b) * s0, h * 0.62, sin(b) * s0], x = X + o[0] * d, y = Y + o[1] * d, z = Z + o[2] * d; // prettier-ignore
      if (g.close) g.ink('bark', 0x7a5a42, { q: 1 }).tube([[X, Y - 0.1, Z, 0.012], [x, y, z, 0.007]], 3, { caps: false }); // prettier-ignore
      const n = g.close ? 22 : g.fine ? 11 : 7, w = g.close ? 0.013 : g.fine ? 0.028 : 0.07, L = 0.27 + 0.1 * dice(m + 5); // prettier-ignore
      g.ink('leaf', h > 0.2 ? [0x55753a, 0x4c6c34, 0x64823e][m % 3] : [0x3c562b, 0x456030][m % 2]);
      for (let i = 0; i < n; i++) {
        // round about the way out of the clump, tilted up
        const e = i * 2.39996 + m, f = 0.95 * Math.sqrt((i + 0.5) / n); // prettier-ignore
        let v = [o[0] + cos(e) * f, o[1] + 0.45 + 0.6 * f * sin(e * 1.7 + m), o[2] + sin(e) * f];
        const l = (L * (0.8 + 0.4 * dice(i + m * 7))) / (hypot(...v) || 1);
        v = v.map((c) => c * l);
        const k = hypot(v[0], v[2]) || 1, sx = (-v[2] / k) * w, sz = (v[0] / k) * w; // prettier-ignore
        const A = [x - sx, y, z - sz], B = [x + sx, y, z + sz], C = [x + v[0], y + v[1], z + v[2]]; // prettier-ignore
        g.tri(A, B, C).tri(B, A, C);
      }
      if (m % 40 === 39) yield;
    }
  }
}

// The flame of Lanna carving: a blade with a ridge down its middle that bends one way and then the other, and smaller ones that curl out of its
// sides. Drawn 1 m high, 1 wide and 1 thick, to be set many times with P.copies(): the size of a copy is [wide, high, thick].
const { sin, cos, hypot, max, min, PI } = Math;
// a blade along points [x, y, half its width], its ridge d deep, both sides
function blade(g, L, d) {
  const n = L.length,
    row = L.map(([x, y, w], i) => {
      const a = L[max(0, i - 1)], b = L[min(n - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; // prettier-ignore
      return {
        l: [x - u[0] * w, y - u[1] * w],
        r: [x + u[0] * w, y + u[1] * w],
        m: [x + u[0] * w * 0.12, y + u[1] * w * 0.12],
        z: d * min(1, w * 5 + 0.05),
      };
    });
  for (let i = 0; i + 1 < n; i++) {
    const a = row[i], b = row[i + 1], tip = L[i + 1][2] < 1e-3; // prettier-ignore
    for (const s of [1, -1]) {
      const P = (q, z) => [q[0], q[1], z * s];
      for (const [p, q] of s > 0 ? [['l', 'm'], ['m', 'r']] : [['m', 'l'], ['r', 'm']]) {
        const z = (r, k) => (k === 'm' ? r.z : 0.02);
        tip
          ? g.tri(P(a[p], z(a, p)), P(a[q], z(a, q)), P(b.m, 0.01), { E: false })
          : g.quad(P(a[p], z(a, p)), P(a[q], z(a, q)), P(b[q], z(b, q)), P(b[p], z(b, p)), { E: false });
      } // prettier-ignore
    }
  }
}
// where the middle of the great blade runs, and how wide it is there
const mid = (t) => [0.2 * sin(t * PI * 1.25) - 0.02 + 0.42 * max(0, t - 0.55) ** 1.4 * 1.6, t],
  half = (t) => 0.25 * (1 - t) ** 0.62 * (0.72 + 0.28 * sin(min(1, t * 2.6) * PI));
/** one flame that bends to +x. The ink is chosen before */
export function flame(g) {
  if (!g.fine) return g.tri([-0.3, 0, 0], [0.32, 0, 0], [0.3, 1, 0], { E: false }).tri([-0.3, 0, 0], [0.12, 0.62, 0], [-0.34, 0.5, 0], { E: false }); // prettier-ignore
  const n = g.close ? 9 : 5;
  blade(g, Array.from({ length: n + 1 }, (_, i) => [...mid(i / n), i === n ? 0 : half(i / n)]), 0.36); // prettier-ignore
  // tongues: from what height, to which side, how long
  const T = [[0.02, -1, 0.42], [0.1, 1, 0.36], [0.26, -1, 0.36], [0.36, 1, 0.3], [0.52, -1, 0.24], [0.6, 1, 0.17]]; // prettier-ignore
  for (const [t, s, l] of g.close ? T : [T[0], T[1], T[2], T[3]]) {
    const [x, y] = mid(t), m = g.close ? 6 : 3; // prettier-ignore
    let px = x + s * half(t) * 0.35, py = y; // prettier-ignore
    const L = [];
    for (let i = 0; i <= m; i++) {
      const k = i / m,
        a = 0.25 + 1.25 * k + 0.9 * k * k; // sets out sideways, stands up, and curls back over at its tip
      L.push([px, py, i === m ? 0 : l * 0.2 * (1 - k) ** 0.7 + 0.008]);
      px += (s * cos(a) * l * 0.95) / m;
      py += (sin(a) * l * 1.05) / m + 0.004;
    }
    blade(g, L, 0.22);
  }
  return g;
}
/** A flame that licks: slender, swaying far to one side and back, its tip hooked, two smaller ones that part from it. 1 m high, set like flame() */
export function lick(g) {
  // it stands on [x, y], leaves at the angle a, h long; way: to which side it sways first
  const one = (x, y, a, h, way, w, d) => {
    const n = g.close ? 10 : g.fine ? 6 : 3, L = []; // prettier-ignore
    for (let i = 0; i <= n; i++) {
      const t = i / n, c = a + way * (0.58 * sin(t * PI * 1.8 + 0.3) - 1.1 * max(0, t - 0.68)); // prettier-ignore
      L.push([x, y, i === n ? 0 : w * (0.62 + 0.55 * sin(min(1, t * 1.9) * PI)) * (1 - t) ** 0.55]);
      x += (sin(c) * h) / n;
      y += (cos(c) * h) / n;
    }
    blade(g, L, d);
  };
  one(0, 0, -0.12, 1.12, 1, 0.105, 0.3);
  if (!g.fine) return g;
  one(0.03, 0.08, -0.62, 0.62, 1, 0.07, 0.22);
  one(0.06, 0.2, 0.62, 0.52, -1, 0.06, 0.2);
  return g;
}

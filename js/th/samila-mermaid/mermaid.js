// A mermaid of bronze, sitting: our own figure and our own pose, with a shawl over the breast, one hand over the eyes. 1.25 m from the seat to the crown.
// The seat is at y 0, she looks to +z, the tail falls to +x.
const { sin, cos, PI, exp, abs, hypot, floor, min, max } = Math;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; // prettier-ignore
/** A smooth skin over f(u, v) -> [x, y, z], u and v from 0 to 1; its outside is where du x dv points */
export function sheet(g, f, nu, nv, warp = (u) => u) {
  const id = [], e = 1e-3; // prettier-ignore
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const u = warp(i / nu), v = j / nv, p = f(u, v), n = cross(sub(f(u + e, v), f(u - e, v)), sub(f(u, v + e), f(u, v - e))), l = hypot(...n) || 1; // prettier-ignore
      id.push(g.v(p, n.map((q) => q / l), u, v)); // prettier-ignore
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = id[j * (nu + 1) + i], b = id[j * (nu + 1) + i + 1], c = id[(j + 1) * (nu + 1) + i + 1], d = id[(j + 1) * (nu + 1) + i]; // prettier-ignore
      (g.face(a, b, c), g.face(a, c, d));
    }
}
const bell = (x, w) => exp(-((x / w) ** 2)), step = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; // prettier-ignore
// the head, its middle at 0, the face to +z: an egg with a brow, closed lids, nose, lips and chin
export function head(u, v) {
  const t = (u - 0.5) * 2 * PI, y0 = -cos(v * PI), r = sin(v * PI), jaw = 1 - 0.3 * step(0.05, -0.95, y0); // prettier-ignore
  const x = 0.08 * r * sin(t) * jaw, y = 0.115 * y0 + 0.004, front = cos(t), back = front < 0 ? 1 : 0.94, X = abs(x); // prettier-ignore
  let z = 0.096 * r * cos(t) * back * (front > 0 ? 1 - 0.12 * step(0.1, -1, y0) : 1);
  if (front > 0.15) {
    const k = step(0.15, 0.5, front);
    z += k * (0.0045 * bell(y - 0.04, 0.012) * bell(X - 0.03, 0.028) - 0.0085 * bell(X - 0.031, 0.017) * bell(y - 0.021, 0.013) + 0.0065 * bell(X - 0.032, 0.0135) * bell(y - 0.0175, 0.0085)); // prettier-ignore
    z +=
      k *
      bell(x, 0.0085 + 0.006 * step(0.02, -0.014, y)) *
      step(-0.0215, -0.0135, y) *
      (0.004 + 0.0165 * step(0.045, -0.012, y)) *
      step(0.06, 0.03, y); // the nose // prettier-ignore
    z +=
      k * (0.0035 * bell(X - 0.0095, 0.006) * bell(y + 0.0135, 0.006) + 0.004 * bell(X - 0.043, 0.02) * bell(y + 0.012, 0.022)); // its wings, the cheeks
    z += k * (0.0075 * bell(x, 0.0165) * bell(y + 0.0405, 0.0052) + 0.0082 * bell(x, 0.0145) * bell(y + 0.052, 0.0058) - 0.0035 * bell(x, 0.021) * bell(y + 0.0462, 0.0022) - 0.003 * bell(x, 0.018) * bell(y + 0.064, 0.007)); // prettier-ignore
    z += k * (0.0065 * bell(x, 0.02) * bell(y + 0.083, 0.014) - 0.0018 * bell(x, 0.004) * bell(y + 0.029, 0.007));
  }
  return [x, y, z];
}
// most of the columns stand where the face is
export const facing = (u) => { const s = u * 2 - 1; return 0.5 + 0.5 * s * (0.3 + 0.7 * s * s); }; // prettier-ignore
export function mermaid(g) {
  const fine = g.fine, near = g.close, B = 0x6a4c28, skin = () => g.ink('bronze', B, { age: 0.3 }), dark = () => g.ink('bronze', 0x4a3420, { age: 0.35 }), hollow = () => g.ink('bronze', 0x46503a, { age: 0.75 }); // prettier-ignore
  const n = near ? 22 : fine ? 14 : 8, sm = fine ? 4 : 2; // prettier-ignore
  // ---- hips and tail ----
  const T = [[0, 0.13, -0.05, 0.17], [0.03, 0.16, 0.14, 0.18], [0.13, 0.2, 0.36, 0.162], [0.33, 0.2, 0.5, 0.133], [0.57, 0.13, 0.54, 0.103], [0.8, 0.04, 0.46, 0.074], [0.98, 0.0, 0.32, 0.05], [1.12, 0.05, 0.18, 0.034]]; // prettier-ignore
  (near ? hollow() : skin()).tube(T, n, { smooth: sm });
  const at = (u) => { const j = min(T.length - 2, max(0, floor(u))), t = u - j, P = (q) => T[min(T.length - 1, max(0, q))]; return [0, 1, 2, 3].map((q) => { const o = P(j - 1)[q], a = P(j)[q], b = P(j + 1)[q], z = P(j + 2)[q]; return a + (t / 2) * (b - o + t * (2 * o - 5 * a + 4 * b - z + t * (3 * (a - b) + z - o))); }); }; // prettier-ignore
  const on = (u, t, k) => { const p = at(u), e = sub(at(u + 0.02), at(u - 0.02)), l = hypot(...e), [a, b, c] = e.map((q) => q / l), m = hypot(a, c), v = [c / m, 0, -a / m], w = [(-b * a) / m, m, (-b * c) / m]; return [0, 1, 2].map((q) => p[q] + (v[q] * cos(t) + w[q] * sin(t)) * p[3] * k); }; // prettier-ignore
  if (near) {
    // scales like tiles: each one lies on the next row, its rounded end stands off a little
    skin();
    const rows = 34, N = 15, du = 6.75 / rows, w = PI / N; // prettier-ignore
    for (let k = 0; k < rows; k++)
      for (let i = 0; i < N; i++) {
        const t = ((i + (k & 1) / 2) / N) * 2 * PI, u = 0.08 + k * du, q = (a, b, lift) => on(min(6.95, u + b * du), t + a * w, lift); // prettier-ignore
        const A = [q(-0.98, 0, 1.005), q(-0.98, 0.95, 1.045), q(-0.62, 1.45, 1.065), q(0, 1.68, 1.075), q(0.62, 1.45, 1.065), q(0.98, 0.95, 1.045), q(0.98, 0, 1.005)], m = q(0, 0.7, 1.075); // prettier-ignore
        for (let j = 0; j < 6; j++) g.tri(m, A[j + 1], A[j], { E: false });
      }
  }
  // the fin: two thin lobes, bent, with rays
  const lobe = (e, off) => (u, v) => {
    const a = u, b = v * 2 - 1, wide = 0.014 + 0.085 * sin(PI * min(1, a * 0.9 + 0.1)) * (1 - 0.55 * a), c = [0.02 + 0.3 * a + 0.05 * a * a, e * (0.012 + 0.26 * a ** 1.15)]; // prettier-ignore
    return [
      c[0] - e * b * wide * 0.62,
      c[1] + b * wide * 0.8,
      off + 0.05 * sin(a * 2.6) * a - 0.1 * a * a + 0.0035 * sin(b * 17) * a + 0.012 * b * b,
    ];
  };
  g.at(1.095, 0.043, 0.205, 45, 1, (g) => {
    g.push().roll(30).tilt(-62);
    skin();
    const k = near ? 26 : fine ? 12 : 5;
    for (const e of [-1, 1]) { const f = lobe(e, 0.005), b = lobe(e, -0.005); (sheet(g, f, k, k >> 1), sheet(g, (u, v) => b(u, 1 - v), k, k >> 1)); } // prettier-ignore
    g.pop();
  });
  // ---- the trunk, the shawl ----
  skin().tube([[0, 0.12, -0.05, 0.172], [0, 0.3, -0.06, 0.132], [0, 0.45, -0.04, 0.128], [0, 0.6, -0.02, 0.152], [0, 0.72, -0.03, 0.146], [0, 0.785, -0.035, 0.08]], n, { smooth: sm, flat: 0.72, up: [0, 0, 1] }); // prettier-ignore
  g.ink('bronze', 0x5c4224, { age: 0.5 }).tube([[0, 0.44, -0.035, 0.14], [0, 0.53, -0.01, 0.158], [0, 0.61, 0.005, 0.173], [0, 0.69, -0.02, 0.163]], n, { smooth: sm, flat: 0.86, up: [0, 0, 1], caps: false }); // prettier-ignore
  for (const d of [-0.03, 0, 0.03]) g.tube([[-0.13, 0.5 + d, 0.085, 0.016], [-0.04, 0.59 + d, 0.145, 0.02], [0.06, 0.69 + d, 0.128, 0.021], [0.115 + d * 0.6, 0.778, 0.045, 0.021], [0.118 + d * 0.8, 0.785, -0.05, 0.021], [0.09 + d, 0.66, -0.145, 0.021], [0.075 + d, 0.4, -0.165, 0.021], [0.1 + d, 0.13, -0.24, 0.02], [0.13 + d, 0.02, -0.3, 0.012]], fine ? 9 : 4, { smooth: sm }); // prettier-ignore
  // ---- arms: the right hand over the eyes, the left one on the rock behind her ----
  skin().ball(-0.13, 0.728, -0.032, 0.066, 0.062, 0.062, fine ? 18 : 7).ball(0.13, 0.728, -0.032, 0.066, 0.062, 0.062, fine ? 18 : 7); // prettier-ignore
  g.tube([[-0.13, 0.732, -0.03, 0.058], [-0.2, 0.735, -0.01, 0.052], [-0.3, 0.8, 0.1, 0.041], [-0.36, 0.87, 0.17, 0.038], [-0.27, 0.98, 0.19, 0.032], [-0.17, 1.075, 0.16, 0.021]], fine ? 14 : 6, { smooth: sm }); // prettier-ignore
  g.tube([[0.13, 0.732, -0.03, 0.058], [0.2, 0.72, -0.05, 0.051], [0.25, 0.55, -0.12, 0.041], [0.27, 0.42, -0.17, 0.037], [0.29, 0.22, -0.2, 0.031], [0.3, 0.07, -0.21, 0.024]], fine ? 14 : 6, { smooth: sm }); // prettier-ignore
  if (fine) {
    for (let i = 0; i < 4; i++) g.tube([[-0.175, 1.075 - i * 0.004, 0.178 - i * 0.015, 0.012], [-0.115, 1.105 - i * 0.004, 0.182 - i * 0.017, 0.0112], [-0.03 - (i === 3 ? 0.02 : 0), 1.112 - i * 0.004, 0.176 - i * 0.018, 0.0065]], 8, { smooth: 3 }); // prettier-ignore
    for (let i = 0; i < 4; i++) g.tube([[0.285 + i * 0.014, 0.07, -0.21, 0.0115], [0.29 + i * 0.024, 0.035, -0.17, 0.011], [0.29 + i * 0.03, 0.012, -0.12, 0.007]], 8, { smooth: 3 }); // prettier-ignore
  } else g.ball(-0.1, 1.1, 0.155, 0.06, 0.015, 0.03, 6);
  // ---- neck, head, hair ----
  g.tube([[0, 0.745, -0.034, 0.08], [0, 0.8, -0.03, 0.047], [0, 0.86, -0.022, 0.042], [0, 0.93, -0.012, 0.046]], n, { smooth: sm }); // prettier-ignore
  g.at(0, 0.985, 0, 12, 1, (g) => {
    skin();
    near ? sheet(g, head, 84, 72, facing) : sheet(g, head, fine ? 30 : 10, fine ? 22 : 8);
    if (near) {
      dark();
      g.both((g) => {
        const z = (x, y) => { let v = 0.5, best = 9; for (let i = 20; i < 60; i++) { const d = abs(-cos((i / 80) * PI) * 0.115 + 0.004 - y); if (d < best) [best, v] = [d, i / 80]; } const s = x / (0.08 * sin(v * PI)); return head(0.5 + Math.asin(min(0.95, s)) / (2 * PI), v)[2]; }; // prettier-ignore
        const line = (P, r) => g.tube(P.map(([x, y], i) => [x, y, z(x, y) + 0.0006, r * (0.45 + 0.55 * sin((i / (P.length - 1)) * PI))]), 5, { smooth: 2 }); // prettier-ignore
        (line(
          [
            [0.0165, 0.0125],
            [0.024, 0.009],
            [0.033, 0.0082],
            [0.042, 0.0105],
            [0.049, 0.0155],
          ],
          0.0016,
        ),
          line(
            [
              [0.013, 0.039],
              [0.024, 0.0445],
              [0.036, 0.0455],
              [0.047, 0.041],
              [0.054, 0.034],
            ],
            0.0018,
          )); // lids, brows // prettier-ignore
      });
    }
    // hair: parted in the middle, tied by nothing; most of it lies on her back, some strands fall over the left shoulder
    dark().ball(0, 0.028, -0.026, 0.0885, 0.1, 0.088, near ? 30 : fine ? 18 : 9);
    const w = fine ? 0.0135 : 0.04, R = near ? 13 : fine ? 8 : 0; // prettier-ignore
    g.both((g) => { for (let i = 0; i < R; i++) { const q = i / (R - 1), a = 0.95 + q * 2.05, r = (k) => [0.094 * sin(a) * sin(k), 0.028 + 0.104 * cos(k), -0.026 + 0.094 * -cos(a) * -1 * sin(k) * (cos(a) > 0 ? 0.86 : 1)]; g.tube([0.06, 0.45, 0.85, 1.25, 1.65, 2.0].map((k, j) => [...r(k), 0.0105 * (0.6 + 0.5 * sin((j + 1) * 0.6))]), 6, { smooth: 2 }); } }); // prettier-ignore
    const N = near ? 24 : fine ? 14 : 5;
    for (let i = 0; i < N; i++) {
      const a = -1.45 + (2.9 * i) / (N - 1), c = sin(a), b = cos(a), d = sin(i * 2.4) * 0.018, W = 0.018 * sin(i * 1.7); // prettier-ignore
      g.tube([[c * 0.088, 0.02, -0.03 - b * 0.08, w * 0.9], [c * 0.1, -0.07, -0.035 - b * 0.09, w * 1.1], [c * 0.115 - 0.01, -0.2 + d, -0.07 - b * 0.1 + W, w * 1.15], [c * 0.115 - 0.03 + W, -0.36, -0.1 - b * 0.1, w * 1.05], [c * 0.1 - 0.06 + d, -0.52, -0.105 - b * 0.1 - W, w * 0.9], [c * 0.08 - 0.07 + d + W, -0.66 - 0.05 * b + d, -0.115 - b * 0.08, w * 0.25]], fine ? 7 : 5, { smooth: fine ? 4 : 1 }); // prettier-ignore
    }
    if (fine)
      for (let i = 0; i < 6; i++) {
        const o = i * 0.0135, d = 0.012 * sin(i * 2.1); // prettier-ignore
        g.tube([[0.086, 0.025 - o * 0.4, -0.012 - o, w * 0.85], [0.1, -0.06, 0.0 - o * 0.7, w], [0.112 + o * 0.35, -0.155, 0.03 - o * 0.4, w * 1.05], [0.108 + o * 0.5, -0.24, 0.098 - o * 0.3, w], [0.085 + o * 0.7 + d, -0.35, 0.145 - o * 0.2, w * 0.9], [0.09 + o * 0.6 - d, -0.46 - d, 0.142 - o * 0.3, w * 0.7], [0.075 + o * 0.6 + d, -0.55 - d * 2, 0.115 - o * 0.3, w * 0.2]], 7, { smooth: 4 }); // prettier-ignore
      }
    // a flower over the ear
    if (fine) skin().at(0.093, 0.045, 0.028, 65, 1, (g) => { for (let i = 0; i < 5; i++) g.ball(0.018 * cos(i * 1.257), 0.018 * sin(i * 1.257), 0, 0.0125, 0.0125, 0.0035, 10); g.ball(0, 0, 0.003, 0.007, 0.007, 0.005, 8); }); // prettier-ignore
  });
}

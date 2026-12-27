// A mermaid of bronze, sitting: our own figure and our own pose, with a shawl over the breast, one hand over the eyes. 1.25 m from the seat to the crown.
// The seat is at y 0, she looks to +z, the tail falls to +x.
const { sin, cos, PI } = Math;
export function mermaid(g) {
  const fine = g.fine, B = 0x8a6a34, skin = () => g.ink('bronze', B, { age: 0.35 }), dark = () => g.ink('bronze', 0x5e4a2a, { age: 0.5 }); // prettier-ignore
  const n = g.close ? 20 : fine ? 14 : 8, sm = fine ? 4 : 2; // prettier-ignore
  // hips and tail
  const T = [[0, 0.13, -0.05, 0.17], [0.03, 0.16, 0.14, 0.185], [0.13, 0.2, 0.36, 0.165], [0.33, 0.2, 0.5, 0.135], [0.57, 0.13, 0.54, 0.105], [0.8, 0.04, 0.46, 0.075], [0.98, 0.0, 0.32, 0.05], [1.12, 0.05, 0.18, 0.036]]; // prettier-ignore
  g.ink('bronze', 0x6f7a4e, { age: 0.6 }).tube(T, n, { smooth: sm });
  if (g.close)
    // scales: rows of flat bosses, each half over the next
    for (let k = 0; k < 22; k++) {
      const u = 0.75 + k * 0.245, j = Math.floor(u), f = u - j; // prettier-ignore
      const at = (q) => T[Math.min(T.length - 1, Math.max(0, q))];
      const soft = (t) => [0, 1, 2, 3].map((q) => { const [o, a, b, z] = [at(j - 1)[q], at(j)[q], at(j + 1)[q], at(j + 2)[q]]; return a + (t / 2) * (b - o + t * (2 * o - 5 * a + 4 * b - z + t * (3 * (a - b) + z - o))); }); // prettier-ignore
      const p = soft(f), o = soft(f + 0.02), e = [0, 1, 2].map((q) => o[q] - p[q]), l = Math.hypot(...e), [a, b, c] = e.map((v) => v / l), m = Math.hypot(a, c); // prettier-ignore
      const v = [c / m, 0, -a / m], w = [(-b * a) / m, m, (-b * c) / m], r = p[3]; // prettier-ignore
      for (let i = 0; i < 12; i++) {
        const t = ((i + (k & 1) / 2) / 12) * 2 * PI;
        g.ball(...[0, 1, 2].map((q) => p[q] + (v[q] * cos(t) + w[q] * sin(t)) * r * 0.8), r * 0.29, r * 0.29, r * 0.29, 8);
      }
    }
  const fluke = [[0, 0], [0.1, 0.05], [0.24, 0.2], [0.4, 0.27], [0.32, 0.1], [0.26, 0], [0.32, -0.1], [0.4, -0.27], [0.24, -0.2], [0.1, -0.05]]; // prettier-ignore
  g.ink('bronze', 0x6f7a4e, { age: 0.6 }).at(1.09, 0.04, 0.21, 45, 1, (g) => g.push().roll(32).tilt(-68).plate(fluke.slice().reverse(), 0, 0.03).pop()); // prettier-ignore
  // the trunk, the shawl
  skin().tube([[0, 0.12, -0.05, 0.175], [0, 0.3, -0.06, 0.135], [0, 0.45, -0.04, 0.13], [0, 0.6, -0.02, 0.155], [0, 0.72, -0.03, 0.15], [0, 0.785, -0.035, 0.085]], n, { smooth: sm, flat: 0.72, up: [0, 0, 1] }); // prettier-ignore
  g.ink('bronze', 0xa8874a, { age: 0.3 }).tube([[0, 0.44, -0.035, 0.142], [0, 0.53, -0.01, 0.16], [0, 0.61, 0.005, 0.176], [0, 0.69, -0.02, 0.166]], n, { smooth: sm, flat: 0.86, up: [0, 0, 1], caps: false }); // prettier-ignore
  g.tube([[-0.13, 0.5, 0.085, 0.03], [-0.04, 0.59, 0.145, 0.04], [0.06, 0.69, 0.128, 0.042], [0.115, 0.775, 0.045, 0.042], [0.118, 0.785, -0.05, 0.042], [0.09, 0.66, -0.145, 0.042], [0.075, 0.4, -0.165, 0.046], [0.1, 0.13, -0.24, 0.05], [0.13, 0.02, -0.3, 0.035]], fine ? 12 : 5, { smooth: sm, flat: 0.45 }); // prettier-ignore
  // arms: the right hand over the eyes, the left one on the rock behind her
  skin()
    .ball(-0.135, 0.725, -0.03, 0.068, 0.066, 0.064, fine ? 14 : 7)
    .ball(0.135, 0.725, -0.03, 0.068, 0.066, 0.064, fine ? 14 : 7);
  g.tube([[-0.13, 0.735, -0.03, 0.062], [-0.2, 0.735, -0.01, 0.055], [-0.3, 0.8, 0.1, 0.043], [-0.36, 0.87, 0.17, 0.04], [-0.27, 0.98, 0.19, 0.034], [-0.17, 1.075, 0.16, 0.023]], fine ? 12 : 6, { smooth: sm }); // prettier-ignore
  g.tube([[0.13, 0.735, -0.03, 0.062], [0.2, 0.72, -0.05, 0.054], [0.25, 0.55, -0.12, 0.043], [0.27, 0.42, -0.17, 0.039], [0.29, 0.22, -0.2, 0.032], [0.3, 0.07, -0.21, 0.026]], fine ? 12 : 6, { smooth: sm }); // prettier-ignore
  if (fine) {
    for (let i = 0; i < 4; i++) g.tube([[-0.175, 1.075 - i * 0.004, 0.178 - i * 0.015, 0.012], [-0.115, 1.105 - i * 0.004, 0.182 - i * 0.017, 0.0115], [-0.03 - (i === 3 ? 0.02 : 0), 1.112 - i * 0.004, 0.176 - i * 0.018, 0.008]], 6, { smooth: 2 }); // prettier-ignore
    for (let i = 0; i < 4; i++) g.tube([[0.285 + i * 0.014, 0.07, -0.21, 0.0115], [0.29 + i * 0.024, 0.035, -0.17, 0.011], [0.29 + i * 0.03, 0.012, -0.12, 0.007]], 6, { smooth: 2 }); // prettier-ignore
  } else g.ball(-0.1, 1.1, 0.155, 0.06, 0.015, 0.03, 6);
  // neck and head
  g.tube(
    [
      [0, 0.76, -0.035, 0.055],
      [0, 0.83, -0.025, 0.046],
      [0, 0.92, -0.012, 0.048],
    ],
    n,
    { smooth: sm },
  );
  g.at(0, 0.985, 0, 12, 1, (g) => {
    skin().ball(0, 0.02, -0.005, 0.088, 0.108, 0.1, g.close ? 26 : fine ? 18 : 9).ball(0, -0.05, 0.022, 0.052, 0.05, 0.062, fine ? 14 : 7); // prettier-ignore
    if (fine) {
      g.tube(
        [
          [0, 0.03, 0.092, 0.007],
          [0, 0.0, 0.103, 0.01],
          [0, -0.012, 0.1, 0.013],
        ],
        8,
        { smooth: 2 },
      );
      g.ink('bronze', 0x6a4c26, { age: 0.2 }).ball(0, -0.043, 0.088, 0.021, 0.0055, 0.008, 10).ball(0, -0.051, 0.087, 0.017, 0.006, 0.008, 10); // prettier-ignore
      g.both((g) => {
        skin().ball(0.034, 0.02, 0.081, 0.018, 0.012, 0.012, 12);
        dark().tube([[0.014, 0.017, 0.0925, 0.0022], [0.034, 0.012, 0.0945, 0.003], [0.055, 0.018, 0.083, 0.0018]], 5, { smooth: 2 }).tube([[0.012, 0.042, 0.092, 0.002], [0.035, 0.049, 0.087, 0.0032], [0.06, 0.04, 0.073, 0.0016]], 5, { smooth: 2 }); // prettier-ignore
      });
    }
    // hair: parted, long, blown to one side, down to the rock
    dark().ball(0, 0.05, -0.034, 0.099, 0.1, 0.098, fine ? 18 : 9);
    const N = fine ? 15 : 5;
    for (let i = 0; i < N; i++) {
      const a = -1.35 + (2.7 * i) / (N - 1), c = sin(a), b = cos(a), w = fine ? 0.021 : 0.05, d = sin(i * 2.4) * 0.018; // prettier-ignore
      g.tube([[c * 0.05, 0.13, -0.03 - b * 0.03, w * 0.6], [c * 0.1, 0.06, -0.03 - b * 0.085, w], [c * 0.115, -0.07, -0.035 - b * 0.1, w * 1.1], [c * 0.13 - 0.02, -0.24 + d, -0.07 - b * 0.12, w * 1.15], [c * 0.12 - 0.06 + d, -0.46, -0.1 - b * 0.12, w], [c * 0.09 - 0.12 + d, -0.68 - 0.05 * b, -0.12 - b * 0.1, w * 0.4]], fine ? 7 : 5, { smooth: fine ? 3 : 1 }); // prettier-ignore
    }
    // a flower over the ear
    if (fine) g.ink('bronze', 0xb89650, { age: 0.2 }).at(0.1, 0.045, 0.03, 65, 1, (g) => { for (let i = 0; i < 5; i++) g.ball(0.02 * cos(i * 1.257), 0.02 * sin(i * 1.257), 0, 0.014, 0.014, 0.005, 8); g.ball(0, 0, 0.004, 0.008, 0.008, 0.006, 6); }); // prettier-ignore
  });
}

// What sits on old trunks where the air is damp: the bird's nest fern, and where on a trunk it finds room.
const { sin, cos, max, min, sqrt, PI } = Math;
const noise = (i) => (((sin(i * 127.1 + 3.7) * 43758.5453) % 1) + 1) % 1;
/** a funnel of long straps, those outside hang; at its own zero it touches the trunk, which stands towards -z. For P.copies */
export function nestFern(g) {
  const n = g.close ? 17 : g.fine ? 14 : 6,
    m = g.level ? 5 : 2;
  g.ink('mud', 0x4a3522, { age: 0.9 }).ball(0, -0.06, 0.02, 0.13, 0.12, 0.11, 7);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      up = 1.25 - 0.95 * (i / n),
      l = 0.72 + 0.3 * noise(i + 5),
      w = 0.055 + 0.02 * noise(i + 8),
      c = [0x6c8a24, 0x58771f, 0x86a034, 0x4a661a][i % 4],
      // straight up at first, bending over to the tip; what would grow into the trunk turns outwards
      at = (t, e) => {
        const r = l * (cos(up) * t + 0.34 * t * t),
          x = sin(a) * r + cos(a) * e,
          z = max(cos(a) * r - sin(a) * e, -0.02) + 0.1 * t;
        return [x, l * (sin(up) * t - 0.62 * (1.2 - 0.5 * up) * t * t), z];
      },
      wide = (t) => w * sqrt(max(0, sin(PI * min(1, 0.12 + t * 0.88)))) + 0.004;
    for (let j = 0; j < m; j++) {
      const [t, u] = [j / m, (j + 1) / m],
        Q = [at(t, -wide(t)), at(t, wide(t)), at(u, wide(u)), at(u, -wide(u))];
      g.ink('plain', c, { age: 0.2 }).quad(...Q, { E: false });
      g.quad(Q[1], Q[0], Q[3], Q[2], { E: false });
    }
  }
}
/** rows for P.copies: n ferns up a trunk at x, z whose foot is at height y; thick: its radius; from: how high the first sits */
export function perched(x, y, z, thick, n, seed, from = 1.7) {
  return Array.from({ length: n }, (_, k) => {
    const turn = 360 * noise(seed * 5 + k + 230),
      t = (turn * PI) / 180,
      up = from + 0.62 * k + 0.4 * noise(seed * 7 + k);
    return [x + sin(t) * thick * 0.93, y + up, z + cos(t) * thick * 0.93, turn, 0.55 + 0.6 * noise(seed * 3 + k + 240)];
  });
}

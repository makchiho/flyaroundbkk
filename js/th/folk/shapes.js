// The shapes of the things people hold, sit on and work with: plain numbers, no drawing, so it runs in Node too.
// Metres. What is held has its grip at 0, 0, 0: y the way the thumb points along a handle, z out of the palm, x the way the fingers point.
// What stands has the ground at y 0 and its front towards +z.
//   SHAPES[name]() -> { pos, nrm, col, index }   col: r g b (linear 0..255), a: 255 takes the colour given to the single thing, 128 shines at night
const { sin, cos, hypot, floor, PI } = Math,
  TAU = 2 * PI;
const STEEL = [150, 152, 156],
  WOOD = [96, 62, 34],
  PALE = [186, 142, 88],
  BLACK = [9, 9, 10],
  WHITE = [205, 203, 196],
  STRAW = [168, 128, 66],
  GREEN = [40, 84, 18],
  TINT = [255, 255, 255, 255],
  CREAM = [240, 232, 212],
  RED = [150, 14, 10],
  SHINE = [255, 196, 120, 128]; // a bulb: gives light after dark (lamps.js)
export class Shape {
  constructor() {
    this.pos = [];
    this.nrm = [];
    this.col = [];
    this.index = [];
    this.at = [0, 0, 0];
    this.turn = null; // [axis 0 x 1 y 2 z, angle] applied before `at`
  }
  /** what follows is moved, and turned before that */
  to(x = 0, y = 0, z = 0, turn = null) {
    this.at = [x, y, z];
    this.turn = turn;
    return this;
  }
  spin(v) {
    if (!this.turn) return v;
    const [k, a] = this.turn,
      c = cos(a),
      s = sin(a),
      i = (k + 1) % 3,
      j = (k + 2) % 3,
      o = [...v];
    o[i] = v[i] * c - v[j] * s;
    o[j] = v[i] * s + v[j] * c;
    return o;
  }
  dot(p, n, c) {
    const q = this.spin(p),
      m = this.spin(n),
      l = hypot(...m) || 1;
    this.pos.push(q[0] + this.at[0], q[1] + this.at[1], q[2] + this.at[2]);
    this.nrm.push(m[0] / l, m[1] / l, m[2] / l);
    this.col.push(c[0], c[1], c[2], c[3] ?? 0);
    return this.pos.length / 3 - 1;
  }
  box(w, h, d, c) {
    for (let k = 0; k < 3; k++)
      for (const s of [1, -1]) {
        const e = [w / 2, h / 2, d / 2],
          i = (k + 1) % 3,
          j = (k + 2) % 3,
          n = [0, 0, 0];
        n[k] = s;
        const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
          const p = [0, 0, 0];
          p[k] = s * e[k];
          p[i] = a * e[i];
          p[j] = b * e[j];
          return this.dot(p, n, c);
        }); // prettier-ignore
        if (s > 0) this.index.push(v[0], v[1], v[2], v[0], v[2], v[3]);
        else this.index.push(v[0], v[2], v[1], v[0], v[3], v[2]);
      }
    return this;
  }
  /** a turned shape: rows [radius, height, colour?], from below on the outside; a row given twice makes a sharp edge */
  lathe(rows, n, c, { from = 0, all = TAU } = {}) {
    let was = null;
    for (let i = 0; i < rows.length; i++) {
      const [r, y, own] = rows[i],
        a = rows[i - 1] && hypot(rows[i - 1][0] - r, rows[i - 1][1] - y) > 1e-6 ? rows[i - 1] : rows[i],
        b = rows[i + 1] && hypot(rows[i + 1][0] - r, rows[i + 1][1] - y) > 1e-6 ? rows[i + 1] : rows[i],
        nr = b[1] - a[1],
        ny = -(b[0] - a[0]),
        ring = [];
      for (let k = 0; k <= n; k++) {
        const t = from + (all * k) / n;
        ring.push(this.dot([sin(t) * r, y, cos(t) * r], [sin(t) * nr, ny, cos(t) * nr], own ?? c));
      }
      if (was && hypot(rows[i][0] - rows[i - 1][0], rows[i][1] - rows[i - 1][1]) > 1e-6)
        for (let k = 0; k < n; k++) this.index.push(was[k], was[k + 1], ring[k + 1], was[k], ring[k + 1], ring[k]);
      was = ring;
    }
    return this;
  }
  /** a rod along points, each [x, y, z] or [x, y, z, radius] */
  tube(pts, r, n, c) {
    let was = null,
      side = null;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(pts.length - 1, i + 1)],
        d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        l = hypot(...d) || 1;
      d.forEach((v, k) => (d[k] = v / l));
      const s0 = side ?? (Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]),
        q = s0[0] * d[0] + s0[1] * d[1] + s0[2] * d[2],
        s = s0.map((v, k) => v - d[k] * q),
        sl = hypot(...s) || 1;
      s.forEach((v, k) => (s[k] = v / sl));
      side = s;
      const u = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]],
        rad = p[3] ?? r,
        ring = [];
      for (let k = 0; k <= n; k++) {
        const t = (TAU * k) / n,
          v = [0, 1, 2].map((e) => s[e] * cos(t) + u[e] * sin(t));
        ring.push(this.dot([p[0] + v[0] * rad, p[1] + v[1] * rad, p[2] + v[2] * rad], v, c));
      }
      if (was) for (let k = 0; k < n; k++) this.index.push(was[k], was[k + 1], ring[k + 1], was[k], ring[k + 1], ring[k]);
      was = ring;
    });
    return this;
  }
  /** a body with rounded-off corners along z: rows [z, middle height, half width, half height], from front to back or the other way */
  loft(rows, n, c, square = 0.62) {
    const soft = (v) => Math.sign(v) * Math.abs(v) ** square,
      ends = [rows[0], rows.at(-1)],
      way = rows.at(-1)[0] > rows[0][0] ? 1 : -1;
    let was = null;
    rows.forEach(([z, y, w, h], i) => {
      const a = rows[Math.max(0, i - 1)],
        b = rows[Math.min(rows.length - 1, i + 1)],
        dz = Math.abs(b[0] - a[0]) || 1,
        slope = (way * ((a[2] - b[2]) / dz + (a[3] - b[3]) / dz)) / 2,
        ring = [];
      for (let k = 0; k <= n; k++) {
        const t = (TAU * k * way) / n,
          p = cos(t),
          q = sin(t);
        ring.push(this.dot([soft(p) * w, y + soft(q) * h, z], [soft(p), soft(q), slope], c));
      }
      if (was) for (let k = 0; k < n; k++) this.index.push(was[k], was[k + 1], ring[k + 1], was[k], ring[k + 1], ring[k]);
      was = ring;
    });
    // flat ends
    ends.forEach(([z, y, w, h], e) => {
      const out = (e ? 1 : -1) * way,
        m = this.dot([0, y, z], [0, 0, out], c),
        ring = Array.from({ length: n + 1 }, (_, k) => this.dot([soft(cos((TAU * k) / n)) * w, y + soft(sin((TAU * k) / n)) * h, z], [0, 0, out], c)); // prettier-ignore
      for (let k = 0; k < n; k++) out > 0 ? this.index.push(m, ring[k], ring[k + 1]) : this.index.push(m, ring[k + 1], ring[k]);
    });
    return this;
  }
  ball(r, n, c, sy = 1) {
    const rows = [];
    for (let i = 0; i <= n; i++) rows.push([sin((PI * i) / n) * r, -cos((PI * i) / n) * r * sy]);
    return this.lathe(rows, n * 2, c);
  }
}
const S = () => new Shape();
const FOUR = [[1, 1], [1, -1], [-1, 1], [-1, -1]]; // prettier-ignore
const stool = (h) => {
  const s = S();
  s.lathe([[0, h - 0.014], [0.13, h - 0.014], [0.142, h - 0.032], [0.152, h - 0.03], [0.15, h - 0.008], [0.135, h], [0, h]], 14, TINT); // prettier-ignore
  for (const [x, z] of FOUR) s.tube([[x * 0.09, h - 0.02, z * 0.09, 0.022], [x * 0.125, 0, z * 0.125, 0.017]], 0.02, 5, TINT); // prettier-ignore
  return s;
};
const bowl = (s, r, h, c, food = null) => {
  s.lathe([[r * 0.45, 0], [r * 0.5, 0.004], [r * 0.85, h * 0.5], [r, h], [r * 0.95, h], [r * 0.8, h * 0.5], [r * 0.4, h * 0.2], [0, h * 0.18]], 14, c); // prettier-ignore
  if (food) s.lathe([[r * 0.9, h * 0.78], [r * 0.5, h * 0.92], [0, h * 0.95]], 10, food); // prettier-ignore
  return s;
};
const leaves = (s, n, long, r, c) => {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      q = r * Math.sqrt((i + 0.5) / n);
    s.tube([[sin(a) * q * 0.4, 0, cos(a) * q * 0.4, 0.004], [sin(a) * q * 0.7, long * 0.6, cos(a) * q * 0.7, 0.0045], [sin(a) * q * 1.6, long, cos(a) * q * 1.6, 0.0012]], 0.004, 3, c); // prettier-ignore
  }
  return s;
};
// eight panels of cloth, a little hollow between the ribs, seen from above and from below
function brolly() {
  const s = S(),
    n = 8,
    rows = 5;
  s.tube([[0, -0.1, 0], [0, 0.86, 0]], 0.0055, 6, STEEL).tube([[0, -0.13, 0], [0, -0.02, 0]], 0.013, 7, BLACK); // prettier-ignore
  for (let k = 0; k < n; k++) {
    for (const side of [1, -1]) {
      const g = [];
      for (let i = 0; i <= rows; i++)
        for (let j = 0; j <= 3; j++) {
          const u = i / rows,
            t = (TAU * (k + j / 3)) / n,
            hollow = sin((PI * j) / 3) * u,
            r = ((0.56 * sin(u * 1.35)) / sin(1.35)) * (1 - 0.055 * hollow),
            y = 0.86 - (0.24 * (1 - cos(u * 1.35))) / (1 - cos(1.35)) - 0.012 * hollow;
          g.push(s.dot([sin(t) * r, y, cos(t) * r], [sin(t) * u * 0.8 * side, side, cos(t) * u * 0.8 * side], TINT));
        }
      for (let i = 0; i < rows; i++)
        for (let j = 0; j < 3; j++) {
          const q = g[i * 4 + j],
            w = g[i * 4 + 4 + j];
          if (side > 0) s.index.push(q, w, w + 1, q, w + 1, q + 1);
          else s.index.push(q, w + 1, w, q, q + 1, w + 1);
        }
    }
    const t = (TAU * k) / n;
    s.tube([[sin(t) * 0.03, 0.62, cos(t) * 0.03], [sin(t) * 0.3, 0.77, cos(t) * 0.3]], 0.002, 3, STEEL); // prettier-ignore
  }
  return s;
}
function surfboard() {
  const s = S(),
    n = 12;
  for (const f of [1, -1]) {
    const g = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        w = 0.27 * sin(PI * Math.min(0.985, Math.max(0.015, u))) ** 0.55,
        b = 0.09 * (Math.max(0, u - 0.6) / 0.4) ** 2;
      for (const k of [-1, -0.5, 0, 0.5, 1]) g.push(s.dot([k * w, u * 2.05, b + f * 0.03 * (1 - k * k * 0.9)], [k * 0.5, 0, f], k === 0 && f > 0 ? [200, 60, 20] : TINT)); // prettier-ignore
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 4; j++) {
        const a = i * 5 + j;
        if (f > 0) s.index.push(g[a], g[a + 1], g[a + 6], g[a], g[a + 6], g[a + 5]);
        else s.index.push(g[a], g[a + 6], g[a + 1], g[a], g[a + 5], g[a + 6]);
      }
  }
  return s;
}
// a board in the middle of a game, on a yellow crate
function board() {
  const s = S().to(0, 0.215, 0).box(0.36, 0.42, 0.36, [150, 100, 20]).to(0, 0.44, 0).box(0.42, 0.03, 0.42, WOOD),
    at = (i, j) => [-0.175 + 0.05 * i, -0.175 + 0.05 * j],
    men = [[0, 2, 0], [1, 2, 0], [3, 3, 0], [4, 1, 0], [6, 2, 0], [7, 0, 0], [2, 5, 1], [3, 5, 1], [5, 4, 1], [6, 5, 1], [4, 7, 1], [1, 6, 1]]; // prettier-ignore
  for (let i = 0; i < 64; i++)
    if ((i + (i >> 3)) & 1) s.to(at(i % 8, 0)[0], 0.4555, at(0, i >> 3)[1]).box(0.05, 0.002, 0.05, PALE);
  for (const [i, j, c] of men) s.to(at(i, j)[0], 0.457, at(i, j)[1]).lathe([[0.016, 0], [0.015, 0.012], [0.007, 0.022], [0.009, 0.032], [0, 0.038]], 8, c ? WHITE : [30, 14, 8]); // prettier-ignore
  return s;
}
// a hammock under a small roof of leaves, 2.7 m long towards +z; whoever lies in it has the hips at 0.5 m
function hammock() {
  const s = S(),
    N = 12,
    M = 6,
    rows = [];
  for (const x of [-0.72, 0.72])
    for (const z of [-1.3, 1.3])
      s.to(x, 0, z).tube(
        [
          [0, 0, 0],
          [0, 2.02, 0],
        ],
        0.036,
        6,
        WOOD,
      );
  s.to();
  for (const z of [-1.3, 1.3])
    s.tube(
      [
        [-0.8, 1.3, z],
        [0.8, 1.3, z],
      ],
      0.03,
      6,
      WOOD,
    );
  for (const z of [-1, 1])
    s.tube(
      [
        [0, 1.3, z * 1.3],
        [0, 1.04, z * 1.02],
      ],
      0.012,
      5,
      PALE,
    );
  for (let i = 0; i <= N; i++) {
    const u = (i / N) * 2 - 1,
      half = 0.06 + 0.36 * Math.sqrt(1 - u * u),
      low = 0.36 + 0.68 * u * u;
    rows.push(
      Array.from({ length: M + 1 }, (_, j) => {
        const v = (j / M) * 2 - 1;
        return s.dot(
          [half * v, low + 0.2 * v * v * (1 - u * u), u * 1.02],
          [-0.6 * v, 1, -0.6 * u],
          i % 2 ? TINT : [150, 146, 134],
        );
      }),
    );
  }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < M; j++)
      s.index.push(rows[i][j], rows[i + 1][j], rows[i][j + 1], rows[i][j + 1], rows[i + 1][j], rows[i + 1][j + 1]);
  // the roof: four courses of leaves on each side, each lying over the one below
  for (const m of [-1, 1])
    for (let k = 0; k < 4; k++)
      s.to(m * (0.16 + 0.29 * k), 2.36 - 0.13 * k, 0, [2, -m * 0.5]).box(0.4, 0.035, 3.1, k % 2 ? STRAW : [138, 104, 56]);
  return s;
}
// the bamboo bench under every house, big enough to sleep on; its top is 0.42 m high
function daybed() {
  const s = S();
  for (const x of [-0.85, 0.85])
    for (const z of [-0.42, 0.42])
      s.to(x, 0, z).tube(
        [
          [0, 0, 0],
          [0, 0.38, 0],
        ],
        0.035,
        6,
        WOOD,
      );
  s.to();
  for (const z of [-0.42, 0.42])
    s.tube(
      [
        [-0.98, 0.36, z],
        [0.98, 0.36, z],
      ],
      0.03,
      6,
      PALE,
    );
  for (let i = 0; i < 9; i++) s.to(0, 0.405, -0.48 + 0.12 * i).box(1.96, 0.022, 0.1, i % 2 ? PALE : [170, 126, 74]);
  return s;
}
// a long rod for the evening, its tip bent by the lead
const rod = () =>
  S().tube(
    [
      [0, -0.35, 0],
      [0, 0.9, 0],
      [0, 2.1, 0.03],
      [0, 2.9, 0.16],
      [0, 3.3, 0.34],
    ],
    0.009,
    5,
    [40, 30, 20],
  );
// a clay stove full of charcoal with a pot on it, 0.62 m high
const stove = () =>
  S()
    .lathe(
      [
        [0, 0],
        [0.15, 0],
        [0.13, 0.05],
        [0.19, 0.27],
        [0.19, 0.3],
        [0.15, 0.3],
        [0.13, 0.24, SHINE],
        [0, 0.24, SHINE],
      ],
      14,
      [150, 74, 40],
    )
    .lathe(
      [
        [0.1, 0.31, BLACK],
        [0.2, 0.36, BLACK],
        [0.215, 0.5],
        [0.225, 0.515],
        [0.2, 0.515],
        [0.19, 0.48, [120, 96, 60]],
        [0, 0.48, [120, 96, 60]],
      ],
      16,
      STEEL,
    );
function loom() {
  const s = S();
  for (const x of [-0.6, 0.6]) {
    for (const z of [-0.7, 0.7]) s.to(x, 0.75, z).box(0.07, 1.5, 0.07, WOOD);
    for (const y of [0.62, 1.45]) s.to(x, y, 0).box(0.06, 0.06, 1.45, WOOD);
  }
  for (const z of [-0.62, 0.62]) s.to(0, 0.72, z).box(1.2, 0.07, 0.07, WOOD);
  return s.to(0, 0.76, -0.35).box(0.95, 0.012, 0.5, TINT).to(0, 0.77, 0.25).box(0.95, 0.006, 0.7, WHITE).to(0, 0.93, -0.2).box(1.1, 0.2, 0.03, PALE); // prettier-ignore
}
function birdcage() {
  const s = S().lathe([[0.02, 0], [0.14, 0.01], [0.15, 0.03]], 14, WOOD); // prettier-ignore
  for (let i = 0; i < 14; i++) {
    const t = (TAU * i) / 14;
    s.tube([[sin(t) * 0.145, 0.02, cos(t) * 0.145], [sin(t) * 0.15, 0.2, cos(t) * 0.15], [sin(t) * 0.09, 0.32, cos(t) * 0.09], [0, 0.37, 0]], 0.003, 3, WOOD); // prettier-ignore
  }
  s.to(0.01, 0.12, 0).ball(0.032, 5, [110, 92, 78], 1.2).to(0.02, 0.17, 0.012).ball(0.018, 4, [140, 120, 100]);
  return s.to().tube([[0, 0.37, 0], [0, 0.45, 0]], 0.004, 4, STEEL); // prettier-ignore
}
function table() {
  const s = S().to(0, 0.72, 0).box(0.76, 0.022, 0.76, STEEL).to();
  for (const [x, z] of FOUR) s.tube([[x * 0.33, 0.71, z * 0.33], [-x * 0.33, 0, z * 0.33]], 0.012, 5, STEEL); // prettier-ignore
  s.to(-0.12, 0.733, 0.02).lathe([[0.03, 0], [0.03, 0.12], [0.022, 0.13], [0, 0.13]], 8, RED); // prettier-ignore
  s.to(-0.05, 0.733, -0.03).lathe([[0.034, 0], [0.036, 0.1], [0.03, 0.1], [0.028, 0.03]], 8, STEEL).to(); // prettier-ignore
  for (let i = 0; i < 7; i++) s.tube([[-0.05 + 0.01 * sin(i * 2), 0.75, -0.03 + 0.01 * cos(i * 2)], [-0.05 + 0.03 * sin(i * 2), 0.92, -0.03 + 0.03 * cos(i * 2)]], 0.0025, 3, PALE); // prettier-ignore
  return s;
}
function takrawnet() {
  const s = S();
  for (const x of [-3, 3]) s.tube([[x, 0, 0], [x, 1.55, 0]], 0.03, 7, STEEL); // prettier-ignore
  s.tube([[-3, 1.52, 0], [3, 1.52, 0]], 0.012, 4, WHITE); // prettier-ignore
  for (let i = 0; i <= 30; i++) s.tube([[-3 + i * 0.2, 0.82, 0], [-3 + i * 0.2, 1.52, 0]], 0.0025, 3, BLACK); // prettier-ignore
  for (let i = 0; i < 5; i++) s.tube([[-3, 0.82 + i * 0.15, 0], [3, 0.82 + i * 0.15, 0]], 0.0025, 3, BLACK); // prettier-ignore
  return s;
}
function guitar() {
  const flat = [0, PI / 2]; // lying shapes stand up, their upper side to the front
  return S()
    .to(0, 0, 0, flat)
    .lathe([[0, -0.045], [0.18, -0.045], [0.18, -0.045], [0.18, 0.045], [0.18, 0.045, PALE], [0.045, 0.046, PALE], [0.045, 0.046, BLACK], [0, 0.044, BLACK]], 20, WOOD)
    .to(0, 0.23, 0, flat)
    .lathe([[0, -0.045], [0.135, -0.045], [0.135, -0.045], [0.135, 0.045], [0.135, 0.045, PALE], [0, 0.0455, PALE]], 18, WOOD)
    .to(0, 0.58, 0.035).box(0.05, 0.5, 0.022, WOOD)
    .to(0, 0.9, 0.03).box(0.07, 0.16, 0.016, WOOD); // prettier-ignore
}
// the northern three. salo: half a coconut with a skin, a long neck with two pegs, a spike below; y up the neck, z to the listener
const salo = () =>
  S()
    .to(0, 0, 0, [0, PI / 2])
    .lathe([[0, -0.075], [0.05, -0.062], [0.08, -0.03], [0.088, 0.01], [0.088, 0.03], [0.088, 0.03, WHITE], [0, 0.032, WHITE]], 18, [58, 34, 18])
    .to().tube([[0, -0.17, 0], [0, -0.08, 0]], 0.008, 6, WOOD).tube([[0, 0.07, 0], [0, 0.3, 0], [0, 0.62, 0]], 0.014, 8, WOOD)
    .to(0, 0.63, 0).ball(0.02, 6, PALE)
    .to().tube([[-0.055, 0.52, 0], [0.055, 0.52, 0]], 0.006, 5, PALE).tube([[-0.055, 0.56, 0], [0.055, 0.56, 0]], 0.006, 5, PALE)
    .tube([[-0.006, -0.05, 0.036], [-0.006, 0.04, 0.045], [-0.006, 0.55, 0.018]], 0.0012, 3, STEEL).tube([[0.006, -0.05, 0.036], [0.006, 0.04, 0.045], [0.006, 0.55, 0.018]], 0.0012, 3, STEEL); // prettier-ignore
const bow = () =>
  S().tube([[0, -0.08, 0], [0, 0.1, 0.012], [0, 0.36, 0.03], [0, 0.56, 0.006]], 0.005, 6, WOOD).tube([[0, -0.05, -0.012], [0, 0.55, -0.002]], 0.0025, 4, WHITE); // prettier-ignore
function sueng() {
  const s = S()
    .to(0, 0, 0, [0, PI / 2])
    .lathe([[0, -0.035], [0.135, -0.035], [0.145, -0.03], [0.145, 0.03], [0.145, 0.03, PALE], [0.03, 0.032, PALE], [0.03, 0.032, BLACK], [0, 0.031, BLACK]], 22, [112, 66, 30])
    .to(0, 0.36, 0.022).box(0.036, 0.46, 0.024, WOOD)
    .to(0, 0.66, 0.012).box(0.048, 0.16, 0.018, WOOD); // prettier-ignore
  for (let i = 0; i < 7; i++) s.to(0, 0.2 + 0.052 * i, 0.038).box(0.034, 0.006, 0.01, PALE);
  for (const x of [-0.012, -0.004, 0.004, 0.012])
    s.to().tube(
      [
        [x, -0.08, 0.042],
        [x, 0.6, 0.046],
      ],
      0.001,
      3,
      STEEL,
    );
  for (const y of [0.63, 0.69])
    s.to().tube(
      [
        [-0.06, y, 0.012],
        [0.06, y, 0.012],
      ],
      0.006,
      5,
      PALE,
    );
  s.to(0, -0.085, 0.037).box(0.06, 0.012, 0.012, WOOD);
  return s;
}
const taphon = () =>
  S().lathe([[0, -0.235, WHITE], [0.105, -0.235, WHITE], [0.112, -0.228], [0.135, -0.13], [0.148, 0], [0.14, 0.13], [0.122, 0.228], [0.115, 0.235, WHITE], [0, 0.235, WHITE]], 20, [104, 44, 20]).lathe([[0.119, -0.205], [0.122, -0.2], [0.126, -0.185], [0.122, -0.19]], 20, PALE).lathe([[0.13, 0.185], [0.134, 0.19], [0.13, 0.205], [0.127, 0.2]], 20, PALE); // prettier-ignore
// a deck chair for a foot massage: seat 0.42 m high, the back at 45 degrees, and the padded stool for the feet
function lounger() {
  const s = S();
  for (const x of [-0.29, 0.29]) {
    s.to().tube([[x, 0, 0.24], [x, 0.58, 0.2], [x, 0.58, -0.34]], 0.022, 6, WOOD).tube([[x, 0, -0.62], [x, 0.34, -0.18], [x, 0.36, 0.24]], 0.022, 6, WOOD); // prettier-ignore
    s.to(x, 0.6, -0.06).box(0.07, 0.025, 0.56, WOOD);
  }
  s.to(0, 0.375, 0.02).box(0.54, 0.09, 0.5, TINT);
  s.to(0, 0.68, -0.41, [0, -PI / 4]).box(0.54, 0.86, 0.09, TINT);
  s.to(0, 0.35, 0.85).box(0.46, 0.1, 0.34, TINT);
  for (const x of [-0.19, 0.19])
    for (const z of [0.72, 0.98])
      s.to().tube(
        [
          [x, 0, z],
          [x, 0.31, z],
        ],
        0.018,
        6,
        WOOD,
      );
  return s;
}
// sixteen pipes of bamboo in two rows, through a chest of wood that one blows into; its zero is at the lips, the rows run away from them
function khaen() {
  const s = S();
  for (let i = 0; i < 8; i++)
    for (const x of [-0.011, 0.011]) {
      const z = 0.03 + i * 0.0145,
        h = i === 0 ? 0.42 : 0.66 - i * 0.03;
      s.tube([[x, -0.4 + i * 0.012, z], [x, h, z]], 0.0068, 6, i % 3 ? STRAW : [196, 158, 92]); // prettier-ignore
    }
  s.to(0, 0, 0.07)
    .ball(0.036, 7, [70, 38, 20], 1.3)
    .to(0, 0, 0.035)
    .ball(0.03, 6, [70, 38, 20], 1.2)
    .to(0, 0, 0.005)
    .ball(0.017, 5, [70, 38, 20]);
  for (const y of [-0.3, -0.13, 0.2, 0.36]) s.to(0, y, 0.081).box(0.04, 0.014, 0.125, WOOD);
  return s.to();
}
function net() {
  const s = S();
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    s.tube([[0.02 + 0.01 * i, 0, 0.02], [0.05 + 0.05 * sin(a), -0.16, 0.06 + 0.05 * cos(a)], [0.1 * sin(a), -0.42, 0.12 + 0.12 * cos(a)]], 0.003, 3, [36, 110, 96]); // prettier-ignore
  }
  return s;
}
function football() {
  const s = S().ball(0.11, 8, WHITE);
  for (const [a, b] of [[0, 0.5], [1.3, 0.2], [2.5, -0.4], [3.8, 0.4], [5, -0.2], [0.8, -0.8], [4.4, 1.1]]) s.to(sin(a) * cos(b) * 0.097, sin(b) * 0.097, cos(a) * cos(b) * 0.097).ball(0.024, 4, BLACK); // prettier-ignore
  return s;
}
function guitarcase() {
  const s = S().to(0, 0.05, 0).box(0.42, 0.09, 1, BLACK).to(0, 0.098, 0).box(0.36, 0.006, 0.92, [90, 8, 14]);
  for (let i = 0; i < 9; i++) s.to(0.13 * sin(i * 2.1), 0.102, 0.36 * cos(i * 1.3)).lathe([[0.012, 0], [0.012, 0.003], [0, 0.003]], 7, [150, 120, 50]); // prettier-ignore
  return s;
}
function bricks() {
  const s = S();
  for (let i = 0; i < 30; i++) s.to(-0.24 + 0.12 * (i % 5) + 0.004 * sin(i * 7), 0.035 + 0.07 * floor(i / 10), floor((i % 10) / 5) * 0.24 - 0.12).box(0.105, 0.065, 0.22, [130, 48 + 6 * sin(i * 3), 24]); // prettier-ignore
  return s;
}
// a small steel cart with a pot on the fire, a glass case, bowls and a parasol
// a parked step-through motorbike, the kind that carries the whole country
function moped() {
  const s = S(),
    DARK = [5, 5, 6],
    IRON = [34, 35, 38],
    CHROME = [104, 107, 112],
    LENS = [180, 188, 194],
    AMBER = [190, 70, 6];
  for (const z of [0.64, -0.6]) {
    s.to(0, 0.28, z, [2, PI / 2]).lathe([[0.225, -0.026], [0.262, -0.036], [0.283, -0.012], [0.283, 0.012], [0.262, 0.036], [0.225, 0.026]], 24, DARK); // prettier-ignore
    s.lathe([[0.21, -0.02], [0.228, -0.024], [0.228, 0.024], [0.21, 0.02], [0.21, -0.02]], 24, CHROME).lathe([[0, -0.05], [0.05, -0.05], [0.058, -0.03], [0.058, 0.03], [0.05, 0.05], [0, 0.05]], 12, IRON); // prettier-ignore
    s.to();
    for (let i = 0; i < 12; i++) s.tube([[i % 2 ? 0.035 : -0.035, 0.28, z], [0, 0.28 + 0.215 * cos(i * 0.5236), z + 0.215 * sin(i * 0.5236)]], 0.003, 3, CHROME); // prettier-ignore
  }
  const arc = (z, r, a, b, w) => Array.from({ length: 8 }, (_, i) => { const t = a + ((b - a) * i) / 7; return [0, 0.28 + r * cos(t), z + r * sin(t), i % 7 ? w : w * 0.7]; }); // prettier-ignore
  s.tube(arc(0.64, 0.302, -1.35, 0.95, 0.05), 0.05, 8, TINT).tube(arc(-0.6, 0.305, -1.9, 0.5, 0.045), 0.045, 7, DARK);
  for (const x of [-0.08, 0.08]) s.tube([[x, 0.84, 0.47], [x, 0.55, 0.555]], 0.024, 7, IRON).tube([[x, 0.56, 0.55], [x, 0.27, 0.645]], 0.017, 7, CHROME).tube([[x * 1.1, 0.3, 0.02], [x * 1.1, 0.28, -0.62]], 0.017, 5, IRON).tube([[x * 1.35, 0.64, -0.42], [x * 1.35, 0.46, -0.51]], 0.026, 7, DARK).tube([[x * 1.35, 0.5, -0.49], [x * 1.35, 0.3, -0.59]], 0.018, 7, CHROME); // prettier-ignore
  // engine with its cylinder, exhaust, what one stands on
  s.to().loft([[-0.12, 0.33, 0.085, 0.07], [-0.06, 0.34, 0.11, 0.1], [0.1, 0.34, 0.11, 0.1], [0.17, 0.345, 0.08, 0.075]], 12, IRON).loft([[0.15, 0.37, 0.055, 0.055], [0.32, 0.38, 0.062, 0.062]], 10, CHROME); // prettier-ignore
  s.tube([[0.03, 0.34, 0.3, 0.014], [0.1, 0.24, 0.24, 0.015], [0.13, 0.2, 0.05, 0.016], [0.14, 0.23, -0.22, 0.018], [0.15, 0.27, -0.36, 0.042], [0.155, 0.34, -0.74, 0.044], [0.155, 0.345, -0.76, 0.03]], 0.03, 9, CHROME); // prettier-ignore
  s.to(0.2, 0.33, -0.5, [0, 0.17]).box(0.008, 0.05, 0.24, IRON).to().tube([[-0.25, 0.27, 0.1], [0.25, 0.27, 0.1]], 0.015, 6, DARK).tube([[-0.24, 0.31, -0.3], [0.24, 0.31, -0.3]], 0.013, 6, DARK); // prettier-ignore
  for (const x of [-1, 1])
    s.tube(
      [
        [x * 0.09, 0.27, -0.06],
        [x * 0.17, 0.008, -0.1],
      ],
      0.011,
      5,
      IRON,
    );
  // painted parts: the spine one steps through, the shields before the legs, tail and nose
  s.to().loft([[0.44, 0.76, 0.05, 0.11], [0.36, 0.62, 0.055, 0.1], [0.24, 0.52, 0.06, 0.075], [0.08, 0.5, 0.07, 0.07], [-0.04, 0.55, 0.09, 0.1]], 12, TINT); // prettier-ignore
  s.loft([[0.06, 0.6, 0.07, 0.09], [-0.06, 0.63, 0.105, 0.1], [-0.3, 0.65, 0.118, 0.085], [-0.55, 0.69, 0.105, 0.07], [-0.78, 0.74, 0.075, 0.045], [-0.85, 0.755, 0.055, 0.03]], 14, TINT); // prettier-ignore
  for (const x of [-1, 1]) {
    // a shield, bent back at its outer edge
    s.to(x * 0.105, 0.6, 0.45, [0, -0.3]).box(0.1, 0.42, 0.016, TINT).to(x * 0.175, 0.59, 0.432, [0, -0.3]).box(0.05, 0.4, 0.03, TINT).to(x * 0.205, 0.57, 0.4, [0, -0.3]).box(0.018, 0.34, 0.075, TINT); // prettier-ignore
    s.to(x * 0.175, 0.79, 0.505)
      .box(0.055, 0.03, 0.02, AMBER)
      .to(x * 0.09, 0.725, -0.83)
      .box(0.05, 0.03, 0.03, AMBER);
    s.to(x * 0.119, 0.66, -0.28).box(0.004, 0.022, 0.34, WHITE);
  }
  s.to().loft([[0.4, 0.95, 0.075, 0.06], [0.45, 0.955, 0.115, 0.085], [0.53, 0.95, 0.11, 0.085], [0.572, 0.945, 0.085, 0.065]], 14, TINT).loft([[0.565, 0.945, 0.072, 0.052], [0.585, 0.945, 0.06, 0.042]], 12, LENS); // prettier-ignore
  // seat in two steps, bars, grips, mirrors, light and plate
  s.loft([[0.07, 0.725, 0.05, 0.025], [0.02, 0.74, 0.085, 0.035], [-0.15, 0.755, 0.115, 0.04], [-0.32, 0.765, 0.125, 0.045], [-0.37, 0.785, 0.125, 0.05], [-0.62, 0.8, 0.11, 0.045], [-0.7, 0.805, 0.08, 0.03]], 14, DARK); // prettier-ignore
  s.tube(
    [
      [-0.13, 0.78, -0.5],
      [-0.14, 0.8, -0.74],
      [0, 0.83, -0.84],
      [0.14, 0.8, -0.74],
      [0.13, 0.78, -0.5],
    ],
    0.012,
    6,
    CHROME,
  );
  s.tube(
    [
      [-0.32, 1.0, 0.34],
      [-0.2, 1.01, 0.41],
      [0, 0.99, 0.46],
      [0.2, 1.01, 0.41],
      [0.32, 1.0, 0.34],
    ],
    0.012,
    6,
    CHROME,
  );
  for (const x of [-1, 1]) s.to().tube([[x * 0.355, 0.995, 0.315], [x * 0.24, 1.008, 0.388]], 0.018, 7, DARK).tube([[x * 0.22, 1.02, 0.42], [x * 0.34, 0.985, 0.38]], 0.005, 4, CHROME).tube([[x * 0.2, 1.01, 0.41], [x * 0.24, 1.13, 0.43], [x * 0.27, 1.17, 0.42]], 0.006, 5, DARK).to(x * 0.285, 0, 0).loft([[0.405, 1.2, 0.055, 0.035], [0.43, 1.2, 0.045, 0.028]], 10, DARK); // prettier-ignore
  s.to(0, 0.7, -0.862).box(0.11, 0.045, 0.03, RED).to(0, 0.55, -0.885, [0, 0.3]).box(0.17, 0.14, 0.004, WHITE);
  for (const [w, y] of [
    [0.11, 0.025],
    [0.13, -0.022],
  ])
    s.to(0, 0.55 + y, -0.8885 - y * 0.3, [0, 0.3]).box(w, 0.028, 0.002, [20, 22, 40]); // the number, as far as one can read it
  return s;
}
function cart() {
  const INOX = [128, 131, 136],
    EDGE = [84, 86, 90],
    s = S().to(0, 0.64, 0).box(1.24, 0.46, 0.6, INOX).to(0, 0.885, 0).box(1.32, 0.03, 0.68, [175, 177, 180]).to(0, 0.415, 0).box(1.27, 0.035, 0.63, EDGE); // prettier-ignore
  // the painted front with its frame, a shelf's lip above, and the same on both ends
  s.to(0, 0.655, 0.302).box(1.06, 0.31, 0.012, TINT).to(0, 0.655, 0.306).box(0.98, 0.23, 0.01, [214, 206, 184]).to(0, 0.655, 0.309).box(0.92, 0.17, 0.01, TINT); // prettier-ignore
  for (const y of [0.49, 0.82]) s.to(0, y, 0.306).box(1.12, 0.018, 0.02, EDGE);
  for (const x of [-0.55, 0.55]) s.to(x, 0.655, 0.306).box(0.018, 0.33, 0.02, EDGE).to(x * 1.135, 0.655, 0).box(0.012, 0.3, 0.44, TINT); // prettier-ignore
  // two wheels with spokes on an axle, a leg at the other end, a bar to push it by
  for (const z of [0.36, -0.36]) {
    s.to(0.36, 0.26, z, [0, PI / 2]).lathe([[0.212, -0.018], [0.245, -0.02], [0.26, 0], [0.245, 0.02], [0.212, 0.018]], 26, BLACK).lathe([[0.2, -0.014], [0.214, -0.017], [0.214, 0.017], [0.2, 0.014], [0.2, -0.014]], 26, STEEL).lathe([[0, -0.03], [0.032, -0.03], [0.036, 0], [0.032, 0.03], [0, 0.03]], 10, STEEL); // prettier-ignore
    s.to();
    for (let i = 0; i < 10; i++) s.tube([[0.36, 0.26, z], [0.36 + 0.206 * cos(i * 0.6283), 0.26 + 0.206 * sin(i * 0.6283), z]], 0.0045, 3, STEEL); // prettier-ignore
    s.tube(
      [
        [-0.5, 0.42, z * 0.75],
        [-0.52, 0.004, z * 0.8],
      ],
      0.016,
      6,
      EDGE,
    );
  }
  s.to()
    .tube(
      [
        [0.36, 0.26, -0.36],
        [0.36, 0.26, 0.36],
      ],
      0.012,
      6,
      EDGE,
    )
    .to(0.36, 0.33, 0)
    .box(0.05, 0.15, 0.5, EDGE);
  s.to().tube([[-0.62, 0.8, -0.24], [-0.82, 0.86, -0.24], [-0.85, 0.87, -0.2], [-0.85, 0.87, 0.2], [-0.82, 0.86, 0.24], [-0.62, 0.8, 0.24]], 0.014, 6, STEEL); // prettier-ignore
  // clean bowls in a stack, jars of chilli, sugar and vinegar, a cloth
  for (let i = 0; i < 4; i++) bowl(s.to(0.12, 0.9 + i * 0.021, 0.24), 0.075, 0.055, WHITE);
  for (const [i, c] of [[150, 24, 8], [206, 200, 186], [170, 120, 30]].entries()) s.to(0.5 + (i % 2) * 0.075, 0.9, 0.17 + i * 0.05).lathe([[0, 0], [0.03, 0], [0.032, 0.07], [0.026, 0.078], [0.026, 0.085, RED], [0, 0.088, RED]], 9, c); // prettier-ignore
  s.to(-0.06, 0.9, 0.12).lathe([[0.14, 0], [0.15, 0.02], [0.15, 0.18], [0.16, 0.19], [0.138, 0.19], [0.134, 0.15, [96, 48, 16]], [0, 0.15, [96, 48, 16]]], 18, STEEL); // prettier-ignore
  for (const [x, z] of FOUR) s.to(-0.43 + x * 0.2, 1.09, z * 0.24).box(0.018, 0.38, 0.018, STEEL);
  s.to(-0.43, 1.285, 0).box(0.44, 0.014, 0.52, [190, 200, 205]).to(-0.43, 1.08, 0).box(0.38, 0.008, 0.44, STEEL);
  for (let i = 0; i < 6; i++) bowl(s.to(-0.55 + 0.12 * (i % 3), i < 3 ? 0.9 : 1.086, i % 2 ? 0.1 : -0.1), 0.07, 0.05, [[196, 160, 60], [170, 40, 20], [70, 120, 30]][i % 3], [[210, 180, 90], [140, 30, 14], [50, 100, 24]][i % 3]); // prettier-ignore
  // the gas ring under the wok
  s.to(0.31, 0.9, 0.08).lathe([[0.1, 0], [0.125, 0], [0.13, 0.02], [0.105, 0.025], [0.1, 0]], 16, BLACK).lathe([[0, 0.004], [0.06, 0.004], [0.05, 0.02], [0, 0.022]], 12, [40, 90, 190]); // prettier-ignore
  for (let i = 0; i < 4; i++)
    s.to(0.31 + 0.115 * cos(i * 1.57 + 0.8), 0.92, 0.08 + 0.115 * sin(i * 1.57 + 0.8)).box(0.02, 0.05, 0.02, BLACK);
  s.to(0.62, 0, -0.3).tube([[0, 0.3, 0], [0, 2.3, 0]], 0.018, 6, STEEL); // prettier-ignore
  s.to(0.02, 1.69, 0.05).ball(0.045, 4, SHINE, 1.15).to().tube([[0.02, 1.75, 0.05], [0.02, 2.2, 0.02]], 0.004, 4, BLACK).to(0.02, 1.76, 0.05).lathe([[0.022, -0.02], [0.022, 0.02], [0, 0.03]], 8, BLACK); // prettier-ignore
  s.to(0.1, 0, -0.05).lathe([[1.06, 1.9], [1.065, 1.99], [0.88, 2.08], [0.62, 2.18], [0.32, 2.26], [0, 2.3]], 24, TINT).lathe([[0, 2.285], [0.32, 2.245], [0.62, 2.165], [0.88, 2.065], [1.055, 1.98], [1.05, 1.9]], 24, TINT); // prettier-ignore
  return s;
}
const UP = [0, -PI / 2]; // what is carried level in the hand: its top looks out of the palm
/* prettier-ignore */
export const SHAPES = {
  // ---- in the hand ----
  phone: () => S().to(0, 0.03, 0.012).box(0.074, 0.152, 0.008, BLACK).to(0, 0.03, 0.0168).box(0.068, 0.144, 0.0012, [60, 90, 130]),
  brolly,
  bag: () => S().tube([[0, 0, -0.012], [0, -0.06, -0.05], [0, -0.16, -0.09]], 0.004, 4, TINT).tube([[0, 0, 0.012], [0, -0.06, 0.05], [0, -0.16, 0.09]], 0.004, 4, TINT).lathe([[0, -0.42], [0.06, -0.42], [0.1, -0.41], [0.12, -0.33], [0.115, -0.22], [0.095, -0.15], [0.02, -0.12]], 9, TINT),
  tray: () => S().to(0.05, 0.02, -0.014, UP).lathe([[0, 0], [0.17, 0], [0.185, 0.02], [0.18, 0.02], [0.165, 0.006], [0, 0.006]], 20, STEEL),
  cup: () => S().lathe([[0, -0.06], [0.026, -0.06], [0.036, 0.07], [0.034, 0.07], [0.03, 0.05, [70, 34, 12]], [0, 0.05, [70, 34, 12]]], 10, [190, 200, 205]).tube([[0.005, 0.04, 0.005], [0.018, 0.14, 0.012]], 0.003, 4, RED),
  noodles: () => bowl(S().to(0.03, 0, -0.012, UP), 0.088, 0.07, WHITE, [120, 62, 16]),
  sticks: () => S().tube([[0.02, -0.03, 0.01], [0.14, 0.09, 0.015]], 0.0022, 4, WOOD).tube([[0.02, -0.03, 0.018], [0.14, 0.085, 0.022]], 0.0022, 4, WOOD),
  almsbowl: () => S().to(0.1, 0, 0.03, UP).lathe([[0.03, -0.11], [0.1, -0.08], [0.128, 0], [0.11, 0.075], [0.088, 0.095], [0.08, 0.09], [0, 0.085]], 18, [16, 15, 16]),
  rice: () => bowl(S().to(0.075, 0, -0.012, UP), 0.095, 0.085, [150, 142, 120], [214, 206, 184]).lathe([[0.082, 0.074], [0.068, 0.098], [0.04, 0.116], [0, 0.123]], 12, [214, 206, 184]),
  wok: () => S().to(0.32, 0, 0.04, UP).lathe([[0, -0.07], [0.09, -0.055], [0.17, 0], [0.165, 0], [0.085, -0.045], [0, -0.058]], 18, [26, 26, 28]).to().tube([[-0.05, 0, 0], [0.16, 0, 0.03]], 0.012, 6, WOOD),
  ladle: () => S().tube([[0, -0.08, 0], [0, 0.31, 0]], 0.005, 5, STEEL).to(0, 0.32, 0.02, [0, 1.1]).lathe([[0, -0.02], [0.03, -0.012], [0.042, 0.006], [0.04, 0.006], [0, -0.012]], 9, STEEL),
  // what is in the wok: a clump of noodles, greens and egg, drawn four times
  fried: () => {
    const s = S();
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        q = 0.012 + 0.0045 * i;
      s.to(cos(a) * q, 0.006 * (i % 4), sin(a) * q, [i % 3, a]).box(...(i % 3 === 2 ? [0.034, 0.006, 0.02, [44, 110, 16]] : i % 3 ? [0.05, 0.009, 0.01, [214, 142, 52]] : [0.028, 0.014, 0.024, [196, 92, 26]])); // prettier-ignore
    }
    return s;
  },
  paddle: () => S().tube([[0, -0.1, 0], [0, 0.34, 0]], 0.012, 6, WHITE).to(0, 0.5, 0, [0, PI / 2]).lathe([[0, -0.008], [0.165, -0.008], [0.165, 0.008], [0, 0.008]], 24, WHITE).lathe([[0, -0.011], [0.14, -0.011], [0.14, 0.011], [0, 0.011]], 24, RED),
  cleaver: () => S().tube([[0, -0.06, 0], [0, 0.05, 0]], 0.013, 6, WOOD).to(0.012, 0.15, 0).box(0.09, 0.19, 0.003, STEEL),
  broom: () => leaves(S().tube([[0, 0.55, 0], [0, -0.55, 0]], 0.011, 6, PALE).to(0, -0.5, 0, [0, PI]), 34, 0.44, 0.09, STRAW),
  net,
  needle: () => S().box(0.012, 0.16, 0.004, [150, 60, 20]),
  seedlings: () => leaves(S().to(0, -0.05, 0), 26, 0.34, 0.035, [52, 120, 16]),
  bunch: () => leaves(S().to(0, -0.1, 0), 30, 0.7, 0.05, [186, 134, 40]),
  sickle: () => S().tube([[0, -0.06, 0], [0, 0.06, 0]], 0.013, 6, WOOD).tube([[0, 0.06, 0], [0.03, 0.16, 0], [0.1, 0.21, 0], [0.18, 0.2, 0, 0.002]], 0.006, 4, STEEL),
  longdrum: () => S().lathe([[0, -0.42], [0.1, -0.42], [0.105, -0.4], [0.045, -0.18], [0.06, -0.05], [0.12, 0.12], [0.118, 0.2], [0.11, 0.215, WHITE], [0, 0.22, WHITE]], 16, TINT),
  guitar,
  salo,
  bow,
  sueng,
  taphon,
  khaen,
  hammer: () => S().tube([[0, -0.1, 0], [0, 0.2, 0]], 0.012, 6, PALE).to(0.01, 0.21, 0).box(0.11, 0.03, 0.03, STEEL),
  // four long curved nails of brass over the fingers of a dancer, with a red tassel each
  nails: () => {
    const s = S();
    for (let i = 0; i < 4; i++) {
      const y = 0.034 - i * 0.022, l = [0.92, 1, 0.97, 0.86][i], q = y * 0.6; // prettier-ignore
      s.to().tube([[0.022, y, -0.012, 0.0088], [0.035 + 0.05 * l, y + q * 0.4, -0.026, 0.0065], [0.035 + 0.105 * l, y + q, -0.05, 0.004], [0.035 + 0.15 * l, y + q * 1.6, -0.09, 0.001]], 0.007, 6, [196, 134, 40]); // prettier-ignore
      s.to(0.035 + 0.152 * l, y + q * 1.6, -0.093).ball(0.008, 3, RED);
    }
    return s;
  },
  candle: () => S().lathe([[0, -0.07], [0.012, -0.07], [0.011, 0.13], [0, 0.133]], 8, [196, 176, 120]).to(0, 0.05, 0).lathe([[0.012, 0], [0.034, 0.012], [0.036, 0.018], [0.012, 0.008]], 10, [150, 110, 30]).to(0, 0.136, 0).lathe([[0, 0], [0.008, 0.012], [0.006, 0.026], [0, 0.048]], 7, SHINE),
  // a northern sword: a long hilt and a narrow blade with a little bend
  sword: () => S().tube([[0, -0.15, 0], [0, 0.09, 0]], 0.012, 7, [70, 20, 12]).lathe([[0, 0.09], [0.024, 0.09], [0.024, 0.1], [0, 0.1]], 10, [170, 120, 34]).lathe([[0, -0.17], [0.015, -0.165], [0.015, -0.15], [0, -0.148]], 8, [170, 120, 34]).tube([[0, 0.1, 0, 0.007], [0.004, 0.35, 0, 0.009], [0.02, 0.6, 0, 0.009], [0.05, 0.76, 0, 0.001]], 0.008, 4, [190, 194, 200]),
  // a small lute of the north, held by its neck
  lute: () => S().tube([[0, 0.24, 0], [0, -0.3, 0]], 0.014, 6, [70, 34, 14]).box(0.03, 0.09, 0.02, [70, 34, 14]).to(0, -0.4, 0, [0, PI / 2]).lathe([[0, -0.03], [0.1, -0.028], [0.125, 0], [0.1, 0.028], [0, 0.03]], 20, [120, 62, 24]).to(0, -0.38, 0.031, [0, PI / 2]).lathe([[0, -0.002], [0.026, -0.002], [0.026, 0.002], [0, 0.002]], 12, [20, 10, 6]).to(0, 0, 0.034).tube([[-0.006, 0.18, -0.012], [-0.006, -0.46, 0]], 0.0012, 3, STEEL).tube([[0.006, 0.18, -0.012], [0.006, -0.46, 0]], 0.0012, 3, STEEL),
  // a paddle of wood for pans and vats: it lies the way from the right hand through the left, as the act 'stir' holds them
  stirrer: () => {
    const on = (l) => [0.857 * l, 0.325 * l, -0.401 * l];
    return S().tube([on(-0.22), on(0.8)], 0.014, 7, PALE).tube([on(0.78), on(0.84), on(1.0)].map((p, i) => [...p, [0.016, 0.04, 0.046][i]]), 0.04, 7, PALE);
  },
  shovel: () => S().tube([[0, 0.35, 0], [0, -0.75, 0]], 0.015, 6, PALE).to(0, -0.88, 0.01).box(0.2, 0.28, 0.006, STEEL),
  // ---- on the head: 0, 0, 0 is the crown, z the way the face looks ----
  ngob: () => S().lathe([[0.215, -0.11], [0.2, -0.085], [0.13, -0.035], [0.085, 0.005], [0.075, 0.045], [0, 0.06]], 22, STRAW).lathe([[0, 0.05], [0.07, 0.035], [0.08, 0], [0.125, -0.04], [0.212, -0.112]], 22, [96, 70, 34]),
  hardhat: () => S().lathe([[0.135, -0.075], [0.118, -0.07], [0.112, -0.03], [0.09, 0.02], [0.05, 0.043], [0, 0.05]], 18, TINT),
  // ---- standing about ----
  cart,
  stool: () => stool(0.45),
  moped,
  low: () => stool(0.28),
  table,
  bowlOn: () => bowl(S(), 0.088, 0.07, WHITE, [120, 62, 16]),
  board,
  basket: () => S().lathe([[0, 0], [0.15, 0], [0.24, 0.22], [0.245, 0.25], [0.23, 0.25], [0.2, 0.17, GREEN], [0.1, 0.24, [60, 100, 24]], [0, 0.26, [80, 120, 30]]], 16, STRAW),
  mat: () => S().to(0, 0.012, 0).box(1.7, 0.014, 0.9, TINT),
  dais: () => S().to(0, 0.11, 0).box(1.15, 0.22, 1.05, WOOD).to(0, 0.23, 0).box(1.02, 0.02, 0.9, TINT),
  // striped cloth, a little uneven on the sand
  towel: () => {
    const s = S();
    for (let i = 0; i < 7; i++) s.to(0, 0.014 + 0.003 * (i % 3), (i - 3) * 0.262).box(0.86, 0.016, 0.263, i % 2 ? CREAM : TINT);
    return s;
  },
  // eight fields, every other one pale, with a rim that hangs down
  sunshade: () => {
    const s = S().tube([[0, -0.2, 0], [0, 2.25, 0]], 0.02, 7, PALE); // prettier-ignore
    for (let i = 0; i < 8; i++) {
      const c = i % 2 ? CREAM : TINT,
        part = { from: (i * TAU) / 8, all: TAU / 8 };
      s.lathe([[1.16, 1.66], [1.15, 1.8], [0.8, 2.02], [0.4, 2.17], [0, 2.25]], 2, c, part).lathe([[0, 2.23], [0.4, 2.15], [0.8, 2], [1.14, 1.785], [1.15, 1.66]], 2, c, part); // prettier-ignore
    }
    return s;
  },
  surfboard,
  tank: () => S().lathe([[0, 0.02], [0.08, 0.02], [0.092, 0.05], [0.092, 0.5], [0.07, 0.57], [0.025, 0.6], [0.025, 0.66], [0, 0.665]], 14, TINT),
  football,
  takraw: () => S().ball(0.068, 6, [170, 110, 40]),
  goal: () => S().tube([[-1.5, 0, 0], [-1.5, 1.8, 0], [1.5, 1.8, 0], [1.5, 0, 0]], 0.035, 7, PALE),
  takrawnet,
  loom,
  birdcage,
  pole: () => S().tube([[0, 0, 0], [0, 3.6, 0]], 0.03, 7, PALE),
  guitarcase,
  heap: () => S().lathe([[0.62, 0], [0.48, 0.16], [0.25, 0.34], [0, 0.42]], 14, [120, 92, 60]),
  earth: () => S().lathe([[0.6, 0], [0.5, 0.1], [0.34, 0.2], [0.2, 0.23], [0.08, 0.31], [0, 0.32]], 9, [44, 30, 19]),
  bricks,
  hammock,
  daybed,
  lounger,
  rod,
  stove,
};
export const names = Object.keys(SHAPES);

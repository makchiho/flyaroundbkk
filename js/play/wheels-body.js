// A rigid body: where it is, how it is turned, what pushes it. Shared by everything on wheels and on water. Plain numbers, no renderer.
// Its own axes: x forward, y up, z to the right. The world: x east, y up, z south, metres, seconds, kilogrammes.
// A heading is the angle from east towards north, as in the traffic (js/traffic/sim.js).
export const G = 9.81;
export const cl = (x, a, b) => (x < a ? a : x > b ? b : x);
export const mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => ((x = cl((x - a) / (b - a), 0, 1)), x * x * (3 - 2 * x));
export const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
// a table of [x, y], straight lines in between
export const table = (T, x) => {
  if (x <= T[0][0]) return T[0][1];
  for (let i = 1; i < T.length; i++)
    if (x <= T[i][0]) return mix(T[i - 1][1], T[i][1], (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0]));
  return T[T.length - 1][1];
};
export class Body {
  constructor(mass, inertia, cg) {
    this.m = mass;
    this.I = inertia; // about x (roll), y (yaw), z (pitch)
    this.cg = cg; // from the vehicle's own 0, 0, 0
    this.p = [0, 0, 0]; // where the centre of gravity is
    this.q = [0, 0, 0, 1];
    this.v = [0, 0, 0];
    this.w = [0, 0, 0]; // turning, world axes
    this.R = [1, 0, 0, 0, 1, 0, 0, 0, 1]; // columns: forward, up, right
    this.F = [0, 0, 0];
    this.T = [0, 0, 0];
  }
  // stand at a place (of the vehicle's own 0, 0, 0) with a heading; up: the way the ground faces
  place(x, y, z, heading, up = [0, 1, 0]) {
    const c = Math.cos(heading),
      s = Math.sin(heading),
      d = c * up[0] - s * up[2];
    let f = [c - d * up[0], -d * up[1], -s - d * up[2]];
    const l = Math.hypot(...f) || 1;
    f = f.map((k) => k / l);
    const r = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]];
    this.turnTo([f[0], f[1], f[2], up[0], up[1], up[2], r[0], r[1], r[2]]);
    const o = this.dir(this.cg);
    this.p = [x + o[0], y + o[1], z + o[2]];
    this.v = [0, 0, 0];
    this.w = [0, 0, 0];
  }
  // the turn, from three columns
  turnTo(R) {
    const [a, d, g, b, e, h, c, f, i] = R, // a b c / d e f / g h i by rows
      t = a + e + i;
    let q;
    if (t > 0) {
      const s = Math.sqrt(t + 1) * 2;
      q = [(h - f) / s, (c - g) / s, (d - b) / s, s / 4];
    } else if (a > e && a > i) {
      const s = Math.sqrt(1 + a - e - i) * 2;
      q = [s / 4, (b + d) / s, (c + g) / s, (h - f) / s];
    } else if (e > i) {
      const s = Math.sqrt(1 + e - a - i) * 2;
      q = [(b + d) / s, s / 4, (f + h) / s, (c - g) / s];
    } else {
      const s = Math.sqrt(1 + i - a - e) * 2;
      q = [(c + g) / s, (f + h) / s, s / 4, (d - b) / s];
    }
    this.q = q;
    this.axes();
  }
  axes() {
    const [x, y, z, w] = this.q,
      R = this.R;
    R[0] = 1 - 2 * (y * y + z * z);
    R[1] = 2 * (x * y + z * w);
    R[2] = 2 * (x * z - y * w);
    R[3] = 2 * (x * y - z * w);
    R[4] = 1 - 2 * (x * x + z * z);
    R[5] = 2 * (y * z + x * w);
    R[6] = 2 * (x * z + y * w);
    R[7] = 2 * (y * z - x * w);
    R[8] = 1 - 2 * (x * x + y * y);
  }
  dir(a, o = [0, 0, 0]) {
    const R = this.R,
      [x, y, z] = a;
    o[0] = R[0] * x + R[3] * y + R[6] * z;
    o[1] = R[1] * x + R[4] * y + R[7] * z;
    o[2] = R[2] * x + R[5] * y + R[8] * z;
    return o;
  }
  // a point of the vehicle in the world, and back
  at(a, o = [0, 0, 0]) {
    const c = this.cg,
      x = a[0] - c[0],
      y = a[1] - c[1],
      z = a[2] - c[2],
      R = this.R,
      p = this.p;
    o[0] = p[0] + R[0] * x + R[3] * y + R[6] * z;
    o[1] = p[1] + R[1] * x + R[4] * y + R[7] * z;
    o[2] = p[2] + R[2] * x + R[5] * y + R[8] * z;
    return o;
  }
  inside(P) {
    const R = this.R,
      x = P[0] - this.p[0],
      y = P[1] - this.p[1],
      z = P[2] - this.p[2];
    return [
      R[0] * x + R[1] * y + R[2] * z + this.cg[0],
      R[3] * x + R[4] * y + R[5] * z + this.cg[1],
      R[6] * x + R[7] * y + R[8] * z + this.cg[2],
    ];
  }
  // how fast the point P of the body moves
  vel(P, o = [0, 0, 0]) {
    const x = P[0] - this.p[0],
      y = P[1] - this.p[1],
      z = P[2] - this.p[2],
      w = this.w,
      v = this.v;
    o[0] = v[0] + w[1] * z - w[2] * y;
    o[1] = v[1] + w[2] * x - w[0] * z;
    o[2] = v[2] + w[0] * y - w[1] * x;
    return o;
  }
  push(P, fx, fy, fz) {
    const F = this.F,
      T = this.T,
      x = P[0] - this.p[0],
      y = P[1] - this.p[1],
      z = P[2] - this.p[2];
    F[0] += fx;
    F[1] += fy;
    F[2] += fz;
    T[0] += y * fz - z * fy;
    T[1] += z * fx - x * fz;
    T[2] += x * fy - y * fx;
  }
  // the turning that a moment about the world's axes brings
  spin(t, k = 1) {
    const R = this.R,
      I = this.I,
      w = this.w;
    for (let i = 0; i < 3; i++) {
      const a = ((t[0] * R[i * 3] + t[1] * R[i * 3 + 1] + t[2] * R[i * 3 + 2]) / I[i]) * k;
      w[0] += R[i * 3] * a;
      w[1] += R[i * 3 + 1] * a;
      w[2] += R[i * 3 + 2] * a;
    }
  }
  // how heavy the body feels at P in the direction n
  felt(P, n) {
    const x = P[0] - this.p[0],
      y = P[1] - this.p[1],
      z = P[2] - this.p[2],
      c = [y * n[2] - z * n[1], z * n[0] - x * n[2], x * n[1] - y * n[0]],
      R = this.R;
    let k = 1 / this.m;
    for (let i = 0; i < 3; i++) k += (c[0] * R[i * 3] + c[1] * R[i * 3 + 1] + c[2] * R[i * 3 + 2]) ** 2 / this.I[i];
    return 1 / k;
  }
  // a knock at P
  hit(P, jx, jy, jz) {
    const x = P[0] - this.p[0],
      y = P[1] - this.p[1],
      z = P[2] - this.p[2],
      v = this.v,
      m = this.m;
    v[0] += jx / m;
    v[1] += jy / m;
    v[2] += jz / m;
    this.spin([y * jz - z * jy, z * jx - x * jz, x * jy - y * jx]);
  }
  // Something hard in the way at P, facing n: gives the knock back, with what scrapes along it. -> how hard it was, m/s
  meet(P, n, bounce, rub, u = null, um = Infinity) {
    const V = this.vel(P);
    if (u) for (let i = 0; i < 3; i++) V[i] -= u[i];
    const vn = V[0] * n[0] + V[1] * n[1] + V[2] * n[2];
    this.last = 0;
    if (vn >= 0) return 0;
    const mine = this.felt(P, n),
      e = 1 / (1 / mine + 1 / um),
      j = -(1 + (vn < -1.5 ? bounce : 0)) * vn * e,
      s = [V[0] - n[0] * vn, V[1] - n[1] * vn, V[2] - n[2] * vn],
      l = Math.hypot(...s);
    this.hit(P, n[0] * j, n[1] * j, n[2] * j);
    if (l > 1e-4) {
      const t = s.map((k) => k / l),
        f = -Math.min(rub * j, l * Math.min(this.felt(P, t), um) * 0.7);
      this.hit(P, t[0] * f, t[1] * f, t[2] * f);
    }
    this.last = j; // for whoever was hit
    return -vn;
  }
  // forces of this step into speed, speed into place
  move(h) {
    const { p, v, w, q, F, T, m } = this;
    v[0] += (F[0] / m) * h;
    v[1] += (F[1] / m) * h;
    v[2] += (F[2] / m) * h;
    this.spin(T, h);
    F[0] = F[1] = F[2] = T[0] = T[1] = T[2] = 0;
    p[0] += v[0] * h;
    p[1] += v[1] * h;
    p[2] += v[2] * h;
    const l = Math.hypot(w[0], w[1], w[2]);
    if (l > 14) for (let i = 0; i < 3; i++) w[i] *= 14 / l;
    const [a, b, c, d] = q,
      k = h / 2,
      x = w[0] * k,
      y = w[1] * k,
      z = w[2] * k;
    q[0] = a + x * d + y * c - z * b;
    q[1] = b + y * d + z * a - x * c;
    q[2] = c + z * d + x * b - y * a;
    q[3] = d - x * a - y * b - z * c;
    const n = 1 / Math.hypot(q[0], q[1], q[2], q[3]);
    for (let i = 0; i < 4; i++) q[i] *= n;
    this.axes();
  }
  get heading() {
    return Math.atan2(-this.R[2], this.R[0]);
  }
  // where the vehicle's own 0, 0, 0 is
  get foot() {
    return this.at([0, 0, 0]);
  }
  save(o = {}) {
    o.p = this.p.slice();
    o.q = this.q.slice();
    return o;
  }
}
// between two saved places, for the picture: -> column-major 4 x 4, vehicle to world
export function between(a, b, t, cg, out) {
  const d = a.q[0] * b.q[0] + a.q[1] * b.q[1] + a.q[2] * b.q[2] + a.q[3] * b.q[3],
    s = d < 0 ? -t : t,
    q = [0, 1, 2, 3].map((i) => a.q[i] * (1 - t) + b.q[i] * s),
    l = 1 / Math.hypot(...q),
    [x, y, z, w] = q.map((k) => k * l),
    R = [
      1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0,
      2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0,
      2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0,
    ]; // prettier-ignore
  for (let i = 0; i < 12; i++) out[i] = R[i];
  for (let i = 0; i < 3; i++) out[12 + i] = mix(a.p[i], b.p[i], t) - (R[i] * cg[0] + R[4 + i] * cg[1] + R[8 + i] * cg[2]);
  out[15] = 1;
  return out;
}

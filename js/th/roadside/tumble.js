// One thing that has been knocked over: a small rigid body with a few corners that meet the ground, until it lies still. No three.js, no page:
// tools/test/loose.mjs throws things about in Node.
//   const t = new Tumble({ m, x, y, z, yaw, half: [x, y, z], points: [x, y, z, ...], ball, bounce, grip, air })
//                 x y z: its centre of gravity; half: of the box that gives it its inertia; points: where it touches, from the centre of gravity;
//                 ball: it is round, of this radius; air: how much the air slows it, a second
//   t.kick(px, py, pz, nx, ny, nz, speed, bounce, M)   something of M kg meets it at p with that speed along n; how much speed M loses
//   t.step(dt, ground, push)    ground(x, z, y) -> { y, nx, ny, nz, water }, push(x, z, r, y, h, out) as in js/play/solid.js
//   t.awake, t.p, t.q, t.hard   hard: how hard it has come down in this step, m/s
const G = 9.81,
  TURN = 14, // radians a second at most
  STEP = 1 / 90,
  OUT = [0, 0, 0];
const { max, min, sqrt, sin, cos, ceil } = Math;
export class Tumble {
  constructor({ m, x, y, z, yaw = 0, half, points, ball = 0, bounce = 0.3, grip = 0.55, air = 0.15 }) {
    Object.assign(this, { m, half, points, ball, bounce, grip, air });
    this.p = [x, y, z];
    this.q = [0, sin(yaw / 2), 0, cos(yaw / 2)];
    this.v = [0, 0, 0];
    this.w = [0, 0, 0];
    this.R = new Float64Array(9); // columns: its own x, y, z
    const [a, b, c] = half.map((h) => max(h, 0.06)),
      k = m / 3;
    this.I = [k * (b * b + c * c), k * (a * a + c * c), k * (a * a + b * b)]; // its own axes
    this.J = new Float64Array(9); // the inverse, in the axes of the world
    this.reach = 0;
    for (let i = 0; i < points.length; i += 3) this.reach = max(this.reach, Math.hypot(points[i], points[i + 1], points[i + 2]));
    this.reach = max(this.reach, ball);
    this.low = this.high = 0; // its lowest and highest corner, from the centre
    this.awake = true;
    this.still = this.age = this.hard = 0;
    this.wet = false;
    this.axes();
  }
  axes() {
    const [x, y, z, w] = this.q,
      R = this.R,
      J = this.J,
      I = this.I;
    R[0] = 1 - 2 * (y * y + z * z);
    R[1] = 2 * (x * y + z * w);
    R[2] = 2 * (x * z - y * w);
    R[3] = 2 * (x * y - z * w);
    R[4] = 1 - 2 * (x * x + z * z);
    R[5] = 2 * (y * z + x * w);
    R[6] = 2 * (x * z + y * w);
    R[7] = 2 * (y * z - x * w);
    R[8] = 1 - 2 * (x * x + y * y);
    for (let r = 0; r < 3; r++)
      for (let c = r; c < 3; c++)
        J[r * 3 + c] = J[c * 3 + r] = (R[r] * R[c]) / I[0] + (R[3 + r] * R[3 + c]) / I[1] + (R[6 + r] * R[6 + c]) / I[2];
  }
  // how easily the point r (from the centre) gives way along n
  gives(rx, ry, rz, nx, ny, nz) {
    const J = this.J,
      a = ry * nz - rz * ny,
      b = rz * nx - rx * nz,
      c = rx * ny - ry * nx;
    return (
      1 / this.m +
      a * (J[0] * a + J[1] * b + J[2] * c) +
      b * (J[3] * a + J[4] * b + J[5] * c) +
      c * (J[6] * a + J[7] * b + J[8] * c)
    );
  }
  // an impulse at the point r from the centre
  push(rx, ry, rz, jx, jy, jz) {
    const { v, w, J } = this,
      a = ry * jz - rz * jy,
      b = rz * jx - rx * jz,
      c = rx * jy - ry * jx,
      k = 1 / this.m;
    v[0] += jx * k;
    v[1] += jy * k;
    v[2] += jz * k;
    w[0] += J[0] * a + J[1] * b + J[2] * c;
    w[1] += J[3] * a + J[4] * b + J[5] * c;
    w[2] += J[6] * a + J[7] * b + J[8] * c;
  }
  kick(px, py, pz, nx, ny, nz, speed, bounce = 0.25, M = 1e9) {
    const rx = px - this.p[0],
      ry = py - this.p[1],
      rz = pz - this.p[2],
      { v, w } = this,
      mine = (v[0] + w[1] * rz - w[2] * ry) * nx + (v[1] + w[2] * rx - w[0] * rz) * ny + (v[2] + w[0] * ry - w[1] * rx) * nz,
      into = speed - mine;
    if (into <= 0) return 0;
    const j = ((1 + bounce) * into) / (this.gives(rx, ry, rz, nx, ny, nz) + 1 / M);
    this.push(rx, ry, rz, j * nx, j * ny, j * nz);
    this.wake();
    return j / M;
  }
  wake() {
    this.awake = true;
    this.still = this.age = 0;
  }
  step(dt, ground, push) {
    this.hard = 0;
    if (!this.awake) return;
    this.age += dt;
    const { p, v } = this,
      fast = sqrt(v[0] * v[0] + v[2] * v[2]);
    // the ground under it as a plane, asked for once
    const g = ground(p[0], p[2], p[1] + 0.3),
      ny = g.ny || 1,
      nx = g.nx || 0,
      nz = g.nz || 0,
      gx = p[0],
      gz = p[2],
      float = g.water !== null && g.water !== undefined && g.water > g.y,
      gy = float ? g.water : g.y;
    const n = ceil(min(dt, 0.1) / STEP),
      h = min(dt, 0.1) / n;
    if (float !== this.wet) ((this.wet = float), float && p[1] + this.low < gy && (this.splash = -v[1]));
    for (let i = 0; i < n; i++) this.one(h, gx, gy, gz, nx, ny, nz, float);
    // walls, houses, posts of concrete
    if (push && fast > 0.8) {
      const r = min(0.3, max(0.08, min(this.half[0], this.half[2]))),
        k = max(1, ceil((fast * dt) / (r + 0.25))),
        bx = p[0] - v[0] * dt,
        bz = p[2] - v[2] * dt;
      for (let i = 1; i <= k; i++) {
        const x = bx + ((p[0] - bx) * i) / k,
          z = bz + ((p[2] - bz) * i) / k;
        push(x, z, r, p[1] - 0.1, 0.3, OUT);
        const d = sqrt(OUT[0] * OUT[0] + OUT[1] * OUT[1]);
        if (d < 1e-4) continue;
        const ux = OUT[0] / d,
          uz = OUT[1] / d,
          a = v[0] * ux + v[2] * uz;
        p[0] = x + OUT[0];
        p[2] = z + OUT[1];
        if (a < 0) {
          v[0] -= 1.3 * a * ux;
          v[2] -= 1.3 * a * uz;
          for (let j = 0; j < 3; j++) this.w[j] *= 0.6;
          this.hard = max(this.hard, -a);
        }
        break;
      }
    }
    const { w } = this,
      calm = v[0] * v[0] + v[1] * v[1] + v[2] * v[2] + 0.1 * (w[0] * w[0] + w[1] * w[1] + w[2] * w[2]);
    this.still = calm < 0.05 && this.touch ? this.still + dt : 0;
    if (this.still > 0.3 || this.age > 9) this.awake = false;
  }
  one(h, gx, gy, gz, nx, ny, nz, float) {
    const { p, v, w, q, R, points, ball } = this,
      slow = 1 - min(0.5, this.air * h),
      late = this.age > 4 ? 1 - min(0.5, h * 1.5 * (this.age - 4)) : 1;
    v[1] -= G * h;
    for (let i = 0; i < 3; i++) ((v[i] *= slow), (w[i] *= slow));
    const spin = sqrt(w[0] * w[0] + w[1] * w[1] + w[2] * w[2]);
    if (spin > TURN) for (let i = 0; i < 3; i++) w[i] *= TURN / spin;
    for (let i = 0; i < 3; i++) p[i] += v[i] * h;
    const [a, b, c] = w,
      [x, y, z, s] = q,
      k = h / 2;
    q[0] = x + k * (a * s + b * z - c * y);
    q[1] = y + k * (b * s + c * x - a * z);
    q[2] = z + k * (c * s + a * y - b * x);
    q[3] = s - k * (a * x + b * y + c * z);
    const l = 1 / sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
    for (let i = 0; i < 4; i++) q[i] *= l;
    this.axes();
    let deep = 0,
      low = 1e9,
      high = -1e9;
    this.touch = 0;
    for (let i = 0, end = ball ? 3 : points.length; i < end; i += 3) {
      let rx, ry, rz;
      if (ball) ((rx = -nx * ball), (ry = -ny * ball), (rz = -nz * ball));
      else {
        const u = points[i],
          t = points[i + 1],
          o = points[i + 2];
        rx = R[0] * u + R[3] * t + R[6] * o;
        ry = R[1] * u + R[4] * t + R[7] * o;
        rz = R[2] * u + R[5] * t + R[8] * o;
      }
      if (ry < low) low = ry;
      if (ry > high) high = ry;
      const under = (gx - p[0] - rx) * nx + (gy - p[1] - ry) * ny + (gz - p[2] - rz) * nz;
      if (under < 0) continue;
      this.touch++;
      if (under > deep) deep = under;
      const ux = v[0] + w[1] * rz - w[2] * ry,
        uy = v[1] + w[2] * rx - w[0] * rz,
        uz = v[2] + w[0] * ry - w[1] * rx,
        into = ux * nx + uy * ny + uz * nz;
      if (into >= 0) continue;
      if (-into > this.hard) this.hard = -into;
      const e = float ? 0 : into < -0.8 ? this.bounce : 0,
        j = (-(1 + e) * into) / this.gives(rx, ry, rz, nx, ny, nz);
      this.push(rx, ry, rz, j * nx, j * ny, j * nz);
      // what is left along the ground rubs
      const tx = ux - into * nx,
        ty = uy - into * ny,
        tz = uz - into * nz,
        t = sqrt(tx * tx + ty * ty + tz * tz);
      if (t < 1e-4) continue;
      const f = min(this.grip * j, t / this.gives(rx, ry, rz, tx / t, ty / t, tz / t)) / t;
      this.push(rx, ry, rz, -tx * f, -ty * f, -tz * f);
    }
    this.low = ball ? -ball : low;
    this.high = ball ? ball : high;
    if (!this.touch) return;
    const up = max(0, deep - 0.004) * 0.6;
    p[0] += nx * up;
    p[1] += ny * up;
    p[2] += nz * up;
    const rub = (1 - min(0.5, h * (ball ? 0.9 : 2.2) * (float ? 2 : 1))) * late;
    for (let i = 0; i < 3; i++) w[i] *= rub;
    if (ball || late < 1 || float) ((v[0] *= late * (1 - h * 0.5)), (v[2] *= late * (1 - h * 0.5)));
  }
}
/** The turn as three numbers for the card, its fourth is made positive; to: where they go */
export function packed(q, to, at = 0) {
  const s = q[3] < 0 ? -1 : 1;
  to[at] = q[0] * s;
  to[at + 1] = q[1] * s;
  to[at + 2] = q[2] * s;
  return to;
}
/** the eight corners of a box lo..hi, `inner` of it in plan, seen from c */
export function corners(lo, hi, c, inner = 1) {
  const out = [];
  for (const x of [lo[0], hi[0]])
    for (const y of [lo[1], hi[1]]) for (const z of [lo[2], hi[2]]) out.push((x - c[0]) * inner, y - c[1], (z - c[2]) * inner);
  return out;
}

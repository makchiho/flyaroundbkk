// How boats go: the hull is felt at a dozen points, each carries by how deep it is in the water, so that waves lift, tilt and slap it.
// Faster than its own wave it climbs onto the water and planes. Same steps, walls and knocks as everything on wheels.
//   world.water(x, z) -> height of the water with its waves, or null on dry land
import { G, cl, mix, ss } from './wheels-body.js';
import { Thing } from './wheels-thing.js';
const { abs, hypot, sign, min, max, atan, asin } = Math;
const A = [0, 0, 0],
  V = [0, 0, 0];
export class Boat extends Thing {
  constructor(spec) {
    super(spec);
    const { size, draught, hull, cg, mass } = spec,
      [l, w] = size,
      rows = 5;
    this.points = [];
    for (let i = 0; i < rows; i++) {
      const t = (i / (rows - 1)) * 2 - 1, // -1 stern .. 1 bow
        x = t * l * 0.46,
        // the bow rises out of the water and is narrow
        up = hull.rise * ss(0.1, 1.15, t) ** 1.6,
        wide = (w / 2) * mix(0.82, 0.8 * (1 - hull.bow), ss(0.1, 1, t));
      for (const side of [-1, 1]) this.points.push({ x, y: up - draught, z: side * wide, deep: 0, P: [0, 0, 0] });
    }
    // each carries its share, so that it floats level where the waterline is drawn
    const deep = this.points.map((p) => max(0, -p.y)),
      sum = (f) => this.points.reduce((n, p, i) => n + deep[i] * f(p), 0),
      s0 = sum(() => 1),
      mid = sum((p) => p.x) / s0,
      s2 = sum((p) => (p.x - mid) ** 2) / s0,
      tilt = (cg[0] - mid) / s2;
    for (const p of this.points) p.k = ((mass * G) / s0) * max(0.15, 1 + tilt * (p.x - mid));
    this.reset_();
  }
  reset_() {
    this.steer = this.lean = 0;
    this.gas = this.brakes = this.hand = this.load = this.slip = this.scraping = 0;
    this.gear = 1;
    this.revs = this.S.engine.idle;
    this.left = this.rise = this.over = this.air = 0;
    this.beat = 0;
    this.afloat = 1; // share of the hull that is in the water
    this.plane = 0; // 0 ploughs, 1 skims
    this.aground = false;
    for (const p of this.points) p.deep = 0;
  }
  one(h, I, world) {
    const S = this.S,
      b = this.body,
      R = b.R,
      v = this.speed,
      fast = abs(v);
    if (this.rise > 0) return this.lift(h, world);
    const gas = I.gas || 0,
      back = I.back || 0;
    this.want = cl(I.steer || 0, -1, 1);
    this.gear = back > 0.05 && gas < 0.05 ? -1 : 1;
    const push = gas > 0.05 ? gas : -back;
    this.gas += (push - this.gas) * min(1, h * (abs(push) > abs(this.gas) ? 2.2 : 3.5));
    this.steer += cl(this.want - this.steer, -h * 2.6, h * 2.6);
    // ---- the water under it ----
    let wet = 0,
      slam = 0;
    for (const p of this.points) {
      A[0] = p.x;
      A[1] = p.y;
      A[2] = p.z;
      b.at(A, p.P);
      const y = world.water(p.P[0], p.P[2]),
        deep = y === null || y === undefined ? 0 : cl(y - p.P[1], 0, S.size[2] * 0.8);
      if (deep > 0) {
        b.vel(p.P, V);
        const quick = -V[1], // down is positive
          n = p.k * deep + quick * (S.mass / this.points.length) * (quick > 0 ? 3.4 : 2.4) * min(1, deep / 0.12);
        b.push(p.P, 0, max(0, n), 0);
        wet++;
        if (p.deep === 0 && quick > 1.3) slam = max(slam, quick);
      }
      p.deep = deep;
    }
    wet /= this.points.length;
    this.afloat = wet;
    if (slam) this.tell('splash', slam, b.p);
    const inWater = min(1, wet * 2.5);
    if (!wet) this.air += h;
    else this.air = 0;
    // ---- along: thrust against the wave it makes, then against the water it skims ----
    const { plane, lift } = S.hull,
      run = v / S.top;
    let drag =
      S.thrust *
      (0.62 * run * abs(run) +
        0.16 * cl(v / 2, -1, 1) * min(1, fast / 3) +
        0.24 * sign(v) * Math.exp(-(((fast - plane) / (plane * 0.42)) ** 2)));
    const rev = this.gas < 0 ? 0.35 : 1,
      thrust = S.thrust * this.gas * rev * 1.02;
    this.plane += (ss(plane * 0.8, plane * 1.7, v) - this.plane) * min(1, h * 3);
    if (abs(this.gas) < 0.1) drag *= 1.7; // it sinks back into its own wave
    b.F[0] += R[0] * (thrust - drag) * inWater;
    b.F[2] += R[2] * (thrust - drag) * inWater;
    b.F[1] -= S.mass * G;
    // skimming lifts it out of the water, by the stern last: on the way there the bow stands up
    if (inWater) {
      const up = S.mass * G * 0.62 * lift * this.plane * inWater,
        bow = ss(plane * 0.35, plane, v) * (1 - 0.72 * this.plane) * max(0, this.gas);
      b.F[1] += up;
      const m = b.I[2] * (bow * 1.5 + 0.35 * this.plane);
      for (let i = 0; i < 3; i++) b.T[i] += R[6 + i] * m;
    }
    // ---- across: the keel holds, but gives; that is the slide of a boat ----
    const side = R[6] * b.v[0] + R[7] * b.v[1] + R[8] * b.v[2],
      hold = S.hull.keel * (6 + fast * 0.28), // the most it can, m/s2
      f = -cl(side * 3.2 * (0.4 + 0.6 * min(1, fast / 6)), -hold, hold) * S.mass * inWater;
    b.F[0] += R[6] * f;
    b.F[2] += R[8] * f;
    this.slip = abs(side);
    // ---- turning and leaning into it ----
    const yaw = -(b.w[0] * R[3] + b.w[1] * R[4] + b.w[2] * R[5]),
      bite = S.jet ? 0.12 + 0.88 * abs(this.gas) : 0.3 + 0.7 * abs(this.gas),
      way = ss(0, 4, fast + abs(this.gas) * 3) * (1 - 0.3 * ss(8, 24, fast)),
      aim = min(S.turn * bite * way, (hold * 0.92) / max(fast, 1)) * this.steer * (v < -0.5 ? -1 : 1),
      t = -(aim - yaw) * b.I[1] * 3.2 * inWater;
    for (let i = 0; i < 3; i++) b.T[i] += R[3 + i] * t;
    const bank = atan((yaw * v) / G) * (S.lean ? 0.9 : 0.45) + this.steer * (S.lean || 0) * 0.35 * ss(1, 8, fast),
      tilt = -asin(cl(R[7], -1, 1)),
      roll = b.w[0] * R[0] + b.w[1] * R[1] + b.w[2] * R[2],
      sure = ss(1, 7, fast),
      heel = S.lean ? 30 : 22, // who sits astride throws their weight over
      k = (cl(bank, -0.55, 0.55) * sure - tilt * mix(0.25, 1, sure)) * mix(16, heel, sure) - roll * mix(2.6, heel * 0.28, sure),
      // the crew's weight and the long hull keep the bow from standing up or digging in
      nose = asin(cl(R[1], -1, 1)),
      pitch = b.w[0] * R[6] + b.w[1] * R[7] + b.w[2] * R[8],
      far = nose - cl(nose, -0.09, 0.16),
      m = -far * 40 - pitch * (far ? 5 : 1.2);
    for (let i = 0; i < 3; i++) b.T[i] += R[i] * k * b.I[0] * inWater + R[6 + i] * m * b.I[2] * (wet ? 1 : 0.35);
    // the air, and the water that turns with it
    const vv = hypot(...b.v);
    for (let i = 0; i < 3; i++) b.F[i] -= 0.6 * S.size[1] * S.size[2] * 0.5 * vv * b.v[i];
    const calm = 1 - h * (wet ? 0.9 : 0.3);
    for (let i = 0; i < 3; i++) b.w[i] *= calm;
    // ---- engine note ----
    const E = S.engine,
      load = abs(this.gas),
      free = wet ? 1 : 1.25,
      aimed = E.idle + (E.max - E.idle) * load * free * mix(0.72, 1, min(1, fast / S.top + (wet ? 0 : 0.5)));
    this.revs += (min(aimed, E.max * 1.05) - this.revs) * min(1, h * E.brisk);
    this.load = wet ? load : load * 0.2;
    b.move(h);
    this.ashore(world, fast, h);
    this.beat ^= 1;
    this.scraping = this.aground ? min(1, fast / 5) : 0;
    this.walls(world, fast);
    if (R[4] < 0.3) this.over += h;
    else this.over = 0;
    if (this.over > 1.6) this.right();
  }
  level(world, p) {
    const y = world.water(p[0], p[2]);
    return y === null || y === undefined ? super.level(world, p) : { y, nx: 0, ny: 1, nz: 0 };
  }
  // sand, stones and banks under the hull
  ashore(world, fast, h) {
    const b = this.body;
    this.aground = false;
    for (let i = this.beat; i < this.points.length; i += 2) {
      const P = this.points[i].P,
        g = world.ground(P[0], P[2], P[1] - 0.3),
        deep = (g.y - P[1]) * g.ny;
      if (deep <= 0) continue;
      const hard = b.meet(P, [g.nx, g.ny, g.nz], 0.05, 0.45);
      if (hard > 1.2 || (!this.aground && fast > 4)) this.tell('bump', max(hard, 1), P);
      this.aground = true;
      for (let k = 0; k < 3; k++) b.p[k] += [g.nx, g.ny, g.nz][k] * min(deep, 0.2) * 0.3;
    }
    // the more of it lies dry, the harder the keel ploughs into the sand: a boat at full speed is stopped by the beach, not by the houses behind it
    if (this.aground) {
      const stay = max(0, 1 - (16 * h * (1 - this.afloat) ** 2) / max(fast, 0.01));
      b.v[0] *= stay;
      b.v[2] *= stay;
    }
  }
}

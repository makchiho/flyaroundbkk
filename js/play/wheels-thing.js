// What everything that moves has in common, on wheels or on water: a body in fixed steps, an outline that meets walls, posts and other
// vehicles, and a way back onto its feet. The world it moves through is described in js/play/wheels.js.
import { Body, between, cl, mix } from './wheels-body.js';
export const STEP = 1 / 120;
const { abs, hypot, min, max, sin, cos, PI } = Math;
const A = [0, 0, 0],
  B = [0, 0, 0],
  OUT = [0, 0, 0];
export class Thing {
  constructor(spec) {
    this.S = spec;
    const [l, w, h] = spec.size,
      m = spec.mass,
      k = spec.inertia || [1, 1, 1],
      box = (a, b, f) => ((m * (a * a + b * b)) / 12) * f;
    this.body = new Body(m, [box(w, h, k[0]), box(l, w, k[1]), box(l, h, k[2])], spec.cg);
    // the corners that scrape when it is on its side or its roof
    const x = l / 2,
      z = w / 2,
      T = (this.shape = { low: 0.22, belt: h * 0.55, top: h, tx: 0.55, tz: 0.7, ...spec.shell });
    this.shell = [];
    for (const [fx, y, fz] of [
      [1, T.low, T.lz ?? 1],
      [0.97, T.belt, 1],
      [T.tx, T.top, T.tz],
    ])
      // prettier-ignore
      for (const i of [1, -1]) for (const j of [1, -1]) this.shell.push([x * fx * i, y, z * fz * j]);
    // round the outline, for walls and posts
    const r = min(0.36, z),
      n = max(2, Math.ceil(l / 1.3));
    this.feelers = [];
    for (let i = 0; i < n; i++) {
      const u = mix(x - r, r - x, i / (n - 1));
      if (z - r < 0.08) this.feelers.push([u, 0, r]);
      else this.feelers.push([u, z - r, r], [u, r - z, r]);
    }
    this.assist = 1; // 1 keeps you on the road, 0 leaves you alone with it
    this.events = []; // { kind: 'bump' | 'land' | 'fall' | 'up' | 'shift' | 'splash', power, at }
    this.was = this.body.save();
    this.now = this.body.save();
    this.left = 0; // time not yet stepped
    this.rise = 0; // being put back on its wheels
    this.crash = 0; // seconds for which it is watched, see watch()
    this.free = null; // where its middle was last on this side of every wall
    this.way = []; // the last places it came through, half a metre apart: [x, z, heading]
  }
  place(x, y, z, heading, up) {
    this.body.place(x, y, z, heading, up);
    this.body.save(this.was);
    this.body.save(this.now);
    this.free = null;
    this.crash = this.way.length = 0;
    this.reset_();
  }
  // the scene is measured from another point
  moveBy(dx, dz) {
    for (const p of [this.body.p, this.was.p, this.now.p]) ((p[0] += dx), (p[2] += dz));
    if (this.free) ((this.free[0] += dx), (this.free[2] += dz));
    for (const p of this.way) ((p[0] += dx), (p[1] += dz));
  }
  get speed() {
    const { v, R } = this.body;
    return v[0] * R[0] + v[1] * R[1] + v[2] * R[2];
  }
  // I = { steer -1..1 right, gas 0..1, back 0..1, brake (hand brake), kind 'keys' | 'pad' | 'touch' }
  step(dt, I, world) {
    this.left = min(this.left + dt, 0.1);
    this.events.length = 0;
    while (this.left >= STEP) {
      this.left -= STEP;
      this.body.save(this.was);
      this.one(STEP, I, world);
      if (world.push) this.watch(world);
      this.body.save(this.now);
    }
  }
  // the picture falls between two steps
  matrix(out) {
    return between(this.was, this.now, cl(this.left / STEP, 0, 1), this.S.cg, out);
  }
  tell(kind, power, at) {
    this.events.push({ kind, power, at: at && at.slice() });
  }
  // ---- walls, posts and other vehicles ----
  walls(world, fast) {
    const b = this.body,
      S = this.S;
    if (world.push && (this.beat || fast > 12)) {
      for (const [x, z, r] of this.feelers) {
        A[0] = x;
        A[1] = this.shape.low;
        A[2] = z;
        const P = b.at(A, B);
        world.push(P[0], P[2], r, P[1] + 0.12, max(0.5, S.size[2] * 0.7), OUT);
        const d = hypot(OUT[0], OUT[1]);
        if (d < 1e-4) continue;
        this.crash = 1;
        const nx = OUT[0] / d,
          nz = OUT[1] / d,
          Q = [P[0] - nx * r, mix(P[1], b.p[1], 0.8), P[2] - nz * r],
          hard = b.meet(Q, [nx, 0, nz], S.two ? 0.05 : 0.18, 0.35),
          k = min(d, 0.3);
        b.p[0] += nx * k;
        b.p[2] += nz * k;
        if (hard > 0.6) this.tell('bump', hard, Q);
        else if (fast > 2) this.scraping = max(this.scraping, 0.5);
        if (S.two && hard > S.two.falls) this.fall(hard);
      }
    }
    if (!world.others) return;
    const y = b.p[1] - S.cg[1];
    for (const o of world.others(b.p[0], b.p[2], S.size[0] / 2 + 8)) {
      if (o.y1 < y + 0.1 || o.y0 > y + S.size[2]) continue;
      const c = boxes(this, o);
      if (!c) continue;
      const Q = [c.x, mix(y, b.p[1], 0.9), c.z],
        m = o.m || 1e9,
        // the traffic never moves whoever stands: only what one drives into it oneself counts, and otherwise it is the other that gives way
        soft = o.soft,
        mine = -(b.v[0] * c.nx + b.v[2] * c.nz),
        theirs = (o.vx || 0) * c.nx + (o.vz || 0) * c.nz,
        less = soft ? max(0, theirs) : 0,
        idle = soft && mine < 0.3;
      let hard = 0;
      if (idle) b.last = 0;
      else hard = b.meet(Q, [c.nx, 0, c.nz], 0.15, 0.3, [(o.vx || 0) - c.nx * less, 0, (o.vz || 0) - c.nz * less], m);
      const share = idle ? 0 : m / (m + S.mass);
      b.p[0] += c.nx * c.d * share;
      b.p[2] += c.nz * c.d * share;
      // the other one gets the same knock, and makes room for what is left
      o.hit?.({
        jx: -c.nx * b.last,
        jz: -c.nz * b.last,
        x: c.x,
        z: c.z,
        hard: soft ? max(hard, theirs) : hard,
        dx: -c.nx * c.d * (1 - share),
        dz: -c.nz * c.d * (1 - share),
      });
      if (hard > 0.6) this.tell('bump', hard * (m < 100 ? 0.3 : 1), Q);
      if (S.two && hard > S.two.falls && m > 100) this.fall(hard);
    }
  }
  // A feeler that is past the middle of a thin wall is pushed out on the far side, and draws the rest after it. So for a second after every touch,
  // and as long as it lies, its middle may go nowhere that a hand could not go along the ground.
  watch(world) {
    const p = this.body.p,
      v = this.body.v,
      foot = p[1] - this.S.cg[1];
    if (this.rise > 0) return void (this.free = null);
    this.crash = max(0, this.crash - STEP);
    const F = this.free;
    if (!F || !(this.crash || this.down)) {
      this.free = F || [0, 0, 0];
      this.free[0] = p[0];
      this.free[1] = foot;
      this.free[2] = p[2];
      const l = this.way[this.way.length - 1];
      if (!l || hypot(p[0] - l[0], p[2] - l[1]) > 0.5) {
        this.way.push([p[0], p[2], this.body.heading, foot]);
        if (this.way.length > 24) this.way.shift();
      }
      return;
    }
    const n = Math.ceil(hypot(p[0] - F[0], p[2] - F[2]) / 0.06),
      y = min(foot, F[1]) + 0.35;
    for (let i = 1; i <= n; i++) {
      const x = mix(F[0], p[0], i / n),
        z = mix(F[2], p[2], i / n);
      world.push(x, z, 0.08, y, 0.2, OUT);
      if (hypot(OUT[0], OUT[1]) < 1e-4) continue;
      const k = (i - 1) / n;
      p[0] = mix(F[0], p[0], k);
      p[2] = mix(F[2], p[2], k);
      // what drives it into the wall is spent there, what runs along it stays
      const d = hypot(OUT[0], OUT[1]),
        a = (v[0] * OUT[0] + v[2] * OUT[1]) / d;
      if (a < 0) ((v[0] -= (OUT[0] / d) * a), (v[2] -= (OUT[1] / d) * a));
      break;
    }
    F[0] = p[0];
    F[2] = p[2];
    // the ground may fall or climb, but nobody gets over a wall by lying on it
    F[1] = min(foot, F[1] + 0.02);
  }
  // where it can stand again: as it lies, half a metre clear of everything, else the last such place on the way here
  berth(world, p, heading) {
    const [l, w] = this.S.size,
      cg = this.S.cg[0],
      // the way is that of its middle of gravity, but it is put down by the middle of its length
      down = (x, y, z, a) => [x - cos(a) * cg, y, z + sin(a) * cg, a],
      clear = (x, z, a, y) => {
        x -= cos(a) * cg;
        z += sin(a) * cg;
        for (let u = -1; u <= 1; u += 0.5) {
          world.push(x + cos(a) * u * (l / 2), z - sin(a) * u * (l / 2), w / 2 + 0.5, y + 0.35, 1, OUT);
          if (hypot(OUT[0], OUT[1]) > 1e-3) return false;
        }
        return true;
      },
      y = this.free ? this.free[1] : p[1] - this.S.cg[1];
    if (!world.push || clear(p[0], p[2], heading, y)) return down(...p, heading);
    // a step aside, away from what it lies against: along the wall, if it would not fit as it lies
    world.push(p[0], p[2], w / 2 + 0.6, y + 0.35, 1, OUT);
    let [ox, oz] = OUT;
    if (hypot(ox, oz) < 1e-3) {
      world.push(p[0], p[2], l / 2 + w / 2 + 0.6, y + 0.35, 1, OUT);
      [ox, oz] = OUT;
    }
    const d = hypot(ox, oz);
    if (d > 1e-3) {
      const along = Math.atan2(-ox, -oz), // at right angles to the way out
        a = cos(along - heading) < 0 ? along + PI : along;
      for (const [k, turn] of [
        [1, heading],
        [1, a],
        [1.6, a],
        [2.4, heading],
      ]) {
        // prettier-ignore
        const x = p[0] + ox * k,
          z = p[2] + oz * k,
          n = Math.ceil((d * k) / 0.06);
        let open = true;
        for (let i = 1; i <= n && open; i++) {
          world.push(mix(p[0], x, i / n), mix(p[2], z, i / n), 0.08, y + 0.35, 0.2, OUT);
          open = hypot(OUT[0], OUT[1]) < 1e-4;
        }
        if (open && clear(x, z, turn, y)) return down(x, p[1], z, turn);
      }
    }
    for (let i = this.way.length - 1; i >= 0; i--) {
      const [x, z, a, f] = this.way[i];
      if (clear(x, z, a, f)) return down(x, f + this.S.cg[1], z, a);
    }
    return down(...p, heading);
  }
  /** Back on the wheels, where it lies */
  right() {
    if (this.rise > 0) return;
    this.rise = 1;
    this.from = this.body.save();
    this.to = null;
  }
  level(world, p) {
    return world.ground(p[0], p[2], p[1] + 0.5);
  }
  lift(h, world) {
    const b = this.body,
      F = this.from;
    if (!this.to) {
      const [x, y, z, a] = this.S.water ? [...F.p, b.heading] : this.berth(world, F.p, b.heading),
        g = this.level(world, [x, y, z]);
      b.place(x, g.y + 0.06, z, a, [g.nx, g.ny, g.nz]);
      this.to = b.save();
    }
    this.rise = max(0, this.rise - h * 1.25);
    const L = this.to,
      t = 1 - this.rise,
      k = t * t * (3 - 2 * t),
      d = F.q.reduce((n, q, i) => n + q * L.q[i], 0) < 0 ? -k : k,
      q = F.q.map((u, i) => u * (1 - k) + L.q[i] * d),
      l = 1 / hypot(...q);
    for (let i = 0; i < 3; i++) b.p[i] = mix(F.p[i], L.p[i], k);
    b.p[1] += sin(k * PI) * 0.35;
    b.q = q.map((u) => u * l);
    b.axes();
    b.v.fill(0);
    b.w.fill(0);
    if (this.rise > 0) return;
    this.reset_();
    this.tell('up', 1);
  }
}
// Two boxes seen from above. -> { nx, nz, d, x, z }: the way out for the first, how far, and where they touch
export function boxes(rig, o) {
  const b = rig.body,
    R = b.R,
    S = rig.S,
    l = hypot(R[0], R[2]) || 1,
    f = [R[0] / l, R[2] / l],
    r = [-f[1], f[0]],
    hl = S.size[0] / 2,
    hw = S.size[1] / 2,
    [cx, , cz] = b.at([0, S.cg[1], 0], [0, 0, 0]),
    g = [cos(o.a), -sin(o.a)],
    s = [-g[1], g[0]],
    dx = cx - o.x,
    dz = cz - o.z,
    dot = (a, c) => abs(a[0] * c[0] + a[1] * c[1]);
  let best = 1e9,
    n = null;
  for (const a of [f, r, g, s]) {
    const d = dx * a[0] + dz * a[1],
      gap = dot(f, a) * hl + dot(r, a) * hw + dot(g, a) * o.hl + dot(s, a) * o.hw - abs(d);
    if (gap <= 0) return null;
    if (gap < best) {
      best = gap;
      n = d < 0 ? [-a[0], -a[1]] : a;
    }
  }
  if (!n) return null; // numbers that are none: drive.js puts the vehicle back
  // the middle of the corners of each that lie inside the other
  let x = 0,
    z = 0,
    k = 0;
  const corners = (ax, az, u, w, a, e, px, pz, pu, pw, pa, pe) => {
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const qx = ax + u[0] * a * i + w[0] * e * j,
          qz = az + u[1] * a * i + w[1] * e * j;
        if (dot([qx - px, qz - pz], pu) > pa + 0.02 || dot([qx - px, qz - pz], pw) > pe + 0.02) continue;
        x += qx;
        z += qz;
        k++;
      }
  };
  corners(cx, cz, f, r, hl, hw, o.x, o.z, g, s, o.hl, o.hw);
  corners(o.x, o.z, g, s, o.hl, o.hw, cx, cz, f, r, hl, hw);
  if (!k) [x, z, k] = [cx + o.x, cz + o.z, 2];
  return { nx: n[0], nz: n[1], d: best, x: x / k, z: z / k };
}

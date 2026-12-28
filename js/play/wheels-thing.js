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
    const r = min(spec.two ? 0.24 : 0.36, z), // (elbows are drawn in: a bike slips through)
      n = max(2, Math.ceil(l / 1.3));
    this.feelers = [];
    for (let i = 0; i < n; i++) {
      const u = mix(x - r, r - x, i / (n - 1));
      if (spec.two || z - r < 0.08) this.feelers.push([u, 0, r]);
      else this.feelers.push([u, z - r, r], [u, r - z, r]);
    }
    // and across nose and tail, so close together that no post slips in between
    const gaps = spec.two ? 0 : Math.ceil(((z - r) * 2) / 0.42);
    for (let i = 1; i < gaps; i++) {
      const q = mix(r - z, z - r, i / gaps);
      this.feelers.push([x - r, q, r], [r - x, q, r]);
    }
    this.assist = 1; // 1 keeps you on the road, 0 leaves you alone with it
    this.events = []; // { kind: 'bump' | 'land' | 'fall' | 'up' | 'shift' | 'splash', power, at }
    this.was = this.body.save();
    this.now = this.body.save();
    this.left = 0; // time not yet stepped
    this.rise = 0; // being put back on its wheels
    this.crash = 0; // seconds for which it is watched, see watch()
    this.met = new Map(); // who was hit when
    this.touch = []; // where the outline meets walls in this step
    this.wall = null; // what it slides along: [nx, nz, seconds]
    this.free = null; // where its middle was last on this side of every wall
    this.way = []; // the last places it came through, half a metre apart: [x, z, heading]
  }
  place(x, y, z, heading, up) {
    this.body.place(x, y, z, heading, up);
    this.fresh = true;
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
      if (world.bodies) this.bodies(world);
      if (world.push) this.watch(world);
      this.body.save(this.now);
    }
  }
  // the picture falls between two steps
  matrix(out) {
    return between(this.was, this.now, cl(this.left / STEP, 0, 1), this.S.cg, out);
  }
  tell(kind, power, at, into) {
    this.events.push({ kind, power, at: at && at.slice(), into });
  }
  // ---- walls, posts and other vehicles ----
  walls(world, fast) {
    const b = this.body,
      S = this.S;
    if (world.push && (this.beat || fast > 12)) {
      // where all of them touch, first; a wall that two of them run into is one knock in the middle, not two that turn it
      let n = 0;
      for (const [x, z, r] of this.feelers) {
        A[0] = x;
        A[1] = this.shape.low;
        A[2] = z;
        const P = b.at(A, B);
        world.push(P[0], P[2], r, P[1] + 0.12, max(0.5, S.size[2] * 0.7), OUT);
        const d = hypot(OUT[0], OUT[1]);
        if (d < 1e-4) continue;
        const nx = OUT[0] / d,
          nz = OUT[1] / d,
          y = mix(P[1], b.p[1], 0.8),
          l = n && this.touch[n - 1];
        if (l && l.nx * nx + l.nz * nz > 0.97) {
          l.n++;
          l.x += (P[0] - nx * r - l.x) / l.n;
          l.z += (P[2] - nz * r - l.z) / l.n;
          l.d = max(l.d, d);
          continue;
        }
        const t = (this.touch[n++] ??= { x: 0, y: 0, z: 0, nx: 0, nz: 0, d: 0, n: 0 });
        t.x = P[0] - nx * r;
        t.y = y;
        t.z = P[2] - nz * r;
        t.nx = nx;
        t.nz = nz;
        t.d = d;
        t.n = 1;
      }
      for (let i = 0; i < n; i++) {
        const { x, y, z, nx, nz, d } = this.touch[i],
          Q = [x, y, z],
          glance = this.glance(nx, nz),
          // along a wall it hardly rubs; straight on it is thrown back a little
          hard = b.meet(Q, [nx, 0, nz], S.two ? 0.05 : 0.18 * (1 - glance), this.press > 0.5 ? 0 : mix(0.35, 0.03, glance)),
          k = min(d, 0.3);
        this.crash = 1;
        (this.wall ??= [0, 0, 0])[0] = nx;
        this.wall[1] = nz;
        this.wall[2] = 0.25;
        if (glance > 0.05 || this.press > 0.5) this.swing(nx, nz, glance, x, z);
        // who holds the handlebar does not let it be knocked round
        if (S.two && glance > 0.3) b.w[1] = cl(b.w[1], -1.5, 1.5);
        b.p[0] += nx * k;
        b.p[2] += nz * k;
        if (hard > 0.6) this.tell('bump', hard, Q, 'wall');
        else if (fast > 2) this.scraping = max(this.scraping, 0.5);
        if (S.two && hard * (1 - glance) > S.two.falls) this.fall(hard);
      }
    }
    this.press =
      this.wall && this.gas > 0.3 && fast < 1.2 ? min(3, (this.press || 0) + STEP) : max(0, (this.press || 0) - STEP * 2);
    if (!this.press) this.round = 0;
    if (this.wall && (this.wall[2] -= STEP) <= 0) this.wall = null;
    if (!world.others) return;
    const y = b.p[1] - S.cg[1];
    for (const o of world.others(b.p[0], b.p[2], S.size[0] / 2 + 8)) {
      if (o.y1 < y + 0.1 || o.y0 > y + S.size[2]) continue;
      const c = boxes(this, o);
      if (!c) continue;
      const Q = [c.x, mix(y, b.p[1], 0.9), c.z],
        // the pedal down against it for a moment: then it is pushed out of the way, whatever it weighs
        m = (this.press || 0) > 0.5 && o.m < 1e5 ? min(o.m * 0.3, S.mass * 1.2) : o.m || 1e9,
        // the traffic never moves whoever stands: only what one drives into it oneself counts, and otherwise it is the other that gives way
        soft = o.soft,
        mine = -(b.v[0] * c.nx + b.v[2] * c.nz),
        theirs = (o.vx || 0) * c.nx + (o.vz || 0) * c.nz,
        less = soft ? max(0, theirs) : 0,
        idle = soft && mine < 0.3;
      let hard = 0;
      const glance = idle ? 0 : this.glance(c.nx, c.nz);
      if (idle) b.last = 0;
      else
        hard = b.meet(
          Q,
          [c.nx, 0, c.nz],
          0.15 * (1 - glance),
          mix(0.3, 0.05, glance),
          [(o.vx || 0) - c.nx * less, 0, (o.vz || 0) - c.nz * less],
          m,
        );
      if (mine > -0.2) {
        (this.wall ??= [0, 0, 0])[0] = c.nx;
        this.wall[1] = c.nz;
        this.wall[2] = 0.15;
      }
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
      if (glance > 0.3 && (hard > 0.3 || this.press > 0.5) && m > S.mass * 0.3) this.swing(c.nx, c.nz, glance);
      if (hard > 0.6) this.tell('bump', hard * (m < 100 ? 0.3 : 1), Q, 'car');
      if (S.two && hard * (1 - glance) > S.two.falls && m > 100) this.fall(hard);
    }
  }
  // ---- people ----
  // They weigh next to nothing against a car: it ploughs on, and they roll off to the side they stood on. world.bodies(x, z, r) gives
  // [{ who?, x, z, y0, y1, r, mass, hit(h) }], see play.bodies in js/play/index.js
  bodies(world) {
    const b = this.body,
      S = this.S,
      { R, v } = b,
      long = S.size[0] / 2,
      wide = S.size[1] / 2 - (S.two ? 0.12 : 0),
      foot = b.p[1] - S.cg[1];
    this.clock = (this.clock || 0) + STEP;
    for (const o of world.bodies(b.p[0], b.p[2], long + 3)) {
      if (o.y0 > foot + S.size[2] || o.y1 < foot + 0.15) continue;
      const dx = o.x - b.p[0],
        dz = o.z - b.p[2],
        u = dx * R[0] + dz * R[2] + S.cg[0],
        w = dx * R[6] + dz * R[8],
        q = o.r ?? 0.25;
      if (abs(u) > long + q || abs(w) > wide + q) continue;
      const key = o.who ?? o,
        last = this.met.get(key);
      if (last !== undefined && this.clock - last < 1) continue;
      // the way out: over the bonnet's edge in front, off to the side beside it
      const front = (abs(u) - long) * 1.3 > abs(w) - wide,
        A = [o.x, foot + 0.6, o.z],
        V = b.vel(A, B),
        s = front ? Math.sign(u) : 0,
        t = front ? 0 : Math.sign(w),
        nx = R[0] * s + R[6] * t,
        nz = R[2] * s + R[8] * t,
        hard = V[0] * nx + V[2] * nz,
        speed = hypot(V[0], V[2]);
      if (hard < 0.25) continue; // the car does not go their way
      if (this.met.size > 60) this.met.clear();
      this.met.set(key, this.clock);
      const m = o.mass ?? 65,
        // what one of them costs is three in a hundred, so that ten in a row do not stop it, and even a small bike keeps most of what it had
        cost = min((m / (m + S.mass)) * 0.7, S.two || S.mass < 300 ? 0.14 : 0.03) * min(1, hard / max(speed, 0.1)),
        off = cl(w / wide, -1, 1), // to the right of the middle
        out = front ? off * 0.45 * speed + (off < 0 ? -0.4 : 0.4) : 0,
        k = front ? 0.82 : 0.55,
        fast = min(speed, 17) / max(speed, 0.1),
        h = {
          x: o.x - nx * q,
          y: foot + min(0.9, S.size[2] * 0.5),
          z: o.z - nz * q,
          vx: (V[0] * k + R[6] * out + (front ? 0 : nx * hard * 0.4)) * fast,
          vz: (V[2] * k + R[8] * out + (front ? 0 : nz * hard * 0.4)) * fast,
          mass: m,
          speed: hard,
          side: front ? (abs(off) < 0.3 ? 0 : off < 0 ? -1 : 1) : t,
        };
      for (let i = 0; i < 3; i += 2) v[i] *= 1 - cost;
      o.hit?.(h);
      this.events.push({ kind: 'person', power: hard, at: [h.x, h.y, h.z], who: key, h });
      if (S.two && hard > 4) this.lean += (off < 0 ? 1 : -1) * 0.12; // a wobble
    }
  }
  // 1 when it only brushes what is in the way there, 0 when it runs straight into it
  glance(nx, nz) {
    const { v, R } = this.body,
      l = hypot(v[0], v[2]),
      nose = abs(R[0] * nx + R[2] * nz);
    // hardly moving, but the pedal is down: it works its way round
    if (l < 1.5) return this.gas > 0.2 ? cl((0.95 - nose) / 0.1 + (this.press || 0) * 2 - 1.6, 0, 1) : 0;
    const into = -(v[0] * nx + v[2] * nz) / l;
    return cl((0.9 - into) / 0.24, 0, 1) * cl((0.92 - nose) / 0.1, 0, 1); // up to about sixty degrees
  }
  // a wall one brushes turns the vehicle along itself instead of holding it by the corner
  swing(nx, nz, k, x, z) {
    const b = this.body,
      R = b.R,
      l = hypot(R[0], R[2]) || 1,
      ahead = (R[0] * nx + R[2] * nz) / l, // under 0: the nose points into it
      s = b.v[0] * R[0] + b.v[2] * R[2] < 0 ? -1 : 1, // backwards it is the tail
      into = -ahead * s;
    // (nose on it stays nose on for a second; whoever keeps the pedal down is worked round it, to the side the hands ask for)
    const pressed = (this.press || 0) > 0.5;
    if (into < -0.02 || (into > 0.95 && !pressed)) return;
    // which way round is out: about the upright axis
    let side = (R[2] * nx - R[0] * nz) * s > 0 ? 1 : -1;
    if (pressed && (into > 0.9 || this.round)) {
      // and once it has begun it goes on that way: past a pole dead ahead it would else turn to and fro for ever
      if (!this.round) {
        const off = x === undefined ? 0 : (x - b.p[0]) * R[6] + (z - b.p[2]) * R[8]; // how far to the right it is touched
        this.round = abs(this.want || 0) > 0.2 ? -Math.sign(this.want) * s : abs(off) > 0.1 ? Math.sign(off) * s : side;
      }
      side = this.round;
      b.w[1] += (side * 1.7 * min(1, (5.5 / this.S.size[0]) ** 2) - b.w[1]) * 0.5 * this.assist;
      return;
    }
    // (what is long comes round slowly: no bus turns on the spot because its corner brushed a pillar)
    const long = this.S.size[0],
      most = long > 6 ? max(abs(b.v[0] * R[0] + b.v[2] * R[2]), 2) / long : 3.2,
      want = side * min(most, (Math.asin(min(1, into)) + 0.02) * 9),
      yaw = b.w[1];
    if (yaw * side < want * side) b.w[1] += (want - yaw) * 0.35 * k * this.assist;
  }
  // and whoever goes on steering into it slides along, and does not dig in. a: as far as the hands would turn, to the right
  along(a) {
    const W = this.wall;
    if (!W || !this.assist) return a;
    const R = this.body.R,
      right = R[6] * W[0] + R[8] * W[1], // the wall's face looks to the right of us: it stands on the left
      nose = R[0] * W[0] + R[2] * W[1];
    return a * right < 0 && nose < 0.12 ? a * 0.04 : a;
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
    const y = min(foot, F[1]) + 0.35;
    let [x0, , z0] = F,
      [x1, , z1] = p;
    // three goes: straight on, then along what is in the way there, then along the next. It was held where it touched a thin post, at any speed
    for (let go = 0; go < 3; go++) {
      const n = Math.ceil(hypot(x1 - x0, z1 - z0) / 0.06);
      let hit = false;
      for (let i = 1; i <= n && !hit; i++) {
        world.push(mix(x0, x1, i / n), mix(z0, z1, i / n), 0.08, y, 0.2, OUT);
        const d = hypot(OUT[0], OUT[1]);
        if (d < 1e-4) continue;
        hit = true;
        const nx = OUT[0] / d,
          nz = OUT[1] / d,
          k = (i - 1) / n,
          // what drives it into the wall is spent there, what runs along it stays: of the speed as of the way
          a = min(0, v[0] * nx + v[2] * nz),
          sx = mix(x0, x1, k),
          sz = mix(z0, z1, k),
          c = min(0, (x1 - sx) * nx + (z1 - sz) * nz);
        v[0] -= nx * a;
        v[2] -= nz * a;
        x1 += nx * (0.02 - c);
        z1 += nz * (0.02 - c);
        if (go === 2) ((x1 = sx), (z1 = sz));
        x0 = sx;
        z0 = sz;
      }
      if (!hit) break;
    }
    p[0] = x1;
    p[2] = z1;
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

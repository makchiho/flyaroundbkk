// How everything on wheels drives: springs, tyres, engine, brakes, wind and knocks, in fixed steps of a 120th of a second. No renderer in
// here, so that it runs in tests (tools/test/drive.mjs). What it stands on and bumps into comes from outside, as
//   world.ground(x, z, y) -> { y, nx, ny, nz, kind, grip? }                  the highest surface not more than 1.2 m above y
//   world.push(x, z, r, y, h, out)                                           out of walls and posts, see js/play/solid.js
//   world.others(x, z, r) -> [{ x, z, a, hl, hw, y0, y1, vx, vz, m, hit? }]  vehicles as boxes: heading, half length, half width, mass
//   world.bodies(x, z, r) -> people, see bodies() in wheels-thing.js
//   world.water(x, z) -> height or null;   world.wet 0..1
// The numbers of each vehicle are in js/play/vehicles-specs.js.
import { G, cl, mix, ss, table } from './wheels-body.js';
import { Thing } from './wheels-thing.js';
export { STEP } from './wheels-thing.js';
// what the ground does to a tyre: grip dry and wet, resistance to rolling, unevenness in metres, dust 0..1
export const SURFACE = {
  asphalt: { grip: 1, wet: 0.74, drag: 0.012, rough: 0.0012, dust: 0 },
  concrete: { grip: 0.98, wet: 0.72, drag: 0.012, rough: 0.002, dust: 0 },
  paving: { grip: 0.9, wet: 0.62, drag: 0.015, rough: 0.003, dust: 0 },
  earth: { grip: 0.72, wet: 0.5, drag: 0.028, rough: 0.009, dust: 1 },
  gravel: { grip: 0.66, wet: 0.6, drag: 0.03, rough: 0.009, dust: 0.7 },
  grass: { grip: 0.62, wet: 0.42, drag: 0.05, rough: 0.012, dust: 0.22 },
  sand: { grip: 0.55, wet: 0.62, drag: 0.09, rough: 0.009, dust: 0.8 },
  mud: { grip: 0.42, wet: 0.36, drag: 0.12, rough: 0.015, dust: 0 },
  rock: { grip: 0.85, wet: 0.6, drag: 0.03, rough: 0.024, dust: 0.2 },
  wood: { grip: 0.8, wet: 0.5, drag: 0.02, rough: 0.005, dust: 0 },
  metal: { grip: 0.8, wet: 0.45, drag: 0.012, rough: 0.001, dust: 0 },
  water: { grip: 0.5, wet: 0.45, drag: 0.1, rough: 0.01, dust: 0 },
};
// share of its grip that a tyre gives sideways at s times the angle where it gives most
export const slipCurve = (s) => (s < 1 ? s * (1.5 - 0.5 * s * s) : Math.max(0.86, 1 - 0.045 * (s - 1)));
const { abs, hypot, sign, atan, atan2, asin, min, max, sqrt, tan, sin, cos, PI } = Math;
const A = [0, 0, 0],
  B = [0, 0, 0],
  V = [0, 0, 0];
export class Rig extends Thing {
  constructor(spec) {
    super(spec);
    const m = spec.mass;
    // how the weight lies on the wheels at rest, from the place of the centre of gravity
    const W = spec.wheels,
      front = W.filter((q) => q.x > spec.cg[0]),
      rear = W.filter((q) => q.x <= spec.cg[0]),
      mid = (L) => L.reduce((n, q) => n + q.x, 0) / L.length,
      xf = mid(front),
      xr = mid(rear),
      nf = (m * G * (spec.cg[0] - xr)) / (xf - xr) / front.length,
      nr = (m * G * (xf - spec.cg[0])) / (xf - xr) / rear.length;
    this.base = xf - xr;
    this.wheels = W.map((q) => {
      const load = q.x > spec.cg[0] ? nf : nr,
        sag = q.sag ?? 0.1;
      return {
        ...q,
        load,
        sag, // how far the spring gives at rest
        bump: q.bump ?? 0.09, // and how much further it can
        k: load / sag,
        c: 2 * sqrt((load / G) * (load / sag)) * (q.damp ?? 0.36),
        mate: W.findIndex((u) => u !== q && abs(u.x - q.x) < 0.05 && u.z === -q.z),
        spin: 0, // radians a second
        turn: 0, // and how far it has turned
        up: 0, // where it is now, up from its resting place
        comp: 0,
        N: 0,
        on: false,
        slide: false,
        slip: 0, // metres a second that the tread slides over the ground
        fx: 0,
        fy: 0,
        mu: 1,
        kind: 'asphalt',
        P: [0, 0, 0],
      };
    });
    this.reset_();
  }
  reset_() {
    this.steer = this.lean = this.tilt = this.spun = 0;
    this.gear = 1;
    this.next = 1;
    this.shift = 0;
    this.revs = this.S.engine.idle || 0;
    this.gas = this.hand = this.load = this.slip = this.scraping = 0;
    this.brakes = 0.35;
    this.loose = 0; // 1 while the hand brake has set the tail free, then fading
    this.at = null; // where it stands: stay()
    this.left = 0; // time not yet stepped
    this.over = 0; // seconds on its side
    this.rise = 0; // being put back on its wheels
    this.down = false; // a bike that has fallen
    this.lying = 0;
    this.wading = 0;
    this.air = 0; // seconds since a wheel last touched the ground
    this.beat = 0;
    for (const w of this.wheels) ((w.spin = 0), (w.up = 0), (w.slide = false), (w.slip = 0));
  }
  under(world, x, z, y, o) {
    const g = world.ground(x, z, y),
      s = SURFACE[g.kind] || SURFACE.asphalt;
    o.y = g.y;
    o.nx = g.nx;
    o.ny = g.ny;
    o.nz = g.nz;
    o.s = s;
    o.kind = SURFACE[g.kind] ? g.kind : 'asphalt';
    o.grip = g.grip ?? mix(s.grip, s.wet, world.wet || 0);
    return o;
  }
  one(h, I, world) {
    const S = this.S,
      b = this.body,
      R = b.R,
      v = this.speed,
      fast = abs(v),
      two = S.two;
    if (this.rise > 0) return this.lift(h, world);
    // ---- hands and feet ----
    let gas = I.gas || 0,
      back = I.back || 0;
    this.want = cl(I.steer || 0, -1, 1);
    if (this.down || this.wading > 1) gas = back = 0;
    if (this.down) this.want = 0;
    // `back` brakes while rolling forward and reverses from a stand; gas brakes while rolling backwards
    const reverses = S.reverse !== false;
    if (this.gear > 0 && back > 0.05 && v < 0.6 && gas < 0.05 && reverses) this.gear = -1;
    else if (this.gear < 0 && (gas > 0.05 || (back < 0.05 && fast < 0.3)) && v > -0.8) this.gear = 1;
    const push = this.gear < 0 ? back * ss(S.backs ?? 9, (S.backs ?? 9) * 0.7, -v) : gas;
    let brake = this.gear < 0 ? gas : back;
    this.walk = !reverses && v < 0.3 && back > 0.05 && gas < 0.05 ? back : 0; // a bike is pushed back with the feet
    if (this.walk) brake = 0;
    const idle = gas < 0.02 && back < 0.02;
    if (idle && fast < 1) brake = max(brake, two ? 0.35 : 1); // it does not creep away
    this.gas += (push - this.gas) * min(1, h * (push > this.gas ? 7 : 14));
    this.brakes += (brake - this.brakes) * min(1, h * 16);
    this.hand = I.brake && !this.down ? 1 : 0;
    this.loose = this.hand && fast > 4 ? 1 : max(0, this.loose - h * 0.8);
    const quick = I.kind === 'pad' ? 1.6 : 1;
    if (two) this.balance(h, v, quick);
    else this.turn(h, v, fast, quick);
    // ---- springs ----
    let on = 0,
      sum = 0;
    for (const w of this.wheels) {
      // the hub when the wheel hangs down all the way
      A[0] = w.x;
      A[1] = w.r - w.sag;
      A[2] = w.z;
      b.at(A, w.P);
      const [x, y, z] = w.P,
        // a step higher than a hand and a half is a wall, not a road
        reach = y - w.r + w.sag + (w.climb ?? 0.34) - 1.2,
        g = this.under(world, x, z, reach, (w.G ??= {}));
      let gy = g.y;
      if (fast > 0.5 && g.ny > 0.3) {
        // the round of the tyre meets a kerb before its middle does
        const q = w.r * 0.62 * sign(v),
          e = world.ground(x + R[0] * q, z + R[2] * q, reach),
          plain = gy - ((g.nx * R[0] + g.nz * R[2]) / g.ny) * q;
        gy += cl(e.y - plain - w.r * 0.215, 0, 0.3);
      }
      if (w.jolt > 0.001) ((gy += w.jolt), (w.jolt *= 1 - 40 * h)); // an edge in the road: js/play/drive.js says when
      const nu = g.nx * R[3] + g.ny * R[4] + g.nz * R[5],
        gap = (y - gy) * g.ny - (two ? w.r * max(nu, 0.2) : w.r); // a thin wheel that leans stands on its edge
      w.kind = g.kind;
      w.comp = nu > 0.25 ? max(0, -gap / nu) : 0;
      w.on = w.comp > 0;
      w.up = cl(w.comp, 0, w.sag + w.bump) - w.sag;
    }
    for (const w of this.wheels) {
      if (!w.on) {
        w.N = 0;
        continue;
      }
      const g = w.G;
      A[0] = w.x;
      A[1] = w.up;
      A[2] = w.z;
      b.at(A, w.P); // where the tread touches
      b.vel(w.P, V);
      const vn = -(V[0] * g.nx + V[1] * g.ny + V[2] * g.nz),
        full = w.sag + w.bump;
      let N = w.k * w.comp + w.c * (vn > 0 ? 0.8 : 1.25) * vn;
      if (w.comp > full) N += w.k * 7 * (w.comp - full) + w.c * 1.5 * max(vn, 0); // on the rubber
      if (w.mate >= 0) N += w.k * (S.bar ?? 0.14) * (w.comp - this.wheels[w.mate].comp);
      // pressed far into the ground (set down across a steep bank, a road that came late): it is lifted out, not shot out
      if (w.comp > full && vn < -1) N = min(N, w.load * cl(3 + 2 * vn, 0, 1));
      w.N = N = cl(N, 0, w.load * 7);
      sum += N;
      on++;
      b.push(w.P, g.nx * N, g.ny * N, g.nz * N);
    }
    // ---- engine and tyres ----
    const drive = this.engine(h, v, fast),
      share = this.wheels.reduce((n, w) => n + (w.drive && w.on ? w.drive * w.N : 0), 0);
    this.slip = 0;
    for (const w of this.wheels) this.tyre(h, w, drive, share, sum, fast);
    // wheels that go on spinning: after a second the driver takes some gas away until they hold
    const lost =
      !this.hand && this.gas > 0.1 && this.wheels.some((w) => w.drive && w.on && w.slide && abs(w.spin * w.r) > fast + 0.7);
    this.spun = cl(this.spun + (lost ? h : -h * 1.5), 0, 2);
    // ---- air and weight ----
    const vv = hypot(b.v[0], b.v[1], b.v[2]),
      air = 0.6 * S.area * vv;
    b.F[0] -= air * b.v[0];
    b.F[1] -= air * b.v[1] + S.mass * G + (S.wing && on ? S.wing * vv * vv : 0);
    b.F[2] -= air * b.v[2];
    if (this.walk && on && v > -1.6) {
      b.F[0] -= R[0] * this.walk * S.mass * 2.4;
      b.F[2] -= R[2] * this.walk * S.mass * 2.4;
    }
    if (on) {
      if (this.air > 0.3) this.tell('land', min(2, this.air), b.p);
      this.air = 0;
    } else this.float(h, world);
    if (two && !this.down) this.hold(h, on);
    this.stay(h, idle && !this.walk && on === this.wheels.length && fast < 0.15);
    b.move(h);
    this.scrape(world);
    this.walls(world, fast);
    this.fate(h, world, on, fast);
  }
  // A tyre only slows what slides: on a slope whatever stands crept on, up to half a metre a minute. So it remembers where it came to rest and is
  // held there, until somebody drives, pushes it or runs into it
  stay(h, still) {
    const b = this.body,
      x = b.p[0],
      z = b.p[2];
    if (!still || hypot(b.v[0], b.v[2]) > 0.15 || this.wheels.some((w) => w.G.ny < 0.93)) return void (this.at = null);
    this.at ??= [x, z];
    const dx = this.at[0] - x,
      dz = this.at[1] - z;
    if (hypot(dx, dz) > 0.12) return void (this.at = null);
    const k = this.S.mass * 60; // a slope of one in five gives way by 3 cm
    b.F[0] += dx * k;
    b.F[2] += dz * k;
  }
  // in the air it is kept from tumbling, and turned towards the ground below
  float(h, world) {
    const b = this.body,
      R = b.R,
      k = 1 - h * mix(0.4, 2.2, this.assist);
    this.air += h;
    for (let i = 0; i < 3; i++) b.w[i] *= k;
    if (this.assist <= 0 || R[4] < 0.2) return;
    const g = world.ground(b.p[0], b.p[2], b.p[1] - 1),
      t = h * 5 * this.assist;
    b.w[0] += (R[4] * g.nz - R[5] * g.ny) * t;
    b.w[1] += (R[5] * g.nx - R[3] * g.nz) * t;
    b.w[2] += (R[3] * g.ny - R[4] * g.nx) * t;
  }
  // ---- the steering of cars ----
  turn(h, v, fast, quick) {
    const S = this.S,
      b = this.body,
      R = b.R,
      mu = this.wheels[0].on ? this.wheels[0].mu : 0.9,
      side = R[6] * b.v[0] + R[7] * b.v[1] + R[8] * b.v[2],
      yaw = -(b.w[0] * R[3] + b.w[1] * R[4] + b.w[2] * R[5]), // to the right
      drift = v > 3 ? atan2(side + yaw * (S.wheels[0].x - S.cg[0]), v) : 0,
      peak = S.peak || 0.12,
      most = min(S.lock, atan((this.base * mu * G) / max(v * v, 1)) + peak * 0.7), // no more lock than the tyres can use,
      lock = (this.locked = mix(S.lock / (1 + fast * 0.05), most, this.assist)), // all of it as the help fades
      // into the slide, as a driver would
      against = abs(drift) > 0.03 ? drift * mix(0.5 + 0.45 * this.assist, 0.45, this.loose) : 0,
      aim = cl(this.along(this.want * lock) + against, -S.lock, S.lock),
      // from the middle to full lock in a tenth of a second at any speed, and never slower than the hands of a good driver
      rate = max(lock * 11.5, 3 * S.lock) * quick * (S.quick || 1);
    this.steer += cl(aim - this.steer, -rate * h, rate * h);
    // A hand on its shoulder. It may turn as fast as the bend that the tyres hold, and not run sideways; behind the hand brake it is
    // only kept from going round like a top.
    if (this.assist <= 0) return;
    // On three wheels the inner one comes off the road in a hard bend. That is the fun of it, but a driver does not let it go over:
    // from here on he opens the bend and hangs himself out against it
    if (S.tips) {
      const over = asin(cl(R[7], -1, 1)),
        far = abs(over) - S.tips,
        rolls = b.w[0] * R[0] + b.w[1] * R[1] + b.w[2] * R[2];
      if (far > 0) {
        const k = (sign(over) * far * 90 - rolls * 7) * b.I[0] * this.assist;
        for (let i = 0; i < 3; i++) b.T[i] += R[i] * k;
        this.steer *= 1 - min(1, h * far * 30 * this.assist);
      }
    }
    if (v < 4) return;
    const go = this.along(this.want),
      bend = min(abs(v * tan(go * lock)) / this.base, (mu * G) / v) * sign(go),
      extra = sign(yaw) === sign(yaw - bend) ? yaw - bend : 0,
      askew = atan2(side, v), // to the right
      // the nose comes round at once, and does not wait until the tyres have made up their minds
      eager = extra || fast < 4 || !this.wheels[0].on ? 0 : cl(bend - yaw, -0.6, 0.6) * (S.eager ?? 5),
      held = -extra * 6 + sign(askew) * max(0, abs(askew) - 0.09) * 9 + eager,
      spin = abs(yaw) > 1.7 ? -(yaw - sign(yaw) * 1.7) * 6 : 0,
      k = -mix(held, spin, this.loose) * b.I[1] * this.assist;
    for (let i = 0; i < 3; i++) b.T[i] += R[3 + i] * k;
  }
  // what the engine gives at the wheels, Nm in all
  engine(h, v, fast) {
    const S = this.S,
      E = S.engine;
    let om = 0,
      n = 0;
    for (const w of this.wheels)
      if (w.drive) {
        om += w.spin * w.drive;
        n += w.drive;
      }
    om /= n || 1;
    const wheel = (abs(om) * 60) / (2 * PI); // turns a minute
    if (E.kind === 'legs') {
      // as strong as legs are: a push that fades with the pace
      this.load = this.gas;
      this.revs += (min(wheel / E.gear, 100) * this.gas - this.revs) * min(1, h * 5); // of the cranks
      return min((E.power * this.gas) / max(fast, 1.2), E.push) * this.wheels.find((w) => w.drive).r;
    }
    const peak = (E.peak ??= max(...E.torque.map((q) => q[1])));
    if (E.kind === 'cvt') {
      // the belt lets the engine sit where it pulls best while the road catches up
      const ratio = cl(mix(E.clutch * 0.92, E.max * 0.86, this.gas) / max(wheel, 1), E.high, E.low),
        rpm = max(wheel * ratio, E.idle + (E.clutch - E.idle) * min(1, this.gas * 3)),
        pull = wheel * E.high > E.max ? 0 : this.gas;
      this.revs += (min(rpm, E.max) - this.revs) * min(1, h * 9);
      const holds = this.gas < 0.05 && fast > 3 ? peak * 0.14 * E.high : 0;
      this.load = holds ? -0.4 : pull;
      return table(E.torque, this.revs) * pull * ratio * 0.86 - holds * sign(v);
    }
    const gears = E.gears,
      ratio = (this.gear < 0 ? E.back || gears[0] : gears[this.gear - 1]) * E.final,
      rpm = wheel * ratio,
      downhill = this.gear > 0 && this.gas < 0.05 && v > 4 && this.body.R[1] < -0.045;
    // up and down by itself
    if (this.shift > 0) {
      this.shift -= h;
      if (this.shift <= 0 && this.gear > 0) this.gear = this.next;
    } else if (this.gear > 0) {
      const g = this.gear,
        eager = this.gas ** 1.5,
        spins = this.wheels.some((w) => w.drive && w.slide && abs(w.spin * w.r) > fast + 1);
      if (downhill) {
        // off the pedal on the way down a mountain: a low gear, and the engine holds it back
        if (rpm > E.max * 0.96 && g < gears.length) this.change(g + 1);
        else if (g > 1 && (rpm * gears[g - 2]) / gears[g - 1] < E.max * 0.78) this.change(g - 1);
      } else if (g < gears.length && rpm > E.max * mix(0.5, 0.95, eager) && !(spins && fast < 12)) this.change(g + 1);
      else if (g > 1 && ((rpm * gears[g - 2]) / gears[g - 1] < E.max * mix(0.38, 0.8, eager) || rpm < E.idle * 1.15))
        this.change(g - 1);
    }
    const cut = this.shift > 0 || (this.hand && fast > 2) ? 0 : 1,
      // the clutch slips while pulling away
      slips = mix(E.idle, E.pull || E.max * 0.45, min(1, this.gas * 1.4)),
      aim = cut ? max(rpm, slips) : max(E.idle, mix(rpm, E.idle + this.gas * E.max * 0.6, 0.35));
    this.revs += (min(aim, E.max * 1.02) - this.revs) * min(1, h * (E.brisk || 12));
    const over = rpm > E.max,
      // it pulls harder than the real one while it is slow: nobody waits eleven seconds for a hundred in a game
      zip = mix(S.zip || 1, 1, ss(0.45, 1, fast / (S.zipTo || 40))),
      t = over ? 0 : table(E.torque, this.revs) * this.gas * zip * (1 - 0.8 * this.assist * ss(0.7, 1.6, this.spun)),
      // the engine drags when nobody feeds it
      drag =
        (1 - this.gas) *
        (E.drag ?? 0.16) *
        (downhill ? 2 : 1) *
        peak *
        min(rpm / E.max, 1.1) *
        ss(E.idle * 0.7, E.idle * 1.4, rpm);
    this.load = !cut ? 0 : over ? 0.1 : this.gas > 0.04 ? this.gas : -min(1, rpm / E.max);
    return cut * ratio * 0.88 * (this.gear < 0 ? -t : t - drag * sign(v));
  }
  change(g) {
    this.next = g;
    this.shift = this.S.engine.shift ?? 0.22;
    this.tell('shift', 1);
  }
  // Rolling, a tyre passes on what engine and brakes ask of it and holds sideways by the angle it runs at. Asked for more than its grip
  // it breaks loose, spins or locks, and then only rubs against the way it slides: that is what the hand brake is for.
  tyre(h, w, drive, share, sum, fast) {
    const S = this.S,
      b = this.body,
      R = b.R,
      hand = this.hand && (w.hand ?? w.x < S.cg[0]),
      Td = !w.drive ? 0 : share > 0 ? (drive * w.drive * w.N) / share : drive * 0.1,
      inertia = w.heavy ?? 0.018 * S.mass * w.r * w.r * (S.two ? 2 : 1);
    if (!w.on) {
      w.spin += ((Td - w.spin * 0.02) / inertia) * h;
      if (hand || this.brakes > 0.1) w.spin *= 1 - min(1, h * 8);
      w.spin = cl(w.spin, -220, 220);
      w.slip = w.fx = w.fy = 0;
      w.slide = false;
      w.turn += w.spin * h;
      return;
    }
    const g = w.G,
      st = w.steer ? this.steer * w.steer : 0,
      c = cos(st),
      s = sin(st);
    // forward and to the right, laid on the ground
    let fx = R[0] * c + R[6] * s,
      fy = R[1] * c + R[7] * s,
      fz = R[2] * c + R[8] * s;
    const d = fx * g.nx + fy * g.ny + fz * g.nz;
    fx -= d * g.nx;
    fy -= d * g.ny;
    fz -= d * g.nz;
    const l = 1 / (hypot(fx, fy, fz) || 1);
    fx *= l;
    fy *= l;
    fz *= l;
    const rx = fy * g.nz - fz * g.ny,
      ry = fz * g.nx - fx * g.nz,
      rz = fx * g.ny - fy * g.nx;
    b.vel(w.P, V);
    w.mu = g.grip * S.grip * (w.grip ?? 1);
    const vl = V[0] * fx + V[1] * fy + V[2] * fz,
      vs = V[0] * rx + V[1] * ry + V[2] * rz,
      // a tyre pressed twice as hard does not hold twice as well
      top = max(0.1, w.mu * (1 - 0.07 * (w.N / w.load - 1)) * (hand ? (S.two ? 0.7 : (S.tail ?? 0.88)) : 1)) * w.N,
      m = (S.mass * w.N) / max(sum, 1), // the part of the vehicle that this wheel has to hold
      gl = -G * fy, // what the slope pulls
      gs = -G * ry,
      helped = this.assist > 0.3;
    // ---- along ----
    const locks = hand ? S.mass * G * (S.two ? 0.3 : 0.45) : 0;
    let brake = this.brakes * S.brake * (w.brake ?? 1 / this.wheels.length) + locks,
      ask = Td / w.r - g.s.drag * w.N * cl(vl * 2, -1, 1);
    if (helped && !hand) {
      brake = min(brake, top * 0.96); // wheels that never lock
      // and hardly spin, least of all while they have to hold a bend: on a dry street an ordinary car just grips, in the wet it spins
      const may = min(S.spins ?? (g.grip < 0.85 ? 1.02 : 0.98), sqrt(max(0.06, 1.05 - ((w.fy || 0) / top) ** 2)));
      if (!this.hand) ask = cl(ask, -top * may, top * may);
    }
    if (brake > 0)
      ask += fast < 1.2 ? cl(-(vl / h + gl) * m * 0.9 - ask, -brake, brake) : -sign(vl) * min(brake, (abs(vl) / h) * m * 0.9);
    const rolls = vl / w.r;
    let fl, fs;
    if (abs(ask) > top) w.slide = true;
    if (w.slide) {
      const patch = vl - w.spin * w.r,
        pl = hypot(patch, vs) || 1e-6,
        rub = min(top * 0.92, (pl / h) * m * 0.5);
      fl = (-patch / pl) * rub;
      // even a locked wheel holds a little across, or nobody could steer out of it
      fs = (-vs / pl) * rub - sign(vs) * min(abs(vs) * 900, top * 0.12);
      w.spin += ((Td - fl * w.r) / inertia) * h;
      const stop = ((brake * w.r) / inertia) * h;
      w.spin = abs(w.spin) < stop ? 0 : cl(w.spin - sign(w.spin) * stop, -260, 260);
      // rolling again once the tread has caught up with the road
      const now = vl - w.spin * w.r;
      if ((now * patch <= 0 || abs(now) < 0.25) && abs(ask) <= top) {
        w.slide = false;
        w.spin = rolls;
      }
    } else {
      fl = ask;
      w.spin += (rolls - w.spin) * min(1, h * 60);
      const peak = S.peak || 0.12,
        an = atan2(vs, max(abs(vl), 1.6)),
        room = sqrt(max(top * top - fl * fl, top * top * 0.05)),
        curve = -sign(an) * slipCurve(abs(an) / peak) * room,
        stop = cl(-(vs / h + gs) * m * 0.7, -room, room);
      fs = abs(curve) > abs(stop) ? stop : mix(stop, curve, ss(1, 3.2, abs(vl)));
    }
    w.fx = fl;
    w.fy = fs;
    w.slip = w.slide ? hypot(vl - w.spin * w.r, vs) : max(0, abs(vs) - max(0.35, abs(vl) * tan((S.peak || 0.12) * 1.1)));
    if (w.N > w.load * 0.2) this.slip = max(this.slip, w.slip);
    b.push(w.P, fx * fl, fy * fl, fz * fl);
    // sideways forces take hold a little above the ground, so that it leans but does not fall over for every bend
    const up = S.two ? 0 : (S.centre ?? 0.12) * S.cg[1];
    B[0] = w.P[0] + R[3] * up;
    B[1] = w.P[1] + R[4] * up;
    B[2] = w.P[2] + R[5] * up;
    b.push(B, rx * fs, ry * fs, rz * fs);
    if (fast > 1) {
      const j = (Math.random() - 0.5) * g.s.rough * w.k * min(1, fast / 9) * 2;
      b.push(w.P, g.nx * j, g.ny * j, g.nz * j);
    }
    w.turn += w.spin * h;
  }
  // ---- on two wheels: the rider leans it, and the lean carves the bend ----
  balance(h, v, quick) {
    const S = this.S,
      b = this.body,
      R = b.R,
      T = S.two,
      mu = this.wheels[0].on ? this.wheels[0].mu : 0.9,
      fast = max(abs(v), 0.1),
      // how far it may lean here: by the grip, and by how tight the bars turn
      hold = min(T.lean, atan(mu * mix(1.05, 0.88, this.assist))),
      most = min(tan(hold) * G, (v * v * tan(S.lock * 0.8)) / this.base),
      aim = v > 0 ? atan((this.along(this.want) * most) / G) : 0,
      rate = T.quick * quick * (0.9 + 0.7 * ss(2, 12, fast)),
      off = aim - this.lean,
      up = abs(aim) < abs(this.lean) || aim * this.lean < 0; // the key is let go: it comes up at once, or most of the bend comes after it
    this.tilt = -asin(cl(R[7], -1, 1)); // to the right
    this.lean += cl(off, -rate * h, rate * h) * (up ? 2.4 : 1) * min(1, 0.25 + abs(off) * (up ? 9 : 3));
    if (abs(v) < 0.6 && !this.gas) this.lean += (-0.07 - this.lean) * min(1, h * 4); // the left foot is down
    // at the pace of a bicycle the bars follow what the rider wants, faster on what the body does
    const bend = (G * tan(cl(mix(this.lean, this.tilt, 0.35 + 0.65 * ss(5, 11, fast)), -1, 1))) / max(v * v, 4),
      turns = -(b.w[0] * R[3] + b.w[1] * R[4] + b.w[2] * R[5]),
      side = R[6] * b.v[0] + R[7] * b.v[1] + R[8] * b.v[2],
      slow = this.along(this.want) * S.lock,
      carve = atan(bend * this.base) + (v > 4 ? cl(bend * v - turns, -1, 1) * 0.1 + atan2(side, v) * 0.7 : 0);
    this.steer += (cl(mix(slow, carve, ss(1.5, 5, fast)), -S.lock, S.lock) - this.steer) * min(1, h * 14);
    // thin tyres turn it a good quarter of a second after the bars: too late for a narrow path. It comes round with them
    if (this.assist > 0 && this.wheels[0].on && !this.down && fast > 0.8) {
      const goes = min(abs(tan(this.steer) * v) / this.base, (mu * G) / fast) * sign(this.steer) * sign(v),
        need = -(goes - turns) * 11 * this.assist * b.I[1];
      for (let i = 0; i < 3; i++) b.T[i] += R[3 + i] * need;
    }
  }
  hold(h, on) {
    const { R, w, T, I } = this.body,
      roll = w[0] * R[0] + w[1] * R[1] + w[2] * R[2],
      k = on ? 15 : 3.5,
      // the balance answers for all of the rolling; what tyres and weight do to it is the rider's business
      need = (k * k * (this.lean - this.tilt) - 1.9 * k * roll) * I[0] - (T[0] * R[0] + T[1] * R[1] + T[2] * R[2]);
    for (let i = 0; i < 3; i++) T[i] += R[i] * need;
    // and for not going over the back or the front
    const pitch = asin(cl(R[1], -1, 1)),
      nose = w[0] * R[6] + w[1] * R[7] + w[2] * R[8],
      over = pitch > this.S.two.wheelie ? pitch - this.S.two.wheelie : pitch < -0.16 && this.brakes > 0.3 ? pitch + 0.16 : 0;
    if (over && this.wheels.some((q) => !q.on)) for (let i = 0; i < 3; i++) T[i] -= R[6 + i] * (over * 60 + nose * 7) * I[2];
  }
  // ---- bodywork on the ground ----
  scrape(world) {
    const b = this.body,
      tipped = b.R[4] < 0.86 || this.down,
      n = tipped ? this.shell.length : 4;
    this.scraping = 0;
    this.beat ^= 1;
    for (let i = tipped ? 0 : this.beat; i < n; i += tipped ? 1 : 2) {
      const P = b.at(this.shell[i], A),
        g = world.ground(P[0], P[2], P[1] - 0.8),
        deep = (g.y - P[1]) * g.ny;
      if (deep <= 0) continue;
      const N = [g.nx, g.ny, g.nz],
        hard = b.meet(P, N, 0.12, 0.5);
      if (hard > 1.2) this.tell('bump', hard, P, 'ground');
      this.scraping = max(this.scraping, min(1, hypot(b.v[0], b.v[2]) / 12));
      for (let k = 0; k < 3; k++) b.p[k] += N[k] * min(deep, 0.25) * 0.3;
    }
  }
  fall(power) {
    if (this.down || this.rise > 0) return;
    const { R, w } = this.body;
    this.down = true;
    this.lying = 0;
    this.tell('fall', power, this.body.p);
    for (let i = 0; i < 3; i++) w[i] += R[i] * (this.tilt < 0 ? -2.4 : 2.4);
  }
  // ---- what becomes of it: on its side, or in the water ----
  fate(h, world, on, fast) {
    const b = this.body,
      up = b.R[4],
      v = hypot(b.v[0], b.v[1], b.v[2]);
    if (this.S.two && !this.down && (abs(this.tilt) > 1.25 || up < 0.2)) this.fall(2);
    if (this.down) {
      this.lying += h;
      if (this.lying > 1.5 && (v < 1.5 || this.lying > 2.1)) this.right();
    } else if (up < 0.35 || (up < 0.75 && !on)) {
      this.over += v < 2 ? h : h * 0.45;
      if (this.over > 1.3) this.right();
    } else this.over = 0;
    const w = world.water?.(b.p[0], b.p[2]) ?? null,
      was = this.wading;
    this.wading = w === null ? 0 : max(0, w - b.at([0, 0, 0], A)[1]);
    if (this.wading < 0.03) return;
    // water holds it back, and carries a little of it
    const deep = min(this.wading, 1.6),
      k = 1 - min(0.5, h * deep * (0.5 + fast * 0.25));
    b.v[0] *= k;
    b.v[2] *= k;
    b.v[1] += h * G * min(0.75, deep * 0.45) - b.v[1] * h * deep;
    if (was < 0.03 && fast > 3) this.tell('splash', fast, b.p);
  }
}

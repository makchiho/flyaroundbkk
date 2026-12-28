// Feet. Each stands on a spot of the world until it is lifted and set down on the next one, so that nothing slides; the hips follow from
// where the feet are. Lengths in metres of the 1.72 m body unless a name says world.
import {
  PI,
  TAU,
  abs,
  between,
  clamp,
  cos,
  curve,
  ease,
  hypot,
  max,
  min,
  mix,
  qmul,
  sin,
  spin,
  ss,
  turn,
  wrap,
} from './maths.js';
import { BONE, SIDES } from './rig.js';

// speed -> length of a whole stride, share of it that a foot stands
const PACE = curve([[0, 0.5, 0.7], [0.4, 0.72, 0.68], [0.9, 1.12, 0.635], [1.4, 1.44, 0.6], [1.9, 1.74, 0.55], [2.4, 2.0, 0.44], [3.2, 2.48, 0.345], [4.5, 3.25, 0.265], [6.2, 4.05, 0.2], [8, 4.6, 0.17]]); // prettier-ignore
export const HEEL = -0.05, // from the ankle's foot point, along the foot
  TOE = 0.129,
  OUT = 0.11; // how far the feet point outwards at rest

export class Feet {
  constructor(rest, fem = 0) {
    this.high = rest[BONE.footL][1]; // the ankle above the ground
    this.wide = mix(0.108, 0.088, fem);
    this.phase = 0;
    this.go = false;
    this.speed = 0;
    this.steep = this.rise = this.way = 0; // how steep it goes: metres up or down, metres on, both of late
    this.heard = []; // footfalls of this frame
    this.L = {
      s: 'L',
      m: 1,
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      n: [0, 1, 0],
      air: false,
      u: 0,
      pitch: 0,
      from: null,
      to: null,
      long: 0.4,
      lift: 0,
    };
    this.R = { ...this.L, s: 'R', m: -1, n: [0, 1, 0] };
  }
  /** W: { x, y, z, yaw, k } the body's place; stands it there, feet side by side */
  stand(W, ground) {
    for (const s of SIDES) {
      const f = this[s],
        p = this.home(f, W);
      Object.assign(f, p, { air: false, u: 0, pitch: 0, from: null, to: null });
      this.settle(f, ground, W);
    }
    this.go = false;
    this.speed = 0;
  }
  /** comes down running: one foot lands, the other is still on its way */
  touch(W, vx, vz, ground) {
    const v = hypot(vx, vz);
    this.stand(W, ground);
    if (v < 0.6) return;
    this.speed = v;
    this.go = true;
    const first = this.phase < 0.5 ? this.L : this.R,
      d = PACE(v, 1),
      ahead = ((d * PACE(v, 0)) / v / 2 - 0.03) * W.k;
    this.phase = first === this.L ? 0.01 : 0.51;
    first.x += vx * ahead;
    first.z += vz * ahead;
    this.settle(first, ground, W);
    const o = first === this.L ? this.R : this.L;
    o.x -= vx * 0.1 * W.k;
    o.z -= vz * 0.1 * W.k;
    this.lift(o);
    o.u = clamp((0.51 - d) / (1 - d));
  }
  settle(f, ground, W) {
    const g = ground(f.x, f.z, f.y ?? W.y);
    f.y = g.y;
    f.n = [g.nx ?? 0, g.ny ?? 1, g.nz ?? 0];
    if (f.n[1] < 0.6) f.n = [0, 1, 0];
  }
  /** where a foot belongs when nothing moves; shape: idle stance [apart, ahead, outwards] */
  home(f, W, wide = this.wide, ahead = 0, out = 0.16) {
    const c = -Math.cos(W.yaw),
      s = -Math.sin(W.yaw), // the person's left, in the world
      fx = Math.sin(W.yaw),
      fz = -Math.cos(W.yaw);
    return {
      x: W.x + (c * f.m * wide + fx * ahead) * W.k,
      y: W.y,
      z: W.z + (s * f.m * wide + fz * ahead) * W.k,
      yaw: W.yaw - f.m * out,
    };
  }
  shift(dx, dz) {
    for (const s of SIDES) for (const q of [this[s], this[s].from, this[s].to]) if (q) ((q.x += dx), (q.z += dz)); // prettier-ignore
  }
  /** the same, but over ground that rises or falls */
  carry(dx, dy, dz, ground, W) {
    this.shift(dx, dz);
    for (const s of SIDES) {
      const f = this[s];
      if (!f.air) this.settle(f, ground, W);
      else for (const q of [f, f.from, f.start]) if (q) q.y += dy;
      if (f.start) ((f.start.x += dx), (f.start.z += dz));
    }
  }
  /** vx, vz: speed over the ground in body lengths a second (world axes); spinning: radians a second */
  step(dt, W, vx, vz, spinning, ground, stance) {
    this.heard.length = 0;
    const v = hypot(vx, vz),
      was = this.speed;
    // how steep the way has been over the last half second or so
    // (rise and way each by themselves: a stair may come as one jump between many level pictures)
    const e = ease(3, dt);
    this.rise += (min(0.4, abs(W.y - (this.level ?? W.y))) - this.rise) * e;
    this.way += (v * W.k * dt - this.way) * e;
    this.steep = min(1, this.rise / max(this.way, 0.003));
    this.level = W.y;
    this.speed += (v - this.speed) * ease(v > this.speed ? 14 : 18, dt);
    if (!this.go && v > 0.16) {
      this.go = true;
      // the foot that is further behind goes first
      const b = (f) => (f.x - W.x) * vx + (f.z - W.z) * vz,
        first = this.L.air ? this.L : this.R.air ? this.R : b(this.L) < b(this.R) ? this.L : this.R,
        d = PACE(max(v, 0.6), 1);
      this.phase = d + 0.02 + (first === this.L ? 0 : 0.5);
    } else if (this.go && v < 0.1) {
      this.go = false;
      for (const s of SIDES)
        if (this[s].air) this.aim(this[s], W, { ...this.home(this[s], W, ...stance[s]) }, 0.24 * (1 - this[s].u), ground);
    }
    if (this.go) this.walk(dt, W, vx, vz, max(this.speed, min(v, 1)), spinning, ground);
    else this.rest(dt, W, spinning, ground, stance);
    this.gain = (this.speed - was) / max(dt, 1e-3);
  }
  walk(dt, W, vx, vz, sp, spinning, ground) {
    const v = hypot(vx, vz) || 1,
      along = (vx * Math.sin(W.yaw) - vz * Math.cos(W.yaw)) / v, // 1 forwards, -1 backwards
      long = PACE(sp, 0) * mix(0.7, 1, ss(-0.4, 0.8, along)) * mix(1, 0.6, ss(0.15, 0.5, this.steep)), // shorter steps sideways, backwards and on stairs
      duty = PACE(sp, 1),
      freq = sp / long,
      T = 1 / freq;
    this.phase = (this.phase + freq * dt) % 1;
    this.duty = duty;
    this.along = along;
    for (const s of SIDES) {
      const f = this[s],
        p = (this.phase + (s === 'L' ? 0 : 0.5)) % 1;
      f.p = p;
      // where it will come down: under the hips as they will be, and as far ahead as it will be left behind
      const left = p >= duty ? (1 - p) * T : 0,
        ahead = (duty * T) / 2 - mix(0.05, 0.13, ss(1.6, 3.4, sp)) / sp,
        yaw = W.yaw + spinning * (left + 0.12) * 0.8,
        wide = mix(this.wide * 0.62, 0.035, ss(0.8, 3.5, sp)) + 0.03 * (1 - abs(along)),
        spot = (t) => ({
          x: W.x + (vx * t - Math.cos(yaw) * f.m * wide) * W.k,
          z: W.z + (vz * t - Math.sin(yaw) * f.m * wide) * W.k,
          yaw: yaw - f.m * mix(0.12, 0.04, ss(1, 3, sp)),
        });
      if (p < duty && f.air && (f.u > 0.6 || p < duty * 0.5)) {
        // lifted only a moment ago because it was out of reach: straight down where it belongs now
        if (!f.to) this.point(f, spot((duty / 2 - p) * T), 1, ground, W);
        this.plant(f, W, sp);
      } else if (p >= duty && !f.air && p < 0.96) this.lift(f);
      if (f.air) {
        const u = clamp((p - duty) / (1 - duty));
        f.u = max(f.u, u);
        f.long = (1 - duty) * T;
        let to = spot(left + ahead);
        // rather a short step than one over two stairs, or three when running
        const most = mix(0.21, 0.42, ss(2.6, 4, sp)) * W.k;
        for (const part of [0.65, 0.35]) if (abs(ground(to.x, to.z, W.y).y - W.y) > most) to = spot(left + ahead * part);
        // late in the swing the spot no longer wanders much
        const k = f.to ? ease(mix(60, 6, ss(0.55, 0.95, f.u)), dt) : 1;
        this.point(f, to, k, ground, W);
        this.swing(f, sp, along);
        this.tame(f, W, ground, dt);
      } else {
        // heel first, then flat, then over the ball of the foot
        const q = p / duty,
          run = ss(2, 3, sp),
          toe = mix(-0.32, 0.02, run) * ss(0.2, 0, q) * max(along, 0);
        f.pitch = toe + (along > -0.2 ? mix(0.95, 0.85, run) * ss(mix(0.5, 0.42, run), 1.12, q) : 0.35 * ss(0.25, 0, q));
        // in a sharp turn the body comes round while the foot stands: it goes along on its ball, or the leg would be wrung like a cloth
        if (this.swivel(f, W, 0.75)) f.pitch = max(f.pitch, 0.12);
      }
    }
  }
  point(f, to, k, ground, W) {
    const g = ground(to.x, to.z, W.y);
    if (!f.to) f.to = { ...to, y: g.y, n: [g.nx ?? 0, g.ny ?? 1, g.nz ?? 0] };
    else {
      f.to.x += (to.x - f.to.x) * k;
      f.to.z += (to.z - f.to.z) * k;
      f.to.yaw += wrap(to.yaw - f.to.yaw) * k;
      f.to.y = g.y;
      f.to.n = [g.nx ?? 0, g.ny ?? 1, g.nz ?? 0];
    }
    if (f.to.n[1] < 0.6) f.to.n = [0, 1, 0];
  }
  lift(f) {
    f.air = true;
    f.u = 0;
    f.from = { x: f.x, y: f.y, z: f.z, yaw: f.yaw, pitch: f.pitch, n: f.n };
    f.to = null;
  }
  plant(f, W, sp) {
    f.air = false;
    Object.assign(f, { x: f.to.x, y: f.to.y, z: f.to.z, yaw: f.to.yaw, n: f.to.n, u: 0, lift: 0 });
    this.heard.push([f.x, f.y, f.z, f.s === 'L', clamp(sp / 6)]);
  }
  swing(f, sp, along) {
    const { from, to, u } = f,
      run = ss(1.9, 3.6, sp),
      e = u * u * (3 - 2 * u) * (1 - run * 0.25) + run * 0.25 * u, // running feet do not stop before they land
      over = max(0, to.y - from.y);
    f.x = mix(from.x, to.x, e);
    f.z = mix(from.z, to.z, e);
    f.yaw = from.yaw + wrap(to.yaw - from.yaw) * ss(0.1, 0.8, u);
    // up a stair the foot rises first; down one it sinks as soon as it is clear of the edge, or the leg trails high behind
    f.y = mix(from.y, to.y, over ? ss(0, 0.6, u) : ss(0.2, 0.9, u));
    f.n = u < 0.5 ? from.n : to.n;
    // the heel swings up behind, the higher the faster
    const down = clamp((from.y - to.y) / 0.25),
      kick = (mix(0.02, 0.4, ss(1.6, 6, sp)) + mix(0.0, 0.05, run)) * (1 - 0.5 * down);
    f.lift = kick * sin(PI * min(1, u * 1.12) ** 0.8) ** 1.25 * (1 - 0.35 * u) + 0.035 * sin(PI * u) + over * 0.35 * sin(PI * u);
    f.pitch =
      mix(from.pitch, 0, ss(0, 0.55, u)) +
      mix(0.12, 0.75, run) * sin(PI * clamp(u * 1.35)) +
      mix(-0.32, 0.02, run) * ss(0.55, 1, u) * max(along, 0);
  }
  /** On steep stairs the next spot lies high above the body, which still has to climb there: the foot goes up with the body, not ahead of it
   * into the back, and yet over the edges of the stairs */
  tame(f, W, ground, dt) {
    // the way behind says how steep it is, and at the first stair the spot ahead does
    const steep = max(ss(0.2, 0.45, this.steep), ss(0.1, 0.3, (f.to.y - W.y) / W.k));
    if (!steep) return void (f.edge = undefined);
    const soft = (y, a, b) => (y < a ? y : a + ((y - a) * b) / (y - a + b)), // from a on it grows ever more slowly, to a + b at most
      up = (f.y - W.y) / W.k,
      edge = (ground(f.x, f.z, W.y).y - W.y) / W.k;
    // a stair comes as a jump, the foot gets over it in a few pictures
    f.edge = f.edge === undefined || edge < f.edge ? edge : f.edge + (edge - f.edge) * ease(30, dt);
    const h = max(soft(up, 0.12, 0.3), min(f.edge, 0.42)),
      all = max(soft(h + f.lift, 0.22, 0.22), h + 0.02 * sin(PI * f.u));
    f.y = mix(f.y, W.y + h * W.k, steep);
    f.lift = mix(f.lift, all - h, steep);
  }
  /** sends a foot to a spot on its own time */
  aim(f, W, to, long, ground) {
    if (!f.air) this.lift(f);
    f.solo = 0;
    f.long = max(long, 0.12);
    f.start = { x: f.x, y: f.y, z: f.z, yaw: f.yaw, pitch: f.pitch, lift: f.lift, n: f.n };
    f.to = null;
    this.point(f, to, 1, ground, W);
  }
  /** turned further than so much away from under the hips, a standing foot swivels on its ball -> by how much */
  swivel(f, W, most) {
    const twist = wrap(W.yaw - f.yaw);
    if (abs(twist) <= most) return 0;
    const by = twist - Math.sign(twist) * most,
      r = TOE * W.k,
      yaw = f.yaw + by;
    // the ball stays where it is, the heel goes round it
    f.x += (sin(f.yaw) - sin(yaw)) * r;
    f.z -= (cos(f.yaw) - cos(yaw)) * r;
    f.yaw = yaw;
    return abs(by);
  }
  rest(dt, W, spinning, ground, stance) {
    let busy = 0;
    for (const s of SIDES) {
      const f = this[s];
      if (!f.air) {
        f.pitch *= 1 - ease(12, dt);
        const by = this.swivel(f, W, 0.75);
        if (by) f.pitch = max(f.pitch, min(0.22, by * 3));
        if (abs(f.pitch) < 0.01) f.pitch = 0;
        continue;
      }
      busy++;
      if (f.solo === undefined || !f.start) this.aim(f, W, this.home(f, W, ...stance[s]), 0.3, ground);
      f.solo = min(1, f.solo + dt / f.long);
      // whoever turns on the spot sets the foot where the body will be by then, not where it was when the foot left the ground
      if (abs(spinning) > 0.8 && f.solo < 0.8)
        this.point(f, this.home(f, { ...W, yaw: W.yaw + clamp(spinning * (1 - f.solo) * f.long, -1, 1) }, ...stance[s]), ease(30, dt), ground, W); // prettier-ignore
      const u = f.solo,
        a = f.start,
        e = ss(0, 1, u);
      f.x = mix(a.x, f.to.x, e);
      f.z = mix(a.z, f.to.z, e);
      f.y = mix(a.y, f.to.y, e);
      f.yaw = a.yaw + wrap(f.to.yaw - a.yaw) * e;
      f.lift = a.lift * (1 - e) + 0.05 * sin(PI * u);
      f.pitch = a.pitch * (1 - ss(0, 0.6, u)) + 0.35 * sin(PI * min(1, u * 1.4)) * (u < 0.71 ? 1 : 0);
      f.u = u;
      if (u >= 1) {
        f.solo = f.start = undefined;
        this.plant(f, W, 0.4);
      }
    }
    if (busy) return;
    // a foot that has been left too far behind, or that points elsewhere, takes a step; one at a time
    let worst = 1,
      which = null,
      spot = null;
    for (const s of SIDES) {
      const f = this[s],
        ahead = clamp(spinning * 0.16, -0.8, 0.8),
        opens = spinning * f.m < -0.8, // the foot on the side one turns to goes first and the other follows, or the legs cross
        h = this.home(f, { ...W, yaw: W.yaw + ahead }, ...stance[s]),
        off =
          hypot(f.x - h.x, f.z - h.z) / W.k / 0.085 + abs(wrap(f.yaw - h.yaw)) / 0.42 + abs(f.y - ground(f.x, f.z, f.y).y) * 20;
      const now = off * (opens ? 1.6 : 1);
      if (now > worst) ((worst = now), (which = f), (spot = h));
    }
    if (which) this.aim(which, W, spot, clamp(0.36 - abs(spinning) * 0.04, 0.16, 0.36), ground);
  }
  /** the ankle and the turn of a foot in the body's space; more: extra roll over the ball of the foot */
  ankle(f, W, more = 0) {
    const c = cos(PI - W.yaw),
      s = sin(PI - W.yaw),
      back = (x, z) => [(x * c - z * s) / W.k, (x * s + z * c) / W.k], // world to body
      [x, z] = back(f.x - W.x, f.z - W.z),
      d = -wrap(f.yaw - W.yaw), // from straight ahead, towards the person's left
      a = f.pitch + more,
      pivot = a > 0 ? TOE : HEEL,
      y = this.high,
      cy = y * cos(a) + pivot * sin(a),
      cz = pivot + y * sin(a) - pivot * cos(a),
      n = [...back(f.n[0], f.n[2]), f.n[1]],
      tilt = between([0, 1, 0], [n[0] * W.k, n[2], n[1] * W.k]),
      o = turn(tilt, [sin(d) * cz, cy, cos(d) * cz]);
    return {
      p: [x + o[0], (f.y - W.y) / W.k + o[1] + f.lift, z + o[2]],
      q: qmul(tilt, qmul(spin([0, 1, 0], d), qmul(spin([1, 0, 0], a), spin([0, 1, 0], -f.m * OUT)))),
      pitch: a,
      d,
    };
  }
}
export { PACE, TAU };

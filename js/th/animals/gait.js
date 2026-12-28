// Walking, trotting and galloping on four feet. A foot that has come down stays exactly where it is in the world until it is lifted
// again, whatever the body does meanwhile: slopes, turns and sudden stops included. Pure arithmetic, tested in Node.
import { hypot } from './sum.js';
import { P, F, foot } from './rig.js';
const { sin, cos, sqrt, min, max, abs, PI, pow, floor } = Math,
  TAU = 2 * PI,
  ss = (a, b, x) => ((x = min(1, max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x)),
  frac = (x) => x - floor(x);
// when each foot comes down in the round of a stride (right fore, left fore, right hind, left hind), the share of it on the ground, how high
// the feet are lifted (shares of the animal's height), and how the trunk moves along
const GAITS = {
  walk: { down: [0.25, 0.75, 0, 0.5], duty: 0.64, lift: 0.09, bob: 0.01, roll: 0.03, bend: 0.09, nod: 0.05, arch: 0, pitch: 0 },
  trot: { down: [0, 0.5, 0.5, 0], duty: 0.45, lift: 0.13, bob: 0.028, roll: 0.012, bend: 0.03, nod: 0.02, arch: 0, pitch: 0 },
  gallop: { down: [0.52, 0.42, 0.0, 0.09], duty: 0.27, lift: 0.17, bob: 0.05, roll: 0, bend: 0, nod: 0.1, arch: 0.5, pitch: 0.1 },
};
const KEYS = ['duty', 'lift', 'bob', 'roll', 'bend', 'nod', 'arch', 'pitch'];
export class Feet {
  constructor(rig) {
    const K = rig.K;
    this.rig = rig;
    this.G = Object.fromEntries(Object.entries(GAITS).map(([k, g]) => [k, { ...g, ...K.gait?.[k] }]));
    this.top = K.gait?.top || [1.15, 2.7]; // speeds at which it falls into a trot and into a gallop, for a leg of its length
    this.now = { ...this.G.walk, down: this.G.walk.down.slice() };
    this.phase = 0;
    this.on = 0; // 0 standing .. 1 on the move
    this.stride = rig.h;
    this.at = new Float64Array(12); // where the soles are, scene metres
    this.from = new Float64Array(12); // where the ones in the air were lifted
    this.air = [-1, -1, -1, -1]; // how far through its swing, or -1 on the ground
    this.rel = new Float64Array(12);
    this.beat = [0, 0, 0, 0]; // set to 1 when a foot comes down, for sound and dust
    this.leg = rig.C0[1];
  }
  // stands at x, y, z at once
  put(x, y, z, yaw, ground) {
    this.air.fill(-1);
    for (let i = 0; i < 4; i++) this.home(i, x, z, yaw, 0, ground, this.at);
    this.on = 0;
  }
  // the place of foot i for a body at x, z, moved ahead by `lead`
  home(i, x, z, yaw, lead, ground, out) {
    const r = this.rig.legs[i].rest,
      c = cos(yaw),
      s = sin(yaw),
      a = r[0] + lead;
    out[i * 3] = x + c * a + s * r[2];
    out[i * 3 + 2] = z - s * a + c * r[2];
    if (ground) out[i * 3 + 1] = ground(out[i * 3], out[i * 3 + 2]);
  }
  shift(dx, dz) {
    for (let i = 0; i < 12; i += 3) for (const A of [this.at, this.from]) ((A[i] += dx), (A[i + 2] += dz));
  }
  // x, z: where the animal is now; v: metres a second ahead, w: radians a second to the left; adds its share to pose p.
  // to: the direction it really goes, where that is not where its nose points (a leap aside)
  step(dt, x, y, z, yaw, v, w, ground, p, to = yaw) {
    const { rig, now, at, from, air } = this,
      h = this.leg,
      fast = abs(v),
      rate = fast + abs(w) * h * 0.55, // turning on the spot takes steps as well
      root = sqrt(h / 0.45), // larger animals change pace at a higher speed
      kind = fast > this.top[1] * root ? 'gallop' : fast > this.top[0] * root ? 'trot' : 'walk',
      goal = this.G[kind],
      k = min(1, dt * 5);
    for (const q of KEYS) now[q] += (goal[q] - now[q]) * k;
    for (let i = 0; i < 4; i++) {
      let d = goal.down[i] - now.down[i];
      d -= Math.round(d);
      now.down[i] += d * k;
    }
    this.kind = kind;
    // no longer than its legs can stand through: in a great hurry it takes quicker steps instead
    const S = (this.stride =
        min(max(0.35, 2.3 * pow((rate * rate) / (9.8 * h), 0.3)) * (rig.K.gait?.long ?? 1), 1.8 / now.duty) * h),
      moving = rate > 0.04,
      dir = v < 0 ? -1 : 1,
      T = S / max(rate, 0.05); // seconds to a stride
    this.on += ((moving ? 1 : 0) - this.on) * min(1, dt * 6);
    if (moving) this.phase = frac(this.phase + dt / T);
    const duty = now.duty,
      go = this.on;
    // no more than one foot is moved while standing
    let busy = 0;
    for (let i = 0; i < 4; i++) if (air[i] >= 0) busy++;
    let drop = 0;
    const gx = cos(to),
      gz = -sin(to);
    for (let i = 0; i < 4; i++) {
      this.beat[i] = 0;
      if (!rig.legs[i].b.length) continue;
      const o = i * 3,
        f = frac(this.phase - now.down[i]);
      let u = air[i];
      this.home(i, x, z, yaw, 0, null, HOME);
      const lead = fast * dir * (S / max(rate, 0.05)) * duty * 0.5, // half the way the body goes while the foot stands
        off = hypot(at[o] - HOME[o], at[o + 2] - HOME[o + 2]);
      if (u < 0) {
        const lift = moving ? f >= duty && f < 0.97 : off > 0.1 * h && busy === 0;
        // dragged too far (a sharp turn): lifted early
        if (lift || off > S * duty * 0.5 + 0.2 * h) {
          u = moving && lift ? (f - duty) / (1 - duty) : 0;
          from[o] = at[o];
          from[o + 1] = at[o + 1];
          from[o + 2] = at[o + 2];
          busy++;
          if (u > 0.6 && moving) u = 0;
          this.own ??= [0, 0, 0, 0];
          this.own[i] = moving && lift ? 0 : 1; // this swing keeps its own time
        }
      } else if (this.own[i] || !moving) {
        this.own[i] = 1;
        u += dt / (0.3 * sqrt(h / 0.45));
      } else u = f >= duty ? max(u, (f - duty) / (1 - duty)) : 1;
      // finer ground may have come under a foot that stands
      if (u < 0 && (!ground.dear || (this.n = (this.n | 0) + 1) % 21 === 0)) at[o + 1] = ground(at[o], at[o + 2]);
      if (u >= 0) {
        // where it will come down
        const rest = (1 - min(u, 1)) * (moving ? T * (1 - duty) : 0);
        const on = v * rest + (moving ? lead : 0);
        this.home(i, x + gx * on, z + gz * on, yaw + w * rest * 0.8, 0, ground, HOME);
        if (u >= 1) {
          at[o] = HOME[o];
          at[o + 1] = HOME[o + 1];
          at[o + 2] = HOME[o + 2];
          u = -1;
          this.beat[i] = 1;
        } else {
          const e = u * u * (3 - 2 * u),
            up = sin(PI * pow(u, 0.8)) * now.lift * h * (0.4 + 0.6 * go) * (i < 2 ? 1 : 0.85);
          at[o] = from[o] + (HOME[o] - from[o]) * e;
          at[o + 2] = from[o + 2] + (HOME[o + 2] - from[o + 2]) * e;
          at[o + 1] = from[o + 1] + (HOME[o + 1] - from[o + 1]) * e + up;
        }
      }
      air[i] = u;
      // no leg is longer than it is, however far the body has been thrown aside
      this.home(i, x, z, yaw, 0, null, HOME);
      const far = hypot(at[o] - HOME[o], at[o + 2] - HOME[o + 2]),
        reach = min(1.1 * h, max(0.8 * h, S * duty * 0.5 + 0.3 * h));
      if (far > reach) {
        const e = 1 - reach / far;
        ((at[o] += (HOME[o] - at[o]) * e), (at[o + 2] += (HOME[o + 2] - at[o + 2]) * e));
        if (ground) at[o + 1] = max(at[o + 1], ground(at[o], at[o + 2]));
      }
      // the angles of the foot: rolled off behind the body, folded in the air, stretched before it lands
      const q = foot(i),
        back = -((at[o] - x) * cos(yaw) - (at[o + 2] - z) * sin(yaw) - rig.legs[i].rest[0]) / h,
        hind = i > 1;
      if (u < 0) {
        const t = clampT((f / duty) * go);
        p[q + F.toe] += go * ss(0.62, 1, t) * (hind ? 0.75 : 0.6) * min(1, S / h);
        p[q + F.can] += max(-0.35, min(0.7, back * (hind ? 0.95 : 0.65)));
      } else {
        const a = sin(PI * pow(u, 0.62)),
          b = ss(0, 0.25, u);
        p[q + F.toe] += (go * (1 - ss(0.1, 0.85, u)) * 0.8 + a * 0.35 * go) * min(1, S / h);
        p[q + F.can] +=
          (back * (hind ? 0.95 : 0.65) * (1 - b) + a * (hind ? 0.6 : 1.15) * (0.35 + 0.65 * go) - 0.12 * ss(0.7, 1, u)) *
          (rig.K.gait?.fold ?? 1);
      }
      this.rel[o] = at[o] - x;
      this.rel[o + 1] = at[o + 1] - y;
      this.rel[o + 2] = at[o + 2] - z;
    }
    // the trunk sinks a little so that the legs reach, and moves with the stride
    drop = 0.32 * (h - sqrt(max(0.2 * h * h, h * h - pow(S * duty * 0.5 * min(1, fast / 0.4 + 0.2), 2))));
    const a = TAU * this.phase,
      H = rig.h;
    p[P.y] -= (drop * go) / H;
    p[P.y] += go * now.bob * (kind === 'gallop' ? cos(a - 3.9) : -cos(2 * a - TAU * 2 * (now.down[3] + duty * 0.5) + PI));
    p[P.roll] += go * now.roll * sin(a - 0.6);
    p[P.bend] += go * now.bend * sin(a + 0.4) + max(-0.5, min(0.5, w * 0.28 * go));
    p[P.arch] += go * now.arch * cos(a - TAU * 0.55);
    p[P.pitch] += go * now.pitch * sin(a - TAU * 0.3);
    p[P.nod] += go * now.nod * cos(2 * a + 0.5) * 0.5;
    p[P.neck] += go * (now.nod * sin(2 * a) * 0.5 - now.pitch * sin(a - TAU * 0.3) - 0.25 * now.arch * cos(a - TAU * 0.55));
    return this.rel;
  }
}
const HOME = new Float64Array(12),
  clampT = (x) => min(1, max(0, x));

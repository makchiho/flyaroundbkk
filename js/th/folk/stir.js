// Moves one person: chooses how they stand, walk and what the arms do from their state of mind (mind.js), eases from one thing into the next,
// turns eyes and head to what they look at, has their feet follow when the body turns, and puts their feet on the ground. No drawing and no browser in here.
//
//   const s = new Stir(person, look, tall);   s.step(dt, t, { wx, lit, height });   s.poser is the posed skeleton
import { BONE, MAN, WOMAN, rest } from '../../play/hero/rig.js';
import { AT, Poser, clamp, fresh, gait, mix, slow, ss, strideOf } from './pose.js';
import { ACTS, FIXED, LAST } from './acts.js';
import { Fallen } from './fallen.js';

const { sin, cos, atan2, hypot, abs, min, max, PI } = Math,
  turnTo = (a) => a - 2 * PI * Math.round(a / (2 * PI)),
  ease = (rate, dt) => 1 - Math.exp(-rate * dt),
  // seconds to come and to go
  COME = { startle: 0.12, bumped: 0.2, stumble: 0.12 },
  // these know by themselves how to sit
  SEATED = new Set([
    'sit',
    'eat',
    'chess',
    'give',
    'mend',
    'weave',
    'squat',
    'doze',
    'knead',
    'recline',
    'rub',
    'salo',
    'sueng',
    'taphon',
  ]),
  SMILE = { glad: 0.55, laugh: 0.9, shy: 0.35, plain: 0.3, cross: -0.35, shout: 0.2 };

export class Stir {
  /** bones: the resting body of somebody whose lengths are not told by the look (model.js) */
  constructor(p, look, tall, bones = null) {
    this.p = p;
    this.body = { ...(look.sex === 'f' ? WOMAN : MAN), ...look.body };
    this.poser = new Poser(bones ?? rest(this.body), tall);
    this.tall = tall;
    this.fem = look.sex === 'f' ? 1 : 0;
    this.old = this.body.old ?? 0;
    this.on = new Map(); // act -> { k, t }
    this.lap = bones ? 0.035 : look.legs?.skirt ? 0.04 : 0.012 + 0.03 * (this.body.belly ?? 0); // how thick the cloth over the thighs lies, for hands that rest there
    this.palm = bones ? 0.007 + 1.1 * max(0, bones[BONE.armL][0] - 0.167) : 0; // half as thick as the hands of the painted figures are: two palms meet, they do not cross
    this.P = fresh();
    this.head = [0, 0]; // turned to the left, down
    this.eye = [0, 0];
    this.aim = 0; // how far the head is with what they look at
    this.smile = 0.1;
    this.high = null;
    this.lift = [0, 0];
    this.feet = [0, 0].map(() => ({ yaw: p.yaw, from: p.yaw, to: p.yaw, t: 1 })); // which way each foot stands, left and right
    this.first = true;
  }
  wanted(p, wx) {
    const o = [],
      act = p.act;
    if (p.fall) return act ? [act] : o; // whoever is being knocked over lets go of everything
    if (p.seat && !SEATED.has(p.base) && !SEATED.has(act)) o.push('sit');
    if (p.base && !(act && FIXED.has(act)) && act !== 'startle' && act !== 'bumped') o.push(p.base);
    const wet = wx === 'rain' || wx === 'storm';
    if (wet && !p.dry) {
      if (p.brolly) o.push('brolly');
      else if (!act && !p.base && !(p.speak > 0)) o.push('shield'); // who speaks shows their face
    }
    if (p.speak > 0) !act && o.push('talk');
    else if (p.with && !act) o.push('listen');
    if (act) o.push(act);
    // whoever of a story only stands there does something with their hands: arms that hang down stiffly are those of a doll
    if (!o.length && p.told && !p.seat && p.go < 0.15) {
      const r = (p.seed * 7.7) % 1;
      if (r < 0.45) o.push('folded');
      else if (r < 0.65) o.push('behind');
    }
    return o;
  }
  /** Turning on the spot: the feet stay where they stand while the body turns, and follow one after the other with a small step */
  tread(P, dt, bound) {
    const { p, feet } = this,
      free = p.go > 0.05 || p.fall || p.ridden || p.seat || bound || this.first;
    for (const f of feet) if (free) ((f.yaw = f.to = p.yaw), (f.t = 1));
    if (free) return;
    if (feet.every((f) => f.t >= 1)) {
      const off = feet.map((f) => turnTo(p.yaw - f.yaw)),
        far = max(abs(off[0]), abs(off[1])),
        rest = this.settled === p.yaw; // the turn is over: they come together again
      if (far > 0.32 || (rest && far > 0.06)) {
        // the foot on the side one turns to goes first, then the one further behind
        const i = abs(abs(off[0]) - abs(off[1])) > 0.08 ? +(abs(off[1]) > abs(off[0])) : +(off[0] > 0),
          f = feet[i];
        ((f.from = f.yaw), (f.t = 0));
        f.to = p.yaw + (rest ? 0 : clamp(off[i], -0.35, 0.35));
      }
    }
    this.settled = p.yaw;
    feet.forEach((f, i) => {
      if (f.t < 1) {
        f.t = min(1, f.t + dt / 0.36);
        f.yaw = f.from + turnTo(f.to - f.from) * ss(0, 1, f.t);
      }
      const a = turnTo(p.yaw - f.yaw),
        n = AT[i ? 'footR' : 'footL'],
        [x, z] = [P[n], P[n + 2]];
      P[n] = x * cos(a) + z * sin(a);
      P[n + 2] = z * cos(a) - x * sin(a);
      P[n + 4] += i ? -a : a;
      if (f.t < 1) {
        P[n + 1] += 0.045 * sin(PI * f.t);
        P[n + 3] -= 0.25 * sin(PI * f.t) * (1 - f.t);
      }
    });
  }
  step(dt, t, { wx = 'clear', height = null, ground = false } = {}) {
    const { p, P } = this,
      size = this.tall / 1.7,
      beat = p.same ? 0.3 : p.seed, // those who dance or drum together keep one time
      pace = max(p.speed, 0.4);
    // ---- which acts, and how far they have come in ----
    const want = this.wanted(p, wx);
    for (const a of want)
      if (ACTS[a] && !this.on.has(a)) this.on.set(a, { k: this.first ? 1 : 0, t: a === p.act ? p.t : t + beat * 50 });
    for (const [a, s] of this.on) {
      const yes = want.includes(a);
      // the same gesture again before the last one has quite gone begins anew
      s.t = a === p.act ? p.t : s.t + dt;
      s.k = clamp(s.k + (yes ? dt / (COME[a] ?? 0.55) : -dt / 0.5));
      if (!yes && s.k <= 0) this.on.delete(a);
    }
    // ---- walking and standing ----
    const run = clamp((p.speed - 2.3) / 0.8),
      stride = strideOf(pace, size, p.seed);
    p.stride = stride;
    const w = { t: t + beat * 100, seed: beat, go: p.go, run, phase: p.steps, stride: stride / size, own: p.seed, fem: this.fem, old: this.old, aim: p.point, rate: p.rate, seat: p.seat ? p.seat / size : 0, lap: this.lap, palm: this.palm }; // prettier-ignore
    gait(P, w);
    for (const [a, s] of this.on) {
      // what is soon over comes again and again where it is all they are there for: taking pictures, pointing
      const often = a === p.base && LAST[a] ? LAST[a] + 2 + 6 * beat : 1e9;
      ACTS[a](P, s.k * s.k * (3 - 2 * s.k), s.t % often, w);
    }
    this.look(dt, t);
    this.tread(
      P,
      dt,
      [...this.on.keys()].some((a) => FIXED.has(a)),
    );
    // ---- feet on the ground ----
    if (this.high === null) this.high = p.y;
    this.high += (p.y - this.high) * (p.ridden || abs(p.y - this.high) > 1.2 ? 1 : ease(11, dt || 1));
    let lift = null;
    // (whoever sits is carried by the seat: reaching for a floor far below would draw the hips down through it)
    if (ground && height && !p.ridden && !p.seat && !p.fall?.f.keys) {
      const c = cos(p.yaw),
        s = sin(p.yaw);
      ['footL', 'footR'].forEach((n, i) => {
        const x = -P[AT[n]] * size, // own left is the scene's left of the way they look
          z = P[AT[n] + 2] * size,
          h = clamp(height(p.x + x * c + z * s, p.z + x * s - z * c, p.y) - this.high, -0.35, 0.35);
        this.lift[i] += (h - this.lift[i]) * ease(16, dt || 1);
      });
      if (abs(this.lift[0]) + abs(this.lift[1]) > 0.006) lift = this.lift;
    }
    this.poser.set(P, p.x, this.high, p.z, p.yaw, lift);
    if (p.fall?.f.keys) (this.fallen ??= new Fallen(this.poser)).pose(P, p.fall);
    // what hangs loose lags behind, and the wind plays with it
    p.sway ??= [0, 0, 0, 0];
    const go = min(p.speed, 3);
    p.sway[0] += (-sin(p.yaw) * go * 0.022 - p.sway[0]) * ease(5, dt);
    p.sway[2] += (cos(p.yaw) * go * 0.022 - p.sway[2]) * ease(5, dt);
    p.sway[3] = 0.35 + 0.25 * go;
    this.first = false;
  }
  // eyes first, the head after them, the chest a little
  look(dt, t) {
    const { p, P } = this,
      h = AT.head,
      f = AT.face;
    let yaw = 0,
      pitch = 0,
      on = 0;
    if (p.eyes) {
      const dx = p.eyes[0] - p.x,
        dz = p.eyes[2] - p.z,
        a = -turnTo(atan2(dx, -dz) - p.yaw);
      if (abs(a) < 2.1) {
        yaw = clamp(a, -1.35, 1.35);
        pitch = clamp(atan2(p.y + this.tall * 0.93 - p.eyes[1], max(0.3, hypot(dx, dz))), -0.7, 0.8);
        on = 1;
      }
    }
    this.aim += (on - this.aim) * ease(on ? 7 : 3, this.first ? 9 : dt);
    if (on) {
      const k = ease(8, this.first ? 9 : dt);
      this.head[0] += (yaw - this.head[0]) * k;
      this.head[1] += (pitch - this.head[1]) * k;
    }
    const was = P[h + 2],
      a = this.aim;
    // a head never turns the whole way: the eyes do the rest
    P[h + 2] = mix(P[h + 2], this.head[0] * 0.86, a);
    P[h] = mix(P[h], this.head[1] * 0.8, a);
    P[AT.chest + 2] += clamp(this.head[0], -1, 1) * 0.3 * a * (1 - p.go * 0.6);
    // a gesture has them look at something for a moment: the hands, or where they point
    const g = P[AT.glance],
      gy = P[AT.glance + 1],
      gp = P[AT.glance + 2];
    P[h + 2] = mix(P[h + 2], gy * 0.85, g);
    P[h] = mix(P[h], gp * 0.75, g);
    // the eyes of somebody who looks at nothing in particular jump from one thing to the next
    const j = Math.floor(t * 0.7 + p.seed * 31),
      r = (n) => (sin(j * 12.9898 + n * 78.233 + p.seed * 43.7) * 43758.5453) % 1,
      // nobody stares: for half a second every now and then the eyes are somewhere else
      c = (t * 0.21 + p.seed * 13) % 1,
      off = on && c > 0.88 ? (r(3) > 0 ? 0.5 : -0.5) : 0,
      side = mix(on ? (yaw - P[h + 2]) * 1.6 + off : r(1) * 0.55 + (P[h + 2] - was), (gy - P[h + 2]) * 1.6, g),
      down = mix(on ? (pitch - P[h]) * 1.6 + abs(off) * 0.3 : r(2) * 0.25, (gp - P[h]) * 1.6, g),
      q = ease(26, this.first ? 9 : dt);
    this.eye[0] += (clamp(side, -1, 1) - this.eye[0]) * q;
    this.eye[1] += (clamp(down, -0.5, 0.5) - this.eye[1]) * q;
    P[f + 4] = clamp(P[f + 4] + this.eye[0], -1, 1);
    P[f + 5] = clamp(P[f + 5] + this.eye[1], -0.5, 0.5);
    // the mood shows
    const m = p.speak > 0 || p.act || p.with || p.eyes ? (SMILE[p.mood] ?? 0.3) : 0.12 + 0.4 * ((p.seed * 7.3) % 1) ** 2; // most people here look friendly, some lost in thought
    this.smile += (m - this.smile) * ease(5, this.first ? 9 : dt);
    P[f] = max(P[f], this.smile);
    if (p.mood === 'cross') P[f + 2] = min(P[f + 2], -0.6 * ss(0, 0.3, -this.smile));
    if (p.speak > 0) {
      const v = slow(t * 11 + p.seed * 9) * 0.5 + 0.5;
      P[f + 1] = max(P[f + 1], v * v * 0.55 * min(1, p.speak * 4));
    }
  }
}

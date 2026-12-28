// Moves one person: chooses how they stand, walk and what the arms do from their state of mind (mind.js), eases from one thing into the next,
// turns eyes and head to what they look at, and puts their feet on the ground. No drawing and no browser in here.
//
//   const s = new Stir(person, look, tall);   s.step(dt, t, { wx, lit, height });   s.poser is the posed skeleton
import { MAN, WOMAN, rest } from '../../play/hero/rig.js';
import { AT, Poser, clamp, fresh, gait, mix, slow, ss, strideOf } from './pose.js';
import { ACTS, FIXED, LAST } from './acts.js';

const { sin, cos, atan2, hypot, abs, min, max, PI } = Math,
  turnTo = (a) => a - 2 * PI * Math.round(a / (2 * PI)),
  ease = (rate, dt) => 1 - Math.exp(-rate * dt),
  // seconds to come and to go
  COME = { startle: 0.12, laugh: 0.3, wave: 0.35 },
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
const DOWN = fresh();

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
    this.P = fresh();
    this.head = [0, 0]; // turned to the left, down
    this.eye = [0, 0];
    this.aim = 0; // how far the head is with what they look at
    this.smile = 0.1;
    this.high = null;
    this.lift = [0, 0];
    this.first = true;
  }
  wanted(p, wx) {
    const o = [],
      act = p.act;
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
    return o;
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
      s.t += dt;
      s.k = clamp(s.k + (yes ? dt / (COME[a] ?? 0.45) : -dt / 0.4));
      if (!yes && s.k <= 0) this.on.delete(a);
    }
    // ---- walking and standing ----
    const run = clamp((p.speed - 2.3) / 0.8),
      stride = strideOf(pace, size, p.seed);
    p.stride = stride;
    const w = { t: t + beat * 100, seed: beat, go: p.go, run, phase: p.steps, stride: stride / size, own: p.seed, fem: this.fem, old: this.old, aim: p.point, rate: p.rate, seat: p.seat ? p.seat / size : 0, lap: this.lap }; // prettier-ignore
    gait(P, w);
    for (const [a, s] of this.on) {
      // what is soon over comes again and again where it is all they are there for: taking pictures, pointing
      const often = a === p.base && LAST[a] ? LAST[a] + 2 + 6 * beat : 1e9;
      ACTS[a](P, s.k * s.k * (3 - 2 * s.k), s.t % often, w);
    }
    // knocked over: all of the body is told by tumble.js, and what it did before fades within a moment
    const f = p.fall ?? this.fell;
    this.fell = f;
    this.felled = clamp((this.felled ?? 0) + (p.fall ? dt / 0.09 : -dt / 0.4));
    if (f && this.felled > 0) {
      f.pose(DOWN);
      const u = this.felled * this.felled * (3 - 2 * this.felled);
      for (let i = 0; i < P.length; i++) P[i] = mix(P[i], DOWN[i], u);
    } else this.fell = null;
    if (!p.fall || p.fall.part === 'dust') this.look(dt, t);
    // ---- feet on the ground ----
    if (this.high === null) this.high = p.y;
    this.high += (p.y - this.high) * (p.ridden || abs(p.y - this.high) > 1.2 ? 1 : ease(11, dt || 1));
    let lift = null;
    // (whoever sits is carried by the seat: reaching for a floor far below would draw the hips down through it)
    if (ground && height && !p.ridden && !p.seat && !p.fall?.down) {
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
    this.poser.set(
      P,
      p.x,
      this.high,
      p.z,
      p.yaw,
      p.fall?.down ? null : lift,
      p.fall && p.fall.part !== 'dust' ? p.fall.tilt : null,
    );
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
    P[AT.chest + 2] += clamp(this.head[0], -0.8, 0.8) * 0.18 * a * (1 - p.go * 0.6);
    // the eyes of somebody who looks at nothing in particular jump from one thing to the next
    const j = Math.floor(t * 0.7 + p.seed * 31),
      r = (n) => (sin(j * 12.9898 + n * 78.233 + p.seed * 43.7) * 43758.5453) % 1,
      side = on ? (yaw - P[h + 2]) * 1.6 : r(1) * 0.55 + (P[h + 2] - was),
      down = on ? (pitch - P[h]) * 1.6 : r(2) * 0.25,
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

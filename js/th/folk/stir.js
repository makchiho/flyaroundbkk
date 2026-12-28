// Moves one person: chooses how they stand, walk and what the arms do from their state of mind (mind.js), eases from one thing into the next,
// turns eyes and head to what they look at, has their feet follow when the body turns, and puts their feet on the ground. No drawing and no browser in here.
//
//   const s = new Stir(person, look, tall);   s.step(dt, t, { wx, lit, height });   s.poser is the posed skeleton
import { BONE, MAN, WOMAN, rest } from '../../play/hero/rig.js';
import { AT, Poser, clamp, fresh, gait, h1, mix, slow, ss, strideOf } from './pose.js';
import { ACTS, FIXED, LAST } from './acts.js';
import { Fallen } from './fallen.js';
import { syllables } from './gestures.js';
import { Gaze } from '../../play/hero/gaze.js';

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

// hands low before the body keep clear of a belly, and the elbows with them; those that are held out already do
function round(P, front) {
  for (const s of ['L', 'R']) {
    const h = AT['hand' + s],
      [x, y, z] = [P[h], P[h + 1], P[h + 2]],
      k =
        P[AT['want' + s]] *
        (1 - ss(0.16, 0.26, abs(x))) *
        ss(-0.6, -0.5, y) *
        (1 - ss(-0.16, -0.06, y)) *
        ss(0.02, 0.1, z) *
        (1 - ss(0.22, 0.36, z));
    P[h + 2] += front * k;
    P[AT['out' + s]] += 5 * front * k;
  }
}
export class Stir {
  /** bones: the resting body of somebody whose lengths are not told by the look, front: how far their front stands out (both model.js) */
  constructor(p, look, tall, bones = null, front = 0) {
    this.p = p;
    this.body = { ...(look.sex === 'f' ? WOMAN : MAN), ...look.body };
    this.poser = new Poser(bones ?? rest(this.body), tall);
    this.tall = tall;
    this.front = front;
    this.fem = look.sex === 'f' ? 1 : 0;
    this.old = this.body.old ?? 0;
    this.on = new Map(); // act -> { k, t }
    this.lap = bones ? 0.035 : look.legs?.skirt ? 0.04 : 0.012 + 0.03 * (this.body.belly ?? 0); // how thick the cloth over the thighs lies, for hands that rest there
    this.palm = bones ? 0.007 + 1.1 * max(0, bones[BONE.armL][0] - 0.167) : 0; // half as thick as the hands of the painted figures are: two palms meet, they do not cross
    this.P = fresh();
    let n = 0;
    this.gaze = new Gaze(() => h1(p.seed * 57 + ++n * 0.618)); // where the eyes rest and when they blink, everybody in their own time
    this.gaze.blink = 1 + 3 * h1(p.seed * 91);
    this.said = 0; // seconds since the first word
    this.face = [0, 0, 0, 0, 0]; // for a painted one: eyes shut 0..1, mouth open 0..1, smile and brows -1..1, the left eye winks, see SAYS in js/play/hero/shade-whole.js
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
    if (this.front > 0) round(P, this.front);
    this.fold = 1 - ss(0.3, 0.46, P[AT.hip + 1]); // how far the knees are folded under them: 1 squatting or kneeling, 0 standing or on a chair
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
    if (p.inside && p.lean) {
      P[AT.pel + 1] += p.lean;
      P[AT.chest + 1] += p.lean;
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
    const { p, P, gaze: G } = this,
      h = AT.head,
      f = AT.face,
      asleep = p.base === 'doze' || p.base === 'pray';
    let yaw = 0,
      pitch = 0,
      on = 0;
    if (p.eyes) {
      const dx = p.eyes[0] - p.x,
        dz = p.eyes[2] - p.z,
        a = -turnTo(atan2(dx, -dz) - p.yaw);
      if (abs(a) < 2.1) {
        // from where the eyes are now: somebody on a stool looks up to one who stands
        const own = this.first
          ? p.y + this.tall * 0.93
          : this.poser.toScene([0, this.poser.p[BONE.head * 3 + 1], 0])[1] + 0.07 * this.poser.scale;
        yaw = clamp(a, -1.35, 1.35);
        pitch = clamp(atan2(own - p.eyes[1], max(0.3, hypot(dx, dz))), -0.7, 0.8);
        on = 1;
      }
    }
    // whoever is at work or on the way only glances aside; in the tables of the crowd (dt is 0) nobody looks about
    const calm = p.go < 0.3 && !p.act && !p.base;
    G.step(this.first ? 0 : dt, { yaw, pitch, held: !!on, face: !!on, calm });
    this.aim += (on - this.aim) * ease(on ? 7 : 3, this.first ? 9 : dt);
    const a = this.aim,
      [y0, x0] = [P[h + 2], P[h]],
      free = on || asleep || this.on.has('call') ? 0 : calm ? 0.8 : 0.35;
    // (with a telephone at the ear only the eyes wander.) A head never turns the whole way: the eyes do the rest. A little of what the act does with it stays, or nobody would nod
    P[h + 2] = mix(y0, G.head[0] + clamp(y0, -0.3, 0.3) * 0.25, a) + G.head[0] * free * (1 - a);
    P[h] = mix(x0, G.head[1] + clamp(x0, -0.3, 0.3) * 0.25, a) + G.head[1] * free * (1 - a);
    P[AT.chest + 2] += clamp(G.head[0], -0.8, 0.8) * 0.2 * a * (1 - p.go * 0.6);
    // where the eyes go, to the left and down in radians: what is looked at, or what the head leaves to them
    const ty = on ? G.at[0] : P[h + 2] + G.eye[0] * (calm ? 1 : 0.5),
      tp = on ? G.at[1] : P[h] + G.eye[1] * (calm ? 1 : 0.5);
    // a gesture has them look at something for a moment: the hands, or where they point
    const g = P[AT.glance],
      gy = P[AT.glance + 1],
      gp = P[AT.glance + 2];
    P[h + 2] = mix(P[h + 2], gy * 0.85, g);
    P[h] = mix(P[h], gp * 0.75, g);
    const side = mix(ty, gy, g) - P[h + 2],
      down = mix(tp, gp, g) - P[h];
    P[f + 4] = clamp((on ? 0 : P[f + 4]) + side / 0.45, -0.95, 0.95);
    P[f + 5] = clamp((on ? 0 : P[f + 5]) + down / 0.8, -0.32, 0.5);
    // lids come down for a blink, in sleep, and a little with a look down
    P[f + 3] = asleep ? 1 : max(P[f + 3], G.shut);
    // the mood shows
    const m = p.speak > 0 || p.act || p.with || p.eyes ? (SMILE[p.mood] ?? 0.3) : 0.12 + 0.4 * ((p.seed * 7.3) % 1) ** 2; // most people here look friendly, some lost in thought
    this.smile += (m - this.smile) * ease(5, this.first ? 9 : dt);
    P[f] = max(P[f], this.smile);
    if (p.mood === 'cross') P[f + 2] = min(P[f + 2], -0.6 * ss(0, 0.3, -this.smile));
    // the mouth opens with the first word and is closed with the last; the brows go up with some of them
    if (p.speak > 0) {
      this.said += dt;
      P[f + 1] = syllables(this.said) * ss(0, 0.1, this.said) * ss(0, 0.15, p.speak);
      P[f + 2] += 0.5 * ss(0.35, 0.8, slow(this.said * 1.7 + p.seed * 9)) * ss(0, 0.3, p.speak);
    } else this.said = 0;
    const lids = P[f + 3];
    this.face[0] = clamp(lids < 0.6 ? lids * 0.5 + 0.3 * ss(0.15, 0.5, P[f + 5]) : lids);
    this.face[1] = clamp((P[f + 1] - 0.05) / 0.75);
    this.face[2] = clamp((P[f] - 0.3) * 1.2, -1, 1);
    this.face[3] = clamp(P[f + 2], -1, 1);
    this.face[4] = P[AT.wink];
  }
}

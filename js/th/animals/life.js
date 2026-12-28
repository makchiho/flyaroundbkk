// One animal: follows what habitat.js says it should be doing, step by step on its own feet, and answers to what happens round it: a player who
// comes near, a scooter, food, noise. Only these answers differ from player to player; left alone it finds back into the common course of things.
// Pure logic: the ground and what stands on it come in through w (world.js), so it runs in Node as well.
import { hypot } from './sum.js';
import { where, KIND, wash, child } from './habitat.js';
import { posture, newPose, blend, P, LEAN, foot } from './rig.js';
import { Feet } from './gait.js';
import { KINDS, COATS } from './kinds/index.js';
import { cared, isCalf, throwing, ROUND } from './bath.js';
import { setOut, onTheWay, stop, shift } from './trips.js';
import { dish, course, fruit, FAR } from './meal.js';
import { dice } from '../../play/online/clock.js';
const { sin, cos, atan2, abs, min, max, PI, floor, exp } = Math,
  TAU = 2 * PI,
  cl = (x, a = 0, b = 1) => max(a, min(b, x)),
  ss = (a, b, x) => ((x = cl((x - a) / (b - a))), x * x * (3 - 2 * x)),
  turnTo = (a) => a - TAU * Math.round(a / TAU);
// shy: metres at which it moves off when somebody walks up, and when somebody runs or drives; run: metres a second; can: what a player may do;
// voice: [sound, times an hour while awake]; coats; big: goes on its way and is waited for; leap: jumps instead of walking
const T = {
  dog: { shy: [0, 1.2], run: 5.5, size: [0.82, 1.12], can: ['pet', 'feed', 'photo'], turn: 5, voice: ['dog.bark', 5] },
  cat: { shy: [1.2, 5], run: 6, size: [0.9, 1.1], can: ['pet', 'feed', 'photo'], turn: 7, voice: ['cat.meow', 5] },
  hen: { shy: [1.3, 4], run: 3, size: [0.9, 1.1], can: ['feed', 'photo'], turn: 6, voice: ['bird.hen', 12] },
  buffalo: { shy: [1.4, 6], run: 5, size: [0.9, 1.08], can: ['pet', 'feed', 'photo'], turn: 1.1, voice: ['buffalo', 2] },
  cow: { shy: [1.4, 6], run: 5, size: [0.9, 1.08], can: ['pet', 'feed', 'photo'], turn: 1.2, voice: ['cow', 3] },
  pony: { shy: [0, 0], run: 4, size: [1, 1], can: ['pet', 'photo'], turn: 1.5 },
  goat: { shy: [1.2, 5], run: 5, size: [0.85, 1.1], can: ['pet', 'feed', 'photo'], turn: 4, voice: ['goat', 8] },
  elephant: { shy: [5, 14], run: 3.4, size: [0.78, 1.1], can: ['feed', 'photo'], turn: 0.7, voice: ['elephant.rumble', 6] },
  macaque: { shy: [1.0, 5], run: 6, size: [0.75, 1.1], can: ['feed', 'photo'], turn: 7, voice: ['monkey.chatter', 9] },
  deer: { shy: [9, 24], run: 11, size: [0.85, 1.08], can: ['photo'], turn: 4 },
  gibbon: { shy: [0, 0], run: 5, size: [0.9, 1.05], can: ['photo'], turn: 6 },
  squirrel: { shy: [4, 9], run: 4, size: [0.9, 1.1], can: ['photo'], turn: 12 },
  monitor: { shy: [3, 8], run: 3.5, size: [0.6, 1.15], can: ['photo'], turn: 2.5 },
  frog: { shy: [1.2, 3], run: 2.2, size: [0.7, 1.15], can: ['photo'], turn: 9 },
  snake: { shy: [3.5, 7], run: 1.6, size: [0.7, 1.15], can: ['photo'], turn: 3 },
  crab: { shy: [3.5, 7], run: 2.6, size: [0.5, 1.1], can: ['photo'], turn: 9 },
  gecko: { shy: [1.5, 3], run: 1.2, size: [0.8, 1.15], can: ['photo'], turn: 9 },
  pigeon: { shy: [2.2, 7], run: 0.8, size: [0.94, 1.06], can: ['feed', 'photo'], turn: 7 },
  sparrow: { shy: [3, 8], run: 0.8, size: [0.95, 1.05], can: ['feed', 'photo'], turn: 12 },
  myna: { shy: [3.5, 9], run: 1.2, size: [0.95, 1.05], can: ['feed', 'photo'], turn: 8, voice: ['bird.myna', 5] },
  egret: { shy: [11, 26], run: 1.2, size: [0.9, 1.1], can: ['photo'], turn: 3 },
}; // prettier-ignore
export const TEMPER = T;
// who goes home when it rains, and how it waits there
const HOME = { dog: 'sit', cat: 'loaf', hen: 'stand', rooster: 'stand', chick: 'stand' };
// which body a member of a herd has
const bodyOf = (h, m) =>
  h.body
    ? h.body // placed by hand
    : h.id === 'hen'
      ? m === 0
        ? 'hen'
        : m === 1 && dice(h.seed, 51) < 0.6
          ? 'rooster'
          : 'chick'
      : h.id === 'deer' && m === 0 && h.n > 2
        ? 'stag'
        : h.id;
const poses = new Map(); // kind -> { name: numbers }
const poseOf = (K, name) => {
  let L = poses.get(K);
  if (!L) poses.set(K, (L = {}));
  return (L[name] ??= posture(K.poses?.[name] ?? ALIKE[name]?.map((q) => K.poses?.[q]).find(Boolean) ?? K.poses?.stand ?? {}));
};
const ALIKE = {
  lie: ['sleep', 'loaf'],
  sleep: ['lie', 'loaf'],
  roost: ['brood', 'rest'],
  soak: ['swim', 'lie'],
  bask: ['stand'],
  eat: ['graze'],
  peck: ['hunt'],
  rest: ['stand'],
  alarm: ['look'],
  sit: ['stand'],
};
const LOW = new Set(['sleep', 'lie', 'sit', 'hold', 'loaf', 'scratch', 'soak', 'bask', 'roost']);

const TURNS = 6.5; // metres a second squared: how sharply a car can still be steered after somebody
export class Beast {
  constructor(h, m) {
    const s = (this.s = h.seed + m * 7919),
      t = (this.t = T[h.id]);
    this.h = h;
    this.m = m;
    this.id = `${h.key},${m}`;
    this.kind = bodyOf(h, m);
    this.B = KINDS[this.kind];
    const d = (k) => dice(s, k),
      young =
        this.B.id !== 'chick' && h.n > 3 && h.K.big && !cared(h) && d(61) < 0.2
          ? 0.62
          : child(h, m)
            ? 0.6
            : isCalf(h, m)
              ? 0.5
              : 1;
    this.scale = (t.size[0] + d(60) * (t.size[1] - t.size[0])) * young;
    this.set = floor(d(62) * COATS[this.kind].length);
    // herds of cattle look alike, dogs do not
    if (['buffalo', 'elephant', 'gibbon', 'deer'].includes(h.id)) this.set = d(62) < 0.8 ? 0 : this.set;
    this.seed = d(63);
    this.girth = (d(64) - 0.5) * (h.id === 'dog' ? 0.24 : 0.12) - (young < 1 && this.B.calf ? 0.2 : 0); // calves are narrow
    this.marks =
      this.kind === 'dog'
        ? [0, 0, 0, 0, 1, 2][this.set]
        : this.kind === 'cat'
          ? ([1, 0.8, 2, 0, 0, 0][this.set] ?? 0)
          : this.kind === 'elephant'
            ? d(65)
            : 0;
    // ears: up, half folded, or one of each
    this.tips =
      this.kind === 'dog'
        ? [d(66), d(67)].map((q, i) => (((i ? d(68) < 0.25 : false) ? q : d(66)) < 0.5 ? 0 : 0.9 + 0.6 * q))
        : null;
    this.mud =
      h.id === 'buffalo' ? (h.site?.mire ? 0.7 + 0.3 * d(69) : 0.25 + 0.6 * d(69)) : h.id === 'elephant' ? 0.3 * d(69) : 0;
    this.wet = 0;
    this.x = this.y = this.z = this.yaw = this.v = this.w = 0;
    this.here = false;
    this.I = {};
    this.mode = 'calm'; // calm, flee, dodge, greet, come, eat, alarm
    this.till = 0;
    this.goal = [0, 0];
    this.p = newPose();
    this.q = newPose();
    this.act = 'stand';
    this.beat = d(70) * 6;
    this.blink = 0;
    this.look = 0;
    this.nextLook = 0;
    this.gaze = 0;
    this.air = 0; // how open the wings are
    this.shift = [0, 0]; // birds: how far they have moved away from where they would be
    this.old = [0, 0];
    this.flown = 1;
    this.up = 0;
    this.tame = 0; // seconds it remembers having been fed
    this.slope = this.lean = 0;
    this.waits = 0;
    this.asked = [1e9, 0, 0]; // where the slope was last measured
    this.body = null; // rig and feet, lent by index.js while it is drawn in full
  }
  // the ground under one foot, in its own measure; never further off than a leg can reach: at a ledge, or wading out of its depth
  floor(x, z, w) {
    const s = this.scale,
      H = this.B.height * 0.3;
    return max(this.y / s - H, min(this.y / s + H, w.ground(x * s, z * s, this.y) / s));
  }
  // the ground where it is, while it stays there: asked again after half a second, for finer ground may have come
  firm(w, y) {
    const m = (this.memo ??= { x: NaN, z: 0, y: 0, from: 0, wet: null, n: 0 });
    if (m.x !== this.x || m.z !== this.z || abs(m.from - y) > 0.4 || --m.n < 0)
      ((m.x = this.x), (m.z = this.z), (m.from = y), (m.y = w.ground(this.x, this.z, y)), (m.wet = w.water(this.x, this.z)), (m.n = 24 + (this.s % 9))); // prettier-ignore
    return m;
  }
  // the scene is measured from another point
  move(dx, dz) {
    this.x += dx;
    this.z += dz;
    this.goal[0] += dx;
    this.goal[1] += dz;
    shift(this, dx, dz);
    if (this.post) ((this.post.x += dx), (this.post.u += dx), (this.post.z += dz), (this.post.v += dz));
    this.body?.feet?.shift(dx / this.scale, dz / this.scale);
  }
  // c: { T, dt, hour, x: {rain, wet}, me: { x, y, z, v, still, drive }, cars, w, say(name, beast, gain), calm }
  step(c, far) {
    const { h, t, I, s } = this,
      { K } = h,
      { w, dt, me } = c;
    if (h.lead) h.lead(c, I);
    else where(h, this.m, c.T, c.hour, c.x, I);
    // for a while it sits somewhere else, with a piece of fruit it has carried off
    if (this.visit) {
      if (c.T > this.visit.till || this.mode !== 'calm') this.visit = null;
      else (({ E: I.E, N: I.N, top: I.top } = this.visit), (I.v = 0), (I.nest = -1), (I.act = 'hold'));
    }
    let [tx, tz] = w.scene(I.E, I.N);
    // nobody comes or goes before somebody's eyes. Whom the rain sends home trots to a wall or roof and waits there until it is out of sight
    const unseen = !this.here || h.lead || !(this.near > 5);
    if (I.gone !== this.gone && unseen) this.gone = !!I.gone;
    if (!I.gone || this.gone) this.den = null;
    else if (HOME[this.kind] && (!this.den || (!this.den[3] && h.shelter?.at > c.T - 60))) {
      // the first of a family to find a wall calls the others there; whoever has set out into the open turns back
      const den = h.shelter?.at > c.T - 60 ? h.shelter.den : w.refuge(this.x, this.y, this.z, me);
      if (den[3] && h.shelter?.den !== den) h.shelter = { den, at: c.T };
      // side by side along the wall, not all in one place
      const o = den[3] ? (this.m - (h.n - 1) / 2) * this.B.size * 0.8 : 0;
      this.den = [den[0] - sin(den[2]) * o, den[1] - cos(den[2]) * o, den[2], den[3]];
    }
    const den = this.den;
    if (den) {
      ((tx = den[0]), (tz = den[1]));
      ((I.h = 0), (I.top = undefined), (I.yaw = den[2]), (I.v = 0));
      // it turns round before it sits down
      I.act = abs(turnTo(den[2] - this.yaw)) < 0.35 || this.up > 0.3 ? HOME[this.kind] : 'stand';
    }
    // food within reach of where it sits: it looks that way and takes a piece
    this.grab = 0;
    const food = !den && !I.v && h.site?.food && this.kind === 'macaque' ? this.table(c, tx, tz) : null;
    // back in its place at once only where nobody sees it
    const off = hypot(tx - this.x, tz - this.z);
    if (
      !this.here ||
      off > 400 ||
      (off > 45 && !K.flies && hypot(me.x - this.x, me.z - this.z) > 90 && hypot(me.x - tx, me.z - tz) > 90)
    )
      return this.place(tx, tz, I, w);
    // a macaque whose nest has changed: far from everybody it is simply there
    if (
      h.nests &&
      off > 1.6 &&
      this.mode === 'calm' &&
      !(this.near > 5) &&
      hypot(me.x - this.x, me.z - this.z) > 60 &&
      hypot(me.x - tx, me.z - tz) > 60
    )
      return this.place(tx, tz, I, w);
    if (K.flies) return this.bird(c, tx, tz, far);
    const car = this.climbs > 0 ? null : this.danger(c.fast ?? c.cars, c);
    if (car && this.trip) stop(this);
    if (this.kind === 'rooster' && (!car || this.high) && this.fence(c)) return;
    const now = c.T,
      dx = me.x - this.x,
      dz = me.z - this.z,
      d = hypot(dx, dz, (me.y - this.y) * 0.5),
      shy = this.tame > 0 ? 0 : me.v > 2.4 ? t.shy[1] : me.still > 2.5 ? t.shy[0] * 0.45 : t.shy[0];
    this.d = d;
    this.tame = max(0, this.tame - dt);
    // ---- far from where it belongs, before somebody's eyes: a macaque goes there on its own feet ----
    if (
      h.nests &&
      !car &&
      this.mode !== 'dodge' &&
      this.kind === 'macaque' &&
      (this.trip || (this.mode === 'calm' && (off > 1.6 || this.nest !== I.nest)))
    ) {
      const on = this.trip && this.trip.path ? this.trip.path[this.trip.i] : null;
      if (this.trip && this.mode !== 'calm') stop(this);
      else if (this.trip && d < shy && this.tame <= 0 && !(on && on[3] !== 'walk')) (stop(this), this.flee(c, dx, dz));
      else {
        const top = I.top ?? this.level(tx, tz, I, w);
        if (
          this.trip ||
          setOut(
            this,
            c,
            [tx, top, tz],
            this.nest !== I.nest && this.nest >= 0 && I.nest >= 0 && this.home
              ? `${h.key} ${h.nests[this.nest][0].nest} ${h.nests[I.nest][0].nest}`
              : null,
          )
        ) {
          const act = onTheWay(this, c);
          this.home = act === 'there'; // in a seat of its nest, from which the ways of others hold as well
          if (act === 'there') ((this.nest = I.nest), this.visit && (this.loot = this.visit.till = now + 14 + 8 * this.seed));
          else if (act) {
            this.asked = [1e9, 0, 0];
            if (act !== 'climb' && act !== 'leap') this.tilt(w, 0, min(1, dt * 6), false);
            this.act = act === 'climb' || act === 'leap' ? act : this.v > 0.02 ? 'go' : 'stand';
            this.wet = max(0, this.wet - dt / 240);
            this.swims = 0;
            this.sound(c, this.act);
            return this.pose(c, this.act, far);
          }
        }
        // it stays where it is until its turn comes
        if (off > 1.6) {
          this.v = 0;
          this.up += (1 - this.up) * min(1, dt * 1.6);
          this.act = this.loot > now ? 'hold' : 'sit';
          this.sound(c, this.act);
          return this.pose(c, this.act, far);
        }
        ((this.nest = I.nest), (this.home = true));
      }
    }
    // ---- what happens? ----
    if (car) {
      // out of the way, a look after it, and back
      if (this.mode !== 'dodge' && dice(s, floor(now), 77) < 0.4 && t.voice && now > (this.cried || 0))
        ((this.cried = now + 8), c.say(this.kind === 'elephant' ? 'elephant.trumpet' : t.voice[0], this, 1));
      ((this.mode = 'dodge'), (this.till = now + 1.3 + 1.8 * this.seed), (this.goal = car), (this.home = false));
    } else if (h.lead) {
      // sent by a story: neither afraid nor distracted
    } else if (
      d < shy &&
      this.mode !== 'flee' &&
      this.mode !== 'dodge' &&
      this.mode !== 'snatch' &&
      !(me.eats && this.t.can.includes('feed'))
    ) {
      if (this.kind === 'elephant' && me.v < 9 && this.mode !== 'alarm') {
        // stands its ground, spreads its ears and trumpets
        ((this.mode = 'alarm'), (this.till = now + 4));
        c.say('elephant.trumpet', this, 1);
      } else if (this.kind !== 'elephant' || d < shy * 0.5) this.flee(c, dx, dz);
    } else if (me.eats && this.mode === 'calm' && this.kind === 'macaque' && d < 14 && now > (c.robbed || 0)) {
      // one of the troop is quicker than you
      ((this.mode = 'snatch'), (this.till = now + 6), (c.robbed = now + 25), (this.fruit = fruit(s, floor(now))));
      c.say('monkey.chatter', this, 1);
    } else if (me.eats && this.mode === 'calm' && (this.kind === 'dog' || this.kind === 'cat') && d < 9)
      ((this.mode = 'come'), (this.till = now + 5));
    else if (this.kind === 'dog' && this.mode === 'calm') {
      if (d < 5 && me.still > 0.8 && c.calm) ((this.mode = 'greet'), (this.till = now + 5));
      else if (d < 2.4 && me.v > 0.2 && this.up > 0.5 && (h.site || this.seed > 0.5) && now > (this.quiet || 0)) {
        // somebody comes straight at it where it lies: it gets up, has a look, and goes a few steps aside
        const a = atan2(-dz, dx) + (this.s & 1 ? 1.9 : -1.9),
          far = 2.6 + 1.5 * this.seed,
          u = this.x + cos(a) * far,
          v = this.z - sin(a) * far;
        ((this.mode = 'rouse'), (this.till = now + 7), (this.since = now), (this.quiet = now + 12));
        this.goal = w.way(this.x, this.y, this.z, u, v) > 0.97 && w.dry(u, v, h.K) ? [u, v] : [this.x, this.z];
      } else if (this.seed < 0.45) {
        // some cannot let a scooter pass without a word
        const q = c.cars.find(
          (q) => !q.runner && abs(q.v || 0) > 3.5 && abs(q.v) < 16 && q.hl < 1.5 && hypot(q.x - this.x, q.z - this.z) < 10,
        );
        if (q && now > (this.quiet || 0))
          ((this.mode = 'chase'), (this.till = now + 2.2 + 2 * this.seed), (this.car = q), (this.quiet = now + 45));
      }
    }
    if (this.mode !== 'calm' && now > this.till) {
      if (this.mode === 'flee' && d < shy * 1.8) this.flee(c, dx, dz);
      else if (this.mode === 'greet' && d < 6 && me.still > 0.3) this.till = now + 2;
      else if (this.mode === 'come' && this.tame > 0) this.till = now + 3;
      else if (this.mode === 'rouse' && d < 5) this.till = now + 2;
      else this.mode = 'calm';
    }
    // ---- where to, how fast, doing what? ----
    let gx = tx,
      gz = tz,
      want = 0,
      act = I.act,
      face = null;
    const cap = K.v * this.scale ** 0.5;
    if (this.mode === 'flee' || this.mode === 'dodge') {
      [gx, gz] = this.goal;
      want = t.run;
      act = 'go';
      if (this.mode === 'dodge') {
        want = this.haste;
        if (hypot(gx - this.x, gz - this.z) < 0.12) {
          ((want = 0), (act = 'stand'));
          if (this.threat) face = atan2(-(this.threat.z - this.z), this.threat.x - this.x);
        }
      }
    } else if (this.mode === 'snatch') {
      ((gx = me.x), (gz = me.z), (want = t.run), (act = 'go'));
      if (d < 1.1) ((this.loot = now + 16), c.snatch?.(this), this.flee(c, dx, dz));
    } else if (this.mode === 'chase') {
      gx = this.car.x;
      gz = this.car.z;
      want = min(t.run, max(0, hypot(gx - this.x, gz - this.z) - 2.6) * 1.5);
      act = 'bark';
      if (now > (this.yap || 0))
        (c.say('dog.bark', this, 1), (this.yap = now + 0.35 + 0.5 * dice(s, floor(now * 7))), (this.jaw = 1));
    } else if (this.mode === 'greet' || this.mode === 'alarm') {
      ((gx = this.x), (gz = this.z), (face = atan2(-dz, dx)));
      act = this.mode === 'alarm' ? 'alarm' : 'beg';
    } else if (this.mode === 'rouse') {
      const look = now - this.since < 1.9;
      [gx, gz] = look ? [this.x, this.z] : this.goal;
      want = hypot(gx - this.x, gz - this.z) > 0.3 ? cap : 0;
      act = want ? 'go' : 'stand';
      if (!want) face = atan2(-dz, dx);
      if (me.still > 1.2 && !look && !want) ((this.mode = 'greet'), (this.till = now + 5));
    } else if (this.mode === 'come' || this.mode === 'eat') {
      const near = (K.big ? 2.4 : 1.1) + this.m * 0.25,
        f = d > near ? 1 : 0;
      ((gx = this.x + dx * f), (gz = this.z + dz * f), (face = atan2(-dz, dx)));
      want = f ? min(t.run * 0.6, max(cap, (d - near) * 1.1)) : 0;
      act = f ? 'go' : this.mode === 'eat' ? 'eats' : 'beg';
      if (act === 'eats' && this.kind === 'macaque') ((act = 'hold'), (this.loot = this.fed), (this.fruit ??= fruit(s, 0)));
      if (this.mode === 'eat' && !f && now > this.fed) this.mode = 'come';
    } else {
      const e = hypot(tx - this.x, tz - this.z);
      if (h.lead) want = I.v;
      else want = I.v > 0 || e > 0.45 * (K.big ? 3 : 1) ? min(K.v * 2.2, I.v + e * 0.8) : 0;
      if (want > 0 && I.act !== 'go' && e > 0.5) act = 'go';
      if (h.lead && !want && I.act === 'go') act = 'stand';
      if (den) want = e > 0.35 ? min(t.run * (this.kind === 'dog' ? 0.45 : 0.8), 0.4 + e) : 0; // hens and cats run from the rain, a dog trots
      if (!want && (den || !LOW.has(I.act))) face = I.yaw;
      if (K.cross && I.v > 0) want = I.v;
      if (food && !want && e < 0.5) {
        const u = food.grab ? 0 : food.left;
        face = food.yaw;
        if (abs(turnTo(food.yaw - this.yaw)) > 0.3) act = 'stand';
        else if (food.grab) ((act = 'grab'), (this.grab = food.grab), (this.loot = 0));
        else if (u) ((act = 'hold'), (this.loot = now + u));
        else if (act === 'eat') act = 'sit'; // nothing in its hands
        // some would rather eat theirs alone
        if (food.runs && this.ran !== food.n && u > 9 && d > shy && !far && this.loot > now) this.off(c, food, u);
      } else if (this.loot > now && !(this.v > 0.1)) ((act = 'hold'), (want = 0));
      // elsewhere it has found something small by itself
      else if (act === 'eat' && !want && this.kind === 'macaque')
        ((act = 'hold'), (this.found = now + 0.5), (this.fruit ??= fruit(s, 0)));
    }
    if (this.barred > now && this.mode === 'calm' && !h.lead)
      ((want = 0), (gx = this.x), (gz = this.z), act === 'go' && (act = 'stand'));
    if (this.mode === 'away') {
      [gx, gz] = this.goal;
      const e = hypot(gx - this.x, gz - this.z);
      want = e > 0.3 ? t.run * 0.6 : 0;
      act = want ? 'go' : 'hold';
      face = null;
      if (this.loot < now) this.mode = 'calm';
    }
    // it has to get up before it can go
    if (want > 0 && this.up > 0.25 && this.mode !== 'dodge') want = 0;
    const low = !want && LOW.has(act);
    this.up += ((low ? 1 : 0) - this.up) * min(1, dt * (low ? 1.6 : this.mode === 'calm' ? 2 : this.mode === 'dodge' ? 11 : 6));
    this.steer(c, gx, gz, want, face, far);
    this.act = act;
    this.sound(c, act);
    this.pose(c, act, far);
  }
  // what it does at the food by its place now, or null
  table(c, x, z) {
    const { w, dt } = c,
      { I, h } = this;
    // where the piece lies is asked again now and then: the scene moves, and hours pass
    if (!(c.T < this.asksFood) || this.dishAt !== I.turn || this.dishX !== x) {
      ((this.asksFood = c.T + 3), (this.dishAt = I.turn), (this.dishX = x));
      this.dish = dish(h.site.food, x, I.top ?? this.y, z, c.hour, w.scene, this.s);
    }
    if (!this.dish) return null;
    const q = course(this.s, this.m, c.T, (this.meal ??= {}));
    q.yaw = atan2(-(this.dish[2] - z), this.dish[0] - x);
    if (this.piece !== q.n) ((this.piece = q.n), (this.fruit = fruit(this.s, q.n)));
    return q;
  }
  // a free spot between two seats of a nest higher up, not at the food and not too far; not everybody goes that far
  lair() {
    const { h, I, s, piece } = this;
    if (dice(s, 101, piece) < 0.4) return null;
    const L = h.nests
      .map((G, g) => ({ g, a: G[0], b: G[1] }))
      .filter(({ a, b }) => b && !a.apart && a.top > (I.top ?? this.y) + 0.7 && hypot(a[0] - I.E, a[1] - I.N) < 30);
    if (!L.length) return null;
    const { g, a, b } = L[floor(dice(s, 102, piece) * L.length)];
    if (hypot(a[0] - b[0], a[1] - b[1]) > 2.6 || abs(a.top - b.top) > 0.6) return null;
    return { g, E: a[0] + (b[0] - a[0]) * 0.45, N: a[1] + (b[1] - a[1]) * 0.45, top: a.top + (b.top - a.top) * 0.45 };
  }
  // off with it, away from the others, where the way is free
  off(c, food, left) {
    const { w } = c,
      { h } = this,
      [X, , Z] = this.dish,
      a = atan2(-(this.z - Z), this.x - X);
    this.ran = food.n;
    this.home = false;
    // or up on a wall, where nobody takes it away again
    const up = this.lair();
    if (up) {
      const to = [...w.scene(up.E, up.N), up.top];
      if (setOut(this, c, [to[0], to[2], to[1]], `${this.h.key} ${h.nests[this.nest][0].nest} up ${h.nests[up.g][0].nest}`)) {
        ((this.visit = { ...up, till: c.T + 75 }), (this.loot = c.T + 75));
        return void c.say('monkey.chatter', this, 0.8);
      }
    }
    for (const q of [0, 0.7, -0.7, 1.4, -1.4]) {
      const b = a + q + 0.4 * (dice(this.s, 99, food.n) - 0.5),
        u = this.x + cos(b) * FAR,
        v = this.z - sin(b) * FAR;
      if (w.way(this.x, this.y, this.z, u, v) < 0.97 || !w.dry(u, v, this.h.K)) continue;
      ((this.mode = 'away'), (this.goal = [u, v]), (this.till = c.T + left));
      return void c.say('monkey.chatter', this, 0.8);
    }
  }
  // before sunrise the cock flutters up on something, a wall or a cart by the house, crows from there, and comes down when the day has begun
  fence(c) {
    const { w, dt, me, hour } = c,
      dawn = hour > 4.6 && hour < 7 && !this.I.gone && !this.den && this.mode === 'calm' && !this.h.lead;
    if (dawn && this.post === undefined) {
      const q = this.h.way?.[0],
        [u, v] = q ? w.scene(q[0], q[1]) : [this.x, this.z],
        o = w.rail?.(u, v, w.ground(u, v), this.s);
      // where it stands before it goes up, and which way it looks from there: to the open
      this.post = o ? { x: o[0], z: o[1], y: o[2], u: o[0] - cos(o[3]) * 0.9, v: o[1] + sin(o[3]) * 0.9, yaw: o[3] + PI } : null;
    }
    const o = this.post,
      up = this.high || 0,
      came = this.came;
    this.came = false;
    if (!o) return false;
    const d = hypot(me.x - o.x, me.z - o.z),
      stay = dawn && d > (me.v > 2.4 ? 4 : 1.1);
    if (stay && !up && (came || !(this.near > 5)))
      this.high = 1; // nobody saw it go up
    else if (stay && !up) {
      // on foot to the place below it
      const far = hypot(o.u - this.x, o.v - this.z);
      if (far > 16) return false;
      // only where nothing stands between; asked for now and then
      if (!(c.T < this.path)) ((this.path = c.T + 4), (this.clear = far < 0.5 || w.way(this.x, this.y, this.z, o.u, o.v) > 0.97));
      if (!this.clear) return false;
      if (far > 0.35) {
        this.steer(c, o.u, o.v, this.h.K.v * 2, null, false);
        this.act = 'go';
        this.d = d;
        this.pose(c, 'go', false);
        return true;
      }
      this.high = 0.01;
      this.up = 0;
    } else this.high = cl(up + (stay ? dt : -dt) / 0.7);
    if (!this.high) return false;
    const k = this.high,
      e = k * k * (3 - 2 * k),
      y0 = w.ground(o.u, o.v, this.y);
    this.x = o.u + (o.x - o.u) * e;
    this.z = o.v + (o.z - o.v) * e;
    this.y = y0 + (o.y - y0) * sin((min(1, k * 1.25) * PI) / 2) + 0.12 * sin(PI * k);
    this.yaw = turnTo(
      this.yaw + turnTo((k < 0.95 && stay ? o.yaw + PI : o.yaw + 0.5 * (this.seed - 0.5)) - this.yaw) * min(1, dt * 7),
    );
    this.v = this.w = this.slope = this.lean = this.up = 0;
    this.beats = k < 0.98 ? 1 : 0;
    this.d = d;
    this.act = 'stand';
    this.sound(c, 'stand');
    this.pose(c, 'stand', false);
    this.body?.feet?.put(this.x / this.scale, this.y / this.scale, this.z / this.scale, this.yaw, () => this.y / this.scale);
    return true;
  }
  // How high it is at a place. The perches of a troop are heights over the bare ground, the plinth below them included: at rest it sits just there,
  // on the way it keeps to what is firm under the line from one to the next
  level(x, z, I, w) {
    if (!this.h.jumps) return w.ground(x, z, this.h.lead ? (this.here ? this.y + 0.3 : this.floorY) : undefined) + (I.h || 0);
    const line = (w.bare ?? w.ground)(x, z) + (I.h || 0);
    return I.v ? w.ground(x, z, line - 1) : line;
  }
  place(x, z, I, w) {
    this.x = x;
    this.z = z;
    this.y = I.top ?? this.level(x, z, I, w);
    if (this.h.K.flies) this.y = max(this.y, (w.water(x, z) ?? -1e9) - 0.16 * this.scale);
    this.yaw = I.yaw;
    this.v = 0;
    this.here = this.came = true;
    this.mode = 'calm';
    this.fresh = true;
    this.high = 0;
    this.shift = [0, 0];
    this.old = [0, 0];
    this.nest = I.nest;
    this.home = true;
    stop(this);
    this.up = LOW.has(I.act) ? 1 : 0;
    if (!this.h.K.flies) this.tilt(w, (I.h || 0) > 0 || I.top !== undefined, 1);
    this.act = I.act;
    this.p.set(poseOf(this.B, I.act === 'go' ? 'stand' : I.act));
    this.body?.feet?.put(x / this.scale, this.y / this.scale, z / this.scale, this.yaw, (a, b) => this.floor(a, b, w));
  }
  // A vehicle on its way here, in a bend as well: the place to leap to, or null. The slower the animal and the wider the vehicle, the earlier.
  danger(cars, c) {
    if (!cars.length) return null;
    const { K } = this.h,
      { t } = this,
      long = this.B.size * 0.5 * this.scale,
      run = max(1.4, t.run);
    let first = 1e9,
      by = null;
    for (const q of cars) {
      const v = abs(q.v || 0);
      if (v < 0.3 || q.beast) continue;
      const rx = this.x - q.x,
        rz = this.z - q.z,
        // as long as it takes to notice, to get up and to be gone
        early = q.runner ? 0.3 : (K.big ? 1.3 : 0.75) + 0.25 * this.seed + (this.up > 0.3 ? 0.25 : 0),
        reach = q.hl + q.hw + 0.5 + long;
      // most are far away
      if (abs(rx) + abs(rz) > 1.5 * (reach + v * (early + (2 * reach) / run))) continue;
      // under a bridge or over it is not on its way; the player drives up and down banks as well
      const steep = q.id === 'mine' ? 0.6 * max(0, hypot(rx, rz) - q.hl) : 0;
      if (q.y0 - this.y > 2.5 + steep || this.y > q.y1 + 0.2 + steep) continue;
      const a = q.course ?? (q.v < 0 ? q.yaw + PI : q.yaw),
        fx = cos(a),
        fz = -sin(a),
        // skidding it takes more room
        u = abs(cos(q.yaw - a)),
        o = abs(sin(q.yaw - a)),
        hl = q.hl * u + q.hw * o,
        bend = abs(q.turn || 0) > 0.002 ? q.turn : 0,
        hw = q.hw * u + q.hl * o + (hl * hl * abs(bend)) / (2 * v), // in a bend its corners reach further out
        side = hw + (q.runner ? 0.35 : 0.45) + long;
      // where it would go straight on: how far, and how far to its right; which way right is, here
      let on = rx * fx + rz * fz,
        b = rz * fx - rx * fz,
        other = b,
        nx = -fz,
        nz = fx;
      if (bend) {
        const R = v / bend, // to the left: more than 0
          g = R < 0 ? -1 : 1,
          X = rx - fz * R, // from the middle of the bend
          Z = rz + fx * R,
          D = hypot(X, Z) || 1;
        ((nx = (X / D) * g), (nz = (Z / D) * g), (b = (D - abs(R)) * g));
        on = abs(R) * atan2(X * fx + Z * fz, X * -fz * g + Z * fx * g);
        // whoever steers may let go again: a little apart, both ways have to be clear
        if (abs(other - b) > 1) other = b;
      }
      const left = max(0, on - hl - long) / v,
        // whoever steers may steer after it: once it runs it runs on until the wheel can no longer bring the car round to it
        hunted = this.mode === 'dodge' && this.threat?.id === q.id && q.id === 'mine',
        // and at a walk a long one swings its corners out
        r =
          side +
          (hunted
            ? 0.5 * TURNS * min(left, 1.1) ** 2 + min(2.5, (hl * hl * TURNS) / (2 * v * v))
            : q.id === 'mine' // and whoever stands close beside its way reckons with the wheel as well
              ? 0.5 * TURNS * min(left, this.penned(c, other, side, nx, nz) ? 1.1 : 0.6) ** 2
              : 0);
      if (on < -hl - long * 0.5 || (abs(b) > r && abs(other) > r)) continue;
      const right = r - min(b, other), // so far to its right, so far to its left
        wrong = r + max(b, other);
      if (left > first || left > early + (max(right, wrong) / run) * 1.25) continue;
      // in good time, and earlier where a wall leaves it only the long way round
      if (left > early + (min(right, wrong) / run) * 1.25) {
        const T = (this.tight ??= { id: null, till: 0, is: false });
        if (T.id !== q.id || c.T > T.till) {
          const s = right < wrong ? 1 : -1,
            far = min(right, wrong) + 0.25;
          T.is = this.free(c.w, nx * s, nz * s, far) < far * 0.95;
          ((T.id = q.id), (T.till = c.T + 1));
        }
        if (!T.is) continue;
      }
      first = left;
      by = { q, nx, nz, fx, fz, right, wrong, left, run, quick: hunted ? Math.sqrt(2 * TURNS * side) * 1.15 : 0 };
    }
    if (!by) return void (this.mode !== 'dodge' && (this.threat = null));
    return this.aside(by, c);
  }
  // a wall close behind it, on the side away from the vehicle: then it goes in good time
  penned(c, b, side, nx, nz) {
    if (abs(b) > side + 4) return false;
    if (!(c.T < this.asksWall)) {
      const s = b < 0 ? -1 : 1;
      this.asksWall = c.T + 1;
      this.isPenned = this.free(c.w, nx * s, nz * s, 4) < 3.8;
    }
    return this.isPenned;
  }
  // cornered: of all directions the one that is free for longest and leads furthest out of the way of the vehicle
  escape(o, c) {
    const { q, nx, nz, fx, fz } = o,
      b = (this.x - q.x) * nx + (this.z - q.z) * nz,
      slow = abs(q.v) < (this.h.K.big ? 8.5 : 14);
    let best = -1e9;
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6,
        ex = fx * cos(a) + nx * sin(a),
        ez = fz * cos(a) + nz * sin(a);
      // not again where something has just held it
      if (this.held > c.T && ex * this.hx + ez * this.hz > 0.6) continue;
      const r = this.free(c.w, ex, ez, 5);
      if (r < 0.8) continue;
      // so far from the middle of its way in the end; ahead of it only as long as that is quick enough, towards it never for long
      const score = min(4, abs(b + ex * nx * r + ez * nz * r)) + 0.35 * r + cos(a) * (slow ? 2.5 : -0.3) - (cos(a) < -0.8 ? 3 : 0);
      if (score > best) ((best = score), (this.ox = ex), (this.oz = ez));
    }
    if (best > -1e9) this.slips = c.T + 0.45;
  }
  // how much of that way is free, for its whole length
  free(w, ex, ez, far) {
    const own = this.B.size * 0.4 * this.scale,
      long = far + own,
      k = w.way(this.x, this.y, this.z, this.x + ex * long, this.z + ez * long);
    if (k < 0.97) return max(0, k * long - own);
    // a rail at the height of its breast stops a large one, though it could look through below
    if (this.h.K.big) {
      const rail = w.way(this.x, this.y + 0.55 * this.B.height * this.scale, this.z, this.x + ex * long, this.z + ez * long);
      if (rail < 0.97) return max(0, rail * long - own);
    }
    // water stops nobody who stands in it already, nor whoever bathes every day
    if (this.in > 0 || this.kind === 'elephant' || this.kind === 'buffalo') return far;
    return w.dry(this.x + ex * far, this.z + ez * far, this.h.K) ? far : far * 0.5;
  }
  // to which side: the nearer one, unless a wall or water is there
  aside(o, c) {
    // before a slow one that steers after it: aside and on ahead, or the wheel brings the car round to it in the end
    const { q, nx, nz, left, run } = o,
      on = o.quick ? min(0.8, max(0, (1.4 * o.quick) / abs(q.v) - 0.5)) : 0,
      out = Math.sqrt(1 - on * on),
      ex = (s) => nx * s * out + o.fx * on,
      ez = (s) => nz * s * out + o.fz * on,
      free = (s, far) => this.free(c.w, ex(s), ez(s), far);
    if (this.threat?.id !== q.id || !this.threat || this.mode !== 'dodge') {
      const s = o.wrong < o.right ? -1 : 1,
        near = min(o.right, o.wrong) + 0.25,
        a = free(s, near);
      this.side = s;
      this.room = a;
      // before somebody who can steer after it, it runs to where it can run on
      const open = q.id === 'mine' && a >= near * 0.95 && free(s, near + 6) < near + 5;
      if (open) {
        const other = max(o.right, o.wrong) + 0.25;
        // a heavy one needs longer to get going
        if (other / (run * 1.6) + (this.h.K.big ? 0.75 : 0.35) < left && free(-s, other + 4) > other + 3)
          ((this.side = -s), (this.room = other));
      } else if (a < near * 0.95) {
        const other = max(o.right, o.wrong) + 0.25,
          e = free(-s, other);
        // over to the other side only when there is time for it
        if (e > other * 0.95 && other / (run * 1.6) + 0.3 < left) ((this.side = -s), (this.room = e));
      }
      this.from = [this.x, this.z];
    } else if (o.quick) {
      // still followed: is the way free further on as well?
      const need = (this.side > 0 ? o.right : o.wrong) + 0.25,
        gone = hypot(this.x - this.from[0], this.z - this.from[1]);
      if (need > this.room - gone && !(c.T < this.looks)) {
        this.looks = c.T + 0.1;
        this.from = [this.x, this.z];
        this.room = free(this.side, need);
        // a wall there, and somebody steering on at it: out by the best way there is
        if (this.room < need * 0.7 && (this.held > c.T || abs(q.v) < (this.h.K.big ? 8.5 : 14))) this.escape(o, c);
      }
    }
    if (o.quick && this.slips > c.T) {
      this.haste = max(o.quick, run * 1.7, min(9.5, abs(q.v) * 1.1));
      return [this.x + this.ox * 3, this.z + this.oz * 3];
    }
    ((this.threat ??= {}), (this.threat.id = q.id), (this.threat.x = q.x), (this.threat.z = q.z));
    const far = min(
      max(0, 0.25 + (this.side > 0 ? o.right : o.wrong)),
      max(0, this.room - hypot(this.x - this.from[0], this.z - this.from[1])),
    );
    // no faster than it must, but fast enough
    this.haste = max(
      run * 0.8,
      o.quick && far > 0.3 ? o.quick : 0,
      min(run * 1.7, ((far + 0.2) / max(0.12, left - 0.25)) * 1.15),
    );
    return [this.x + ex(this.side) * far, this.z + ez(this.side) * far];
  }
  // a step, in short pieces: whoever runs when pictures come slowly would be through a wall before anything could hold it
  go(w, dx, dz, far) {
    const n = far ? 1 : min(12, Math.ceil(hypot(dx, dz) / 0.1));
    for (let i = 0; i < n; i++) {
      ((this.x += dx / n), (this.z += dz / n));
      if (!far) w.push(this, this.B.trunk?.[1] ?? 0.1);
    }
  }
  // in a hurry they run side by side, not through one another; nobody is pushed back towards the vehicle
  among(dt) {
    const L = this.B.size * 0.36 * this.scale,
      W = (this.B.trunk?.[1] ?? this.B.size * 0.1) * this.scale;
    for (const o of this.h.beasts ?? []) {
      if (o === this || !o.here || o.gone || abs(o.y - this.y) > 1) continue;
      const l = o.B.size * 0.36 * o.scale + L,
        X = this.x - o.x,
        Z = this.z - o.z;
      if (abs(X) > l || abs(Z) > l) continue;
      const e = cos(o.yaw),
        f = -sin(o.yaw),
        b = X * -f + Z * e,
        wide = ((o.B.trunk?.[1] ?? o.B.size * 0.1) * o.scale + W) * 1.15 - abs(b);
      if (abs(X * e + Z * f) > l || wide <= 0) continue;
      const s = min(wide, 3 * dt) * (b < 0 || (b === 0 && this.m < o.m) ? -1 : 1),
        u = -f * s,
        v = e * s,
        q = this.threat;
      if (this.mode === 'dodge' && q && u * (q.x - this.x) + v * (q.z - this.z) > 0) continue;
      ((this.x += u), (this.z += v));
    }
  }
  // a vehicle stands in its way or in its place: it waits beside it
  beside(c) {
    if (this.barred && c.T > this.barred) this.barred = 0;
    for (const q of c.cars) {
      if (abs(q.x - this.x) + abs(q.z - this.z) > 9 && abs(q.x - this.x) + abs(q.z - this.z) > (q.hl + q.hw) * 1.5) continue;
      if (q.beast || q.runner || q.y0 - this.y > 1.5 || this.y > q.y1 - 0.2 || abs(q.v || 0) > 1.2) continue;
      const e = cos(q.yaw),
        f = -sin(q.yaw),
        X = this.x - q.x,
        Z = this.z - q.z,
        a = X * e + Z * f,
        b = X * -f + Z * e,
        r = this.B.size * 0.3 * this.scale,
        u = q.hl + r - abs(a),
        v = q.hw + r - abs(b);
      if (u <= 0 || v <= 0) continue;
      const k = min(1, 6 * c.dt),
        s = u < v ? u * (a < 0 ? -1 : 1) * k : 0,
        o = u < v ? 0 : v * (b < 0 ? -1 : 1) * k;
      ((this.x += e * s - f * o), (this.z += f * s + e * o));
      this.barred = c.T + 3 + 3 * this.seed;
    }
  }
  flee(c, dx, dz) {
    this.home = false;
    const a0 = atan2(-dz, -dx),
      far = max(4, this.t.shy[1] * 1.3);
    let best = null;
    for (const o of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
      const a = a0 + o + (this.seed - 0.5) * 0.5,
        x = this.x + cos(a) * far,
        z = this.z + sin(a) * far,
        r = c.w.way(this.x, this.y, this.z, x, z) * far;
      if (r > far * 0.95 && c.w.dry(x, z, this.h.K)) best = [x, z]; // the first free way will do
      if (best) break;
    }
    this.goal = best ?? [this.x - dx * 0.4, this.z - dz * 0.4];
    this.mode = 'flee';
    this.till = c.T + 1.2 + far / this.t.run;
  }
  steer(c, gx, gz, want, face, far) {
    const { w, dt } = c,
      { t, h } = this,
      { K } = h,
      dx = gx - this.x,
      dz = gz - this.z,
      d = hypot(dx, dz);
    let to = this.yaw;
    if (want > 0.02 && d > 0.06) to = atan2(-dz, dx) + (K.sideways ? PI / 2 : 0);
    else {
      want = 0;
      if (face !== null) to = face;
    }
    const e = turnTo(to - this.yaw),
      most = t.turn * (this.mode !== 'calm' ? 1 : want ? 0.5 : 0.28) * (this.up > 0.3 ? 0 : 1),
      wv = cl(e * 4, -most, most);
    this.w += (wv - this.w) * min(1, dt * 8);
    this.yaw = turnTo(this.yaw + this.w * dt);
    const quick = min(want, d * 3) * cl(1.15 - abs(e) * (K.big ? 1.1 : 0.7)),
      a = (this.mode === 'calm' ? 1.6 : 7) * dt * (K.big ? 0.7 : 1);
    this.v += cl(quick - this.v, -a * 1.6, a);
    if (this.v < 0.01) this.v = 0;
    let v = this.v;
    if (t.run && K === KIND.frog) v = this.hop(dt, v);
    const g = this.yaw - (K.sideways ? PI / 2 : 0);
    if (this.mode === 'dodge') {
      // a leap aside goes where it must, whichever way it is looking, and it turns that way meanwhile
      const q = this.rush || 0,
        to = min(want, d * 7);
      v = this.rush = q + cl(to - q, -40 * dt, (K.big ? 9 : 26) * dt);
      const k = d > 1e-4 ? min(1, (v * dt) / d) : 0;
      if (k) this.goes = atan2(-dz, dx); // its feet have to know
      const x0 = this.x,
        z0 = this.z;
      this.go(w, dx * k, dz * k, far);
      this.v = v;
      // something holds it: it does not go on butting against that
      if (k && hypot(this.x - x0, this.z - z0) < 0.3 * k * d) {
        this.from = [this.x, this.z];
        this.room = this.slips = this.looks = this.rush = this.v = 0;
        ((this.held = c.T + 0.6), (this.hx = dx / d), (this.hz = dz / d));
      }
      if (K === KIND.frog) this.open = v > 0.2 ? 1 : 0;
    } else {
      this.rush = 0;
      this.go(w, cos(g) * v * dt, -sin(g) * v * dt, far);
    }
    if (this.mode === 'dodge' || this.mode === 'flee') this.among(dt);
    this.beside(c);
    // the ground under it, and how it slopes
    const I = this.I,
      high = this.mode === 'calm' ? I.h || 0 : this.h.K.up ? I.h : 0,
      y =
        // away from its place it has the ground under it
        (high || this.mode === 'calm') && I.top !== undefined && (I.v || hypot(gx - this.x, gz - this.z) < 1.2)
          ? this.h.jumps && hypot(gx - this.x, gz - this.z) + I.v > 0.08
            ? max(I.top, w.ground(this.x, this.z, I.top + 0.35)) // between two steps of a stair, and not in them
            : I.top
          : this.h.jumps && this.mode === 'calm'
            ? this.level(this.x, this.z, I, w)
            : this.firm(w, this.y).y + high;
    const mud = I?.act === 'soak' && this.h.site?.mire && this.mode === 'calm',
      wet =
        (this.memo?.x === this.x && this.memo.z === this.z ? this.memo.wet : w.water(this.x, this.z)) ?? (mud ? y + 0.2 : null); // as deep as js/th/buffalo-wallow draws it
    // a calf lies where it is shallow, or nothing of it would show
    let on = mud && this.scale < 0.9 ? y + (1 - this.scale) * 0.55 : y;
    this.swims = 0;
    if (wet !== null && !high) {
      const deep = wet - y,
        H = this.B.height * this.scale;
      if (deep > H * 0.62) ((on = wet - H * 0.62), (this.swims = 1));
      this.wet = min(1, this.wet + (deep > H * 0.2 ? dt : 0));
      this.in = deep;
    } else ((this.wet = max(0, this.wet - dt / 240)), (this.in = 0));
    const step = on - this.y;
    this.y += abs(step) < 0.35 ? step * min(1, dt * 12) : cl(step, -6 * dt, 4.5 * dt);
    this.tilt(w, high || this.swims, far ? 1 : min(1, dt * 6), far);
  }
  // it lies and stands along the ground, from afar as well: there the ground is asked again only once it has gone a step
  tilt(w, off, k, far) {
    const L = (this.B.trunk?.[0] ?? this.B.size * 0.3) * this.scale;
    if (L <= 0.05 || off) return void (this.slope = this.lean = 0);
    this.waits = (this.waits + 1) % 40; // finer ground may have come since
    if (
      far &&
      this.waits &&
      hypot(this.x - this.asked[0], this.z - this.asked[1]) < 0.7 &&
      abs(turnTo(this.yaw - this.asked[2])) < 0.25
    )
      return;
    this.asked = [this.x, this.z, this.yaw];
    const c = cos(this.yaw),
      s = sin(this.yaw),
      at = (a, b) => w.ground(this.x + c * a + s * b, this.z - s * a + c * b, this.y),
      e = 0.4 * L;
    this.slope += (cl(atan2(at(L, 0) - at(-L, 0), 2 * L), -0.6, 0.6) - this.slope) * k;
    this.lean += (cl(atan2(at(0, e) - at(0, -e), 2 * e), -0.4, 0.4) * -LEAN - this.lean) * k;
  }
  // the ground under its feet as a plane, in its own measure: enough for whoever is small in the picture
  plane() {
    const { scale: k, yaw } = this,
      c = cos(yaw),
      s = sin(yaw),
      ahead = Math.tan(this.slope),
      right = Math.tan(-this.lean / LEAN);
    return (x, z) => {
      const u = x - this.x / k,
        v = z - this.z / k;
      return this.y / k + (u * c - v * s) * ahead + (u * s + v * c) * right;
    };
  }
  // frogs go by leaps with a rest in between
  hop(dt, v) {
    if (v > 0.05 || this.leap > 0) {
      this.leap = (this.leap || 0) + dt / 0.75;
      if (this.leap >= 1) this.leap = 0;
    }
    const u = (this.leap || 0) / 0.5;
    this.open = u < 1 ? sin(PI * u) : 0;
    return u > 0 && u < 1 ? 1.5 : 0;
  }
  sound(c, act) {
    const V = this.t.voice;
    const cock = this.kind === 'rooster',
      dawn = cock && c.hour > 4.4 && c.hour < 7.2 ? 30 : 1; // every half minute or so, before the sun is up
    if (cock && c.choir > c.T) return; // it waits for its turn, see choir() in index.js
    if (!V || this.d > (cock ? 150 : 60) || (act === 'sleep' && dawn === 1)) return;
    const n = floor(c.T / 4);
    if (n === this.last) return;
    this.last = n;
    if (dice(this.s, 77, n) < (V[1] * dawn * 4) / 3600 / (this.kind === 'chick' ? 3 : 1))
      (c.say(cock ? 'bird.rooster' : V[0], this, 0.9), (this.jaw = 1), (this.crowed = c.T));
  }
  // ---- posture: the one that belongs to what it does, and on it everything that is never still ----
  pose(c, act, far) {
    const { B, p, q, t } = this,
      { dt, T: now } = c,
      name =
        act === 'go'
          ? this.swims
            ? 'swim'
            : 'stand'
          : this.swims && act !== 'soak'
            ? 'swim'
            : act === 'eats'
              ? B.poses?.eat
                ? 'eat'
                : 'sniff'
              : act,
      goal = poseOf(B, B.poses?.[name] || ALIKE[name] ? name : 'stand'),
      low = LOW.has(act) || this.up > 0.2,
      k = 1 - exp(-dt * (this.climbs ? 9 : this.mode === 'dodge' || this.mode === 'flee' ? 9 : low ? 1.5 : 3.2));
    if (this.fresh) (p.set(goal), (this.fresh = false));
    else blend(p, p, goal, k);
    q.set(p);
    if (far) return;
    const calm = act === 'sleep' ? 0.35 : 1,
      br = sin(now * (1.1 / B.height ** 0.25) * 2 + this.s);
    q[P.arch] += 0.012 * br;
    if (this.chin) q[P.nod] += this.chin; // holds its head higher, for a story
    // the head turns to whoever is near, or here and there
    if (now > this.nextLook)
      ((this.gaze = act === 'sleep' ? 0 : (dice(this.s, 80, floor(now)) - 0.5) * 1.5),
        (this.nextLook = now + 1.5 + 4 * dice(this.s, 81, floor(now))));
    const me = c.me,
      watch = act !== 'sleep' && act !== 'graze' && act !== 'peck' && this.d < max(7, t.shy[1] * 1.6);
    const eyes = this.eyes && this.eyes !== 'me' ? c.w.scene(...this.eyes) : null;
    const at = eyes
      ? cl(turnTo(atan2(-(eyes[1] - this.z), eyes[0] - this.x) - this.yaw), -1.2, 1.2)
      : watch || (this.eyes && act !== 'sleep')
        ? cl(turnTo(atan2(-(me.z - this.z), me.x - this.x) - this.yaw), -1.2, 1.2)
        : this.v > 0.3
          ? this.gaze * 0.3
          : this.gaze;
    this.look += (at - this.look) * min(1, dt * (watch ? 4 : 2.2));
    q[P.look] += this.look * calm;
    // eyelids
    this.blink =
      act === 'sleep' || act === 'roost'
        ? 1
        : now % (3.1 + this.seed * 3) < 0.13
          ? 1
          : act === 'lie' && this.seed > 0.5
            ? 0.55
            : 0;
    this.jaw = max(0, (this.jaw || 0) - dt * 4);
    q[P.jaw] += 0.4 * this.jaw;
    q[P.ear] += 0.5 * max(0, sin(now * 0.9 + this.s) - 0.93) * 14 * (this.kind === 'elephant' ? 0.05 : 1);
    this.beat += dt;
    const id = this.h.id;
    if (id === 'dog') {
      const glad =
          this.mode === 'greet' || this.mode === 'come' || this.mode === 'eat' ? 1 : act === 'stand' && this.d < 9 ? 0.35 : 0,
        happy = max(glad, act === 'sleep' ? 0 : this.wags || 0);
      this.glad = (this.glad || 0) + (happy - (this.glad || 0)) * min(1, dt * 4);
      q[P.side] += this.glad * 0.75 * sin(now * 19);
      q[P.bend] += this.glad * 0.09 * sin(now * 19 + 0.6);
      q[P.ear] += this.glad * 0.5;
      if (act === 'scratch') q[P.look] += 0.05 * sin(now * 40);
      if (act === 'sniff') q[P.nod] += 0.08 * sin(now * 9);
    } else if (B.id === 'buffalo' || B.id === 'cow' || B.id === 'deer' || B.id === 'stag') {
      q[P.side] += 0.55 * sin(now * 2.4 + this.s) * max(0, sin(now * 0.37 + this.s));
      if (act === 'graze')
        ((q[P.look] += 0.25 * sin(now * 0.45 + this.s)),
          (q[P.jaw] += 0.1 * max(0, sin(now * 8))),
          (q[P.nod] += 0.07 * max(0, sin(now * 1.7))));
      else if (act !== 'go') q[P.jaw] += 0.09 * max(0, sin(now * 6 + this.s)); // chews the cud
    } else if (id === 'elephant') {
      q[P.ear] += 0.2 + 0.22 * sin(now * 1.5 + this.s);
      q[P.side] += 0.3 * sin(now * 1.1 + this.s);
      q[P.trunk] += 0.07 * sin(now * 0.8 + this.s);
      this.jet = 0;
      if (act === 'douse') {
        // draws water, waits a moment, and throws it over its back
        const u = throwing(this.s, now),
          a = ss(0, 0.09, u) * (1 - ss(0.4, 0.47, u)),
          b = ss(0.42, 0.5, u) * (1 - ss(0.66, 0.76, u));
        blend(q, q, poseOf(B, 'pick'), a);
        blend(q, q, poseOf(B, 'fling'), b);
        q[P.trunk] += 0.12 * sin(now * 3.1) * a;
        q[P.ear] += 0.35 * b;
        // the last drops fall while the trunk is down again
        this.jet = this.mode === 'calm' && this.v < 0.1 && u > 0.5 && u < 0.76 ? (u - 0.5) * ROUND : 0;
      } else if (act === 'soak') {
        // rolls a little, the trunk above the water
        q[P.bend] += 0.12 * sin(now * 0.7 + this.s);
        q[P.trunk] += 0.25 * sin(now * 0.45 + this.s);
        q[P.ear] += 0.2 * max(0, sin(now * 2.3 + this.s));
      } else if (act === 'eat' || act === 'eats' || act === 'pick') {
        // trunk down to the grass, and up to the mouth
        const u = (now * 0.16 + this.seed) % 1,
          m = u < 0.45 ? 0 : cl((u - 0.45) * 6) * cl((1 - u) * 7);
        blend(q, q, poseOf(B, 'eat'), m);
        blend(q, q, poseOf(B, 'pick'), (1 - m) * 0.8);
        q[P.jaw] += 0.08 * sin(now * 4) * m;
      }
    } else if (id === 'macaque') {
      if (act === 'hold') {
        // a bite, then the hands sink a little and it chews
        const u = (now * 0.24 + this.seed) % 1,
          m = cl(u * 9) * cl((0.42 - u) * 9);
        for (const i of [0, 1]) ((q[foot(i) + 1] += 0.2 * m), (q[foot(i)] -= 0.08 * m));
        q[P.nod] -= 0.15 * m;
        q[P.jaw] += m * 0.16 * max(0, sin(now * 7)) + (1 - m) * 0.1 * max(0, sin(now * 12));
        q[P.look] *= 0.4;
      } else if (act === 'climb')
        // hand over hand, foot after foot across
        for (let i = 0; i < 4; i++) {
          const u = this.beat + (i === 1 || i === 2 ? PI : 0);
          q[foot(i)] += 0.2 * sin(u);
          q[foot(i) + 1] += 0.12 * max(0, cos(u));
        }
      else if (act === 'eat' || act === 'eats') q[P.jaw] += 0.12 * max(0, sin(now * 11));
      else if (this.grab && this.dish) {
        // one arm out to the piece, the body after it, and back
        const o = this.dish,
          g = this.B.height * this.scale,
          a = cl((this.grab - 0.3) * 3.6) * cl((1.04 - this.grab) * 4),
          m = a * a * (3 - 2 * a),
          X = o[0] - this.x,
          Z = o[2] - this.z,
          far = X * cos(this.yaw) - Z * sin(this.yaw),
          i = (this.s >> 3) & 1,
          side = (X * sin(this.yaw) + Z * cos(this.yaw)) * (i ? -1 : 1);
        q[P.x] += m * cl((far - 0.28) / g, 0, 0.45);
        q[P.nod] -= 0.25 * m;
        q[P.pitch] += m * cl((0.5 * (o[1] - this.y)) / g - 0.1, -0.1, 0.3);
        q[foot(i) + 4] += 0.15 * m * cl((o[1] - this.y) / g);
        q[foot(i)] += m * ((far - 0.02) / g - 0.42);
        q[foot(i) + 1] += m * ((o[1] - this.y + 0.03) / g) + 0.25 * m * (1 - m) * 4;
        q[foot(i) + 2] += m * (side / g - 0.15);
      }
    } else if (id === 'cat') ((q[P.side] += 0.3 * sin(now * 0.7 + this.s)), (q[P.wave] = 0.12), (q[P.beat] = now * 1.3));
    else if (id === 'monitor')
      ((q[P.wave] = this.swims ? 0.42 : 0.12 * cl(this.v)), (q[P.beat] = this.beat * (this.swims ? 5 : 4)));
    else if (id === 'hen') {
      this.pecks(q, act, now);
      // the crow: it stretches, throws its head up and holds it there
      const u = now - (this.crowed ?? -9);
      if (this.kind === 'rooster' && u >= 0.15 && u < 1.7) q[P.jaw] += 0.35;
      if (this.kind === 'rooster' && u >= 0 && u < 2.3) blend(q, q, poseOf(B, 'crow'), cl(u * 5) * cl((2.3 - u) * 3));
      // whoever runs for it uses its wings, and so does whoever goes up on a wall
      const run = this.beats || ((this.mode === 'flee' || this.mode === 'dodge') && this.v > 0.8) ? 1 : 0;
      this.air += (run - this.air) * min(1, dt * (run ? 14 : 5));
      if (this.air > 0.02)
        ((q[P.open] = this.air),
          (q[P.flap] = (0.35 + 0.75 * sin(now * 41 + this.s)) * this.air),
          (q[P.neck] -= 0.25 * this.air),
          (q[P.pitch] -= 0.12 * this.air));
    } else if (id === 'snake')
      ((this.crawl = (this.crawl || this.seed * 6) + (this.v * dt) / this.scale / 0.114),
        (q[P.beat] = this.crawl),
        (q[P.wave] = 1),
        (q[P.open] = this.mode === 'alarm' || (this.d < 4 && this.v < 0.1) ? 1 : 0));
    else if (id === 'crab')
      ((this.crawl = (this.crawl || 0) + this.v * dt * 130),
        (q[P.beat] = this.crawl),
        (q[P.wave] = cl(this.v * 4)),
        (q[P.flap] = act === 'threat' ? 0.6 + 0.4 * sin(now * 2.2 + this.s) : 0));
    else if (id === 'frog')
      ((q[P.beat] = now * 9),
        (q[P.wave] = 1),
        (q[P.open] = this.open || 0),
        (q[P.pitch] = 0.35 * (this.open || 0)),
        (q[P.y] = (this.open || 0) * 2.2));
    else if (id === 'gibbon') {
      const go = cl(this.v / 1.5);
      this.crawl = (this.crawl || 0) + (this.v * dt * PI) / 1.5;
      ((q[P.beat] = this.crawl),
        (q[P.wave] = act === 'hang' ? 0.2 : go),
        (q[P.open] = act === 'hang' || go > 0.1 ? 0 : 1),
        (q[P.y] = go * -0.1 * abs(cos(this.crawl))));
    }
    if (B.poses?.alarm && act === 'alarm') q[P.ear] += 0.08 * sin(now * 7);
  }
  pecks(q, act, now) {
    if (act !== 'peck' && act !== 'hunt') return;
    // hens rake the ground, left, right, left, look at what has come up, and only then peck
    if (this.h.id === 'hen' && this.kind !== 'chick' && this.v < 0.05) {
      const f = (now / 7 + this.seed * 5) % 1;
      if (f < 0.3) {
        const k = cl(f * 25) * cl((0.3 - f) * 25),
          n = f / 0.075,
          leg = n % 2 < 1 ? 2 : 3,
          g = n % 1;
        blend(q, poseOf(this.B, 'stand'), poseOf(this.B, 'scratch'), k);
        // forward in the air, back along the ground
        q[foot(leg)] += k * (g < 0.45 ? 0.16 * sin((g / 0.45) * PI * 0.5) : 0.16 - 0.36 * ((g - 0.45) / 0.55));
        q[foot(leg) + 1] += k * 0.16 * max(0, sin(min(1, g / 0.5) * PI));
        q[P.roll] += k * (leg === 2 ? 0.07 : -0.07);
        return;
      }
    }
    // four or five quick pecks, then the head comes up
    const u = (now * 0.33 + this.seed * 3) % 1,
      down = poseOf(this.B, act),
      up = poseOf(this.B, 'stand'),
      k = u > 0.62 ? 0 : cl(u * 14) * (0.75 + 0.25 * sin(now * 13));
    if (act === 'hunt') {
      // a heron stands bent forward for a long time, and then strikes
      const f = (now * 0.13 + this.seed) % 1;
      if (this.B.poses.strike && f > 0.94) blend(q, q, poseOf(this.B, 'strike'), sin(((f - 0.94) / 0.06) * PI));
    } else blend(q, up, down, k);
  }
  // ---- birds ----
  // The first egret of a herd of buffalo likes to sit on a back: up with a few beats, there for a turn or two, down again when the beast runs or
  // bathes. No other place is needed for it: once it lets go it belongs beside the same buffalo
  ride(c) {
    const { h, I } = this,
      mire = h.host.site?.mire, // in a mud hole their backs stay dry, and there is one for every bird
      o = h.host.beasts?.[this.m],
      { dt } = c,
      on =
        o?.here &&
        !o.gone &&
        o.B.back &&
        (mire || !o.swims) &&
        (o.v || 0) < 1.8 &&
        (mire || I.act !== 'soak') &&
        !(I.air >= 0) &&
        dice(h.seed, 44 + this.m * 100, floor(I.turn / 2)) < (mire ? 0.72 : 0.6);
    if (!on) {
      if (this.aboard || this.hops) ((this.aboard = this.hops = false), (this.lit = true), (this.act = 'fly'));
      return false;
    }
    const s = o.scale,
      x = o.x + cos(o.yaw) * o.B.back[0] * s,
      z = o.z - sin(o.yaw) * o.B.back[0] * s,
      y = o.y + (o.B.back[1] + o.q[P.y] * o.B.height) * s,
      dx = x - this.x,
      dz = z - this.z,
      d = hypot(dx, y - this.y, dz);
    if (d > 9 && !this.aboard) return false; // it comes on foot or with the others first
    this.aboard ||= this.fresh || d < 0.06;
    this.hops = !this.aboard;
    this.walks = false;
    if (this.aboard) {
      ((this.x = x), (this.y = y), (this.z = z));
      this.act = 'stand';
      const to = o.yaw + (this.seed < 0.5 ? 0.35 : -0.35) + 0.25 * sin(c.T * 0.11 + this.s);
      this.yaw = turnTo(this.yaw + cl(turnTo(to - this.yaw), -2 * dt, 2 * dt));
      this.bank = this.rise = 0;
      this.body?.feet?.put(x / this.scale, y / this.scale, z / this.scale, this.yaw, () => y / this.scale);
    } else {
      // first up, then over
      const v = min(3.2, 0.7 + 2.4 * d) * dt,
        flat = hypot(dx, dz),
        want = y + 0.35 * min(1, flat),
        k = min(1, v / max(flat, 1e-3)) * (this.y > y - 0.3 || flat > 2 ? 1 : 0.25);
      ((this.x += dx * k), (this.z += dz * k));
      this.y += cl(want - this.y, -2.4 * dt, 2.4 * dt);
      if (flat > 0.2) this.yaw = turnTo(this.yaw + cl(turnTo(atan2(-dz, dx) - this.yaw), -6 * dt, 6 * dt));
      this.act = 'fly';
      this.rise = 0.35;
    }
    this.v = this.w = 0;
    this.airs(c, !this.aboard);
    return true;
  }
  bird(c, tx, tz, far) {
    const { h, I, t } = this,
      { K } = h,
      { w, dt, me } = c,
      now = c.T;
    this.tame = max(0, this.tame - dt);
    // the whole flock goes up at once when somebody comes too close, and comes down further off
    const S = (h.scare ??= { t: -99, x: 0, z: 0, ox: 0, oz: 0, calm: 0 });
    if (this.m === 0 && now - S.t > 5) {
      const [cx, cz] = [tx + S.x, tz + S.z],
        dx = cx - me.x,
        dz = cz - me.z,
        d = hypot(dx, dz),
        shy = (me.v > 2.4 ? t.shy[1] : me.still > 3 ? t.shy[0] * 0.5 : t.shy[0]) * (this.tame ? 0.3 : 1) + K.r,
        near = I.air < 0 ? this.comes(c.fast ?? c.cars, cx, cz) : null;
      if ((d < shy && abs(me.y - this.y) < 8 && I.air < 0) || near) {
        const a0 = near ? near.away : atan2(dz, dx) + (dice(h.seed, 90, floor(now)) - 0.5) * 1.6,
          far_ = 12 + shy,
          y = w.ground(cx, cz, this.y) + 0.6;
        ((S.ox = S.x), (S.oz = S.z), (S.t = now), (S.quick = !!near));
        // off to where neither a house nor water is in the way
        for (const o of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, PI]) {
          const u = cos(a0 + o) * (far_ + K.r),
            v = sin(a0 + o) * (far_ + K.r);
          if (w.way(cx, y, cz, cx + u, cz + v) < 0.97 || !w.dry(cx + u, cz + v, K)) continue;
          ((S.x += (u * far_) / (far_ + K.r)), (S.z += (v * far_) / (far_ + K.r)));
          // in wide bends only where there is room for them
          S.wide = [0.4, -0.4].every((q) => w.way(cx, y, cz, cx + cos(a0 + o + q) * far_, cz + sin(a0 + o + q) * far_) > 0.97)
            ? 1
            : 0;
          break;
        }
        if (hypot(S.x, S.z) > 90) S.x = S.z = 0;
        c.say('bird.flap', this, 1.3);
      } else if ((S.x || S.z) && d > 55 && hypot(tx - me.x, tz - me.z) > 40)
        ((S.ox = S.x), (S.oz = S.z), (S.x = S.z = 0), (S.t = now));
    }
    if (h.host && (this.m === 0 || h.host.site?.mire) && !S.x && !S.z && this.ride(c)) return;
    const u = cl((now - S.t - this.seed * (S.quick ? 0.25 : 0.7)) / (3.2 + this.seed * 1.2)),
      e = u * u * (3 - 2 * u),
      sx = S.ox + (S.x - S.ox) * e,
      sz = S.oz + (S.z - S.oz) * e,
      x0 = tx + sx,
      z0 = tz + sz;
    let x = x0,
      z = z0,
      y = w.ground(x, z, this.y) + (I.h || 0);
    const wet = w.water(x, z);
    if (wet !== null) y = max(y, wet - (K.wade ? 0.16 * this.scale : 0));
    // whom a wheel would reach goes straight up first, and hangs in the air until it has gone by
    const under = this.low(c.fast ?? c.cars, y);
    this.leap = under ? min(6.5, max(this.leap || 0, this.y - y) + 9 * dt) : max(0, (this.leap || 0) - 2.2 * dt);
    y += this.leap;
    // it flies until it has really come down
    const fly = I.air >= 0 || u < 1 || this.leap > 0 || (this.act === 'fly' && hypot(x - this.x, y - this.y, z - this.z) > 0.12);
    if (u < 1)
      ((y += sin(PI * u) * (4 + 4 * this.seed)),
        (x += sin(TAU * u) * 3 * (this.seed - 0.5) * (S.wide ?? 1)),
        (z += sin(TAU * u) * 3 * (this.seed - 0.3) * (S.wide ?? 1)));
    if (fly) {
      const vx = (x - this.x) / max(dt, 1e-3),
        vz = (z - this.z) / max(dt, 1e-3),
        vy = (y - this.y) / max(dt, 1e-3),
        s = hypot(vx, vz);
      if (s > 0.6) {
        const e = turnTo(atan2(-vz, vx) - this.yaw);
        this.yaw = turnTo(this.yaw + cl(e, -6 * dt, 6 * dt));
        this.bank = (this.bank || 0) + (cl(-e * 1.6, -0.8, 0.8) - (this.bank || 0)) * min(1, dt * 5);
        this.rise = (this.rise || 0) + (cl(atan2(vy, max(s, 2)), -0.5, 0.8) - (this.rise || 0)) * min(1, dt * 5);
      }
      const jump = hypot(x - this.x, y - this.y, z - this.z),
        fast = this.lit && u >= 1 ? (I.air < 0 ? 3.5 : 10) : 14, // down from a back it only hops, or flies after the others
        k = jump > 0.05 + fast * dt ? (0.05 + fast * dt) / jump : 1;
      ((this.x += (x - this.x) * k), (this.z += (z - this.z) * k));
      // up as fast as it can, however far it still has to go
      this.y += this.leap > 0 && y > this.y ? min(y - this.y, 10 * dt) : (y - this.y) * k;
      this.v = 0;
      this.act = 'fly';
      this.walks = false;
    } else {
      // little steps on the ground
      const dx = x - this.x,
        dz = z - this.z,
        d = hypot(dx, dz),
        v = d > 0.08 ? min(d * 2, K.v * 1.6) : 0;
      if (!this.walks)
        ((this.walks = true),
          this.body?.feet?.put(this.x / this.scale, this.y / this.scale, this.z / this.scale, this.yaw, (a, b) =>
            this.floor(a, b, w),
          ));
      const to = v ? atan2(-dz, dx) : I.yaw,
        e = turnTo(to - this.yaw);
      this.w = cl(e * 5, -t.turn * 0.6, t.turn * 0.6);
      this.yaw = turnTo(this.yaw + this.w * dt);
      this.v = v * cl(1.2 - abs(e));
      ((this.x += cos(this.yaw) * this.v * dt), (this.z -= sin(this.yaw) * this.v * dt));
      this.y += cl(y - this.y, -5 * dt, 3 * dt);
      this.act = I.act === 'go' ? (K.wade ? 'hunt' : 'peck') : I.act;
      this.lit = false;
      this.bank = this.rise = 0;
    }
    this.airs(c, fly);
  }
  // a vehicle that will be among the flock at x, z in a moment: which way is off its path
  comes(cars, x, z) {
    const { r } = this.h.K;
    for (const q of cars) {
      const v = abs(q.v || 0);
      if (q.runner || q.beast || v < 1.2) continue;
      const a = q.course ?? (q.v < 0 ? q.yaw + PI : q.yaw),
        rx = x - q.x,
        rz = z - q.z,
        on = rx * cos(a) - rz * sin(a),
        b = rx * sin(a) + rz * cos(a);
      if (on < -q.hl - r || on > q.hl + r + 2 + v * 1.7 || abs(b) > q.hw + r + 0.7 || abs(q.y0 - this.y) > 4) continue;
      // to its side and a little forward
      return { away: atan2(cos(a) * (b < 0 ? -1 : 1) - sin(a) * 0.4, sin(a) * (b < 0 ? -1 : 1) + cos(a) * 0.4) };
    }
    return null;
  }
  // is this bird itself, on the ground or low over it, in the way of a wheel?
  low(cars, y) {
    for (const q of cars) {
      const v = abs(q.v || 0);
      if (q.runner || q.beast || v < 0.3) continue;
      const rx = this.x - q.x,
        rz = this.z - q.z;
      if (abs(rx) + abs(rz) > 1.5 * (q.hl + q.hw + 1 + v * 1.2) || y > q.y1 + 1 || q.y0 - y > 3) continue;
      const a = q.course ?? (q.v < 0 ? q.yaw + PI : q.yaw),
        on = rx * cos(a) - rz * sin(a),
        b = rx * sin(a) + rz * cos(a),
        // in a bend it may come over
        side = q.hw + 0.7 + max(0, on) * max(0, on) * 0.5 * abs((q.turn || 0) / max(v, 1));
      if (on > -q.hl - 0.6 && on < q.hl + 0.6 + v * (q.y1 - q.y0 > 2.5 ? 1 : 0.7) && abs(b) < side) return true;
    }
    return false;
  }
  // wings, and the posture of a bird
  airs(c, fly) {
    const { dt, me } = c,
      now = c.T;
    this.d = hypot(me.x - this.x, me.z - this.z);
    this.air += ((fly ? 1 : 0) - this.air) * min(1, dt * 9);
    // the beat of the wings: quick on the way up, long and slow for large birds, now and then a glide
    const hz = this.kind === 'egret' ? 2.6 : this.kind === 'sparrow' ? 14 : this.kind === 'pigeon' ? 7.5 : 8;
    this.beat = (this.beat + dt * hz * TAU) % (TAU * 64);
    const glide = this.kind === 'egret' ? 0 : sin(now * 1.7 + this.s) > 0.55 && (this.rise || 0) < 0.1 ? 1 : 0;
    this.glide = (this.glide || 0) + (glide - (this.glide || 0)) * min(1, dt * 7);
    this.flap = sin(this.beat) * (1 - this.glide) * (this.kind === 'egret' ? 0.55 : 0.85) + 0.12 + 0.12 * this.glide;
    const { p, q, B } = this,
      goal = poseOf(B, fly ? 'fly' : B.poses?.[this.act] || ALIKE[this.act] ? this.act : 'stand');
    if (this.fresh) (p.set(goal), (this.fresh = false));
    else blend(p, p, goal, 1 - exp(-dt * (fly ? 9 : 5)));
    q.set(p);
    if (fly) {
      q[P.open] = max(this.air, 0.36);
      q[P.flap] += this.flap;
      q[P.flex] += max(0, cos(this.beat)) * 0.75 * (1 - this.glide);
      q[P.pitch] += this.rise || 0;
      q[P.roll] += this.bank || 0;
    } else {
      q[P.open] = this.air > 0.2 ? this.air : 0;
      if (this.v < 0.05) this.pecks(q, this.act, now);
      if (this.d < 9 && this.act === 'stand')
        q[P.look] += cl(turnTo(atan2(-(me.z - this.z), me.x - this.x) - this.yaw), -1.1, 1.1);
      // heads that go to and fro with each step
      if (this.v > 0.05) q[P.x] += 0;
    }
    this.blink = now % (2.3 + this.seed * 3) < 0.1 ? 1 : 0;
  }
  // ---- what a player may do with it ----
  can() {
    const { t } = this;
    return t.can.filter((k) =>
      k === 'photo' ? this.d < 25 : k === 'pet' ? this.d < 2.2 + this.B.size * 0.5 && this.mode !== 'flee' : this.d < 12,
    );
  }
  take(what, now) {
    if (what === 'feed') {
      this.mode = 'eat';
      this.fed = now + 7;
      this.till = now + 14;
      this.tame = 120;
    } else if (what === 'pet') {
      this.mode = 'greet';
      this.till = now + 6;
      this.tame = max(this.tame, 60);
    }
  }
}
export { wash };
export const feetOf = (rig) => (rig.legs.some((l) => l.b?.length) ? new Feet(rig) : null);

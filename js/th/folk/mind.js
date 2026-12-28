// The people near the player are awake: they step aside, look, jump out of the way, answer a wai, stop to listen. Everybody else is walked
// about by the graphics card. Whoever is awake still belongs to their round (where the world's clock wants them); they may fall behind it
// (`lag`, made up for by walking a little faster) and stand beside it (`off`, which wears off), so that they can go back to it unseen.
// No drawing here and no browser: tools/test/folkmind.mjs runs it in Node.
//
//   const M = new Minds(world);  M.step(dt, now)
//   world: nearby(eye, R, f(a, i, place, distance)), round(a, i, later) -> [x, y, z], rows(key) -> a, wake(a, i, up),
//          who(a, i) -> see cast.js, me -> { x, y, z, vx, vz, yaw, on: 'foot' | 'ride' | '', size: [half width, half length] },
//          push(x, z, r, y, h, out), height(x, z, y), heard(person, topic)   somebody has a reason to say something
//          clock() -> the seconds the rounds go by, if it is not `now`
//          skirted(a, i, x, z) -> [x, z, r] a spot near there that the crowd walks round, or null
//          wall(x, y, z) -> [x, z, yaw] a dry place by a wall and the way to look from there, or null
import { clock, dice } from '../../play/online/clock.js';
import { ACT } from '../../traffic/wardrobe-acts.js';
import { LAST, FIXED } from './acts.js';
import { GENTLE, alert, notices, recovers, spared } from './crash.js';
import { begin, move } from './fallen.js';
import { LOW, SEATS, STOOL } from './seats.js';

const { sin, cos, atan2, hypot, abs, min, max, floor, PI } = Math,
  TAU = 2 * PI,
  clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  turnTo = (a) => a - TAU * Math.round(a / TAU),
  ease = (rate, dt) => 1 - Math.exp(-rate * dt);
export const REACH = 17, // metres round the player in which people wake up
  LEAVE = 24; // ... and beyond which they go back to their round
const HURRY = 1.15, // how much faster than usual somebody walks who has fallen behind
  STEP = 0.12, // the floor one stands on is no wall, nor is a kerb
  BODY = 0.3; // half the width of somebody with their arms, metres
const NAME = Object.fromEntries(Object.entries(ACT).map(([k, v]) => [v, k]));
// what the arms are busy with in the crowd's own words -> acts.js
const BASE = { phone: 'phone', call: 'call', carry: 'bag', brolly: 'brolly', eat: 'eat', bowl: 'bowl', chat: 'talk' };
const FAR = 160; // whoever was knocked over or lost their seat stays awake as long as that can be seen, metres
let serial = 0;

export class Person {
  constructor(id, a, i, who, p) {
    Object.assign(this, { id, a, i, who, x: p[0], y: p[1], z: p[2] });
    this.key = a.key;
    this.n = serial++;
    this.dice = floor(a[i + 8] * 1e9); // whole number for dice()
    this.seed = a[i + 8];
    this.mode = a[i + 10];
    this.look = a.slice(i + 12, i + 24); // the twelve numbers of the wardrobe
    this.pace = this.mode < 1.5 ? a[i + 7] : 1.2;
    this.yaw = this.mode < 1.5 ? 0 : PI / 2 - a[i + 7]; // rows count from east against the clock, this from north with it
    this.home = this.yaw;
    this.lag = 0;
    this.tempo = 1;
    this.off = [0, 0]; // beside the round, metres
    this.offV = [0, 0];
    this.go = this.mode < 1.5 ? 1 : 0; // share of a walk
    this.speed = 0;
    this.steps = 0; // double steps so far
    this.base = BASE[NAME[floor(this.look[2] / 64) % 16]] ?? null;
    if (this.mode > 2.5 && this.mode < 3.5) this.base = this.base === 'eat' ? 'eat' : 'sit';
    // a place asked for something special: its row lies a stool's height below the seat, so that the far figure sits right; the floor is higher
    const pose = a.poses?.[i / 24];
    this.rise = 0;
    if (SEATS[pose])
      ((this.base = pose), (this.high = SEATS[pose]), (this.rise = this.high < LOW ? 0 : STOOL - this.high), (this.same = true));
    this.kneels = this.mode > 1.5 && this.mode < 2.5 && a[i + 11] === 8; // in a hall of a temple (temple.js)
    if (this.kneels) this.base = 'pray';
    this.act = null; // a gesture on top of it, and since when
    this.t = 0;
    this.eyes = null; // whom or what they look at: [x, y, z]
    this.eyesFor = 0;
    this.mood = 'plain';
    this.held = 0; // seconds they still stand still
    this.ring = null; // a place in the circle round a musician
    this.calm = 0; // seconds until the next thing can startle them
    this.with = false; // in conversation with the player
    this.d = 99;
    this.fresh = true;
  }
  do(act) {
    if (this.act === act) return;
    this.act = act;
    this.t = 0;
  }
  see(x, y, z, secs) {
    this.eyes = [x, y, z];
    this.eyesFor = secs;
  }
}
const calm = (p) => !p.fall && !p.upset && p.lag < 0.05 && hypot(p.off[0], p.off[1]) < 0.05 && !p.with && !p.act && !p.ring;
export class Minds {
  constructor(world, most = 30) {
    this.world = world;
    this.most = most;
    this.all = new Map(); // id -> Person
    this.guests = new Map(); // people put here by others (folk.put, scenes): they have no round
    this.wx = 'clear';
    this.sign = null; // what the player is doing: 'wai' | 'wave' | 'horn' | 'music' | 'dance'
    this.signT = 0;
  }
  *[Symbol.iterator]() {
    yield* this.all.values();
    yield* this.guests.values();
  }
  get(id) {
    return this.all.get(id) ?? this.guests.get(id) ?? null;
  }
  /** what the player does that others answer to */
  gesture(what, on = true) {
    if (!on) {
      if (this.sign === what) this.sign = null;
      return;
    }
    this.sign = what;
    this.signT = 0;
    for (const p of this) p.answered = false;
  }
  shift(dx, dz) {
    for (const p of this) {
      p.x += dx;
      p.z += dz;
      if (p.eyes) ((p.eyes[0] += dx), (p.eyes[2] += dz));
      if (p.ring) ((p.ring[0] += dx), (p.ring[1] += dz));
      if (p.roof) ((p.roof[0] += dx), (p.roof[1] += dz));
    }
  }
  step(dt, now = clock.time()) {
    const w = this.world,
      me = w.me;
    this.signT += dt;
    if (this.sign && this.signT > 12 && this.sign !== 'music' && this.sign !== 'dance') this.sign = null;
    // who has come near: the nearest first
    const found = [];
    // whoever drives meets people sooner than they are near: the circle runs ahead of the vehicle
    const v = me.on === 'ride' ? hypot(me.vx, me.vz) : 0,
      far = min(12, v * 0.7) / (v || 1),
      mid = { x: me.x + me.vx * far, y: me.y, z: me.z + me.vz * far };
    w.nearby(mid, REACH, (a, i, p, d) => found.push([d, a, i, p[0], p[1], p[2]]));
    // whoever is behind the camera can wait a little
    let last = (d, x, z) => d + (d > 2.5 && w.seen && !w.seen(x, z) ? 6 : 0),
      most = this.most;
    // At the wheel it is the lane that counts: who will stand before the bumper, or walk into its side. Those are awake however many there are,
    // else the crowd of a market walks through the car. Whoever it has passed goes back first
    if (me.on === 'ride') {
      const fx = sin(me.yaw),
        fz = -cos(me.yaw),
        side = me.size[0] + 0.6,
        long = me.size[1] + 0.8;
      last = (d, x, z) => {
        const u = (x - me.x) * fx + (z - me.z) * fz,
          beside = max(0, abs((z - me.z) * fx - (x - me.x) * fz) - side);
        return u < -long ? 4 - long - u + beside : beside + 0.3 * max(0, u - long);
      };
      most += 8;
    }
    const must = (d) => me.on === 'ride' && d < 0.3 * v * 1.2 + 0.4 && this.all.size < most + 14;
    for (const q of found) q[0] = last(q[0], q[3], q[5]);
    found.sort((x, y) => x[0] - y[0]);
    let crowded = null; // those awake who can go back to sleep, the last first
    for (const [d, a, i, x, y, z] of found) {
      if (this.all.size >= most && !must(d)) {
        // in a dense crowd somebody far off makes room for whoever is much nearer: fades back into the crowd first
        crowded ??= [...this.all.values()].filter((p) => !p.leaving && calm(p)).map((p) => [last(p.d, p.x, p.z), p]).sort((p, q) => q[0] - p[0]); // prettier-ignore
        const far = crowded.shift();
        if (!far || far[0] < d + 2.5) break;
        far[1].leaving = true;
        continue;
      }
      const p = new Person(a.key + '#' + i / 24, a, i, w.who(a, i), [x, y, z]);
      p.steps = w.steps?.(a, i) ?? p.seed;
      p.d = hypot(x - me.x, z - me.z);
      w.wake(a, i, true);
      this.all.set(p.id, p);
    }
    for (const p of this.all.values()) {
      const a = w.rows(p.key);
      if (!a || p.i >= a.length) {
        this.all.delete(p.id); // their street has gone
        continue;
      }
      p.a = a;
      if (w.away?.(a, p.i) && !p.with && !p.ridden) {
        this.sleep(p); // a story takes its picture here
        continue;
      }
      this.one(p, dt, now, me);
      const settled = calm(p),
        off = min(p.d, hypot(p.x - mid.x, p.z - mid.z));
      // something has come up after all
      if (p.leaving && (p.with || p.ring || p.act)) p.leaving = false;
      if (p.leaving && !p.shown && settled) this.sleep(p);
      else if (off > (p.fell || p.upset ? FAR : LEAVE * 1.9) || (off > LEAVE && settled)) this.sleep(p);
    }
    for (const p of this.guests.values()) this.one(p, dt, now, me);
  }
  sleep(p) {
    this.world.wake(p.a, p.i, false);
    this.all.delete(p.id);
  }
  one(p, dt, now, me) {
    // rounds go by a clock that runs on while a slow machine's steps are cut short: whoever stands still falls behind by its time, not by dt
    const tick = this.world.clock?.() ?? now,
      gone = dt > 0 ? max(0, tick - (p.tick ?? tick - dt)) : 0;
    p.tick = tick;
    const w = this.world,
      rx = p.x - me.x,
      rz = p.z - me.z;
    p.d = hypot(rx, rz);
    p.t += dt;
    p.calm = max(0, p.calm - dt);
    p.held = max(0, p.held - dt);
    if (p.act && p.t > (LAST[p.act] ?? (p.told && p.act !== p.base ? 6 : 1e9))) p.act = null; // in a story nobody goes on sweeping for ever
    if (p.ridden) {
      // on the back of a pick-up (aboard.js), which takes them along
      if (this.sign === 'wave' && !p.answered && p.d < 18 && !p.act)
        ((p.answered = true), p.do('wave'), p.see(me.x, me.y + 1.5, me.z, 3));
      if (p.eyesFor > 0 && (p.eyesFor -= dt) <= 0) p.eyes = null;
      p.fresh = false;
      return;
    }
    if (p.fall && this.falls(p, dt, gone)) return;
    if (p.fell && calm(p)) p.fell = false;
    this.answer(p, dt, me);
    // the sunset, a view: up goes the phone, again and again
    if (p.a && !p.act && !p.with && !p.ring && w.snaps?.(p.a, p.i) && (p.snap = (p.snap ?? 9 * dice(p.dice, 61)) - dt) < 0) {
      p.do('photo');
      p.snap = 9 + 12 * dice(p.dice, 62, floor(now));
    }

    // ---- how fast, and how far behind ----
    this.shelter(p, dt);
    const rounds = p.a && p.mode < 1.5,
      stop = p.with || p.held > 0 || p.ring || p.roof || (p.act && FIXED.has(p.act)),
      want = stop ? 0 : p.lag > 0.02 ? HURRY : 1;
    p.tempo += (want - p.tempo) * ease(4, gone);
    if (p.with && p.tempo < 0.05) p.tempo = 0; // not even a hair's breadth a second, however long the talk
    if (rounds) p.lag = max(0, p.lag + gone * (1 - p.tempo));
    const from = [p.x, p.z];
    let bx,
      by,
      bz,
      watch = null; // the way to look when something comes along a lane they stand in
    if (p.a) {
      const at = w.round(p.a, p.i, -p.lag);
      [bx, by, bz] = at;
      by += p.rise;
      if (!rounds && at.look) watch = atan2(at.look[0], -at.look[1]);
    } else [bx, by, bz] = p.place;

    // ---- to the side ----
    const goal = this.aside(p, me, dt);
    let gx = goal[0],
      gz = goal[1];
    if (p.ring) ((gx = p.ring[0] - bx), (gz = p.ring[1] - bz));
    else if (p.roof && !goal[2]) {
      ((gx = p.roof[0] - bx), (gz = p.roof[1] - bz));
      p.dry = hypot(p.x - p.roof[0], p.z - p.roof[1]) < 0.5;
      if (p.dry) watch = p.roof[2];
    }
    // round those who are not to be disturbed
    const wide = rounds && !p.with && !p.ring && !p.roof && !goal[2] ? around(p, bx, bz, w.skirted?.(p.a, p.i, bx, bz)) : null;
    if (wide) ((gx += wide[0]), (gz += wide[1]));
    const quick = goal[2] || (p.ring || wide ? 1.3 : p.roof ? 2.6 : 0.9); // metres a second
    let dx = gx - p.off[0],
      dz = gz - p.off[1];
    const l = hypot(dx, dz) || 1e-9,
      v = min(quick, l * 3.2);
    const k = ease(goal[2] ? 14 : 6, dt);
    p.offV[0] += ((dx / l) * v - p.offV[0]) * k;
    p.offV[1] += ((dz / l) * v - p.offV[1]) * k;
    p.off[0] += p.offV[0] * dt;
    p.off[1] += p.offV[1] * dt;
    if (!p.ring && !p.roof && !p.seat && !p.with && !p.told && hypot(p.off[0], p.off[1]) > 0.15) this.room(p, by, dt);
    // not through walls, and whatever happens, not under a vehicle
    const out = w.push(bx + p.off[0], bz + p.off[1], BODY, by + STEP, 1.6 - STEP, PUSH);
    p.off[0] += out[0];
    p.off[1] += out[1];
    // whoever can be hit is hit first (crash.js), and only pushed out if that has not happened
    if (me.on === 'ride') clear(p, bx, bz, me, spared(p) || hypot(me.vx, me.vz) < GENTLE ? BODY : -0.1);
    const last = p.y;
    p.x = bx + p.off[0];
    p.z = bz + p.off[1];
    // (on a seat they stay as high as it is: a bar stool is higher than a chair, the feet then hang over the floor)
    p.y =
      p.fresh || !w.height || (p.told && hypot(p.off[0], p.off[1]) < 0.9) || (p.mode > 2.5 && p.mode < 3.5)
        ? by
        : w.height(p.x, p.z, by, last);

    // ---- which way they face, and their steps ----
    if (dt > 0) {
      const mx = (p.x - from[0]) / dt,
        mz = (p.z - from[1]) / dt,
        s = p.fresh ? 0 : hypot(mx, mz);
      p.speed += (min(s, 5) - p.speed) * ease(9, dt);
      const moving = p.speed > 0.22;
      p.go += ((moving ? 1 : 0) - p.go) * ease(7, dt);
      let to = watch ?? p.home;
      if (rounds && !p.roof) {
        const [ax, , az] = w.round(p.a, p.i, 0.25 - p.lag);
        to = hypot(ax - bx, az - bz) > 0.02 ? atan2(ax - bx, -(az - bz)) : p.yaw;
      }
      if ((p.with || p.facing) && p.go < 0.6) to = atan2(me.x - p.x, -(me.z - p.z));
      else if (p.speed > 0.5 && (p.ring || p.roof || !rounds) && s > 0.3) to = atan2(mx, -mz);
      // somebody of a story who stands there turns to whom they look at, as far as the neck does not reach easily, and stays so: with every line
      // to and fro would be a weathercock
      const quiet = p.told && !p.seat && !p.base && p.go < 0.1;
      if (quiet && p.eyes) {
        const at = atan2(p.eyes[0] - p.x, -(p.eyes[2] - p.z)),
          off = turnTo(at - (p.stand ?? p.home));
        if (abs(off) > 0.8) p.stand = at - Math.sign(off) * 0.35;
      } else if (!quiet || p.fresh) p.stand = null;
      if (quiet && !p.facing && !p.with) to = p.stand ?? to;
      if (p.fresh) p.yaw = to;
      p.yaw = turnTo(p.yaw + clamp(turnTo(to - p.yaw) * ease(6, dt), (quiet ? -2.2 : -5) * dt, (quiet ? 2.2 : 5) * dt));
      p.steps += (p.speed * dt) / max(0.5, p.stride || 1.35);
      p.fresh = false;
    }
    if (p.eyesFor > 0 && (p.eyesFor -= dt) <= 0) p.eyes = null;
    this.idle(p, now);
    if (p.chair) this.sits(p);
  }
  /** knocked over by something that comes with push = [vx, vz], metres a second; kind: see KINDS of js/play/hero/tumble.js, or left to chance */
  knock(p, push, how) {
    if (p.fall?.f.keys && p.fall.phase !== 'brush') return null; // one who lies there is not hit again
    // whoever sat gets up as somebody who stands: the seat is not theirs any more until they are back on it
    p.sat = p.seat ?? p.sat;
    if (p.seat) p.seat = 0;
    p.leaving = false;
    p.fell = true;
    p.jumped = false;
    this.stands(p);
    return begin(p, push, how);
  }
  // somebody of the crowd whose stool is gone: from now on they stand
  stands(p) {
    if (!p.a || p.mode < 2.5 || p.mode > 3.5) return;
    Object.assign(p, { mode: 2, seat: 0, sat: 0, high: undefined, base: null, rise: 0, upset: true });
  }
  /** whoever jumps up from a stool that stays where it is: stands, and sits down again once the fright is over and they are back */
  rises(p) {
    if (!p.a || p.mode < 2.5 || p.mode > 3.5) return;
    const { mode, seat, high, base, rise, upset } = p;
    this.stands(p);
    p.chair = { x: p.x - p.off[0], z: p.z - p.off[1], was: { mode, seat, high, base, rise, upset } };
  }
  sits(p) {
    if (p.jumped || p.back || p.act || p.held > 0 || p.with || p.ring || hypot(p.off[0], p.off[1]) > 0.12) return;
    Object.assign(p, p.chair.was);
    p.chair = null;
  }
  /** a table or a stool has been thrown over at x, z: whoever sat there jumps up and steps back */
  unseat(x, z, r) {
    for (const p of this) {
      if (p.chair && hypot(p.chair.x - x, p.chair.z - z) <= r) p.chair = null; // nothing left to sit on
      const d = hypot(p.x - x, p.z - z);
      if (d > r || p.fall || p.ridden || p.inside || !p.a || p.mode < 2.5 || p.mode > 3.5) continue;
      this.stands(p);
      p.back = { x: (p.x - x) / (d || 1), z: (p.z - z) / (d || 1), t: 0.8 };
      p.held = max(p.held, 6);
      p.do('startle');
      p.see(x, p.y + 0.5, z, 4);
      this.world.dodges?.(p);
    }
  }
  // false: it is over, and this moment goes on as any other
  falls(p, dt, gone) {
    const rounds = p.a && p.mode < 1.5;
    if (rounds) p.lag += gone;
    p.tempo = 0;
    const at = p.a ? this.world.round(p.a, p.i, -p.lag) : p.place;
    // nobody comes to lie on somebody else: the later one makes room
    if (p.fall.f.keys && p.fall.phase !== 'air')
      for (const q of this) {
        const x = p.x - q.x,
          z = p.z - q.z,
          l = hypot(x, z);
        if (q === p || l > 1.15 || (q.fall && q.n > p.n)) continue;
        p.x += ((x || 0.1) / (l || 0.1)) * dt * 1.5;
        p.z += (z / (l || 0.1)) * dt * 1.5;
      }
    const was = p.fall.phase,
      { me } = this.world,
      on = move(p, dt, at[0], at[1], at[2], this.world);
    // never under the wheels: over the bonnet they are above it
    if (on && me.on === 'ride' && !(p.fall.f.kind === 'bonnet' && p.fall.phase === 'air')) {
      const taken = p.fall.carry && p.fall.t < p.fall.carry.secs; // on its way out of the lane
      clear(p, at[0], at[2], me, taken ? 0 : BODY, !taken);
      ((p.x = at[0] + p.off[0]), (p.z = at[2] + p.off[1]));
    }
    if (on && p.fall.phase !== was && p.fall.phase === 'brush') recovers(this, p);
    if (p.fresh) p.fresh = false;
    if (p.eyesFor > 0 && (p.eyesFor -= dt) <= 0) p.eyes = null;
    if (!on && p.sat) ((p.seat = p.sat), (p.sat = 0));
    if (!on && p.d < 30) p.do(p.mood === 'laugh' ? 'laugh' : 'fist');
    return on;
  }
  // caught by the rain without an umbrella: more than half of them run to the nearest wall with a roof's edge over it and wait there
  shelter(p, dt) {
    const wet = this.wx === 'rain' || this.wx === 'storm';
    if (p.roof) {
      if (!wet && (p.wait -= dt) < 0) ((p.roof = null), (p.dry = false));
    } else if (!wet) p.tried = false;
    else if (!p.tried && !p.ridden && p.a && p.mode < 1.5 && !p.brolly && !p.with) {
      p.tried = true;
      if (dice(p.dice, 61) < 0.6) p.roof = this.world.wall?.(p.x, p.y, p.z) ?? null; // [x, z, the way to look]
      p.wait = 2 + 9 * dice(p.dice, 62);
    }
  }
  // ---- what they do when nothing happens: the same for every player who looks ----
  idle(p, now) {
    // (whoever a story has asked here keeps their hands out of their face)
    if (p.act || p.with || p.d > 14 || String(p.id).startsWith('story')) return;
    const beat = floor(now / 9 + p.seed * 7);
    if (beat === p.beat) return;
    const first = p.beat === undefined;
    p.beat = beat;
    if (first) return;
    const q = dice(p.dice, beat);
    if (this.wx === 'hot' && q < 0.12 && !p.base) p.do('sweat');
    else if (p.base === 'talk' && q > 0.82) p.do('laugh');
  }
  // ---- what the player does ----
  answer(p, dt, me) {
    const w = this.world,
      rx = me.x - p.x,
      rz = me.z - p.z,
      ahead = abs(turnTo(atan2(rx, -rz) - p.yaw)),
      eye = [me.x, me.y + (me.on === 'ride' ? 1.2 : 1.58), me.z],
      busy = p.act && p.act !== 'phone';
    p.facing = p.ring || (p.held > 0 && p.faces);
    if (p.with) return void p.see(...eye, 0.5);
    const s = this.sign;
    if (s && !p.answered && !busy && p.who.role !== 'none') {
      const late = 0.25 + 0.9 * dice(p.dice, 11);
      if (s === 'wai' && p.d < 6.5 && ahead < 1.9 && this.signT > late) {
        p.answered = true;
        p.held = 2.6;
        p.faces = true;
        p.see(...eye, 3);
        // a monk does not wai to others; he smiles and says a blessing
        if (p.who.role !== 'monk') p.do('wai');
        w.heard(p, 'wai');
      } else if (s === 'wave' && p.d < 14 && ahead < 1.6 && this.signT > late) {
        p.answered = true;
        p.see(...eye, 3);
        if (p.who.role !== 'monk' && dice(p.dice, 12) < 0.75) p.do('wave');
        if (p.d < 7) w.heard(p, 'wave');
      } else if (s === 'horn' && p.d < 16) {
        p.answered = true;
        p.see(...eye, 1.6);
        if (p.d < 4.5 && ahead > 0.6) (p.do('startle'), w.heard(p, 'horn'));
      } else if ((s === 'music' || s === 'dance') && this.signT > 1.5 + 14 * dice(p.dice, 13)) {
        // every other one who comes by stops for a while
        p.answered = true;
        if (p.mode < 2.5 && !p.kneels && dice(p.dice, 14) < 0.55 && p.who.role !== 'monk') {
          const a = atan2(p.x - me.x, p.z - me.z) + (dice(p.dice, 15) - 0.5) * 0.7,
            r = 2.4 + 1.9 * dice(p.dice, 16);
          p.ring = [me.x + sin(a) * r, me.z + cos(a) * r];
          p.stay = 25 + 60 * dice(p.dice, 17);
          w.heard(p, 'gather');
        } else p.see(...eye, 2.5);
      }
    }
    if (p.ring) {
      p.stay -= dt;
      p.see(...eye, 0.5);
      if (p.go < 0.3 && !p.act) p.do(dice(p.dice, 18) < 0.4 ? 'clap' : 'watch');
      const over = p.stay < 0 || !(s === 'music' || s === 'dance') || hypot(p.ring[0] - me.x, p.ring[1] - me.z) > 7;
      if (over) {
        p.ring = null;
        if (p.act === 'watch' || p.act === 'clap') p.act = null;
      }
      return;
    }
    if (p.act === 'watch' || p.act === 'clap') p.act = null;
    // a glance at whoever comes towards them, a longer one at whoever is in a hurry
    if (me.on === 'foot' && !p.eyes && p.d < 5 && ahead < 1.2 && p.calm <= 0) {
      const v = hypot(me.vx, me.vz);
      p.calm = 6 + 6 * dice(p.dice, 21);
      if (dice(p.dice, 22, floor(p.steps)) < (v > 4 ? 0.95 : 0.6)) {
        p.see(...eye, v > 4 ? 2.6 : 0.9 + dice(p.dice, 23));
        p.mood = v > 4 ? 'plain' : 'glad';
        if (v > 4.5 && p.d < 3.5) w.heard(p, 'stare');
      }
    }
  }
  /** the player has walked into them */
  bump(p, me) {
    p.calm = 9;
    p.see(me.x, me.y + 1.58, me.z, 2.6);
    p.held = max(p.held, 1.5);
    const x = me.x - p.x,
      z = me.z - p.z;
    // the left and the front of whoever is bumped
    p.point = [-(x * cos(p.yaw) + z * sin(p.yaw)), x * sin(p.yaw) - z * cos(p.yaw)];
    if (p.who.role !== 'monk' && !(p.act && FIXED.has(p.act))) p.do('bumped');
    this.world.heard(p, 'bump');
  }
  /** those who have jumped to the same spot do not stay inside each other: both give way, or the one who came if the other stands there anyway */
  room(p, y, dt) {
    const WIDE = 0.52;
    for (const q of this) {
      if (q === p || q.ridden || q.inside || abs(q.y - y) > 1) continue;
      let x = p.x - q.x,
        z = p.z - q.z,
        l = hypot(x, z);
      if (l > WIDE) continue;
      // on the very same spot: any way will do, but not both the same
      if (l < 0.02) ((x = p.n > q.n ? cos(p.n) : -cos(q.n)), (z = p.n > q.n ? sin(p.n) : -sin(q.n)), (l = 1));
      const by = dt * (0.4 + 2 * max(0, WIDE - hypot(p.x - q.x, p.z - q.z)));
      p.off[0] += (x / l) * by;
      p.off[1] += (z / l) * by;
    }
  }
  /** where to go, beside the round: [x, z, how fast (0: at ease)] */
  aside(p, me, dt) {
    // who sits in a boat or at a table of the story stays there; who stands steps aside, without a fright or a fist: they are waiting for one
    if (p.told && p.seat) return ZERO;
    if (p.back) {
      // a step or two back from what has happened there
      const { x, z } = p.back;
      if ((p.back.t -= dt) <= 0) p.back = null;
      return [p.off[0] + x, p.off[1] + z, 1.1];
    }
    if (!me.on) return ZERO;
    const rx = p.x - me.x,
      rz = p.z - me.z,
      mv = hypot(me.vx, me.vz);
    if (me.on === 'ride') {
      if (mv > 1.5) {
        // the lane the vehicle will sweep: along its way, and beside it
        const ux = me.vx / mv,
          uz = me.vz / mv,
          along = rx * ux + rz * uz,
          side = rx * -uz + rz * ux,
          wide = me.size[0] + BODY + 0.35,
          reach = me.size[1] + 1 + mv * (p.jumped ? 1.5 : notices(p, mv, this.sign === 'horn'));
        if (along > -me.size[1] - 0.6 && along < reach && abs(side) < wide) {
          const s = side >= 0 ? 1 : -1,
            need = wide + 0.35 - abs(side);
          if (!p.told && (p.calm <= 0 || !p.jumped)) {
            p.jumped = true;
            p.calm = 5;
            this.world.dodges?.(p);
            this.rises(p);
            p.do('startle');
            p.see(me.x, me.y + 1, me.z, 3);
            p.after = 1.1;
          }
          return [
            p.off[0] - uz * s * need,
            p.off[1] + ux * s * need,
            clamp(need / max(0.18, (along - me.size[1]) / mv - 0.1), 2.6, spared(p) || alert(p) ? 5.5 : 3.4),
          ];
        }
      }
    }
    if (p.jumped) {
      // it has gone by. Most are cross, some laugh; nobody runs after it
      p.held = max(p.held, 0.2);
      if ((p.after -= dt) <= 0) {
        p.jumped = false;
        p.held = 2.4;
        p.do(p.who.role === 'monk' ? null : dice(p.dice, 31) < 0.6 ? 'fist' : 'laugh');
        p.mood = p.act === 'laugh' ? 'laugh' : 'cross';
        this.world.heard(p, p.act === 'laugh' ? 'laugh' : 'miss');
      }
      return [p.off[0], p.off[1], 0];
    }
    if (me.on !== 'foot' || p.with) return p.with ? [p.off[0], p.off[1], 0] : ZERO;
    // on foot: who would meet within two seconds makes room, both keep to their left
    const pv = p.go * p.pace * p.tempo * (p.a && p.mode < 1.5 ? 1 : 0),
      vx = sin(p.yaw) * pv - me.vx,
      vz = -cos(p.yaw) * pv - me.vz,
      vv = vx * vx + vz * vz,
      t = vv > 0.04 ? clamp(-(rx * vx + rz * vz) / vv, 0, 2.2) : 0,
      mx = rx + vx * t,
      mz = rz + vz * t,
      miss = hypot(mx, mz);
    // (whoever has fallen lies there almost two metres long: nobody walks through their legs)
    const room = me.lies ? 1.4 : 0.8;
    if (p.d < 5 && miss < room && (mv > 0.2 || me.lies || p.d < 0.75)) {
      if ((p.mode > 2.5 && p.mode < 3.5) || p.kneels || p.base === 'pray' || p.base === 'lap') return ZERO; // on a stool or on the knees one stays
      let sx, sz;
      if (pv > 0.3 || mv > 0.3) {
        // square to the way of whoever moves, to the side they are on already
        const hx = pv > 0.3 ? sin(p.yaw) : me.vx / mv,
          hz = pv > 0.3 ? -cos(p.yaw) : me.vz / mv,
          side = mx * -hz + mz * hx,
          s = abs(side) < 0.08 ? -1 : side > 0 ? 1 : -1;
        ((sx = -hz * s), (sz = hx * s));
      } else ((sx = rx / (p.d || 1)), (sz = rz / (p.d || 1)));
      const need = room + 0.05 - miss;
      if (p.d < 0.6 && mv > 0.5 && p.calm < 5) this.bump(p, me); // prettier-ignore
      p.hold = 0.8;
      p.last = [p.off[0] + sx * need, p.off[1] + sz * need];
      return [p.last[0], p.last[1], clamp(need / max(t, 0.35), 0.5, 1.6)];
    }
    // stays there until the other has passed
    if ((p.hold ?? 0) > 0 && p.d < 4) {
      p.hold -= dt;
      return [p.last[0], p.last[1], 0];
    }
    return ZERO;
  }
}
// a bow round a spot, on the side of it where their way passes anyway: [x, z] beside the round, or null
function around(p, bx, bz, spot) {
  if (!spot) return null;
  const { a, i } = p,
    l = hypot(a[i + 4] - a[i], a[i + 6] - a[i + 2]) || 1,
    ux = (a[i + 4] - a[i]) / l,
    uz = (a[i + 6] - a[i + 2]) / l,
    dx = bx - spot[0],
    dz = bz - spot[1],
    side = dz * ux - dx * uz,
    R = spot[2] + BODY,
    f = clamp((SOON * R - abs(dx * ux + dz * uz)) / ((SOON - 1) * R)), // they see it coming
    by = R * f * f * (3 - 2 * f) - abs(side);
  if (by <= 0) return null;
  const s = side < 0 ? -by : by;
  return [-uz * s, ux * s];
}
export const SOON = 2.4; // so many times its radius before a spot they begin to step aside
const ZERO = [0, 0, 0],
  PUSH = [0, 0, 0];
// The last word: a body never overlaps a vehicle. Whatever is inside its outline is put at the nearest place outside.
function clear(p, bx, bz, me, body = BODY, sideways = false) {
  const c = cos(me.yaw),
    s = sin(me.yaw),
    x = bx + p.off[0] - me.x,
    z = bz + p.off[1] - me.z,
    side = x * c + z * s, // to the right of the vehicle
    fore = x * s - z * c,
    W = me.size[0] + body,
    L = me.size[1] + body,
    a = W - abs(side),
    b = L - abs(fore);
  if (a <= 0 || b <= 0) return;
  let ds = 0,
    df = 0;
  if (sideways || a < b + 0.6) ds = side < 0 ? -a : a;
  else df = fore < 0 ? -b : b;
  p.off[0] += ds * c + df * s;
  p.off[1] += ds * s - df * c;
}
export { clear, BODY };

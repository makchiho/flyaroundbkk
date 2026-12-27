// How the person moves: what they do goes in, a pose comes out. Pure arithmetic, runs in Node (tools/test/hero.mjs).
//   const m = new Mover(rest, { tall, fem, seed });  m.step(dt, { x, y, z, yaw }, state, ground) -> m.pose, m.fold, m.events
// Each frame: the feet find their places, the hips follow, trunk, arms and head are laid over that, a gesture over those, the change from
// one way of moving to another is smoothed away, and at the end the legs reach for the feet once more.
import { PI, TAU, abs, atan2, clamp, cos, dice, ease, hypot, mad, max, min, mix, qinv, qmul, sin, slerp, spin, ss, sub, turn, unit, wrap } from './maths.js'; // prettier-ignore
import { BODY, BONE, SIDES } from './rig.js';
import { get, set, still } from './pose.js';
import { Chain, add_, grip } from './limbs.js';
import { Feet } from './gait.js';
import { ACTS, act as play, umbrella } from './acts.js';
import { MODES } from './modes.js';
import { recorded } from './recorded.js';

const LEGS = new Set(SIDES.flatMap((s) => ['thigh', 'shin', 'foot', 'toe'].map((n) => BONE[n + s]))),
  ONE = [0, 0, 0, 1],
  FLAT = (x, z, y) => ({ y: 0, nx: 0, ny: 1, nz: 0 });

export class Mover {
  constructor(rest, { tall = 1.72, fem = 0, seed = 5 } = {}) {
    this.rest = rest;
    this.k = tall / 1.72;
    this.fem = fem;
    this.rnd = dice(seed);
    this.c = new Chain(rest);
    this.feet = new Feet(rest, fem);
    this.pose = still();
    this.out = still(); // the last pose shown
    this.off = Array.from({ length: BODY }, () => ONE); // what is left of the change from one way of moving to the next
    this.offAt = [0, 0, 0];
    this.fade = 0;
    this.time = this.rnd() * 60;
    this.W = null;
    this.mode = '';
    this.base = 0; // height the hips are eased to
    this.fold = [0, 0, 0, 0];
    this.reach = [0, 0]; // the same of the upper arms and the chest
    this.stride = [0, 0]; // how far each thigh points forwards of the hips, -1..1
    this.events = [];
    this.v = [0, 0, 0];
    this.lean = [0, 0]; // forwards, to the left
    this.leanV = [0, 0];
    this.squash = 0;
    this.squashV = 0;
    this.spinning = 0;
    this.gaze = { yaw: 0, pitch: 0, eye: [0, 0], blink: 2, next: 1, at: [0, 0] };
    this.idle = { t: 0, side: 1, want: 1, next: 3, act: null, wait: 7 };
    this.shut = 0;
    this.act = null; // { name, t }
    this.soft = { arm: 0, armV: 0 };
    this.held = {}; // what a gesture has put into the hands, drawn by goods.js
    this.brolly = { want: 0, up: 0, open: 0, lean: [0, 0], wind: [0, 0] };
  }
  shift(dx, dz) {
    if (this.W) ((this.W.x += dx), (this.W.z += dz));
    this.feet.shift(dx, dz);
    for (const o of [this.record?.L, this.record?.R])
      for (const q of [o?.touch?.heel, o?.touch?.ball, o?.seen?.at]) if (q) ((q[0] += dx), (q[1] += dz));
  }
  step(dt, at, S = {}, ground = FLAT) {
    dt = clamp(dt, 0, 0.1);
    this.events.length = 0;
    this.time += dt;
    const first = !this.W,
      was = this.W ?? at,
      W = (this.W = { x: at.x, y: at.y, z: at.z, yaw: at.yaw, k: this.k }),
      mode = S.mode ?? 'foot',
      M = MODES[mode] ?? MODES.foot,
      p = (this.pose = still()),
      far = first || hypot(W.x - was.x, W.z - was.z) > 3 || abs(W.y - was.y) > 3;
    this.S = S;
    this.dt = dt;
    // speeds in lengths of this body
    const vx = (S.vx ?? 0) / this.k,
      vy = (S.vy ?? 0) / this.k,
      vz = (S.vz ?? 0) / this.k,
      turned = far || !dt ? 0 : wrap(W.yaw - was.yaw) / dt;
    this.spinning += (clamp(turned, -9, 9) - this.spinning) * ease(12, dt);
    const old = this.v,
      a = dt ? [(vx - old[0]) / dt, (vz - old[2]) / dt] : [0, 0];
    this.v = [vx, vy, vz];
    const f = [Math.sin(W.yaw), -Math.cos(W.yaw)],
      l = [-Math.cos(W.yaw), -Math.sin(W.yaw)],
      sp = hypot(vx, vz);
    this.fwd = vx * f[0] + vz * f[1];
    this.side = vx * l[0] + vz * l[1];
    this.sp = sp;
    // lean into what the body is made to do: a spring, so that it overshoots a little
    const want = [
      clamp((a[0] * f[0] + a[1] * f[1]) * 0.03, -0.3, 0.3),
      clamp((a[0] * l[0] + a[1] * l[1]) * 0.03 - clamp(sp * this.spinning * 0.055, -0.32, 0.32), -0.36, 0.36),
    ];
    for (let i = 0; i < 2; i++) {
      this.leanV[i] += ((far ? 0 : want[i]) - this.lean[i]) * 90 * dt - this.leanV[i] * 13 * dt;
      this.lean[i] += this.leanV[i] * dt;
    }
    // after a pause of the page, or with few pictures a second, the body has gone further than these legs had time for: the feet come along
    const ex = W.x - was.x - (S.vx ?? 0) * dt,
      ez = W.z - was.z - (S.vz ?? 0) * dt;
    if (!far && hypot(ex, ez) > 0.04 + 0.15 * sp * this.k * dt) this.feet.carry(ex, W.y - was.y, ez, ground, W);
    if (far) {
      this.base = W.y;
      this.feet.stand(W, ground);
      this.lean = [0, 0];
      this.leanV = [0, 0];
    }
    const from = this.mode,
      changed = mode !== from && !first;
    if (changed) {
      if (from === 'air' && mode === 'foot') {
        // the ground stops the fall, the knees take it
        this.squashV = clamp(this.fall ?? 3, 1, 9) * 0.52;
        this.feet.touch(W, vx, vz, ground);
        this.events.push(
          ['step', this.feet.L.x, this.feet.L.y, this.feet.L.z, true, 1],
          ['step', this.feet.R.x, this.feet.R.y, this.feet.R.z, false, 1],
        );
      } else if (mode === 'foot') this.feet.stand(W, ground);
      this.modeT = 0;
    }
    this.mode = mode;
    this.modeT = (this.modeT ?? 0) + dt;
    this.fall = mode === 'air' ? max(-vy, 0) : 0;
    this.squashV += (-this.squash * 130 - this.squashV * 17) * dt;
    this.squash = clamp(this.squash + this.squashV * dt, -0.05, 0.42);
    this.base += (W.y - this.base) * (mode === 'foot' ? ease(sp > 3 ? 16 : 11, dt) : 1);
    if (abs(this.base - W.y) > 0.4) this.base = W.y + Math.sign(this.base - W.y) * 0.4;

    // ---- the whole body ----
    this.free = false; // legs that hang or swim instead of standing
    this.solid = null; // ankles held by something else: { L: { p, q }, R }
    this.toes = { L: 0, R: 0 };
    // a figure that brought its own walk uses it; all else is done as ever
    (M === MODES.foot && this.clips ? recorded : M)(this, p, S, ground);
    // ---- a gesture on top ----
    this.held = {};
    const brolly = this.brolly;
    if (brolly.up > 0) this.idle.act = null; // that hand is taken
    const name = S.act ?? this.idle.act;
    if (name && ACTS[name]) {
      if (this.act?.name !== name) this.act = { name, t: 0, mine: !S.act };
      else this.act.t += dt;
      if (S.act && S.t !== undefined) this.act.t = S.t;
      const T = ACTS[name].time;
      if (this.act.mine && this.act.t > T) ((this.idle.act = null), (this.act = null));
      else play(this, p, this.act.name, ACTS[name].loops ? this.act.t : min(this.act.t, T));
    } else this.act = null;
    umbrella(this, p, dt);
    const did = this.act && ACTS[this.act.name],
      now = mode + '/' + (did?.whole || did?.loops ? this.act.name : ''), // what is held until it is over has no end of its own
      jump = now !== this.now && !first;
    this.now = now;
    this.head(p, S, dt);
    // ---- the change from what was before ----
    const Q = p.q,
      O = this.out.q;
    if (jump && (!far || S.blend)) {
      for (let i = 0; i < BODY; i++) {
        const j = i * 4;
        this.off[i] = qmul([O[j], O[j + 1], O[j + 2], O[j + 3]], qinv([Q[j], Q[j + 1], Q[j + 2], Q[j + 3]]));
        if (this.off[i][3] < 0) this.off[i] = this.off[i].map((q) => -q);
      }
      this.offAt = sub(this.out.at, p.at).map((q, i) => q + (i === 1 && !far ? (this.shown - W.y) / this.k : 0));
      this.fade = 1;
      this.fadeT = S.blend ?? (mode === 'air' || from === 'air' ? 0.16 : 0.32);
      if (now.includes('/knock') || now.includes('/roll')) this.fadeT = 0.12;
    }
    this.shown = W.y;
    if (this.fade > 0) {
      this.fade = max(0, this.fade - dt / this.fadeT);
      const w = ss(0, 1, this.fade);
      for (let i = 0; i < BODY; i++) {
        if (!this.free && LEGS.has(i)) continue;
        const j = i * 4,
          q = qmul(slerp(ONE, this.off[i], w), [Q[j], Q[j + 1], Q[j + 2], Q[j + 3]]);
        Q.set(q, j);
      }
      p.at = p.at.map((q, i) => q + this.offAt[i] * w);
    }
    // ---- legs last ----
    if (this.solid && !this.free) {
      for (const s of SIDES)
        this.c.step(p, s, this.solid[s].p, { pole: this.solid[s].pole ?? [0.15, 0.2, 1], foot: this.solid[s].q ?? ONE });
      for (const s of SIDES) if (this.toes[s]) set(p, 'toe' + s, spin([1, 0, 0], -this.toes[s]));
    } else if (!this.free) this.legs(p, W);
    this.folds(p);
    this.out = p;
    return p;
  }

  /** legs reach for the feet; the hips give way when one of them would have to stretch */
  legs(p, W) {
    const { feet, c } = this,
      B = { ...W, y: W.y },
      T = {},
      low = 0.9965 * c.leg;
    let drop = 0, // how far the hips have to come down for a foot that carries
      soon = 0; // and for one that is about to
    const steep = ss(0.15, 0.4, feet.steep);
    const hip = (s) => c.of(p, 'thigh' + s).p;
    for (const s of SIDES) {
      const f = feet[s];
      let t = feet.ankle(f, B);
      if (!f.air) {
        // a heel comes up by itself when the hips have gone past
        const h = hip(s),
          low_ = clamp((h[2] - t.p[2] - 0.3) * 2, 0, 0.6) * ss(0.86, 0.72, h[1] - t.p[1]); // and when they are low on a stair
        let more = max(0, min(low_, 0.95 - f.pitch));
        if (more) t = feet.ankle(f, B, more);
        for (let i = 0; i < 8; i++) {
          const d = hypot(t.p[0] - h[0], t.p[1] - h[1], t.p[2] - h[2]) - low,
            late = feet.go && f.p > feet.duty * 0.35;
          if (d <= 0 || !late) break;
          // going backwards the toes come up instead
          const next = clamp(f.pitch + more + clamp(d * 3.5, 0.02, 0.2) * (t.p[2] < h[2] + 0.05 ? 1 : -1), min(f.pitch, -0.45), max(f.pitch, 0.95)); // prettier-ignore
          if (next === f.pitch + more) break;
          more = next - f.pitch;
          t = feet.ankle(f, B, more);
        }
      }
      T[s] = t;
      const h = hip(s),
        flat = hypot(t.p[0] - h[0], t.p[2] - h[2]),
        // down a stair the hips begin to sink while the foot is still on its way: at the last moment it would be a jolt
        far = f.air && f.to ? clamp((W.y - f.to.y) / (0.15 * W.k)) : 0,
        w = f.air ? ss(mix(0.75, 0.2, far), mix(1, 0.85, far), f.u) : 1,
        over = h[1] - t.p[1] - Math.sqrt(max(low * low - flat * flat, 0.04));
      // just come down on a lower stair it takes the weight little by little
      const bears = !steep || !feet.go ? 1 : f.air ? 1 - steep : mix(1, ss(0, 0.2, f.p / feet.duty), steep);
      drop = max(drop, over * w * bears);
      soon = max(soon, over * w);
      if (!f.air && feet.go && over > 0.13 && f.p > feet.duty * 0.5) feet.lift(f);
    }
    // eased, but never so slowly that a foot would be pulled off its spot
    this.sunk = max(drop, (this.sunk ?? 0) + (soon - (this.sunk ?? 0)) * ease(mix(10, 14, steep), this.dt));
    p.at[1] -= clamp(this.sunk, 0, 0.45);
    for (const s of SIDES) {
      const t = T[s],
        f = feet[s],
        d = clamp(t.d, -0.9, 0.9),
        h = hip(s);
      // just landed on a lower stair and the hips not down yet: it waits straight above its spot
      if (!f.air && steep && feet.go)
        t.p[1] = max(t.p[1], h[1] - Math.sqrt(max(c.leg ** 2 - (t.p[0] - h[0]) ** 2 - (t.p[2] - h[2]) ** 2, 0.04)));
      // still out of reach: then it leaves the ground now rather than being dragged along
      if (!f.air && feet.go && f.p > feet.duty * 0.1 && hypot(t.p[0] - h[0], t.p[1] - h[1], t.p[2] - h[2]) > c.leg + 0.004) feet.lift(f); // prettier-ignore
      this.c.step(p, s, t.p, { pole: [sin(d) * f.m + 0.06, 0, cos(d)], foot: t.q });
      // toes stay on the ground while the heel is up, and hang a little in the air
      const bend = f.air ? max(0, t.pitch) * 0.35 * (1 - ss(0, 0.5, f.u)) : max(0, t.pitch);
      set(p, 'toe' + s, spin([cos(0.11), 0, -sin(0.11) * f.m], -min(bend, 1)));
      f.reached = t;
    }
  }

  /** head and eyes find something to look at and stay level while the body moves */
  head(p, S, dt) {
    const g = this.gaze,
      W = this.W,
      chest = this.c.of(p, 'chest');
    let yaw = clamp(-this.spinning * 0.16, -0.7, 0.7),
      pitch = 0.03,
      held = 0;
    if (S.look) {
      const c = cos(PI - W.yaw),
        s = sin(PI - W.yaw),
        x = S.look[0] - W.x,
        z = S.look[2] - W.z,
        mx = x * c - z * s,
        mz = x * s + z * c;
      if (hypot(mx, mz) > 0.05) {
        yaw = clamp(atan2(mx, mz), -1.45, 1.45);
        pitch = clamp(-Math.atan2(S.look[1] - W.y - (this.rest[BONE.eyeL][1] + p.at[1]) * this.k, hypot(mx, mz)), -0.8, 0.9);
        held = 1;
      }
    } else if (this.face) {
      [yaw, pitch] = this.face;
      held = 1;
    }
    this.face = null;
    // glances
    g.next -= dt;
    if (g.next < 0) {
      const still_ = this.sp < 0.3 && this.mode === 'foot';
      g.at =
        held || this.rnd() < 0.35
          ? [0, 0]
          : [(this.rnd() - 0.5) * (still_ ? 1.7 : 0.6), (this.rnd() - 0.45) * (still_ ? 0.4 : 0.2)];
      g.next = 0.8 + this.rnd() * (still_ ? 3.2 : 2.2);
      if (this.rnd() < 0.5) g.blink = min(g.blink, 0.05);
    }
    if (!held) ((yaw += g.at[0]), (pitch += g.at[1]));
    const e = ease(this.sp > 2 ? 7 : 5, dt || 1);
    g.yaw += (yaw - g.yaw) * e;
    g.pitch += (pitch - g.pitch) * e;
    if (!dt) ((g.yaw = yaw), (g.pitch = pitch));
    // the head's own turn, against whatever the trunk does; the neck takes a good third of it
    if (!this.stiff) {
      const lead = clamp(g.yaw, -1.25, 1.25) * 0.82,
        want = qmul(spin([0, 1, 0], lead), spin([1, 0, 0], g.pitch * 0.75)),
        level = this.level ?? 1;
      let q = qmul(qinv(level > 0.99 ? chest.r : slerp(ONE, chest.r, level)), want);
      const a = 2 * Math.acos(clamp(abs(q[3]), 0, 1));
      if (a > 1.45) q = slerp(ONE, q, 1.45 / a);
      const keep = this.nod ?? 0; // a gesture that bows the head
      if (keep) q = qmul(q, spin([1, 0, 0], keep));
      set(p, 'neck', slerp(ONE, q, 0.38));
      set(p, 'head', qmul(qinv(slerp(ONE, q, 0.38)), q));
    }
    this.stiff = false;
    this.level = 1;
    this.nod = 0;
    // eyes run ahead of the head and jump from point to point
    const ex = clamp(yaw - g.yaw * 0.82, -0.42, 0.42),
      ey = clamp(pitch - g.pitch * 0.75, -0.25, 0.3);
    if (abs(ex - g.eye[0]) + abs(ey - g.eye[1]) > 0.045 || held) {
      const j = ease(38, dt || 1);
      g.eye[0] += (ex - g.eye[0]) * j;
      g.eye[1] += (ey - g.eye[1]) * j;
    }
    const eye = qmul(spin([0, 1, 0], g.eye[0]), spin([1, 0, 0], g.eye[1]));
    set(p, 'eyeL', eye);
    set(p, 'eyeR', eye);
    // blinking: shut quickly, open a little slower; the upper lid follows the eye up and down
    g.blink -= dt;
    if (g.blink < -0.2) g.blink = 1.6 + this.rnd() * 3.8;
    const b = g.blink < 0 ? ss(0, 0.06, -g.blink) * ss(0.2, 0.1, -g.blink) : 0,
      shut = max(b, this.shut),
      glad = ss(0.4, 1, this.grin ?? 0), // a smile that is meant reaches the eyes
      narrow = max(this.squint ?? 0, glad * 0.8),
      lid = 0.52 * shut + g.eye[1] * 0.55 * (1 - shut) + narrow * 0.035;
    for (const s of SIDES) {
      set(p, 'lid' + s, spin([1, 0, 0], lid + (s === 'R' ? 0.012 : 0))); // one lid hangs a little lower
      set(p, 'sag' + s, spin([1, 0, 0], -0.16 * shut - narrow * 0.07 + g.eye[1] * 0.25));
    }
    this.closed = shut; // for eyes that are only painted, see shade-whole.js
    this.shut = 0;
    // hardly there, never quite still; gestures ask for more of it, and it fades when they are over
    const wish = this.smile ?? 0.22 + 0.14 * sin(this.time * 0.23) + 0.05 * sin(this.time * 0.71),
      smile = (this.grin = mix(this.grin ?? wish, wish, ease(5, this.dt || 0.016)));
    this.smile = undefined;
    for (const s of SIDES)
      set(
        p,
        'smile' + s,
        qmul(spin([1, 0, 0], -0.06 * smile - 0.03 * glad), spin([0, 1, 0], (s === 'L' ? 1 : -1) * (0.07 * smile + 0.07 * glad))),
      );
    set(p, 'jaw', spin([1, 0, 0], max(this.jaw ?? 0, 0.075 * ss(0.88, 1, smile)))); // lips stay closed in a smile, however broad; only who laughs shows teeth
    this.jaw = 0;
  }

  /** how far the folds of raised arms and bent hips have come */
  folds(p) {
    SIDES.forEach((s, i) => {
      const a = qmul(get(p, 'clav' + s), get(p, 'arm' + s)),
        d = turn(a, [(i ? -1 : 1) * 0.66, -0.75, 0]),
        t = turn(get(p, 'thigh' + s), [0, -1, 0]);
      this.fold[i] = ss(-0.75, 0.05, d[1]) * clamp(0.15 + 1.1 * d[2]);
      this.stride[i] = t[2];
      this.reach[i] = clamp(d[2] * 1.5, -1, 1);
      this.fold[2 + i] = clamp((t[2] - 0.26) / 0.72) * ss(1.1, 0.2, abs(t[0]));
    });
  }
}
export { ACTS, add_, grip, mad, mix, unit, TAU };

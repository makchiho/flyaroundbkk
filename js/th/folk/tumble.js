// Somebody whom a vehicle has run into: thrown the way they were pushed, over the ground, a moment on their back, up on the seat, onto the feet,
// the dust off the clothes, and on they go. Nobody is ever hurt. Mind.js says where they are, stir.js how they look; both ask here.
// No drawing and no browser: tools/test/tumble.mjs runs it in Node.
//
//   const f = new Fall(p, { vx, vz, speed }, dice)   vx, vz: how fast they are thrown;  p.fall = f
//   f.step(dt)      moves f.v, f.high, f.yaw ...; f.dx, f.dz: how far they came in this step; f.over: they stand again
//   f.pose(P)       fills a pose (pose.js);  f.tilt: [forward, about their own length, how high the hips are] for Poser.set
import { AT, clamp, mix, ss } from './pose.js';
const { sin, cos, atan2, hypot, abs, min, max, sign, round, PI } = Math,
  turn = (a) => a - 2 * PI * round(a / (2 * PI)),
  G = 9.81,
  FLAT = 0.125, // how high the hips are of somebody who lies
  RUB = 5.2, // how fast clothes on a road slow down
  AHEAD = 0.36; // from where one sat to where one stands
// seconds
const OVER = 0.65,
  SIT = 0.95,
  DAZED = 0.55,
  RISE = 1.15,
  DUST = 1.9;
export class Fall {
  constructor(p, h, d = () => 0.5) {
    const v = hypot(h.vx, h.vz) || 0.01,
      k = min(1, 9 / v); // however fast it came
    this.v = [h.vx * k, h.vz * k];
    this.fast = v * k;
    this.vy = 1.5 + 0.24 * this.fast;
    this.high = 0;
    this.t = 0;
    this.part = 'air';
    this.at = 0; // seconds in this part
    this.air = (2 * this.vy) / G;
    this.yaw = p.yaw;
    const way = atan2(this.v[0], -this.v[1]),
      off = turn(way - p.yaw);
    this.fore = abs(off) < PI / 2; // hit from behind: onto the hands; from the front: onto the seat
    this.to = p.yaw + (this.fore ? off : turn(off + PI)) * 0.8; // they come round to the way they fly
    this.pitch = 0;
    this.roll = 0;
    this.lies = 0.9 + 0.9 * d(1);
    this.hand = d(2) < 0.5 ? 0 : 1;
    this.across = d(3) < 0.5 ? 1 : -1;
    this.dx = this.dz = 0;
    this.over = false;
    this.tilt = [0, 0, 0];
  }
  next(part) {
    this.part = part;
    this.at = 0;
  }
  get down() {
    return this.part !== 'dust' && !(this.part === 'rise' && this.at > 0.6);
  }
  step(dt) {
    this.t += dt;
    this.at += dt;
    this.dx = this.v[0] * dt;
    this.dz = this.v[1] * dt;
    const v = hypot(this.v[0], this.v[1]);
    if (this.part === 'air') {
      this.vy -= G * dt;
      this.high += this.vy * dt;
      const u = clamp(this.t / this.air);
      this.pitch = ((this.fore ? 1 : -1) * PI * (u * (2 - u))) / 2;
      this.yaw += turn(this.to - this.yaw) * (1 - Math.exp(-9 * dt));
      if (this.high <= 0 && this.vy < 0) {
        this.high = 0;
        this.vy = this.vy < -2.2 ? -0.28 * this.vy : 0;
        // on the face is on the back, half a turn about their own length on: from here on there is one way to count
        this.pitch = -PI / 2;
        if (this.fore) ((this.yaw += PI), (this.roll = PI));
        this.next('slide');
      }
    } else if (this.part === 'slide') {
      this.vy -= G * dt;
      this.high = max(0, this.high + this.vy * dt);
      const slow = max(0, v - RUB * dt) / (v || 1);
      this.v[0] *= slow;
      this.v[1] *= slow;
      if (v > 1.4) {
        // they come to lie across their way, and then they roll
        const want = atan2(this.v[0], -this.v[1]) + (this.across * PI) / 2;
        this.yaw += clamp(turn(want - this.yaw) * 5 * dt, -5 * dt, 5 * dt);
        const a = -sin(this.yaw) * this.v[1] - cos(this.yaw) * this.v[0];
        this.roll += clamp(a / 0.24, -8.5, 8.5) * dt;
      } else {
        const rest = PI * round(this.roll / PI); // onto the back or the belly, whichever is nearer
        this.roll += (rest - this.roll) * (1 - Math.exp(-9 * dt));
        if (v < 0.05 && abs(rest - this.roll) < 0.03) {
          this.v[0] = this.v[1] = this.high = 0;
          this.roll = rest;
          this.from = rest;
          this.next('lie');
        }
      }
    } else if (this.part === 'lie') {
      if (this.at > this.lies) this.next(round(this.roll / PI) % 2 ? 'over' : 'sit');
    } else if (this.part === 'over') {
      this.roll = this.from + PI * ss(0, OVER, this.at);
      if (this.at >= OVER) this.next('sit');
    } else if (this.part === 'sit') {
      this.roll = 0;
      this.pitch = (-PI / 2) * (1 - ss(0, SIT, this.at)) - 0.12 * ss(0, SIT, this.at);
      if (this.at > SIT + DAZED) this.next('rise');
    } else if (this.part === 'rise') {
      const was = ss(0.15, 0.95, (this.at - dt) / RISE),
        u = ss(0.15, 0.95, this.at / RISE);
      this.pitch = -0.12 * (1 - ss(0, 0.3, this.at / RISE));
      this.dx = sin(this.yaw) * AHEAD * (u - was);
      this.dz = -cos(this.yaw) * AHEAD * (u - was);
      if (this.at >= RISE) this.next('dust');
    } else if (this.at > DUST) this.over = true;
  }
  // everything told in the space of a body 1.70 m tall that stands upright; the tilt turns it about its hips
  pose(P) {
    const { part, at, t } = this,
      put = (n, ...v) => v.forEach((x, i) => x !== null && (P[AT[n] + i] = x)),
      face = (smile, open, brow, shut) => put('face', smile, open, brow, shut, 0, 0),
      // both arms: forward, out, elbow
      arms = (f, o, e, d = 0) => (put('armL', f + d, o, 0.3, e, 0), put('armR', f - d, o, 0.3, e, 0));
    let hip = 0.9;
    for (const n of ['pel', 'chest', 'head']) put(n, 0, 0, 0);
    for (const n of ['shrug', 'knee']) put(n, 0, 0);
    for (const n of ['wantL', 'wantR']) put(n, 0);
    put('hip', 0, 0.9, 0);
    if (part === 'air' || part === 'slide') {
      // arms and legs fly, and come in close as soon as they roll
      const near = part === 'slide' ? ss(0, 0.25, at) : 0,
        w = 1 - near,
        s = sin(t * 11);
      arms(0.5 * w + 0.1, 0.75 * w + 0.12, 0.5 + 0.35 * near, 0.6 * w * s);
      put('footL', 0.1, 0.16 + 0.12 * w, 0.18 * w * s - 0.05, -0.4, 0.1);
      put('footR', -0.1, 0.2 + 0.1 * w, -0.18 * w * s - 0.05, -0.4, 0.1);
      put('chest', 0.18, 0, 0.12 * w * s);
      put('head', 0.25);
      face(-0.3, 0.8 * w + 0.15, 0.8, near * 0.7);
      hip = FLAT + 0.775 * max(0, cos(this.pitch)) ** 1.5 + 0.05 * abs(sin(this.roll)) * near;
    } else if (part === 'lie' || part === 'over') {
      this.spread(put, arms, part === 'over' ? 1 - 3.2 * (at / OVER) * max(0, 1 - at / OVER) : ss(0, 0.5, at));
      put('chest', 0.03 + 0.02 * sin(t * 4.2), 0, 0);
      put('head', 0.12, 0, 0.35 * sin(t * 1.6) * (part === 'lie' ? ss(0, 0.5, at) : 1 - ss(0, 0.2, at)));
      face(-0.25, 0.25, 0.2, 0.7);
      hip = FLAT + 0.05 * abs(sin(this.roll));
    } else if (part === 'sit') {
      const u = ss(0, SIT, at),
        a = this.pitch,
        shake = sin((at - SIT) * 13) * ss(SIT - 0.1, SIT, at) * (1 - ss(SIT + 0.35, SIT + 0.55, at));
      this.spread(put, arms, 1);
      arms(mix(-0.02, -0.6, u), mix(0.62, 0.32, u), mix(0.2, 0.1, u), 0.03 * (1 - u)); // on both hands behind them
      put('chest', 0.03 + 0.3 * u, 0, 0);
      put('head', 0.12 * (1 - u) + 0.1, 0, 0.4 * shake);
      hip = FLAT;
      // the heels stay on the road and come nearer: told in the scene, turned back into the body that is still half lying
      const c = cos(a),
        s = sin(a),
        k = ss(0, 0.45, at),
        heel = (n, m, z, x0, y0) => {
          const fz = mix(0.79, AHEAD, u) + z,
            fy = 0.08 - FLAT;
          put(n, m * mix(x0, 0.13, k), mix(y0, 0.9 + fy * c + fz * s, k), mix(-0.05, -fy * s + fz * c, k), mix(-0.4, a, k), 0.2);
        };
      heel('footL', 1, 0.02, 0.15, 0.1);
      heel('footR', -1, -0.06, 0.15, 0.3);
      put('knee', 0.12 * u, 0.12 * u);
      face(-0.3, 0.2, -0.3 * u, 0.7 * (1 - u) + 0.3 * abs(shake));
    } else {
      const u = part === 'rise' ? min(1, at / RISE) : 1,
        on = ss(0.15, 0.95, u), // how far the body has come over its feet
        low = 4 * u * (1 - u); // most bent half way
      hip = mix(mix(FLAT, 0.32, ss(0, 0.45, u)), 0.885, ss(0.35, 1, u));
      put('footL', mix(0.13, 0.11, u), 0.08, (AHEAD + 0.02) * (1 - on), mix(-0.12, 0, ss(0, 0.3, u)), 0.2);
      put('footR', mix(-0.13, -0.11, u), 0.08, (AHEAD - 0.06) * (1 - on), mix(-0.12, 0, ss(0, 0.3, u)), 0.2);
      put('knee', 0.12 * (1 - u), 0.12 * (1 - u));
      put('chest', 0.33 * (1 - u) + 0.6 * low + 0.05 * u, 0, 0);
      put('head', 0.1, 0, 0);
      arms(mix(-0.6, 0.75 * low, ss(0, 0.4, u)), 0.32 - 0.12 * u, 0.1 + 0.3 * low + 0.05 * u);
      face(-0.3, 0.1, -0.4, 0);
      if (part === 'dust') {
        // both hands down the trousers, a few times; then one sleeve
        const legs = ss(0, 0.3, at) * (1 - ss(0.95, 1.3, at)),
          arm = ss(0.95, 1.3, at) * (1 - ss(1.6, DUST, at)),
          over = ss(0.95, 1.3, at),
          b = sin(at * 12),
          m0 = this.hand ? 1 : -1;
        put('chest', 0.05 + 0.42 * legs, 0, 0.12 * arm * m0);
        put('head', 0.1 + 0.4 * legs + 0.25 * arm, 0, 0.5 * arm * m0);
        hip = 0.885 - 0.03 * legs;
        for (const s of ['L', 'R']) {
          const m = s === 'L' ? 1 : -1,
            sleeve = (s === 'R') === !!this.hand,
            k = sleeve ? max(legs, arm, ss(0, 0.3, at) * (1 - ss(1.6, DUST, at))) : legs,
            o = sleeve ? over : 0,
            go = (n, a, c) => put(n + s, ...a.map((x, i) => mix(x, c[i], o) * (i ? 1 : m)));
          if (k <= 0) continue;
          put('want' + s, k);
          go('hand', [0.13, -0.53 + 0.07 * b * m, 0.2], [-0.19, -0.17 + 0.05 * b, 0.15]);
          go('dir', [-0.1, -1, 0.15], [-0.85, 0.2, 0.3]);
          go('palm', [-0.25, 0, -1], [-0.3, 0, -1]);
          put('out' + s, 0.35);
          put('grip' + s, 0.1, 0.12, 0.12, 0.15, 0.2);
        }
      }
      put('hip', 0, hip, 0);
    }
    this.tilt[0] = this.pitch;
    this.tilt[1] = this.roll;
    this.tilt[2] = hip + this.high;
    return P;
  }
  // how the limbs lie, u: how far they have come to rest. On the belly the arms lie flat beside the head's end, on the back one knee is drawn up
  spread(put, arms, u) {
    const prone = (1 - cos(this.roll)) / 2;
    arms(mix(0.1, mix(-0.02, -0.12, prone), u), 0.12 + 0.5 * u, mix(0.85, mix(0.2, 0.05, prone), u), 0.03 * u);
    put('footL', 0.1 + 0.05 * u, 0.16 - 0.06 * u, -0.05, -0.4, 0.2);
    put('footR', -0.1 - 0.05 * u, 0.2 + 0.1 * u * (1 - prone), -0.05, -0.4, 0.2);
  }
}

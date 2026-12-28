// Somebody of the street who has been knocked over: carried along, down on the ground, up again, the dust brushed off, and on their way.
// What the body does meanwhile is js/play/hero/tumble.js, the same as for the player. No drawing and no browser here.
//   begin(p, [vx, vz], how)     how: { kind, over, carry } as below; p.fall = { f, t, phase, ... } from now on, until it is over
//   move(p, dt, world)          instead of walking: where they are carried, round walls, not over an edge -> false when they are up again
//   Fallen                      puts the poser of pose.js into the figure
import { Chain } from '../../play/hero/limbs.js';
import { still } from '../../play/hero/pose.js';
import { at, fall, figure, go, slope } from '../../play/hero/tumble.js';
import { BODY, PARENT } from '../../play/hero/rig.js';
import { AT } from './pose.js';

const { sin, cos, abs, hypot, max, min, sqrt, atan2, PI } = Math,
  clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  turnTo = (a) => a - 2 * PI * Math.round(a / (2 * PI)),
  DROP = 0.45; // nobody is thrown off a quay or a platform: a step that high stops them like a wall

export function begin(p, push, { kind = null, over = 0, carry = null } = {}) {
  const f = fall(push, p.yaw, { kind, over, dice: ((p.seed ?? 0.5) * 7919 + (p.falls = (p.falls ?? 0) + 1) * 0.618) % 1 });
  p.fall = {
    f,
    t: 0,
    phase: f.keys ? 'air' : 'brush',
    yaw: p.yaw,
    slowed: 1,
    tilt: [0, 0],
    carry: f.keys && carry?.secs ? carry : null,
  };
  p.act = f.keys ? null : 'stumble';
  p.t = 0;
  p.eyes = null;
  p.with = false;
  p.ring = p.roof = null;
  p.held = f.time + 0.6;
  return f;
}
// a vehicle that hits somebody takes them along for a moment (carry: { v: [vx, vz], secs }), and they are out of its way when it lets go
function pace({ f, carry }, t) {
  const v = go(f, t);
  if (!carry || t > carry.secs + 0.25) return v;
  const k = 1 - max(0, t - carry.secs) / 0.25;
  return [v[0] + (carry.v[0] - v[0]) * k, v[1] + (carry.v[1] - v[1]) * k];
}
/** bx, bz: where their round has them. Moves p.off, p.x, p.y, p.z, p.yaw */
export function move(p, dt, bx, by, bz, world) {
  const s = p.fall,
    { f } = s;
  s.t += dt;
  const was = s.phase,
    now = at(f, s.t),
    // several small steps for a slow machine: nobody goes through a thin wall
    n = max(1, Math.ceil((max(f.speed, s.carry ? hypot(...s.carry.v) : 0) * dt) / 0.2));
  for (let i = 0; i < n; i++) {
    const v = pace(s, s.t - dt + ((i + 0.5) * dt) / n).map((q) => (q * s.slowed * dt) / n);
    if (abs(v[0]) + abs(v[1]) < 1e-5) break;
    const x = p.x + v[0],
      z = p.z + v[1],
      y = world.height ? world.height(x, z, p.y, p.y) : p.y;
    if (p.y - y > DROP) {
      s.slowed = 0;
      break;
    }
    const out = world.push(x, z, 0.32, max(p.y, y) + 0.14, 1.2, PUSH),
      d = hypot(out[0], out[1]);
    p.x = x + out[0];
    p.z = z + out[1];
    // against a wall it is soon over
    if (d > 0.02) s.slowed *= 1 - 0.7 * min(1, d / (hypot(v[0], v[1]) + 1e-6));
    p.y = world.height ? world.height(p.x, p.z, p.y, p.y) : p.y;
  }
  // somebody who lies there is longer than wide: neither head nor feet in a wall
  if (f.keys && s.t > 0.3 && now.phase !== 'up' && now.phase !== 'brush') {
    const a = f.yaw + f.turn;
    for (const l of [0.75, -0.75]) {
      const out = world.push(p.x + sin(a) * l, p.z - cos(a) * l, 0.16, p.y + 0.14, 0.4, PUSH),
        d = hypot(out[0], out[1]),
        k = d > 0.005 ? min(1, (2.6 * dt) / d) : 0;
      ((p.x += out[0] * k), (p.z += out[1] * k));
    }
  }
  p.off[0] = p.x - bx;
  p.off[1] = p.z - bz;
  p.offV[0] = p.offV[1] = 0;
  s.phase = now.phase;
  if (f.keys) {
    if (s.t >= f.land) p.yaw = turnTo(now.facing);
    p.go = p.speed = 0;
    // the ground they lie on is not always level: from head to foot, and across
    if (world.height && s.t >= f.land && was === 'air') {
      const [c, q] = [cos(p.yaw), sin(p.yaw)],
        h = (a, b) => clamp(world.height(p.x + a * q - b * c, p.z - a * c - b * q, p.y) - p.y, -0.4, 0.4); // a ahead, b to their left
      s.tilt = [atan2(h(0.7, 0) - h(-0.7, 0), 1.4), atan2(h(0, 0.4) - h(0, -0.4), 0.8)];
      if (max(abs(s.tilt[0]), abs(s.tilt[1])) > 0.5) s.tilt = [0, 0]; // that is a kerb or a bench
    }
    // begun while they are still coming up: nobody stands to attention first
    if (s.t > f.stands - 0.5 && !s.dusted) ((s.dusted = true), p.do('dust'));
  } else {
    // a stumble: the legs run after the body, forwards or backwards
    const v = hypot(...go(f, s.t)) * s.slowed,
      way = atan2(f.dir[0], -f.dir[1]),
      off = turnTo(way - s.yaw),
      back = abs(off) > PI / 2,
      to = back ? way + PI : way;
    p.yaw = turnTo(p.yaw + clamp(turnTo(to - p.yaw), -6 * dt, 6 * dt));
    p.speed = v;
    p.go += ((v > 0.25 ? 1 : 0) - p.go) * (1 - Math.exp(-9 * dt));
    p.steps += ((back ? -1 : 1) * v * dt) / max(0.5, p.stride || 1.35);
    s.back = back;
  }
  if (!now.over) return true;
  p.fall = null;
  p.calm = 6;
  return false;
}
const PUSH = [0, 0],
  SHUT = AT.face + 3,
  Q = new Float64Array(4);
/** The poser of one person, taken over by the fall: from the walk into it, and back */
export class Fallen {
  constructor(poser) {
    this.poser = poser;
    this.rest = Array.from({ length: poser.rest.length / 3 }, (_, i) => [
      poser.rest[i * 3],
      poser.rest[i * 3 + 1],
      poser.rest[i * 3 + 2],
    ]);
    this.c = new Chain(this.rest);
  }
  /** after poser.set(): P is the pose it was given */
  pose(P, s) {
    const now = at(s.f, s.t, this.poser.yaw);
    if (!now.fig || now.share <= 0) return;
    const { poser } = this,
      { q, p } = poser,
      w = now.share,
      pose = still();
    figure(this, pose, now.fig);
    const [a, b] = s.tilt;
    if (a || b) {
      // about the axis that lies across the slope: ahead higher tips them back, the left higher tips them to the right
      const n = hypot(a, b),
        h = sin(n / 2) / n;
      slope(this, pose, [-a * h, 0, b * h, cos(n / 2)]);
    }
    // the turns of all bones in the space of the body, from the hips outward
    const T = (this.T ??= new Float64Array(BODY * 4)),
      L = pose.q;
    for (let i = 0; i < BODY; i++) {
      const u = PARENT[i];
      if (u < 0) for (let k = 0; k < 4; k++) T[k] = L[k];
      else mul(T, i * 4, T, u * 4, L, i * 4);
      // and as much of it as counts
      let d = 0;
      for (let k = 0; k < 4; k++) d += T[i * 4 + k] * q[i * 4 + k];
      const g = d < 0 ? -w : w;
      let l = 0;
      for (let k = 0; k < 4; k++) l += (Q[k] = q[i * 4 + k] * (1 - w) + T[i * 4 + k] * g) ** 2;
      l = 1 / sqrt(l || 1);
      for (let k = 0; k < 4; k++) q[i * 4 + k] = Q[k] * l;
      if (u < 0) for (let k = 0; k < 3; k++) p[k] = p[k] * (1 - w) + (this.rest[0][k] + pose.at[k]) * w;
      else poser.joint(i);
    }
    poser.soften();
    P[SHUT] = max(P[SHUT], now.shut);
    poser.face(P);
  }
}
const mul = (o, i, a, j, b, k) => {
  const [ax, ay, az, aw] = [a[j], a[j + 1], a[j + 2], a[j + 3]],
    [bx, by, bz, bw] = [b[k], b[k + 1], b[k + 2], b[k + 3]];
  o[i] = aw * bx + ax * bw + ay * bz - az * by;
  o[i + 1] = aw * by - ax * bz + ay * bw + az * bx;
  o[i + 2] = aw * bz + ax * by - ay * bx + az * bw;
  o[i + 3] = aw * bw - ax * bx - ay * by - az * bz;
};

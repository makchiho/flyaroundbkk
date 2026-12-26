// What hangs on the body and swings: hair, straps, tassels. Each chain is a row of small weights on strings, drawn back to its resting
// shape, pulled down, left behind when the body moves off, and kept out of the neck and the back.
import { BONE } from './rig.js';
import { PI, between, clamp, cos, hypot, len, mad, mix, qmul, sin, sub, turn, unit } from './maths.js';

// round things the hair must not enter, in the resting body: bone, middle, radius
const SOLID = [
  ['neck', [0, 1.5, -0.022], 0.066],
  ['chest', [0.062, 1.34, -0.024], 0.106],
  ['chest', [-0.062, 1.34, -0.024], 0.106],
  ['chest', [0.13, 1.405, -0.026], 0.052],
  ['chest', [-0.13, 1.405, -0.026], 0.052],
  ['chest', [0, 1.24, -0.015], 0.118],
];
export class Soft {
  constructor(list, rest) {
    this.rest = rest;
    this.list = list.map((s) => ({
      ...s,
      d: unit(sub(s.tip, s.at)),
      l: len(sub(s.tip, s.at)),
      x: null,
      v: [0, 0, 0],
      q: [0, 0, 0, 1],
      p: s.at,
    }));
    const first = Math.min(...list.map((s) => s.bone));
    for (const s of this.list) {
      s.up = s.parent >= first ? this.list.find((o) => o.bone === s.parent) : null;
      s.deep = s.up ? s.up.deep + 1 : 0;
      s.free = s.free ?? [0.25, 0.62, 0.85][Math.min(s.deep, 2)]; // how far it may leave its resting shape
    }
    this.was = null;
    this.go = [0, 0]; // its speed, evened out
    this.time = 0;
  }
  shift(dx, dz) {
    if (this.was) ((this.was.x += dx), (this.was.z += dz));
  }
  /** F: the frame, already bent; W: { x, y, z, yaw, k } the place of the body; wind: m/s in the scene; wet: 0..1, makes it heavy */
  step(dt, F, W, wind = [0, 0, 0], wet = 0) {
    const { list } = this;
    if (!list.length) return;
    this.time += dt;
    const c = cos(PI - W.yaw),
      s = sin(PI - W.yaw),
      far = !this.was || !dt || hypot(W.x - this.was.x, W.z - this.was.z) > 2 || Math.abs(W.y - this.was.y) > 2,
      body = (x, z) => [x * c - z * s, x * s + z * c];
    let back = null;
    if (!far) {
      // where the weights of the last frame are, seen from the body as it stands now
      const o = this.was,
        go = this.go,
        soon = Math.min(1, dt * 7);
      // it stays behind when the body starts, stops and turns, not while it goes on evenly
      go[0] += ((W.x - o.x) / dt - go[0]) * soon;
      go[1] += ((W.z - o.z) / dt - go[1]) * soon;
      const c0 = cos(PI - o.yaw),
        s0 = sin(PI - o.yaw);
      back = (p) => {
        const wx = o.x + go[0] * dt * 0.88 + (p[0] * c0 + p[2] * s0) * W.k,
          wz = o.z + go[1] * dt * 0.88 + (-p[0] * s0 + p[2] * c0) * W.k,
          [x, z] = body(wx - W.x, wz - W.z);
        return [x / W.k, p[1] + (o.y - W.y) / W.k, z / W.k];
      };
    }
    if (far) this.go = [0, 0];
    this.was = { ...W };
    const balls = SOLID.map(([n, m, r]) => ({ c: F.carry(BONE[n], m), r })),
      w = body(wind[0], wind[2]),
      gust = 0.6 + 0.4 * sin(this.time * 1.9) + 0.25 * sin(this.time * 5.3);
    for (const b of list) {
      const P = b.up ? b.up.q : F.r[b.parent],
        at = b.up ? b.up.x : F.carry(b.parent, b.at),
        lies = turn(P, b.d),
        hangs = unit([lies[0] * 0.35 + b.d[0] * 0.25, -1, lies[2] * 0.35 + b.d[2] * 0.25]),
        tilt = clamp(1.15 - turn(F.r[BONE.head], [0, 1, 0])[1] * 1.15), // the further the head tips, the more it hangs
        goal = unit(mad([lies[0] * (1 - tilt), lies[1] * (1 - tilt), lies[2] * (1 - tilt)], hangs, tilt * 1.2)),
        rest_ = mad(at, goal, b.l);
      if (far || !b.x) {
        b.x = rest_;
        b.v = [0, 0, 0];
      } else {
        const old = back(b.x),
          stiff = mix(210, 38, b.free) * (1 - 0.35 * wet),
          drag = mix(13, 5.5, b.free) + 2 * wet;
        // speeds are kept against the body, half of what the body does is passed on at once: hair is light
        let x = old.map((q, i) => mix(q, b.x[i], 0.45));
        for (let i = 0; i < 3; i++) {
          b.v[i] += ((rest_[i] - x[i]) * stiff - b.v[i] * drag) * dt;
          x[i] += b.v[i] * dt;
        }
        x[0] += w[0] * gust * b.free * 0.028 * dt * (1 - 0.8 * wet) * 6;
        x[2] += w[1] * gust * b.free * 0.028 * dt * (1 - 0.8 * wet) * 6;
        for (const B of balls) {
          const d = sub(x, B.c),
            l = len(d);
          if (l < B.r) x = mad(B.c, d, B.r / l);
        }
        const d = unit(sub(x, at));
        x = mad(at, d, b.l);
        // no further from its resting shape than its place in the chain allows
        const off = Math.acos(clamp(d[0] * goal[0] + d[1] * goal[1] + d[2] * goal[2], -1, 1)),
          most = 0.25 + b.free * 1.1;
        if (off > most) x = mad(at, unit(mad([0, 0, 0], d, most / off).map((q, i) => q + goal[i] * (1 - most / off))), b.l);
        b.x = x;
      }
      b.q = qmul(between(lies, unit(sub(b.x, at))), P);
      F.write(b.bone, b.q, at, b.at);
    }
  }
}

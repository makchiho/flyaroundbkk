// How a body moves, worked out on the processor for the few people close by. The walk is the one of js/traffic/gait.js (same steps, same
// swing, so that nobody changes gait when they come nearer); on top of it come hands that go where they are wanted, faces, fingers, feet
// that find the ground, and everything people do for a living (acts.js). The skeleton is the player's own (js/play/hero/rig.js):
// y up, z the way the person faces, x to their own left. Runs in Node too.
//
//   const p = new Poser(rest)         rest: where the joints are in the resting body (rig.rest)
//   p.set(...)                        what the body does now, see `Pose`
//   p.write(out, at)                  one 3 x 4 matrix per bone, from resting body to scene
import { BONE, PARENT, BODY, SIDES, handFrame } from '../../play/hero/rig.js';
import { exact3, exact4 } from '../../play/len.js';

const { sin, cos, abs, min, max, hypot, atan2, acos, sqrt, floor, PI } = Math,
  TAU = 2 * PI;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const mix = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x));
export const slow = (t) => sin(t) * 0.6 + sin(t * 2.3 + 1.7) * 0.4;
const F = Math.fround,
  fr = (x) => F(x - floor(x));
/** the shaders' own random number */
export const h1 = (p) => {
  p = fr(F(p * 0.1031));
  p = F(p * F(p + 33.33));
  p = F(p * F(p + p));
  return fr(p);
};

// ---- the walk, in the plane of the step: forward, up and the pitch of the foot; lengths of a body 1.70 m tall ----
const rot = (x, y, a, o) => {
  const c = cos(a),
    s = sin(a);
  o[0] = x * c - y * s;
  o[1] = x * s + y * c;
};
const R2 = [0, 0];
// where the ankle is at phase f of a step, seen from under the hip; the ground does not slip under it
function stance(f, S, o) {
  const k = min(S / 1.25, 1.12),
    x = (0.255 - f) * S,
    a = f < 0.07 ? 0.36 * k * (1 - f / 0.07) : f > 0.33 ? -0.98 * k * ((f - 0.33) / 0.27) ** 1.5 : 0,
    v = a > 0 ? 0.055 : -mix(0.115, 0.165, ss(0.15, 0.8, -a));
  rot(v, 0.08, a, R2);
  o[0] = x - v + R2[0];
  o[1] = R2[1];
  o[2] = a;
  return o;
}
const sa = [0, 0, 0],
  sb = [0, 0, 0];
export function tread(f, S, o) {
  f -= floor(f);
  if (f < 0.6) return stance(f, S, o);
  const u = (f - 0.6) / 0.4,
    e = u * u * (3 - 2 * u);
  stance(0.6, S, sa);
  stance(0, S, sb);
  o[0] = mix(sa[0], sb[0], e);
  o[1] = mix(sa[1], sb[1], u) + 0.012 * sin(u * PI);
  o[2] = mix(sa[2], 0, ss(0, 0.5, u)) + sb[2] * ss(0.45, 1, u);
  return o;
}
// the same for a runner: a short stand, then the heel swings up behind
export function dash(f, S, o) {
  f -= floor(f);
  const g = min(f, 0.3),
    a = -1.05 * clamp((g - 0.15) / 0.15) ** 1.5,
    v = -mix(0.115, 0.165, ss(0.15, 0.8, -a));
  rot(v, 0.08, a, R2);
  const x = 0.13 * S - g * S - v + R2[0],
    y = R2[1];
  if (f < 0.3) return ((o[0] = x), (o[1] = y), (o[2] = a), o);
  const u = (f - 0.3) / 0.7,
    e = u * u * (3 - 2 * u);
  o[0] = mix(x, 0.13 * S, e);
  o[1] = mix(y, 0.08, u) + 0.34 * sin(PI * u ** 0.72);
  o[2] = mix(-1.35, 0.12, ss(0.15, 0.95, u));
  return o;
}
/** length of a double step in metres, as in js/mod/people.js; size: 1 = a body 1.70 m tall; narrow: the short steps of a tight skirt */
export const strideOf = (v, size, seed, narrow = 1) =>
  (0.6 + (0.58 * v) / sqrt(size)) * size * (0.95 + 0.1 * h1(F(F(seed) * 7))) * narrow;

// ---- what a pose is made of: one list of numbers, so that any two can be blended ----
const NAMES = [];
const at = {};
const slot = (name, n, v = 0) => {
  at[name] = NAMES.length;
  for (let i = 0; i < n; i++) NAMES.push(Array.isArray(v) ? v[i] : v);
};
slot('hip', 3, [0, 0.9, 0]); // where the hips are, x y z, over the point the person stands on (units of a body 1.70 m tall)
slot('pel', 3); // hips: pitch (forward plus), roll (right side up plus), yaw (to the left plus)
slot('chest', 3); // the same for the chest, over and above the hips
slot('head', 3); // pitch (down plus), roll, yaw, over and above nothing: seen from the body's own front
slot('shrug', 2); // shoulders up: left, right
slot('footL', 5, [0.09, 0.08, 0, 0, 0.12]); // ankle x y z, pitch (toes down minus), yaw outward
slot('footR', 5, [-0.09, 0.08, 0, 0, 0.12]);
slot('knee', 2, 0); // knees outward: left, right, 0 straight ahead .. 1 to the side
for (const s of SIDES) {
  slot('arm' + s, 5, [0, 0.12, 0.2, 0.25, 0]); // swing of a free arm: forward, out, turned in, elbow; turn of the hand
  slot('hand' + s, 3, [0, 1, 0.3]); // where the wrist is wanted, in the space of the chest (0, 0, 0 = between the shoulders)
  slot('want' + s, 1); // how much it is wanted there
  slot('out' + s, 1, 0.3); // elbow: 0 down .. 1 straight out ..
  slot('dir' + s, 3, [0, -1, 0]); // where the fingers point, in the space of the chest
  slot('palm' + s, 3, [0, 0, -1]); // where the palm looks
  slot('grip' + s, 5, [0.15, 0.25, 0.3, 0.35, 0.4]); // thumb, index, middle, ring, little: 0 flat .. 1 fist
}
slot('face', 6); // smile, open mouth, brows (up plus), lids (0 open .. 1 shut), look aside, look down
slot('wink', 1); // the left lid alone
slot('glance', 3); // something looked at for a moment, whatever else they look at: how much, to the left, down
export const SIZE = NAMES.length,
  AT = at,
  REST = Float32Array.from(NAMES);
export const fresh = () => REST.slice();
const set = (P, name, ...v) => {
  const i = at[name];
  for (let k = 0; k < v.length; k++) P[i + k] = v[k];
};
// the same for three numbers, without a list for them
const set3 = (P, i, a, b, c) => {
  P[i] = a;
  P[i + 1] = b;
  P[i + 2] = c;
};
export { set };
/** which numbers belong to the step itself and follow it at once; the others may be eased from one pose into the next */
export const QUICK = new Uint8Array(SIZE);
for (const n of ['hip', 'pel', 'chest', 'footL', 'footR', 'armL', 'armR']) {
  const i = at[n],
    len = { hip: 3, pel: 3, chest: 3, footL: 5, footR: 5, armL: 5, armR: 5 }[n];
  QUICK.fill(1, i, i + len);
}

const f3 = [0, 0, 0];
/**
 * Standing, walking and running. w: { t: clock, seed, go: share of a walk 0..1, run: 0..1, phase: double steps so far, stride: of a body
 * 1.70 m tall, fem, old, still?: how lively somebody stands }
 */
export function gait(P, w) {
  const { t, seed: sd, go: g, phase, stride: S, fem = 0, old = 0, run = 0 } = w,
    k = min(S / 1.25, 1.15) * g,
    a = phase * TAU,
    still = 1 - g,
    q = ss(-0.35, 0.35, slow(t * 0.22 + sd * 90)) * 2 - 1; // the leg that carries the weight, 1 the right one
  let up = (-0.022 - 0.02 * cos(2 * a)) * g - 0.002 * still,
    side = 0.018 * cos(a - 1.9) * g * (1 + 0.5 * fem) + 0.03 * q * still,
    fwd = 0;
  let roll = 0.055 * cos(a - 1.3) * k * (0.7 + 0.7 * fem) + 0.055 * q * still,
    yaw = 0.1 * cos(a) * k;
  let lean = 0.045 * k + 0.24 * old + 0.02,
    cr = -0.02 * cos(a - 1.3) * k - 0.035 * q * still,
    cy = -0.11 * cos(a) * k + 0.05 * slow(t * 0.31 + sd * 50) * still,
    turn = 0.04 * sin(a) * k + still * 0.55 * slow(t * 0.37 + sd * 33) + g * 0.22 * slow(t * 0.29 + sd * 21),
    nod = -0.12 * old + 0.04 + 0.05 * slow(t * 0.4 + sd * 12);
  const wide = 0.018 + 0.03 * h1(sd * 19),
    ahead = (h1(sd * 23) - 0.5) * 0.16;
  for (let e = 0; e < 2; e++) {
    const s = e ? 1 : -1, // right, left
      ph = e ? 0.5 : 0,
      foot = e ? at.footL : at.footR;
    tread(phase + ph, S, f3);
    let z = f3[0],
      y = f3[1],
      p = f3[2];
    if (run > 0) {
      dash(phase + ph, S, f3);
      z = mix(z, f3[0], run);
      y = mix(y, f3[1], run);
      p = mix(p, f3[2], run);
    }
    z = mix(s < 0 ? ahead : -ahead, z, g);
    y = mix(0.08, y, g);
    // walking, the feet fall close to one line
    const x = s * (0.088 + mix(wide, -0.012, g));
    set3(P, foot, x, y, z);
    P[foot + 3] = p * g;
    P[foot + 4] = 0.05 + 0.07 * still;
  }
  if (run > 0) {
    up = mix(up, -0.062 + 0.032 * cos(2 * a - 5.03), run);
    fwd = 0.02 * run;
    lean = mix(lean, 0.13 + 0.2 * old, run);
    cr *= 1 - run;
    cy = mix(cy, -0.17 * cos(a), run);
    turn *= 1 - 0.6 * run;
    nod = mix(nod, -0.02, run);
  }
  set3(P, at.hip, -side, 0.9 + up, fwd);
  set3(P, at.pel, 0, roll, yaw);
  set3(P, at.chest, lean, cr, cy);
  set3(P, at.head, nod, 0.04 * slow(t * 0.23 + sd * 17) * still, turn);
  P[at.knee] = P[at.knee + 1] = 0;
  P[at.shrug] = P[at.shrug + 1] = 0;
  for (let h = 0; h < 2; h++) {
    const s = h ? -1 : 1, // right, left
      arm = h ? at.armL : at.armR,
      own = h1(sd * 43 + s),
      c = cos((phase + (s > 0 ? 0.5 : 0)) * TAU),
      kk = min(S / 1.25, 1.2) * g;
    let f = (0.29 + 0.1 * own) * c * kk + still * (-0.05 + 0.1 * (own - 0.5) + 0.03 * slow(t * 0.5 + own * 40)),
      o = 0.11 + 0.05 * own,
      inn = 0.24,
      e = 0.16 + 0.14 * own + 0.17 * max(0, c) * kk + 0.2 * kk + old * 0.3;
    if (run > 0) {
      f = mix(f, -0.12 + 0.62 * c, run);
      o = mix(o, 0.15, run);
      inn = mix(inn, 0.36, run);
      e = mix(e, 1.55 + 0.22 * c, run);
    }
    set3(P, arm, f, o, inn);
    P[arm + 3] = e;
    P[arm + 4] = 0;
    P[h ? at.wantL : at.wantR] = 0;
    const g0 = h ? at.gripL : at.gripR;
    for (let i = 0; i < 5; i++) P[g0 + i] = mix(0.18 + 0.06 * i + 0.1 * own, 0.72, run);
  }
  // faces are never quite still
  const blink = (t * (0.21 + 0.1 * h1(sd * 5)) + sd * 17) % 1;
  P[at.wink] = P[at.glance] = 0;
  const face = at.face;
  set3(P, face, 0.12 * h1(sd * 3), 0, 0.1 * slow(t * 0.3 + sd * 8));
  set3(P, face + 3, blink > 0.972 ? 1 : 0, 0.5 * slow(t * 0.61 + sd * 44) * still, 0);
  return P;
}

// ---- small maths on plain numbers; quaternions x y z w ----
const Q = (n) => new Float64Array(n);
const qm = (o, oi, a, ai, b, bi) => {
  const ax = a[ai],
    ay = a[ai + 1],
    az = a[ai + 2],
    aw = a[ai + 3],
    bx = b[bi],
    by = b[bi + 1],
    bz = b[bi + 2],
    bw = b[bi + 3];
  o[oi] = aw * bx + ax * bw + ay * bz - az * by;
  o[oi + 1] = aw * by - ax * bz + ay * bw + az * bx;
  o[oi + 2] = aw * bz + ax * by - ay * bx + az * bw;
  o[oi + 3] = aw * bw - ax * bx - ay * by - az * bz;
};
const qv = (o, q, i, x, y, z) => {
  const qx = q[i],
    qy = q[i + 1],
    qz = q[i + 2],
    w = q[i + 3],
    tx = 2 * (qy * z - qz * y),
    ty = 2 * (qz * x - qx * z),
    tz = 2 * (qx * y - qy * x);
  o[0] = x + w * tx + qy * tz - qz * ty;
  o[1] = y + w * ty + qz * tx - qx * tz;
  o[2] = z + w * tz + qx * ty - qy * tx;
  return o;
};
const euler = (o, i, pitch, roll, yaw) => {
  // yaw about y (left plus), then pitch about x (forward plus), then roll about z (right side up plus is a turn towards the left)
  const cy = cos(yaw / 2),
    sy = sin(yaw / 2),
    cx = cos(pitch / 2),
    sx = sin(pitch / 2),
    cz = cos(roll / 2),
    sz = sin(-roll / 2);
  // q = Y * X * Z
  const x = cy * sx,
    y = sy * cx,
    z = -sy * sx,
    w = cy * cx;
  o[i] = x * cz + y * sz;
  o[i + 1] = y * cz - x * sz;
  o[i + 2] = z * cz + w * sz;
  o[i + 3] = w * cz - z * sz;
};
const nlerp = (o, oi, a, ai, b, bi, t) => {
  const d = a[ai] * b[bi] + a[ai + 1] * b[bi + 1] + a[ai + 2] * b[bi + 2] + a[ai + 3] * b[bi + 3],
    s = d < 0 ? -t : t;
  let l = 0;
  for (let k = 0; k < 4; k++) {
    o[oi + k] = a[ai + k] * (1 - t) + b[bi + k] * s;
    l += o[oi + k] ** 2;
  }
  l = 1 / sqrt(l);
  for (let k = 0; k < 4; k++) o[oi + k] *= l;
};
// the same at an even pace: half a turn does not happen all at once in the middle
const slerp = (o, oi, a, ai, b, bi, t) => {
  const d = min(1, abs(a[ai] * b[bi] + a[ai + 1] * b[bi + 1] + a[ai + 2] * b[bi + 2] + a[ai + 3] * b[bi + 3])),
    w = acos(d);
  if (w < 0.02) return nlerp(o, oi, a, ai, b, bi, t);
  // nlerp's own t that gives the same turn
  const x = sin((1 - t) * w),
    y = sin(t * w);
  nlerp(o, oi, a, ai, b, bi, y / (x + y));
};
const norm = (v) => {
  const l = exact3(v[0], v[1], v[2]) || 1;
  v[0] /= l;
  v[1] /= l;
  v[2] /= l;
  return v;
};
const crossTo = (o, a, b) => {
  const x = a[1] * b[2] - a[2] * b[1],
    y = a[2] * b[0] - a[0] * b[2],
    z = a[0] * b[1] - a[1] * b[0];
  o[0] = x;
  o[1] = y;
  o[2] = z;
  return o;
};
// the turn that takes the right-handed frame (a, b, a x b) to (c, d, c x d); all unit vectors, b square to a, d square to c
const m9 = Q(9),
  e1 = Q(3),
  e2 = Q(3);
const frames = (o, i, a, b, c, d) => {
  crossTo(e1, a, b);
  crossTo(e2, c, d);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) m9[r * 3 + k] = c[r] * a[k] + d[r] * b[k] + e2[r] * e1[k];
  const a0 = m9[0],
    a1 = m9[1],
    a2 = m9[2],
    b0 = m9[3],
    b1 = m9[4],
    b2 = m9[5],
    c0 = m9[6],
    c1 = m9[7],
    c2 = m9[8],
    tr = a0 + b1 + c2;
  let x, y, z, w;
  if (tr > 0) {
    const s = sqrt(tr + 1) * 2;
    w = s / 4;
    x = (c1 - b2) / s;
    y = (a2 - c0) / s;
    z = (b0 - a1) / s;
  } else if (a0 > b1 && a0 > c2) {
    const s = sqrt(1 + a0 - b1 - c2) * 2;
    w = (c1 - b2) / s;
    x = s / 4;
    y = (a1 + b0) / s;
    z = (a2 + c0) / s;
  } else if (b1 > c2) {
    const s = sqrt(1 + b1 - a0 - c2) * 2;
    w = (a2 - c0) / s;
    x = (a1 + b0) / s;
    y = s / 4;
    z = (b2 + c1) / s;
  } else {
    const s = sqrt(1 + c2 - a0 - b1) * 2;
    w = (b0 - a1) / s;
    x = (a2 + c0) / s;
    y = (b2 + c1) / s;
    z = s / 4;
  }
  o[i] = x;
  o[i + 1] = y;
  o[i + 2] = z;
  o[i + 3] = w;
};
const axisTurn = (o, i, v, ang) => {
  const s = sin(ang / 2);
  o[i] = v[0] * s;
  o[i + 1] = v[1] * s;
  o[i + 2] = v[2] * s;
  o[i + 3] = cos(ang / 2);
};

const { hips, spine1, spine2, chest, neck, head, jaw } = BONE,
  B2 = (n) => [BONE[n + 'L'], BONE[n + 'R']],
  CLAV = B2('clav'),
  ARM = B2('arm'),
  ARMT = B2('armT'),
  FORE = B2('fore'),
  FORET = B2('foreT'),
  HANDB = B2('hand'),
  THIGH = B2('thigh'),
  THIGHT = B2('thighT'),
  SHIN = B2('shin'),
  FOOT = B2('foot'),
  TOE = B2('toe'),
  MIDARM = B2('midArm'),
  MIDELBOW = B2('midElbow'),
  MIDTHIGH = B2('midThigh'),
  MIDKNEE = B2('midKnee'),
  EYES = B2('eye'),
  LIDS = B2('lid'),
  BROWS = B2('brow'),
  SMILES = B2('smile'),
  DIGITS = SIDES.map((s) => ['thumb', 'index', 'middle', 'ring', 'little'].map((f) => [0, 1, 2].map((i) => BONE[f + i + s])));

// the resting hand, left; the right one is its mirror image
const HF = handFrame(),
  mirror = (v, s) => (s ? [-v[0], v[1], v[2]] : [...v]);

export class Poser {
  constructor(rest, tall = 1.72, detail = 2) {
    this.rest = Float64Array.from(rest.flat()); // joints of the resting body
    this.gaze = [0, 0]; // how far the eyes are turned: to the left, up
    this.q = Q(BODY * 4); // turn of each bone in the scene
    this.p = Q(BODY * 3); // where its joint is
    this.k = 1.72 / 1.7; // poses are given for a body of 1.70 m, the skeleton is one of 1.72 m ...
    this.scale = tall / 1.72; // ... and the whole of it is made larger or smaller
    this.detail = detail; // 2 fingers and face, 1 none
    const V = (b) => [this.rest[b * 3], this.rest[b * 3 + 1], this.rest[b * 3 + 2]],
      D = (a, b) => norm([0, 1, 2].map((i) => this.rest[b * 3 + i] - this.rest[a * 3 + i])),
      L = (a, b) => hypot(...[0, 1, 2].map((i) => this.rest[b * 3 + i] - this.rest[a * 3 + i]));
    this.side = [0, 1].map((s) => {
      const u = D(ARM[s], FORE[s]),
        f = D(FORE[s], HANDB[s]),
        hinge = norm(crossTo([0, 0, 0], u, [0, 0, 1])), // bending the elbow brings the lower arm forward
        hf = norm(crossTo([0, 0, 0], f, [0, 0, 1])),
        t = D(THIGH[s], SHIN[s]),
        c = D(SHIN[s], FOOT[s]),
        side = [1, 0, 0],
        sq = (v, n) => {
          const d = v[0] * n[0] + v[1] * n[1] + v[2] * n[2];
          return norm([v[0] - n[0] * d, v[1] - n[1] * d, v[2] - n[2] * d]);
        };
      return {
        u, f, hinge, hf,
        lu: L(ARM[s], FORE[s]), lf: L(FORE[s], HANDB[s]),
        ha: mirror(HF.a, s), hc: mirror(HF.c, s), hb: mirror(HF.b, s),
        t, c, th: sq(side, t), ch: sq(side, c), lt: L(THIGH[s], SHIN[s]), lc: L(SHIN[s], FOOT[s]),
      }; // prettier-ignore
    });
    this.V = V;
    this.ankle = this.rest[FOOT[0] * 3 + 1]; // height of the ankle over the sole
    this.sh = 0.5 * (this.rest[ARM[0] * 3 + 1] + this.rest[ARM[1] * 3 + 1]);
    this.legs = this.side[0].lt + this.side[0].lc;
  }
  // puts a bone where its parent takes it, with the turn it already has
  joint(b) {
    const a = PARENT[b],
      r = this.rest,
      o = this.p;
    qv(T, this.q, a * 4, r[b * 3] - r[a * 3], r[b * 3 + 1] - r[a * 3 + 1], r[b * 3 + 2] - r[a * 3 + 2]);
    o[b * 3] = o[a * 3] + T[0];
    o[b * 3 + 1] = o[a * 3 + 1] + T[1];
    o[b * 3 + 2] = o[a * 3 + 2] + T[2];
  }
  copy(b, a) {
    for (let k = 0; k < 4; k++) this.q[b * 4 + k] = this.q[a * 4 + k];
    this.joint(b);
  }
  /**
   * P: a pose (see `slot` above). x, y, z, yaw: where the person stands in the scene and which way they look (0 north, clockwise).
   * lift: [left, right] how much higher or lower than y the ground is under each foot; tilt: lying or falling, a turn about the ground
   */
  set(P, x, y, z, yaw, lift = null, tilt = null) {
    const q = this.q,
      p = this.p,
      k = this.k,
      kl = this.legs / 0.815; // legs: the pose knows lengths of .43 and .39
    // everything is worked out standing at 0, 0 looking along +z, and turned into the scene at the end
    if (lift) lift = [lift[0] / this.scale, lift[1] / this.scale];
    this.x = x;
    this.y = y;
    this.z = z;
    this.yaw = yaw;
    let i = at.hip;
    const kh = kl / k; // short legs carry the hips lower
    p[hips * 3] = P[i] * k;
    p[hips * 3 + 1] = this.rest[hips * 3 + 1] + (P[i + 1] - 0.9) * k * kh;
    p[hips * 3 + 2] = P[i + 2] * k + this.rest[hips * 3 + 2];
    if (lift) p[hips * 3 + 1] += min(lift[0], lift[1]); // on stairs the lower leg has to reach its step; the upper one bends
    i = at.pel;
    euler(q, hips * 4, P[i], P[i + 1], P[i + 2]);
    // the spine takes the bend of the chest in three parts
    const c = at.chest,
      pit = P[c],
      rol = P[c + 1] - P[i + 1],
      yw = P[c + 2] - P[i + 2];
    let was = hips;
    for (const [b, s] of SPINE) {
      euler(A, 0, pit * s, rol * s, yw * s);
      qm(q, b * 4, q, was * 4, A, 0);
      this.joint(b);
      was = b;
    }
    // the head looks where it is told, whatever the chest does; the neck goes half way
    const h = at.head;
    euler(A, 0, clamp(P[h], -0.9, 1.1), P[h + 1], clamp(P[h + 2], -1.35 + P[c + 2], 1.35 + P[c + 2]));
    nlerp(q, neck * 4, q, chest * 4, A, 0, 0.45);
    this.joint(neck);
    for (let n = 0; n < 4; n++) q[head * 4 + n] = A[n];
    this.joint(head);
    for (let s = 0; s < 2; s++) this.arm(P, s);
    for (let s = 0; s < 2; s++) this.leg(P, s, lift ? lift[s] : 0);
    this.face(P);
    this.tilt = tilt;
  }
  arm(P, s) {
    const q = this.q,
      p = this.p,
      k = this.k,
      S = this.side[s],
      m = s ? -1 : 1, // to the own left plus
      n = SIDES[s],
      i = at['arm' + n],
      want = P[at['want' + n]],
      a = ARM[s];
    // free swing: hanging down, taken out, swung forward
    const fw = P[i],
      out = P[i + 1],
      inn = P[i + 2],
      el = P[i + 3];
    // wrist of the free arm in the space of the chest, over the shoulder joint
    const dir = D1,
      x0 = sin(out) * m,
      y0 = -cos(out);
    dir[0] = x0;
    dir[1] = y0 * cos(fw);
    dir[2] = -y0 * sin(fw);
    // the elbow bends about an axis to the side that is turned in
    HI[0] = -cos(inn);
    HI[1] = 0;
    HI[2] = -sin(inn) * m;
    const d = HI[0] * dir[0] + HI[1] * dir[1] + HI[2] * dir[2];
    for (let j = 0; j < 3; j++) HI[j] -= dir[j] * d;
    norm(HI);
    turnAbout(D2, dir, HI, el);
    // the shoulder rises a little with the arm
    const wy = want > 0 ? P[at['hand' + n] + 1] : -0.4,
      wx = want > 0 ? P[at['hand' + n]] * m : 0.2,
      shrug = P[at.shrug + s] + want * 0.35 * ss(-0.15, 0.35, wy) + max(0, out - 0.9) * 0.25,
      fore = want * 0.22 * ss(0.15, -0.12, wx) + 0.12 * fw;
    euler(A, 0, 0, shrug * -m, -fore * m);
    qm(q, CLAV[s] * 4, q, chest * 4, A, 0);
    this.joint(CLAV[s]);
    this.copy(a, CLAV[s]); // for the place of the joint
    const sx = p[a * 3],
      sy = p[a * 3 + 1],
      sz = p[a * 3 + 2];
    qv(W1, q, chest * 4, dir[0] * S.lu + D2[0] * S.lf, dir[1] * S.lu + D2[1] * S.lf, dir[2] * S.lu + D2[2] * S.lf);
    W1[0] += sx;
    W1[1] += sy;
    W1[2] += sz;
    qv(EH, q, chest * 4, dir[0], dir[1], dir[2]); // where the elbow would hang
    if (want > 0) {
      const j = at['hand' + n],
        o = this.chestPoint(P[j], P[j + 1], P[j + 2]);
      // on an arc round the shoulder rather than straight through the body
      // (between the back and the breast it passes beside the ribs)
      const by = 0.6 * clamp(o[2] - W1[2] - 0.16, 0, 0.25) * sin(PI * want) * m;
      for (let e = 0; e < 3; e++) W1[e] = mix(W1[e], o[e], want);
      W1[0] += by;
      const sw = P[at['out' + n]],
        hx = sin(sw * 1.7) * m,
        hy = -cos(sw * 1.7);
      qv(T, q, chest * 4, hx, hy, -0.35);
      for (let e = 0; e < 3; e++) EH[e] = mix(EH[e], T[e], want);
      norm(EH);
    }
    // two bones, one hinge
    let dx = W1[0] - sx,
      dy = W1[1] - sy,
      dz = W1[2] - sz,
      l = exact3(dx, dy, dz) || 1e-6;
    const L = clamp(l, 0.09 * k, (S.lu + S.lf) * 0.998);
    dx /= l;
    dy /= l;
    dz /= l;
    const e = clamp((S.lu * S.lu + L * L - S.lf * S.lf) / (2 * S.lu * L), -1, 1),
      g = sqrt(max(0, 1 - e * e)),
      along = EH[0] * dx + EH[1] * dy + EH[2] * dz;
    N1[0] = EH[0] - dx * along;
    N1[1] = EH[1] - dy * along;
    N1[2] = EH[2] - dz * along;
    if (exact3(N1[0], N1[1], N1[2]) < 1e-3) qv(N1, q, chest * 4, 0, 0, -1);
    norm(N1);
    U[0] = dx * e + N1[0] * g;
    U[1] = dy * e + N1[1] * g;
    U[2] = dz * e + N1[2] * g; // upper arm
    const ex = sx + U[0] * S.lu,
      ey = sy + U[1] * S.lu,
      ez = sz + U[2] * S.lu;
    V1[0] = sx + dx * L - ex;
    V1[1] = sy + dy * L - ey;
    V1[2] = sz + dz * L - ez;
    norm(V1); // lower arm
    crossTo(H1, U, V1);
    if (exact3(H1[0], H1[1], H1[2]) < 0.05) {
      // nearly straight: the hinge follows from the side the elbow looks to
      crossTo(H1, N1, V1);
      H1[0] = -H1[0];
      H1[1] = -H1[1];
      H1[2] = -H1[2];
    }
    norm(H1);
    square(H1, U);
    frames(q, ARMT[s] * 4, S.u, S.hinge, U, H1);
    // near the shoulder the arm has only half of the turn about its own length
    swing(q, a * 4, q, CLAV[s] * 4, S.u, U);
    nlerp(q, a * 4, q, a * 4, q, ARMT[s] * 4, 0.5);
    this.joint(ARMT[s]);
    square(H1, V1);
    frames(q, FORE[s] * 4, S.f, S.hf, V1, H1);
    p[FORE[s] * 3] = ex;
    p[FORE[s] * 3 + 1] = ey;
    p[FORE[s] * 3 + 2] = ez;
    p[ARMT[s] * 3] = mix(sx, ex, 0.5);
    p[ARMT[s] * 3 + 1] = mix(sy, ey, 0.5);
    p[ARMT[s] * 3 + 2] = mix(sz, ez, 0.5);
    // the hand: with the lower arm, turned about it, or as it is wanted
    const hb = HANDB[s];
    axisTurn(A, 0, V1, P[i + 4] * m);
    qm(q, hb * 4, A, 0, q, FORE[s] * 4);
    if (want > 0) {
      const j = at['dir' + n],
        c = at['palm' + n];
      qv(DW, q, chest * 4, P[j], P[j + 1], P[j + 2]);
      norm(DW);
      qv(PW, q, chest * 4, P[c], P[c + 1], P[c + 2]);
      // the wrist bends only so far
      const b = DW[0] * V1[0] + DW[1] * V1[1] + DW[2] * V1[2];
      if (b < 0.35) {
        const u = clamp((0.35 - b) / (1.35 - b));
        for (let r = 0; r < 3; r++) DW[r] = mix(DW[r], V1[r], u);
        norm(DW);
      }
      square(PW, DW);
      frames(B, 0, S.ha, S.hc, DW, PW);
      slerp(q, hb * 4, q, hb * 4, B, 0, want);
    }
    p[hb * 3] = ex + V1[0] * S.lf;
    p[hb * 3 + 1] = ey + V1[1] * S.lf;
    p[hb * 3 + 2] = ez + V1[2] * S.lf;
    // the lower arm shares the turn of the hand along its length
    // (as far as an arm turns: beyond that the count would leap from one side to the other, and the whole arm with it)
    let tw = twistOf(q, FORE[s] * 4, hb * 4, V1);
    tw *= 1 - ss(2.2, 3.1, abs(tw));
    axisTurn(A, 0, V1, tw * 0.72);
    qm(q, FORET[s] * 4, A, 0, q, FORE[s] * 4);
    axisTurn(A, 0, V1, tw * 0.22);
    qm(q, FORE[s] * 4, A, 0, q, FORE[s] * 4);
    for (let r = 0; r < 3; r++) p[FORET[s] * 3 + r] = mix(p[FORE[s] * 3 + r], p[hb * 3 + r], 0.5);
    this.half(MIDARM[s], CLAV[s], a);
    this.half(MIDELBOW[s], ARMT[s], FORE[s]);
    this.fingers(P, s);
  }
  /** the bones between the joints, after somebody else has turned the limbs (fallen.js): the turn of a hand or a thigh is shared out along it */
  soften() {
    const { q, p } = this;
    for (let s = 0; s < 2; s++) {
      const S = this.side[s];
      for (const [up, bone, far, mid, low, axis] of [
        [CLAV[s], ARM[s], ARMT[s], MIDARM[s], FORE[s], S.u],
        [hips, THIGH[s], THIGHT[s], MIDTHIGH[s], SHIN[s], S.t],
      ]) {
        for (let k = 0; k < 4; k++) q[far * 4 + k] = q[bone * 4 + k];
        qv(U, q, bone * 4, axis[0], axis[1], axis[2]);
        swing(q, bone * 4, q, up * 4, axis, U);
        nlerp(q, bone * 4, q, bone * 4, q, far * 4, 0.5);
        for (let r = 0; r < 3; r++) p[far * 3 + r] = mix(p[bone * 3 + r], p[low * 3 + r], 0.5);
        this.half(mid, up, bone);
      }
      const f = FORE[s] * 4,
        h = HANDB[s] * 4;
      qv(V1, q, f, S.f[0], S.f[1], S.f[2]);
      let tw = twistOf(q, f, h, V1);
      tw *= 1 - ss(2.2, 3.1, abs(tw));
      axisTurn(A, 0, V1, tw * 0.72);
      qm(q, FORET[s] * 4, A, 0, q, f);
      axisTurn(A, 0, V1, tw * 0.22);
      qm(q, f, A, 0, q, f);
      for (let r = 0; r < 3; r++) p[FORET[s] * 3 + r] = mix(p[FORE[s] * 3 + r], p[HANDB[s] * 3 + r], 0.5);
      this.half(MIDELBOW[s], ARMT[s], FORE[s]);
      this.half(MIDKNEE[s], THIGHT[s], SHIN[s]);
    }
  }
  half(b, a, c) {
    nlerp(this.q, b * 4, this.q, a * 4, this.q, c * 4, 0.5);
    for (let r = 0; r < 3; r++) this.p[b * 3 + r] = this.p[c * 3 + r];
  }
  fingers(P, s) {
    const q = this.q,
      hb = HANDB[s],
      m = s ? -1 : 1,
      S = this.side[s],
      g = at['grip' + SIDES[s]];
    // the thumb comes across the palm and closes on the others
    for (let r = 0; r < 3; r++) TH[r] = S.ha[r] * 0.75 - S.hc[r] * 0.25 + S.hb[r] * 0.25;
    norm(TH);
    // thirty bones a person and picture: nothing is made anew here, and the turn is written out because a number handed on becomes an object
    for (let f = 0; f < 5; f++) {
      const c = this.detail > 1 ? P[g + f] : 0.35;
      let was = hb;
      for (let j = 0; j < 3; j++) {
        const b = DIGITS[s][f][j],
          v = f ? S.hb : j ? S.hc : TH,
          a = f ? (c * CURL[j] - 0.1) * -m : j ? c * THUMB[j] * -m : c * 0.95 * m,
          n = sin(a / 2);
        A[0] = v[0] * n;
        A[1] = v[1] * n;
        A[2] = v[2] * n;
        A[3] = cos(a / 2);
        qm(q, b * 4, q, was * 4, A, 0);
        this.joint(b);
        was = b;
      }
    }
  }
  leg(P, s, lift) {
    const q = this.q,
      p = this.p,
      k = this.k,
      S = this.side[s],
      m = s ? -1 : 1,
      i = at['foot' + SIDES[s]],
      t = THIGH[s],
      c = SHIN[s],
      ft = FOOT[s];
    this.copy(t, hips);
    const hx = p[t * 3],
      hy = p[t * 3 + 1],
      hz = p[t * 3 + 2],
      kl = this.legs / 0.815;
    const fx = P[i] * k,
      fy = (P[i + 1] - 0.08) * kl + this.ankle + lift,
      fz = P[i + 2] * kl;
    let dx = fx - hx,
      dy = fy - hy,
      dz = fz - hz,
      l = exact3(dx, dy, dz) || 1e-6;
    const L = clamp(l, 0.16 * k, (S.lt + S.lc) * 0.9995);
    dx /= l;
    dy /= l;
    dz /= l;
    const e = clamp((S.lt * S.lt + L * L - S.lc * S.lc) / (2 * S.lt * L), -1, 1),
      g = sqrt(max(0, 1 - e * e)),
      o = P[at.knee + s] * 1.35 + P[i + 4] * 0.35;
    // the knee looks forward, or outwards when sitting on the ground
    qv(K, q, hips * 4, sin(o) * m, 0.05, cos(o));
    const a = K[0] * dx + K[1] * dy + K[2] * dz;
    N1[0] = K[0] - dx * a;
    N1[1] = K[1] - dy * a;
    N1[2] = K[2] - dz * a;
    norm(N1);
    for (let r = 0; r < 3; r++) U[r] = (r ? (r > 1 ? dz : dy) : dx) * e + N1[r] * g;
    p[c * 3] = hx + U[0] * S.lt;
    p[c * 3 + 1] = hy + U[1] * S.lt;
    p[c * 3 + 2] = hz + U[2] * S.lt;
    V1[0] = hx + dx * L - p[c * 3];
    V1[1] = hy + dy * L - p[c * 3 + 1];
    V1[2] = hz + dz * L - p[c * 3 + 2];
    norm(V1);
    // the hinge of the knee lies to the left of the way it looks
    D1[0] = dx;
    D1[1] = dy;
    D1[2] = dz;
    crossTo(H1, N1, D1);
    norm(H1);
    square(H1, U);
    frames(q, THIGHT[s] * 4, S.t, S.th, U, H1);
    swing(q, t * 4, q, hips * 4, S.t, U);
    nlerp(q, t * 4, q, t * 4, q, THIGHT[s] * 4, 0.5);
    for (let r = 0; r < 3; r++) p[THIGHT[s] * 3 + r] = mix(p[t * 3 + r], p[c * 3 + r], 0.45);
    square(H1, V1);
    frames(q, c * 4, S.c, S.ch, V1, H1);
    for (let r = 0; r < 3; r++) p[ft * 3 + r] = p[c * 3 + r] + V1[r] * S.lc;
    // the foot: flat on the ground but for its pitch, toes out; a foot far off the ground hangs from the shin
    euler(q, ft * 4, -P[i + 3], 0, P[i + 4] * m + 0.3 * P[at.pel + 2] + P[at.knee + s] * m * 0.9);
    this.joint(TOE[s]);
    const bend = clamp(-P[i + 3], 0, 0.75);
    axisTurn(A, 0, X1, -bend * 0.9);
    qm(q, TOE[s] * 4, q, ft * 4, A, 0);
    this.half(MIDTHIGH[s], hips, t);
    this.half(MIDKNEE[s], THIGHT[s], c);
  }
  face(P) {
    const q = this.q,
      i = at.face,
      [smile, open, brow, shut, aside, down] = [P[i], P[i + 1], P[i + 2], P[i + 3], P[i + 4], P[i + 5]];
    this.gaze[0] = clamp(aside, -1, 1) * 0.45;
    this.gaze[1] = -clamp(down, -0.5, 0.5) * 0.8;
    axisTurn(A, 0, X1, open * 0.3);
    qm(q, jaw * 4, q, head * 4, A, 0);
    this.joint(jaw);
    for (let s = 0; s < 2; s++) {
      euler(A, 0, clamp(down, -0.5, 0.5) * 0.8, 0, clamp(aside, -1, 1) * 0.45);
      qm(q, EYES[s] * 4, q, head * 4, A, 0);
      this.joint(EYES[s]);
      axisTurn(A, 0, X1, clamp(shut + smile * 0.12 + max(0, down) * 0.3 + (s ? 0 : P[at.wink]), 0, 1) * 0.75);
      qm(q, LIDS[s] * 4, q, head * 4, A, 0);
      this.joint(LIDS[s]);
      this.copy(BONE['sag' + SIDES[s]], head);
      this.copy(BROWS[s], head);
      this.copy(SMILES[s], head);
      // brows go up, the corners of the mouth out and up
      const m = s ? -1 : 1;
      this.nudge(BROWS[s], 0, brow * 0.006, 0);
      this.nudge(SMILES[s], m * smile * 0.006, smile * 0.0055 - max(0, -smile) * 0.004, -smile * 0.003);
    }
  }
  nudge(b, x, y, z) {
    qv(T, this.q, head * 4, x * this.k, y * this.k, z * this.k);
    for (let r = 0; r < 3; r++) this.p[b * 3 + r] += T[r];
  }
  /** a point of the chest's own space (metres of a body 1.70 m tall, from between the shoulders) to the space of the body */
  chestPoint(x, y, z) {
    const r = this.rest,
      k = this.k;
    qv(CP, this.q, chest * 4, x * k - r[chest * 3], y * k + this.sh - r[chest * 3 + 1], z * k - r[chest * 3 + 2]);
    for (let e = 0; e < 3; e++) CP[e] += this.p[chest * 3 + e];
    return CP;
  }
  /** where a point of the resting body that hangs on bone b is now, in the scene */
  point(b, x, y, z, out = [0, 0, 0]) {
    const r = this.rest;
    qv(out, this.q, b * 4, x - r[b * 3], y - r[b * 3 + 1], z - r[b * 3 + 2]);
    for (let e = 0; e < 3; e++) out[e] += this.p[b * 3 + e];
    return this.toScene(out);
  }
  toScene(v) {
    const c = -cos(this.yaw) * this.scale, // +z of the body looks along -z of the scene (north) at yaw 0
      s = sin(this.yaw) * this.scale,
      x = v[0],
      z = v[2];
    v[0] = this.x + x * c + z * s;
    v[1] = this.y + v[1] * this.scale;
    v[2] = this.z - x * s + z * c;
    return v;
  }
  /** how far the arms and the thighs are raised, left and right, 0..1: clothes fold with them */
  folds(out = [0, 0, 0, 0]) {
    const { p, q } = this;
    for (let s = 0; s < 2; s++) {
      const S = this.side[s],
        up = (a, b, l, x, y, z) => {
          qv(T, q, a * 4, x, y, z);
          return (
            ((p[b[0] * 3] - p[b[1] * 3]) * T[0] +
              (p[b[0] * 3 + 1] - p[b[1] * 3 + 1]) * T[1] +
              (p[b[0] * 3 + 2] - p[b[1] * 3 + 2]) * T[2]) /
            l
          );
        };
      out[s] = clamp((up(chest, [FORE[s], ARM[s]], S.lu, 0, 1, 0) + 0.95) / 1.05);
      out[2 + s] = clamp(up(hips, [SHIN[s], THIGH[s]], S.lt, 0, 0, 1));
    }
    return out;
  }
  /** rows of 3 x 4 for each bone: out[at + b * 12 ...], from a point of the resting body to the scene less (ox, oy, oz) */
  write(out, o0, ox = 0, oy = 0, oz = 0, count = BODY) {
    const { q, p, rest } = this,
      k = this.scale,
      cy = -cos(this.yaw) * k,
      sy = sin(this.yaw) * k;
    for (let b = 0; b < count; b++) {
      const x = q[b * 4],
        y = q[b * 4 + 1],
        z = q[b * 4 + 2],
        w = q[b * 4 + 3],
        m00 = 1 - 2 * (y * y + z * z),
        m01 = 2 * (x * y - z * w),
        m02 = 2 * (x * z + y * w),
        m10 = 2 * (x * y + z * w),
        m11 = 1 - 2 * (x * x + z * z),
        m12 = 2 * (y * z - x * w),
        m20 = 2 * (x * z - y * w),
        m21 = 2 * (y * z + x * w),
        m22 = 1 - 2 * (x * x + y * y),
        rx = rest[b * 3],
        ry = rest[b * 3 + 1],
        rz = rest[b * 3 + 2],
        tx = p[b * 3] - (m00 * rx + m01 * ry + m02 * rz),
        ty = p[b * 3 + 1] - (m10 * rx + m11 * ry + m12 * rz),
        tz = p[b * 3 + 2] - (m20 * rx + m21 * ry + m22 * rz),
        i = o0 + b * 12;
      out[i] = cy * m00 + sy * m20;
      out[i + 1] = cy * m01 + sy * m21;
      out[i + 2] = cy * m02 + sy * m22;
      out[i + 3] = cy * tx + sy * tz + this.x - ox;
      out[i + 4] = m10 * k;
      out[i + 5] = m11 * k;
      out[i + 6] = m12 * k;
      out[i + 7] = ty * k + this.y - oy;
      out[i + 8] = cy * m20 - sy * m00;
      out[i + 9] = cy * m21 - sy * m01;
      out[i + 10] = cy * m22 - sy * m02;
      out[i + 11] = cy * tz - sy * tx + this.z - oz;
    }
  }
}
// how far the three joints of a finger close, and those of the thumb
const CURL = Float64Array.of(1.35, 1.75, 1.1),
  THUMB = Float64Array.of(0, 0.55, 0.8);
const SPINE = [
    [spine1, 0.3],
    [spine2, 0.35],
    [chest, 0.35],
  ],
  T = Q(3), A = Q(4), B = Q(4), D1 = Q(3), D2 = Q(3), HI = Q(3), W1 = Q(3), EH = Q(3), N1 = Q(3), U = Q(3), V1 = Q(3), H1 = Q(3),
  DW = Q(3), PW = Q(3), TH = Q(3), K = Q(3), CP = Q(3), X1 = [1, 0, 0]; // prettier-ignore
// v turned about the unit axis h
function turnAbout(o, v, h, a) {
  const c = cos(a),
    s = sin(a),
    d = (v[0] * h[0] + v[1] * h[1] + v[2] * h[2]) * (1 - c);
  const x = v[0] * c + (h[1] * v[2] - h[2] * v[1]) * s + h[0] * d,
    y = v[1] * c + (h[2] * v[0] - h[0] * v[2]) * s + h[1] * d,
    z = v[2] * c + (h[0] * v[1] - h[1] * v[0]) * s + h[2] * d;
  o[0] = x;
  o[1] = y;
  o[2] = z;
}
// makes v square to the unit vector n
function square(v, n) {
  const d = v[0] * n[0] + v[1] * n[1] + v[2] * n[2];
  v[0] -= n[0] * d;
  v[1] -= n[1] * d;
  v[2] -= n[2] * d;
  return norm(v);
}
// the shortest turn that brings the bone, whose resting direction is r and whose parent is turned by a, to point along u
const S1 = Q(3),
  S2 = Q(4);
function swing(o, oi, a, ai, r, u) {
  qv(S1, a, ai, r[0], r[1], r[2]);
  const d = S1[0] * u[0] + S1[1] * u[1] + S1[2] * u[2];
  if (d < -0.999) return void nlerp(o, oi, a, ai, a, ai, 0);
  crossTo(S2, S1, u);
  S2[3] = 1 + d;
  const l = 1 / exact4(S2[0], S2[1], S2[2], S2[3]);
  for (let k = 0; k < 4; k++) S2[k] *= l;
  qm(o, oi, S2, 0, a, ai);
}
// how far bone b is turned about the unit vector v against bone a
function twistOf(q, a, b, v) {
  // b * a^-1
  const ax = -q[a],
    ay = -q[a + 1],
    az = -q[a + 2],
    aw = q[a + 3],
    bx = q[b],
    by = q[b + 1],
    bz = q[b + 2],
    bw = q[b + 3];
  let x = bw * ax + bx * aw + by * az - bz * ay,
    y = bw * ay - bx * az + by * aw + bz * ax,
    z = bw * az + bx * ay - by * ax + bz * aw,
    w = bw * aw - bx * ax - by * ay - bz * az;
  const d = x * v[0] + y * v[1] + z * v[2],
    t = 2 * atan2(d, w);
  return t - TAU * Math.round(t / TAU);
}

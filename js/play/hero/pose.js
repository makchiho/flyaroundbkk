// From turned joints to matrices for the skin. A pose is one quaternion per bone, measured from the resting body in its parent's frame,
// and where the hips are. Runs in Node too.
import { BODY, BONE, COUNT, PARENT, ARM_DIR, SIDES } from './rig.js';
import { qmul, slerp, sub, turn, unit } from './maths.js';

/** a pose at rest: { q: 4 numbers per bone, at: place of the hips against their resting place, root: turn of the whole } */
export const still = () => {
  const q = new Float32Array(BODY * 4);
  for (let i = 0; i < BODY; i++) q[i * 4 + 3] = 1;
  return { q, at: [0, 0, 0] };
};
export const get = (p, n) => {
  const i = BONE[n] * 4;
  return [p.q[i], p.q[i + 1], p.q[i + 2], p.q[i + 3]];
};
export const set = (p, n, v) => p.q.set(v, BONE[n] * 4);
/** the part of a turn that goes round the unit vector d */
export const twistOf = (q, d) => {
  const k = q[0] * d[0] + q[1] * d[1] + q[2] * d[2],
    l = Math.hypot(k, q[3]) || 1,
    s = q[3] < 0 ? -1 : 1;
  return [(d[0] * k * s) / l, (d[1] * k * s) / l, (d[2] * k * s) / l, (q[3] * s) / l];
};
const WHOLE = Object.fromEntries(SIDES.flatMap((s) => ['arm', 'thigh'].map((n) => [BONE[n + s], BONE[n + 'T' + s]])));
const inv = (q) => [-q[0], -q[1], -q[2], q[3]],
  ONE = [0, 0, 0, 1];

/** The skeleton of one body, ready to be posed: out.m holds 3 rows of 4 for each bone, out.p and out.r where and how each one stands */
export class Frame {
  constructor(rest) {
    this.rest = rest;
    this.m = new Float32Array(COUNT * 12);
    this.p = rest.map((r) => r.slice());
    this.r = rest.map(() => [0, 0, 0, 1]);
    const d = (a, b) => unit(sub(rest[BONE[b]], rest[BONE[a]]));
    this.axis = {};
    for (const s of SIDES) {
      this.axis['arm' + s] = s === 'L' ? ARM_DIR : [-ARM_DIR[0], ARM_DIR[1], ARM_DIR[2]];
      this.axis['fore' + s] = d('fore' + s, 'hand' + s);
      this.axis['thigh' + s] = d('thigh' + s, 'shin' + s);
    }
  }
  /** joints from the hips outward; helper bones follow from their neighbours */
  bend(pose) {
    const { rest, p, r } = this,
      Q = pose.q;
    // into the arrays of the last time: this goes for every bone in every frame
    for (let i = 0; i < BODY; i++) {
      const u = PARENT[i],
        x = Q[i * 4],
        y = Q[i * 4 + 1],
        z = Q[i * 4 + 2],
        w = Q[i * 4 + 3],
        o = r[i],
        at = p[i],
        R = rest[i];
      if (u < 0) {
        ((o[0] = x), (o[1] = y), (o[2] = z), (o[3] = w));
        for (let k = 0; k < 3; k++) at[k] = R[k] + pose.at[k];
        continue;
      }
      const v = r[u],
        a = v[0],
        b = v[1],
        c = v[2],
        d = v[3],
        up = rest[u],
        from = p[u],
        X = R[0] - up[0],
        Y = R[1] - up[1],
        Z = R[2] - up[2],
        tx = 2 * (b * Z - c * Y),
        ty = 2 * (c * X - a * Z),
        tz = 2 * (a * Y - b * X);
      // qmul() and turn() of maths.js
      o[0] = d * x + a * w + b * z - c * y;
      o[1] = d * y - a * z + b * w + c * x;
      o[2] = d * z + a * y - b * x + c * w;
      o[3] = d * w - a * x - b * y - c * z;
      at[0] = from[0] + (X + d * tx + b * tz - c * ty);
      at[1] = from[1] + (Y + d * ty + c * tx - a * tz);
      at[2] = from[2] + (Z + d * tz + a * ty - b * tx);
    }
    for (const s of SIDES) this.helpers(s);
    for (let i = 0; i < BODY; i++) this.write(i, r[i], p[i]);
    return this;
  }
  /** hair, straps and the like go where the bone goes that they hang from; soft.js then lets them swing */
  hang(soft) {
    for (const { bone, parent } of soft) {
      const to = bone * 12,
        from = parent * 12;
      this.m.copyWithin(to, from, from + 12);
    }
    return this;
  }
  helpers(s) {
    const { r, axis } = this,
      R = (n) => r[BONE[n + s]],
      put = (n, q) => (r[BONE[n + s]] = q);
    // flesh close to a joint turns less about the bone than the far end does
    for (const [bone, up, far, mid, part] of [
      ['arm', 'clav', 'armT', 'midArm', 0.25],
      ['thigh', 'hips', 'thighT', 'midThigh', 0.3],
    ]) {
      const P = up === 'hips' ? r[BONE.hips] : R(up),
        q = qmul(inv(P), R(bone)),
        t = twistOf(q, axis[bone + s]),
        less = qmul(q, qmul(inv(t), slerp(ONE, t, part)));
      put(far, R(bone));
      this[bone + s] = qmul(P, less);
      put(mid, qmul(P, slerp(ONE, less, 0.5)));
    }
    const f = qmul(inv(R('fore')), R('hand')),
      t = twistOf(f, axis['fore' + s]);
    put('foreT', qmul(R('fore'), slerp(ONE, t, 0.62)));
    put('midElbow', slerp(R('arm'), R('fore'), 0.5));
    put('midKnee', slerp(R('thigh'), R('shin'), 0.5));
    // written with less twist, but the bones that hang from them have already taken all of it
    put('arm', this['arm' + s]);
    put('thigh', this['thigh' + s]);
  }
  /** how a bone stands with all of its twist, for figures whose skin does without the bones in between */
  whole(i) {
    return this.r[WHOLE[i] ?? i];
  }
  /** matrix of bone i that carries resting points along */
  write(i, q, p, o = this.rest[i]) {
    const x = q[0],
      y = q[1],
      z = q[2],
      w = q[3],
      m = this.m,
      j = i * 12;
    m[j] = 1 - 2 * (y * y + z * z);
    m[j + 1] = 2 * (x * y - z * w);
    m[j + 2] = 2 * (x * z + y * w);
    m[j + 4] = 2 * (x * y + z * w);
    m[j + 5] = 1 - 2 * (x * x + z * z);
    m[j + 6] = 2 * (y * z - x * w);
    m[j + 8] = 2 * (x * z - y * w);
    m[j + 9] = 2 * (y * z + x * w);
    m[j + 10] = 1 - 2 * (x * x + y * y);
    for (let k = 0; k < 3; k++) m[j + k * 4 + 3] = p[k] - m[j + k * 4] * o[0] - m[j + k * 4 + 1] * o[1] - m[j + k * 4 + 2] * o[2];
  }
  /** a point of the resting body, carried by one bone */
  carry(i, v) {
    const m = this.m,
      j = i * 12;
    return [0, 4, 8].map((k) => m[j + k] * v[0] + m[j + k + 1] * v[1] + m[j + k + 2] * v[2] + m[j + k + 3]);
  }
}
/** the blended matrix of a corner held by four bones, 12 numbers into out */
export function blend(m, bones, shares, i, out) {
  out.fill(0);
  for (let k = 0; k < 4; k++) {
    const w = shares[i * 4 + k];
    if (!w) continue;
    const j = bones[i * 4 + k] * 12;
    for (let q = 0; q < 12; q++) out[q] += m[j + q] * w;
  }
  return out;
}
/** corners and normals of a mesh in a pose, for tests and for the cloth */
export function skinned(mesh, m) {
  const { P, N, bones, shares } = mesh,
    A = new Float32Array(P.length),
    B = new Float32Array(P.length),
    t = new Float32Array(12);
  for (let i = 0; i < P.length / 3; i++) {
    blend(m, bones, shares, i, t);
    const x = P[i * 3],
      y = P[i * 3 + 1],
      z = P[i * 3 + 2],
      a = N[i * 3],
      b = N[i * 3 + 1],
      c = N[i * 3 + 2];
    for (let k = 0; k < 3; k++) {
      A[i * 3 + k] = t[k * 4] * x + t[k * 4 + 1] * y + t[k * 4 + 2] * z + t[k * 4 + 3];
      B[i * 3 + k] = t[k * 4] * a + t[k * 4 + 1] * b + t[k * 4 + 2] * c;
    }
  }
  return { ...mesh, P: A, N: B };
}

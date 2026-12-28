// Arms, legs and hands as chains that can be sent to a place, or turned joint by joint. Everything is worked out for the left side; the
// right one is its mirror image. Angles in radians, lengths in metres of the 1.72 m body.
import { abs, acos_, carry, clamp, cross, dot, len, mad, qinv, qmul, slerp, spin, square, sub, turn, unit } from './maths.js';
import { ARM_DIR, BONE, PARENT, handFrame, FINGER } from './rig.js';
import { get, set, twistOf } from './pose.js';

const HANDS = handFrame(),
  flip = (q) => [q[0], -q[1], -q[2], q[3]],
  other = (v) => [-v[0], v[1], v[2]];
/** a turn or a vector of the left side for side s, or back again */
export const sided = (s, a) => (s === 'L' ? a : a.length === 4 ? flip(a) : other(a));

/** What stands where while a pose is put together: turns and places of the bones that matter, worked out on demand from the hips on */
export class Chain {
  constructor(rest) {
    this.rest = rest;
    const d = (a, b) => sub(rest[BONE[b]], rest[BONE[a]]);
    this.up = len(d('armL', 'foreL'));
    this.low = len(d('foreL', 'handL'));
    this.th = len(d('thighL', 'shinL'));
    this.sh = len(d('shinL', 'footL'));
    this.fore = unit(d('foreL', 'handL'));
    this.elbow = unit(cross(ARM_DIR, this.fore)); // bending the elbow turns the forearm about this
    this.bent = acos_(dot(ARM_DIR, this.fore)); // how far it is bent at rest
    this.thigh = unit(d('thighL', 'shinL'));
    this.shin = unit(d('shinL', 'footL'));
    this.knee = [1, 0, 0];
    this.leg = this.th + this.sh;
    // the arm hanging straight down, elbow ready to bend forwards and a little inwards
    this.hang = carry(ARM_DIR, this.elbow, [0, -1, 0], unit([-1, 0, -0.3]));
    this.hangFore = qmul(this.hang, spin(this.elbow, -this.bent));
  }
  /** turn and place of a bone, following its parents */
  of(pose, name) {
    const i = typeof name === 'number' ? name : BONE[name],
      u = PARENT[i],
      q = [pose.q[i * 4], pose.q[i * 4 + 1], pose.q[i * 4 + 2], pose.q[i * 4 + 3]],
      r = this.rest[i];
    if (u < 0) return { r: q, p: [r[0] + pose.at[0], r[1] + pose.at[1], r[2] + pose.at[2]] };
    const P = this.of(pose, u),
      o = turn(P.r, sub(r, this.rest[u]));
    return { r: qmul(P.r, q), p: [P.p[0] + o[0], P.p[1] + o[1], P.p[2] + o[2]] };
  }
  /** Arm joint by joint: forward (flex), away from the body (out), turned inwards about its own length (roll), elbow (0 straight) */
  arm(pose, s, { flex = 0, out = 0.12, roll = 0, elbow = 0.2, twist = 0, hand = null }) {
    let q = qmul(spin([-1, 0, 0], flex), qmul(spin([0, 0, 1], out), qmul(spin([0, 1, 0], roll), this.hang)));
    set(pose, 'arm' + s, sided(s, q));
    set(pose, 'fore' + s, sided(s, spin(this.elbow, elbow - this.bent)));
    q = spin(this.fore, twist);
    if (hand) q = qmul(q, qmul(spin(HANDS.b, -(hand[0] ?? 0)), spin(HANDS.c, hand[1] ?? 0)));
    set(pose, 'hand' + s, sided(s, q));
  }
  /**
   * The wrist to a place in the body's space. pole: roughly where the elbow points; palm, along: how the hand lies there (two directions
   * in the body's space: out of the palm, towards the fingertips). w: how much of it, 0..1. Returns how far short it fell.
   */
  reach(pose, s, to, { pole = [0.6, -1, -0.35], palm = null, along = null, w = 1 } = {}) {
    if (w <= 0) return 0;
    const P = this.of(pose, 'clav' + s),
      o = this.of(pose, 'arm' + s).p,
      // all in the space of the collarbone, mirrored for the right
      I = qinv(P.r),
      L = (v) => sided(s, turn(I, v)),
      d = L(sub(to, o)),
      l0 = len(d),
      l = clamp(l0, abs(this.up - this.low) + 0.04, (this.up + this.low) * 0.998),
      a = unit(d),
      k = clamp((this.up ** 2 + l * l - this.low ** 2) / (2 * this.up * l), -1, 1),
      n = square(L(pole), a),
      e = mad([a[0] * k, a[1] * k, a[2] * k], n, Math.sqrt(1 - k * k)),
      f = unit(sub([a[0] * l, a[1] * l, a[2] * l], [e[0] * this.up, e[1] * this.up, e[2] * this.up])),
      N = unit(cross(e, f)[0] ** 2 + cross(e, f)[1] ** 2 + cross(e, f)[2] ** 2 > 1e-5 ? cross(e, f) : cross(n, a)),
      q1 = carry(ARM_DIR, this.elbow, e, N),
      bend = acos_(dot(e, f)),
      q2 = spin(this.elbow, bend - this.bent),
      put = (n_, q) => set(pose, n_ + s, w >= 1 ? sided(s, q) : slerp(get(pose, n_ + s), sided(s, q), w));
    put('arm', q1);
    put('fore', q2);
    if (palm) {
      const F = qmul(q1, q2),
        c = unit(L(palm)),
        al = along ? L(along) : f,
        want = carry(HANDS.c, HANDS.a, c, square(al, c));
      put('hand', this.wrist(qmul(qinv(F), want)));
    } else if (w >= 1) set(pose, 'hand' + s, [0, 0, 0, 1]);
    return l0 - l;
  }
  /** a hand can only go so far against the forearm */
  wrist(q) {
    const t = twistOf(q, this.fore),
      a = 2 * Math.atan2(t[0] * this.fore[0] + t[1] * this.fore[1] + t[2] * this.fore[2], t[3]),
      rest = qmul(q, qinv(t)),
      ang = 2 * acos_(abs(rest[3])),
      s = ang > 1.25 ? slerp([0, 0, 0, 1], rest, 1.25 / ang) : rest;
    return qmul(s, spin(this.fore, clamp(a, -1.55, 1.75)));
  }
  /** the ankle to a place in the body's space. pole: where the knee points; foot: turn of the foot in the body's space */
  step(pose, s, to, { pole = [0.12, 0, 1], foot = [0, 0, 0, 1] } = {}) {
    const P = this.of(pose, PARENT[BONE['thigh' + s]]),
      o = this.of(pose, 'thigh' + s).p,
      I = qinv(P.r),
      L = (v) => sided(s, turn(I, v)),
      d = L(sub(to, o)),
      l0 = len(d),
      l = clamp(l0, 0.2, this.leg * 0.9985),
      a = unit(d),
      k = clamp((this.th ** 2 + l * l - this.sh ** 2) / (2 * this.th * l), -1, 1),
      n = square(L(sided(s, pole)), a),
      e = mad([a[0] * k, a[1] * k, a[2] * k], n, Math.sqrt(1 - k * k)),
      f = unit(sub([a[0] * l, a[1] * l, a[2] * l], [e[0] * this.th, e[1] * this.th, e[2] * this.th])),
      N = unit(cross(n, a)), // the knee's axis
      q1 = carry(this.thigh, this.knee, e, N),
      q2raw = carry(this.shin, this.knee, f, N);
    set(pose, 'thigh' + s, sided(s, q1));
    set(pose, 'shin' + s, sided(s, qmul(qinv(q1), q2raw)));
    const F = this.of(pose, 'shin' + s).r;
    let q = qmul(qinv(F), foot);
    const ang = 2 * acos_(abs(q[3]));
    if (ang > 1.2) q = slerp([0, 0, 0, 1], q, 1.2 / ang);
    set(pose, 'foot' + s, q);
    return l0 - l;
  }
}
const CURL = [[0.55, 0.55, 0.5], [1.35, 1.65, 1.05], [1.45, 1.7, 1.05], [1.5, 1.7, 1.05], [1.5, 1.6, 1.0]], // prettier-ignore
  across = HANDS.b.map((q) => -q),
  thumbAxis = unit([0, 1, 2].map((k) => HANDS.a[k] * 0.25 - HANDS.b[k] * 0.55 - HANDS.c[k] * -0.35)),
  thumbIn = HANDS.a;
// the fingers of either hand as they were asked for last, for most of the time nothing about them changes: { c: five numbers, spread, oppose, tips, turns }
const last = { L: null, R: null };
function fingers(s, c, spread, oppose, tips) {
  const l = last[s],
    one = typeof c === 'number';
  if (l && l.spread === spread && l.oppose === oppose && l.tips === tips) {
    let i = 0;
    while (i < 5 && l.c[i] === (one ? c : c[i])) i++;
    if (i === 5) return l.turns;
  }
  const turns = [];
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 3; j++) {
      let q = spin(i ? across : thumbAxis, CURL[i][j] * (one ? c : c[i]) * (i && j ? tips : 1));
      if (!j) q = i ? qmul(spin(HANDS.c, (2.4 - i) * 0.12 * spread), q) : qmul(spin(thumbIn, 0.9 * oppose), q);
      turns.push(sided(s, q));
    }
  last[s] = { c: one ? [c, c, c, c, c] : c.slice(0, 5), spread, oppose, tips, turns };
  return turns;
}
const NAMES = Object.fromEntries(['L', 'R'].map((s) => [s, FINGER.flatMap((f) => [0, 1, 2].map((j) => f + j + s))]));
/** Fingers. c: how far closed, 0 flat .. 1 a fist, one number or five (thumb first); spread: fingers apart; oppose: thumb across the palm;
 *  tips: how much more the last two joints bend than the first */
export function grip(pose, s, c, { spread = 0, oppose = 0.3, tips = 1, w = 1 } = {}) {
  const turns = fingers(s, c, spread, oppose, tips);
  for (let i = 0; i < 15; i++) {
    const n = NAMES[s][i];
    set(pose, n, w >= 1 ? turns[i] : slerp(get(pose, n), turns[i], w));
  }
}
/** the thumb laid over the folded ring finger, as in a V sign; the angles bring its tip to within half a centimetre of the finger's back */
export function tuck(pose, s, w = 1) {
  const hinge = unit([0, 1, 2].map((k) => HANDS.a[k] * 0.25 - HANDS.b[k] * 0.55 + HANDS.c[k] * 0.35));
  [qmul(spin(HANDS.b, -0.2), spin(HANDS.c, -1.4)), spin(hinge, 0.6), spin(hinge, 0.36)].forEach((q, j) => {
    const n = 'thumb' + j + s;
    set(pose, n, slerp(get(pose, n), sided(s, q), w));
  });
}
/**
 * A hand closed round a tube of 16 mm: a steering wheel, a handlebar, a rail. Worked out from the lengths of the fingers, so that every joint
 * lies on it and the thumb comes over the other side. TUBE: where its middle runs through the hand (towards the fingers, out of the palm,
 * leaning towards the fingertips on the side of the thumb), in the hand's axes; see clasped() for the wrist
 */
const CLASP = [[0.2, 1.2, 0.5], [0.4, 1.4, 0.7], [0.2, 1.3, 0.5], [0, 0.6, 0.8]], // prettier-ignore
  TUBE = [0.102, 0.03, 0.12],
  THUMB = [
    qmul(qmul(spin(HANDS.a, -0.256), spin(HANDS.b, 0.014)), spin(HANDS.c, -0.86)),
    spin(unit([0, 1, 2].map((k) => HANDS.a[k] * 0.25 - HANDS.b[k] * 0.55 + HANDS.c[k] * 0.35)), 0.78),
    [0, 0, 0, 1],
  ];
export { TUBE };
export function clasp(pose, s, w = 1, tight = 1) {
  FINGER.forEach((f, i) => {
    for (let j = 0; j < 3; j++) {
      const q = sided(s, i ? spin(across, CLASP[i - 1][j] * tight) : THUMB[j]),
        n = f + j + s;
      set(pose, n, w >= 1 ? q : slerp(get(pose, n), q, w));
    }
  });
}
/** at: a point of the tube, dir: along it, on the side of the thumb, ahead: roughly where the forearm points; roll: how far the palm comes round
 *  the tube towards the body, so that the fingertips end behind it. -> { wrist, palm, along } */
export function clasped(s, at, dir, ahead, roll = 0) {
  const e = s === 'L' ? 1 : -1,
    A0 = square(ahead, dir),
    N0 = cross(A0, dir).map((o) => o * e),
    c = Math.cos(roll),
    d = Math.sin(roll),
    A = A0.map((o, k) => o * c - N0[k] * d),
    N = N0.map((o, k) => o * c + A0[k] * d),
    l = Math.hypot(1, TUBE[2]),
    along = [0, 1, 2].map((k) => (A[k] + dir[k] * TUBE[2]) / l);
  return { wrist: at.map((o, k) => o - along[k] * TUBE[0] - N[k] * TUBE[1]), palm: N, along };
}
/** turns a bone in its parent's frame on top of what it does already */
export const add_ = (pose, n, axis, angle) => set(pose, n, qmul(get(pose, n), spin(axis, angle)));
/** What joints can do, for the test and for poses that come from outside: name -> greatest angle from rest */
export const LIMITS = {
  spine1: 0.62,
  spine2: 0.62,
  chest: 0.62,
  neck: 0.75,
  head: 0.95,
  clav: 0.62,
  shin: 2.75,
  fore: 2.72,
  hand: 2.05,
  foot: 1.25,
  toe: 1.15,
};

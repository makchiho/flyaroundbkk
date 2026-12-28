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

// from the hips to each bone, itself included
const WAY = PARENT.map((_, i) => {
  const w = [];
  for (let k = i; k >= 0; k = PARENT[k]) w.unshift(k);
  return w;
});
const W = new Float64Array(7), // where walk() ends: turn, then place
  FROM = [0.5, 0.5, 0.5]; // the shoulder or the hip while a limb is sent somewhere: written anew each time
// what reach() works with, written anew each time: the way to the goal, its direction, upper arm, forearm, the elbow's axis, and one to spare
const [D, A, E3, F3, N3, L3] = Array.from({ length: 6 }, () => [0.5, 0.5, 0.5]),
  STILL = [0, 0, 0, 1];
/** v turned by I, as seen on the left side; out may be v itself */
function within(s, I, v, out) {
  const x = I[0],
    y = I[1],
    z = I[2],
    w = I[3],
    a = v[0],
    b = v[1],
    c = v[2],
    tx = 2 * (y * c - z * b),
    ty = 2 * (z * a - x * c),
    tz = 2 * (x * b - y * a),
    u = a + w * tx + y * tz - z * ty;
  out[0] = s === 'L' ? u : -u;
  out[1] = b + w * ty + z * tx - x * tz;
  out[2] = c + w * tz + x * ty - y * tx;
  return out;
}
/** a turn for a bone, or w of the way there */
const lay = (pose, n, q, w) => set(pose, n, w >= 1 ? q : slerp(get(pose, n), q, w));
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
  // follows the bones from the hips to bone i and leaves turn and place in W. A hand at the wheel asks for this some sixty times a picture: in plain
  // numbers, for with a list for each bone on the way it was an eighth of all that the page threw away
  walk(pose, i) {
    const w = WAY[i],
      Q = pose.q,
      n = w.length;
    let k = w[0],
      r = this.rest[k],
      a = Q[k * 4],
      b = Q[k * 4 + 1],
      c = Q[k * 4 + 2],
      d = Q[k * 4 + 3],
      px = r[0] + pose.at[0],
      py = r[1] + pose.at[1],
      pz = r[2] + pose.at[2];
    for (let j = 1; j < n; j++) {
      const u = r;
      k = w[j];
      r = this.rest[k];
      const x = r[0] - u[0],
        y = r[1] - u[1],
        z = r[2] - u[2],
        tx = 2 * (b * z - c * y),
        ty = 2 * (c * x - a * z),
        tz = 2 * (a * y - b * x),
        e = Q[k * 4],
        f = Q[k * 4 + 1],
        g = Q[k * 4 + 2],
        h = Q[k * 4 + 3];
      px += x + d * tx + b * tz - c * ty;
      py += y + d * ty + c * tx - a * tz;
      pz += z + d * tz + a * ty - b * tx;
      const a_ = d * e + a * h + b * g - c * f,
        b_ = d * f - a * g + b * h + c * e,
        c_ = d * g + a * f - b * e + c * h;
      d = d * h - a * e - b * f - c * g;
      a = a_;
      b = b_;
      c = c_;
    }
    W[0] = a;
    W[1] = b;
    W[2] = c;
    W[3] = d;
    W[4] = px;
    W[5] = py;
    W[6] = pz;
  }
  /** turn and place of a bone, following its parents */
  of(pose, name) {
    this.walk(pose, typeof name === 'number' ? name : BONE[name]);
    return { r: [W[0], W[1], W[2], W[3]], p: [W[4], W[5], W[6]] };
  }
  /** only the place, written into out */
  place(pose, name, out) {
    this.walk(pose, typeof name === 'number' ? name : BONE[name]);
    out[0] = W[4];
    out[1] = W[5];
    out[2] = W[6];
    return out;
  }
  /** only the turn, the other way round: from the body's space into the bone's */
  into(pose, i) {
    this.walk(pose, i);
    return [-W[0], -W[1], -W[2], W[3]];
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
    const o = this.place(pose, 'arm' + s, FROM),
      // all in the space of the collarbone, mirrored for the right
      I = this.into(pose, BONE['clav' + s]);
    D[0] = to[0] - o[0];
    D[1] = to[1] - o[1];
    D[2] = to[2] - o[2];
    const d = within(s, I, D, D),
      l0 = len(d),
      l = clamp(l0, abs(this.up - this.low) + 0.04, (this.up + this.low) * 0.998),
      u = l0 || 1;
    A[0] = d[0] / u;
    A[1] = d[1] / u;
    A[2] = d[2] / u;
    const k = clamp((this.up ** 2 + l * l - this.low ** 2) / (2 * this.up * l), -1, 1),
      n = square(within(s, I, pole, L3), A),
      m = Math.sqrt(1 - k * k),
      up = this.up;
    let h = 0;
    for (let i = 0; i < 3; i++) {
      E3[i] = A[i] * k + n[i] * m;
      F3[i] = A[i] * l - E3[i] * up;
    }
    h = len(F3) || 1;
    for (let i = 0; i < 3; i++) F3[i] /= h;
    const c0 = E3[1] * F3[2] - E3[2] * F3[1],
      c1 = E3[2] * F3[0] - E3[0] * F3[2],
      c2 = E3[0] * F3[1] - E3[1] * F3[0];
    if (c0 ** 2 + c1 ** 2 + c2 ** 2 > 1e-5) ((N3[0] = c0), (N3[1] = c1), (N3[2] = c2));
    else {
      N3[0] = n[1] * A[2] - n[2] * A[1];
      N3[1] = n[2] * A[0] - n[0] * A[2];
      N3[2] = n[0] * A[1] - n[1] * A[0];
    }
    h = len(N3) || 1;
    for (let i = 0; i < 3; i++) N3[i] /= h;
    const q1 = carry(ARM_DIR, this.elbow, E3, N3),
      q2 = spin(this.elbow, acos_(dot(E3, F3)) - this.bent);
    lay(pose, 'arm' + s, sided(s, q1), w);
    lay(pose, 'fore' + s, sided(s, q2), w);
    if (palm) {
      const c = unit(within(s, I, palm, L3)),
        al = along ? within(s, I, along, L3) : F3,
        want = carry(HANDS.c, HANDS.a, c, square(al, c));
      lay(pose, 'hand' + s, sided(s, this.wrist(qmul(qinv(qmul(q1, q2)), want))), w);
    } else if (w >= 1) set(pose, 'hand' + s, STILL);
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
    const o = this.place(pose, 'thigh' + s, FROM),
      I = this.into(pose, PARENT[BONE['thigh' + s]]),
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
    let q = qmul(this.into(pose, BONE['shin' + s]), foot);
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
const LEAN = Math.hypot(1, TUBE[2]);
export { TUBE };
// the fifteen turns of a closed hand: worked out when somebody first holds something that thick
const closed = { L: new Map(), R: new Map() };
export function clasp(pose, s, w = 1, tight = 1) {
  let turns = closed[s].get(tight);
  if (!turns) {
    turns = FINGER.flatMap((_, i) => [0, 1, 2].map((j) => sided(s, i ? spin(across, CLASP[i - 1][j] * tight) : THUMB[j])));
    if (closed[s].size < 20) closed[s].set(tight, turns);
  }
  for (let i = 0; i < 15; i++) lay(pose, NAMES[s][i], turns[i], w);
}
/** at: a point of the tube, dir: along it, on the side of the thumb, ahead: roughly where the forearm points; roll: how far the palm comes round
 *  the tube towards the body, so that the fingertips end behind it. -> { wrist, palm, along } */
export function clasped(s, at, dir, ahead, roll = 0) {
  const e = s === 'L' ? 1 : -1,
    A0 = square(ahead, dir),
    c = Math.cos(roll),
    d = Math.sin(roll),
    n0 = (A0[1] * dir[2] - A0[2] * dir[1]) * e,
    n1 = (A0[2] * dir[0] - A0[0] * dir[2]) * e,
    n2 = (A0[0] * dir[1] - A0[1] * dir[0]) * e,
    palm = [n0 * c + A0[0] * d, n1 * c + A0[1] * d, n2 * c + A0[2] * d],
    along = [
      (A0[0] * c - n0 * d + dir[0] * TUBE[2]) / LEAN,
      (A0[1] * c - n1 * d + dir[1] * TUBE[2]) / LEAN,
      (A0[2] * c - n2 * d + dir[2] * TUBE[2]) / LEAN,
    ],
    wrist = [
      at[0] - along[0] * TUBE[0] - palm[0] * TUBE[1],
      at[1] - along[1] * TUBE[0] - palm[1] * TUBE[1],
      at[2] - along[2] * TUBE[0] - palm[2] * TUBE[1],
    ];
  return { wrist, palm, along };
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

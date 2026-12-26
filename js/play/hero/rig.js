// The skeleton. Model space: metres, y up, z the way the person faces, x to the person's own left. The body is modelled standing with
// its arms held away from it; in that pose no bone is turned, so a bone's turn is simply what has happened to it since.
import { add, clamp, cross, mad, mix, sub, unit } from './maths.js';

export const SIDES = ['L', 'R'];
const FINGERS = ['thumb', 'index', 'middle', 'ring', 'little'];
const NAMES = [
  // name, parent
  ['hips', null], ['spine1', 'hips'], ['spine2', 'spine1'], ['chest', 'spine2'], ['neck', 'chest'], ['head', 'neck'],
  ['jaw', 'head'], ['eyeL', 'head'], ['eyeR', 'head'], ['lidL', 'head'], ['lidR', 'head'], ['sagL', 'head'], ['sagR', 'head'],
  ['browL', 'head'], ['browR', 'head'], ['smileL', 'head'], ['smileR', 'head'],
]; // prettier-ignore
for (const s of SIDES) {
  NAMES.push(['clav' + s, 'chest'], ['arm' + s, 'clav' + s], ['armT' + s, 'arm' + s], ['fore' + s, 'arm' + s]);
  NAMES.push(['foreT' + s, 'fore' + s], ['hand' + s, 'fore' + s]);
  for (const f of FINGERS) for (let i = 0; i < 3; i++) NAMES.push([f + i + s, i ? f + (i - 1) + s : 'hand' + s]);
  NAMES.push(
    ['thigh' + s, 'hips'],
    ['thighT' + s, 'thigh' + s],
    ['shin' + s, 'thigh' + s],
    ['foot' + s, 'shin' + s],
    ['toe' + s, 'foot' + s],
  );
  // half-way bones: they take half the bend of a joint, which keeps the flesh round it from folding flat
  NAMES.push(['midArm' + s, 'clav' + s], ['midElbow' + s, 'arm' + s], ['midThigh' + s, 'hips'], ['midKnee' + s, 'thigh' + s]);
}
export const BODY = NAMES.length; // what follows are bones for soft things: hair, hems, straps
export const SOFT = 40;
export const COUNT = BODY + SOFT;
export const BONE = Object.fromEntries(NAMES.map(([n], i) => [n, i]));
export const PARENT = NAMES.map(([, p]) => (p === null ? -1 : BONE[p]));
export const LABEL = NAMES.map((q) => q[0]);

/** Proportions. All lengths belong to a person of 1.72 m; `tall` scales the whole. */
export const MAN = { fem: 0, tall: 1.72, sh: 1, hip: 1, waist: 1, belly: 0, bust: 0, muscle: 0.5, soft: 0.3, neck: 1 };
export const WOMAN = {
  fem: 1,
  tall: 1.62,
  sh: 0.9,
  hip: 1.03,
  waist: 1,
  belly: 0,
  bust: 0.6,
  muscle: 0.15,
  soft: 0.45,
  neck: 0.86,
};

export const ARM_DIR = unit([0.66, -0.75, 0.0]); // the left upper arm at rest
const FORE_DIR = unit([0.61, -0.77, 0.17]);
/** hand space: a along the fingers, b towards the thumb, c out of the palm */
export function handFrame() {
  const a = FORE_DIR,
    c = unit(cross(a, unit([-0.12, 0.08, 1]))), // towards the thigh
    b = cross(c, a);
  return { a, b, c };
}
export const LENGTH = { upper: 0.285, fore: 0.252, thigh: 0.423, shin: 0.392 };
// joints of the fingers in hand space: base, middle, end, tip, each [a, b, c]
export const HAND = (() => {
  const line = (p, yaw, curl, L) => {
    const out = [p];
    let c = curl[0];
    for (let i = 0; i < 3; i++) {
      const q = out[i];
      out.push([q[0] + Math.cos(c) * Math.cos(yaw) * L[i], q[1] + Math.cos(c) * Math.sin(yaw) * L[i], q[2] + Math.sin(c) * L[i]]);
      c += curl[i + 1] ?? 0;
    }
    return out;
  };
  return [
    [[0.02, 0.024, 0.012], [0.05, 0.049, 0.02], [0.078, 0.065, 0.024], [0.103, 0.076, 0.027]],
    line([0.09, 0.0265, 0], 0.15, [0.1, 0.13, 0.1], [0.044, 0.026, 0.0215]),
    line([0.0935, 0.0045, -0.001], 0.01, [0.13, 0.15, 0.1], [0.048, 0.03, 0.0225]),
    line([0.0885, -0.017, 0], -0.12, [0.16, 0.17, 0.12], [0.044, 0.028, 0.022]),
    line([0.079, -0.0355, 0.003], -0.29, [0.18, 0.17, 0.12], [0.034, 0.021, 0.0195]),
  ]; // prettier-ignore
})();

/** Where every bone starts in the resting pose, and the end of those that have one: { at: [[x, y, z]], tip: {...} } */
export function rest(b) {
  const at = new Array(BODY),
    put = (n, p) => (at[BONE[n]] = p);
  put('hips', [0, 0.955, -0.002]);
  put('spine1', [0, 1.035, -0.012]);
  put('spine2', [0, 1.135, -0.012]);
  put('chest', [0, 1.245, -0.02]);
  put('neck', [0, 1.462, -0.03]);
  put('head', [0, 1.55, -0.008]);
  put('jaw', [0, 1.578, 0.012]);
  const F = handFrame();
  SIDES.forEach((s, k) => {
    const m = k ? -1 : 1,
      M = (p) => [p[0] * m, p[1], p[2]];
    put('eye' + s, M(EYE));
    put('lid' + s, M(EYE));
    put('sag' + s, M(EYE));
    put('brow' + s, M([0.034, 1.632, 0.088]));
    put('smile' + s, M([0.028, 1.542, 0.03])); // well behind the corner of the mouth, so that a small turn draws it up and out
    const shoulder = [0.168 * b.sh, 1.402, -0.022],
      elbow = mad(shoulder, ARM_DIR, LENGTH.upper),
      wrist = mad(elbow, FORE_DIR, LENGTH.fore),
      H = (q) => [0, 1, 2].map((i) => wrist[i] + F.a[i] * q[0] + F.b[i] * q[1] + F.c[i] * q[2]);
    put('clav' + s, M([0.022, 1.41, 0.018]));
    put('arm' + s, M(shoulder));
    put('midArm' + s, M(shoulder));
    put('armT' + s, M(mad(shoulder, ARM_DIR, LENGTH.upper * 0.5)));
    put('fore' + s, M(elbow));
    put('midElbow' + s, M(elbow));
    put('foreT' + s, M(mad(elbow, FORE_DIR, LENGTH.fore * 0.5)));
    put('hand' + s, M(wrist));
    HAND.forEach((f, i) => [0, 1, 2].forEach((j) => put(FINGERS[i] + j + s, M(H(f[j])))));
    const hip = [0.088 * mix(1, b.hip, 0.7), 0.898, -0.002],
      knee = add(hip, [0.02, -0.4224, 0.006]),
      ankle = add(knee, [0.017, -0.3912, -0.02]);
    put('thigh' + s, M(hip));
    put('midThigh' + s, M(hip));
    put('thighT' + s, M([mix(hip[0], knee[0], 0.45), mix(hip[1], knee[1], 0.45), mix(hip[2], knee[2], 0.45)]));
    put('shin' + s, M(knee));
    put('midKnee' + s, M(knee));
    put('foot' + s, M(ankle));
    put('toe' + s, M(add(ankle, [0.014, -0.066, 0.128])));
  });
  return at;
}
export const EYE = [0.0318, 1.612, 0.0696];
export const FINGER = FINGERS;

// ---- which bones hold a point of the resting body ----
const seg = (p, a, b) => {
  const d = sub(b, a),
    q = sub(p, a),
    l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2],
    t = (q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / l2,
    u = clamp(t);
  return [t, Math.hypot(q[0] - d[0] * u, q[1] - d[1] * u, q[2] - d[2] * u)];
};
const S = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/**
 * weigher(rest) -> (p, part) -> [[bone, share], ...]. part: 'trunk' | 'arm' | 'leg' | 'hand' | 'head' or nothing to find out;
 * shares are not yet cut down to four.
 */
export function weigher(at) {
  const B = BONE,
    A = (n) => at[B[n]];
  const spine = (y, out, k) => {
    // a chain of joints one above the other, each with a soft zone
    const J = [['hips', 0], ['spine1', 1.0, 0.09], ['spine2', 1.1, 0.1], ['chest', 1.215, 0.11], ['neck', 1.462, 0.05], ['head', 1.532, 0.05]]; // prettier-ignore
    let left = 1;
    for (let i = J.length - 1; i > 0; i--) {
      const w = left * S(J[i][1] - J[i][2] / 2, J[i][1] + J[i][2] / 2, y);
      if (w > 0) out.push([B[J[i][0]], w * k]);
      left -= w;
    }
    if (left > 0) out.push([B.hips, left * k]);
  };
  const arm = (p, s, out, k) => {
    const [t, d] = seg(p, A('arm' + s), A('fore' + s)),
      [u] = seg(p, A('fore' + s), A('hand' + s)),
      f = t < 0.985 && u < 0.2 ? S(0.86, 1.14, t + (u > 0 ? u * 0.3 : 0)) : 1; // below the elbow
    void d;
    const h = S(0.93, 1.05, u);
    if (f < 1) {
      const up = (1 - f) * k,
        tw = S(0.15, 0.75, t);
      const half = 4 * f * (1 - f) * 0.55;
      out.push([B['arm' + s], up * (1 - tw) * (1 - half)], [B['armT' + s], up * tw * (1 - half)], [B['midElbow' + s], up * half]);
    }
    if (f > 0) {
      const lo = f * k,
        tw = S(0.12, 0.95, u),
        half = 4 * f * (1 - f) * 0.55 * (1 - h);
      out.push([B['hand' + s], lo * h], [B['fore' + s], lo * (1 - h) * (1 - tw) * (1 - half)]);
      out.push([B['foreT' + s], lo * (1 - h) * tw * (1 - half)], [B['midElbow' + s], lo * half]);
    }
  };
  const leg = (p, s, out, k) => {
    const [t] = seg(p, A('thigh' + s), A('shin' + s)),
      [u] = seg(p, A('shin' + s), A('foot' + s)),
      f = S(0.87, 1.12, t),
      h = S(0.93, 1.05, u + (p[2] - A('foot' + s)[2]) * 1.2),
      half = 4 * f * (1 - f) * 0.6,
      tw = S(0.1, 0.8, t);
    if (f < 1) {
      out.push([B['thigh' + s], (1 - f) * k * (1 - tw) * (1 - half)], [B['thighT' + s], (1 - f) * k * tw * (1 - half)]);
      out.push([B['midKnee' + s], (1 - f) * k * half]);
    }
    if (f > 0) {
      const toe = h * S(-0.024, 0.022, p[2] - A('toe' + s)[2]);
      out.push([B['shin' + s], f * k * (1 - h) * (1 - half)], [B['midKnee' + s], f * k * (1 - h) * half]);
      out.push([B['foot' + s], f * k * (h - toe)], [B['toe' + s], f * k * toe]);
    }
  };
  return (p, part) => {
    const s = p[0] >= 0 ? 'L' : 'R',
      x = Math.abs(p[0]),
      y = p[1],
      out = [];
    if (part === 'head') spine(y + Math.max(0, p[2] - 0.0) * 0.55, out, 1);
    else {
      const sh = A('arm' + s),
        X = Math.abs(sh[0]),
        // how far past the shoulder, along the arm; the armpit side gives way later than the top
        dx = x - X,
        dy = y - sh[1],
        along = dx * 0.66 - dy * 0.75,
        out_ = dx * 0.75 + dy * 0.66;
      let a = 0;
      if (part === 'arm') a = S(-0.05, 0.06, along);
      else if (!part)
        a =
          S(-0.035, 0.075, along - Math.max(0, -out_ - 0.02) * 0.9 - Math.max(0, -dx - 0.02) * 2.4) *
          S(-0.112, -0.078, out_ + 0.15 * S(0.22, 0.45, along)); // and not the flank below it
      const legs = part === 'arm' || part === 'trunk' ? 0 : S(0.965, 0.835, y + (p[2] < 0 ? 0.012 : -0.022)) * (1 - a);
      const clav = (1 - a) * (1 - legs) * S(0.03, 0.15, x) * S(1.27, 1.4, y) * S(1.5, 1.44, y - x * 0.1) * 0.75;
      const halfA = 4 * a * (1 - a) * 0.6,
        halfL = 4 * legs * (1 - legs) * 0.6;
      if (halfA > 0) out.push([B['midArm' + s], halfA]);
      if (a > 0) arm(p, s, out, a * (1 - halfA));
      if (legs > 0) {
        // between the legs both share
        const own = 0.5 + 0.5 * S(0, 0.05, x),
          o = s === 'L' ? 'R' : 'L';
        for (const [q, k] of [[s, own], [o, 1 - own]]) {
          if (k <= 0) continue;
          out.push([B['midThigh' + q], halfL * k]);
          leg(p, q, out, legs * (1 - halfL) * k);
        } // prettier-ignore
      }
      if (clav > 0) out.push([B['clav' + s], clav * (1 - halfA)]);
      const left = 1 - out.reduce((t, q) => t + q[1], 0);
      if (left > 0.001) spine(y, out, left);
    }
    return out;
  };
}
/** the four largest shares, which then add up to one: [bones, shares] */
export function four(list) {
  const m = new Map();
  for (const [b, w] of list) if (w > 0) m.set(b, (m.get(b) || 0) + w);
  const L = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4),
    t = L.reduce((a, q) => a + q[1], 0) || 1;
  while (L.length < 4) L.push([0, 0]);
  return [L.map((q) => q[0]), L.map((q) => q[1] / t)];
}

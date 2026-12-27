// The body itself, as distances to be made into a mesh: trunk, arms and legs from the measures in rig.js. The left half; the right is its
// mirror image. Bones and muscles show where they do on a person: collarbone, shoulder blade, calf, kneecap, ankle, knuckles.
import { abs, curve, hypot, max, min, mix, ss } from './maths.js';
import { ball, bar, blade, both, carve, long, melt } from './shapes.js';
import { ARM_DIR, BONE, HAND, handFrame } from './rig.js';

// height, half the breadth, how far it reaches forward, and back
const HIM = curve([
  [0.76, 0.14, 0.066, 0.075], [0.84, 0.166, 0.086, 0.104], [0.9, 0.171, 0.095, 0.112], [0.96, 0.161, 0.099, 0.1], [1.02, 0.145, 0.1, 0.086],
  [1.08, 0.137, 0.1, 0.08], [1.15, 0.141, 0.104, 0.085], [1.22, 0.152, 0.11, 0.096], [1.28, 0.16, 0.113, 0.105], [1.34, 0.162, 0.105, 0.112],
  [1.39, 0.15, 0.084, 0.112], [1.43, 0.112, 0.062, 0.1], [1.47, 0.062, 0.046, 0.082], [1.5, 0.05, 0.04, 0.074],
]); // prettier-ignore
const HER = curve([
  [0.76, 0.145, 0.062, 0.078], [0.84, 0.174, 0.082, 0.108], [0.9, 0.18, 0.092, 0.118], [0.96, 0.167, 0.095, 0.104], [1.02, 0.142, 0.092, 0.084],
  [1.08, 0.123, 0.086, 0.074], [1.12, 0.12, 0.085, 0.075], [1.18, 0.129, 0.091, 0.084], [1.24, 0.14, 0.097, 0.093], [1.3, 0.146, 0.097, 0.1],
  [1.36, 0.143, 0.088, 0.102], [1.4, 0.126, 0.07, 0.098], [1.43, 0.096, 0.054, 0.09], [1.47, 0.054, 0.042, 0.074], [1.5, 0.045, 0.037, 0.068],
]); // prettier-ignore

/** b: proportions; at: the resting bones. -> { trunk, arm, leg, hand, foot, neck, body } each (x, y, z) -> metres, for x >= 0 */
export function form(b, at) {
  const A = (n) => at[BONE[n]],
    { fem, belly, bust, muscle, soft, old = 0 } = b, // old 0..1: less flesh on the limbs, more at the waist, joints that show
    mu = muscle * (1 - 0.6 * old),
    T = curve(
      Array.from({ length: 80 }, (_, i) => {
        const y = 0.76 + (0.74 * i) / 79,
          k = (n) => mix(HIM(y, n), HER(y, n), fem),
          hips = ss(1.02, 0.92, y),
          waist = ss(0.95, 1.02, y) * ss(1.2, 1.1, y),
          tum = belly * ss(0.9, 1.02, y) * ss(1.27, 1.1, y),
          wide = mix(1, b.hip, hips) * mix(1, b.waist, waist) * mix(1, b.sh, ss(1.2, 1.36, y) * 0.7);
        return [
          y,
          k(0) * wide + tum * 0.03,
          k(1) * mix(1, b.waist, waist) * (1 - 0.07 * old * ss(1.18, 1.3, y)) +
            tum * 0.075 +
            0.012 * old * ss(0.92, 1.0, y) * ss(1.14, 1.04, y),
          k(2) * mix(1, b.hip, hips * 0.7) * (1 + 0.1 * old * ss(1.25, 1.36, y)) + tum * 0.012, // a rounder upper back
        ];
      }),
    ),
    [sx, sy, sz] = A('armL'),
    [ex, ey, ez] = A('foreL'),
    [wx, wy, wz] = A('handL'),
    [hx, hy, hz] = A('thighL'),
    [kx, ky, kz] = A('shinL'),
    [fx, fy, fz] = A('footL'),
    H = handFrame(),
    thin = mix(1, 0.88, fem),
    fat = (1 + (soft - 0.3) * 0.14 + belly * 0.05) * (1 - 0.1 * old);

  function trunk(x, y, z) {
    const w = T(y, 0),
      d = z > 0 ? T(y, 1) : T(y, 2),
      u = x / w,
      v = abs(z) / d,
      k = (u ** 2.3 + v ** 2.3) ** (1 / 2.3) + 1e-6,
      g = hypot((u / k) ** 1.3 / w, (v / k) ** 1.3 / d);
    let s = (k - 1) / max(g, 4);
    s = both(s, max(y - 1.485, 0.775 - y), 0.03);
    // from the neck to the point of the shoulder, higher at the back
    s = melt(s, bar(x, y, z, 0.02, 1.468, -0.04, sx - 0.01, sy + 0.004, sz - 0.004, 0.036 * b.neck, 0.0275), 0.045);
    s = melt(s, bar(x, y, z, 0.024, 1.42, 0.022, sx - 0.006, sy + 0.018, -0.004, 0.0095, 0.009), 0.016 + 0.016 * soft); // collarbone
    s = melt(s, ball(x, y, z, 0.082 * b.sh, 1.325, -0.086, 0.055, 0.085, 0.0145), 0.07); // shoulder blade
    if (mu > 0.02 && fem < 0.5) s = melt(s, ball(x, y, z, 0.08, 1.298, 0.079, 0.086, 0.062, 0.017 + 0.016 * mu), 0.045);
    if (bust > 0.02) {
      // one soft shape across the chest
      const r = 0.05 + 0.016 * bust;
      s = melt(s, ball(x, y, z, 0.056, 1.268 - 0.035 * old, 0.05 + 0.012 * bust, r * 1.42, r * 1.18, r), 0.075);
    }
    s = melt(
      s,
      ball(x, y, z, 0.077, 0.872, -0.056 - 0.006 * soft + 0.012 * old, 0.084 * b.hip, 0.088, 0.066 + 0.012 * soft),
      0.065,
    ); // seat
    // the hollow of the spine
    s += 0.003 * Math.exp(-((x / 0.02) ** 2)) * ss(-0.03, -0.07, z) * ss(0.93, 1.0, y) * ss(1.42, 1.3, y);
    return s;
  }
  // a place on the arm: t along the bone, then out of it two ways
  const upper = (t, o, q) => [mix(sx, ex, t) + o * 0.75, mix(sy, ey, t) + o * 0.66, mix(sz, ez, t) + q],
    lower = (t, o, c) => [
      mix(ex, wx, t) + H.b[0] * o + H.c[0] * c,
      mix(ey, wy, t) + H.b[1] * o + H.c[1] * c,
      mix(ez, wz, t) + H.b[2] * o + H.c[2] * c,
    ],
    m = thin * (0.94 + 0.12 * mu) * fat,
    biceps = upper(0.56, -0.002, 0.013),
    triceps = upper(0.5, 0.004, -0.014),
    outer = lower(0.24, 0.012, 0.003),
    inner = lower(0.27, -0.008, 0.008),
    knob = lower(0.965, -0.016, -0.013);
  function arm(x, y, z) {
    let s = bar(x, y, z, sx, sy - 0.006, sz, ex, ey, ez, 0.047 * m, 0.0365 * m);
    s = melt(s, ball(x, y, z, sx + 0.012, sy - 0.022, sz + 0.002, 0.047 * m, 0.062, 0.053 * m), 0.03); // deltoid
    s = melt(s, long(x, y, z, biceps, ARM_DIR, 0.082, 0.033 * m + 0.004 * mu), 0.02);
    s = melt(s, long(x, y, z, triceps, ARM_DIR, 0.09, 0.034 * m), 0.02);
    let f = blade(x, y, z, ex, ey, ez, wx, wy, wz, 0.0395 * m, 0.0262 * thin, H.c[0], H.c[1], H.c[2], 0.86);
    f = melt(f, long(x, y, z, outer, H.a, 0.078, 0.0345 * m), 0.02);
    f = melt(f, long(x, y, z, inner, H.a, 0.085, 0.032 * m), 0.02);
    f = melt(f, ball(x, y, z, knob[0], knob[1], knob[2], 0.008, 0.008, 0.008), 0.012); // the knob at the wrist
    s = melt(s, f, 0.022);
    return melt(s, ball(x, y, z, ex + 0.006, ey - 0.002, ez - 0.027 * m, 0.014, 0.016, 0.012), 0.02); // the point of the elbow
  }
  const n = (0.95 + 0.1 * mu) * fat,
    wide = mix(1, 1.05, fem) * b.hip,
    calf = 0.9 + 0.12 * mu + 0.1 * (soft - 0.3);
  function leg(x, y, z) {
    let s = bar(x, y, z, hx - 0.002, hy - 0.05, hz - 0.002, kx, ky, kz, 0.081 * n * wide, 0.0465 * n);
    s = melt(s, ball(x, y, z, mix(hx, kx, 0.45) + 0.008, 0.7, 0.018, 0.064 * n * wide, 0.17, 0.062 * n), 0.03); // front of the thigh
    s = melt(s, ball(x, y, z, mix(hx, kx, 0.5) - 0.006, 0.68, -0.024, 0.058 * n * wide, 0.16, 0.055 * n), 0.03);
    let l = bar(x, y, z, kx, ky, kz - 0.002, fx, fy, fz, 0.0435 * n, 0.0275 * thin ** 0.5);
    l = melt(l, ball(x, y, z, kx - 0.008, 0.372, kz - 0.031, 0.04 * calf, 0.105, 0.042 * calf), 0.035); // calf, the inner half lower
    l = melt(l, ball(x, y, z, kx + 0.022, 0.39, kz - 0.027, 0.035 * calf, 0.1, 0.039 * calf), 0.035);
    l = melt(l, bar(x, y, z, kx + 0.002, 0.44, kz + 0.022, fx - 0.004, 0.12, fz + 0.012, 0.016, 0.011), 0.024); // shin
    l = melt(l, bar(x, y, z, fx, 0.3, fz - 0.018, fx, 0.045, fz - 0.034, 0.006, 0.0125), 0.03); // tendon of the heel
    s = melt(s, l, 0.03);
    s = melt(s, ball(x, y, z, kx, ky + 0.004, kz + 0.034, 0.022, 0.028, 0.014), 0.026); // kneecap
    s = melt(s, ball(x, y, z, kx, ky - 0.058, kz + 0.03, 0.012, 0.018, 0.009), 0.022);
    s = melt(s, ball(x, y, z, fx - 0.031, fy + 0.006, fz + 0.004, 0.0105, 0.014, 0.013), 0.018); // ankle bones
    return melt(s, ball(x, y, z, fx + 0.032, fy - 0.004, fz - 0.006, 0.0105, 0.015, 0.013), 0.018);
  }
  // hand space: a towards the fingers, b to the thumb, c out of the palm
  const L = HAND.map((f) => f.flat()),
    R = [[0.0128, 0.0118, 0.0105, 0.0085], [0.0098, 0.0089, 0.0079, 0.0066], [0.0101, 0.0092, 0.0081, 0.0068], [0.0096, 0.0086, 0.0077, 0.0065], [0.0087, 0.0077, 0.0069, 0.0058]].map((r) => r.map((q) => q * mix(1, 0.88, fem))), // prettier-ignore
    big = mix(1, 0.94, fem);
  function palm(a, q, c) {
    // the back of the hand is flat, the palm has two cushions and a hollow
    const w = mix(0.0255, 0.0395, ss(-0.005, 0.06, a)),
      u = abs(q + 0.0045 - 0.004 * ss(0, 0.08, a)) - w + 0.011,
      v = abs(c - 0.001) - 0.0035 - 0.0045 * ss(0.1, 0.0, a),
      e = a - 0.085;
    let s = hypot(max(u, 0), max(v, 0), max(e, 0)) + min(max(u, v, e), 0) - 0.0105;
    s = max(s, -0.01 - a);
    s = melt(s, bar(a, q, c, -0.02, -0.001, 0, 0.02, 0.0, 0.001, 0.0225, 0.0225), 0.018);
    s = melt(s, ball(a, q, c, 0.034, 0.02, 0.0125, 0.034, 0.0165, 0.0125), 0.012); // ball of the thumb
    s = melt(s, ball(a, q, c, 0.036, -0.026, 0.0115, 0.036, 0.0135, 0.0095), 0.014);
    // sinews and knuckles
    for (let i = 1; i < 5; i++)
      s = melt(s, bar(a, q, c, 0.03, L[i][1] * 0.62, -0.0055, L[i][0], L[i][1], L[i][2] - 0.0025, 0.005, 0.0088), 0.009);
    return s;
  }
  function finger(i, a, q, c) {
    const l = L[i],
      r = R[i],
      tx = l[9] - l[6],
      ty = l[10] - l[7],
      k = hypot(tx, ty) || 1;
    let s = bar(a, q, c, l[0], l[1], l[2], l[3], l[4], l[5], r[0], r[1]);
    s = melt(s, bar(a, q, c, l[3], l[4], l[5], l[6], l[7], l[8], r[1] * 0.96, r[2]), 0.0012);
    // the last joint is flatter, with a soft pad below
    const n = i ? [0, 0, 1] : [(-ty / k) * 0.75, (tx / k) * 0.75, 0.66];
    s = melt(
      s,
      blade(
        a,
        q,
        c,
        l[6],
        l[7],
        l[8],
        l[9] - (tx / k) * r[3],
        l[10] - (ty / k) * r[3],
        l[11],
        r[2] * 0.97,
        r[3] * 1.04,
        n[0],
        n[1],
        n[2],
        0.84,
      ),
      0.0012,
    );
    return melt(s, ball(a, q, c, l[3], l[4], l[5] - 0.001, r[1] * 0.98, r[1] * 0.99, r[1] * 0.95), 0.0015);
  }
  const toHand = (x, y, z) => [H.a, H.b, H.c].map((e) => ((x - wx) * e[0] + (y - wy) * e[1] + (z - wz) * e[2]) / big);
  function hand(x, y, z) {
    const [a, q, c] = toHand(x, y, z);
    let s = palm(a, q, c);
    if (a > 0) {
      s = melt(s, finger(0, a, q, c), 0.011);
      let f = 9;
      if (a > 0.055) for (let i = 1; i < 5; i++) f = min(f, finger(i, a, q, c));
      s = melt(s, f, 0.0065);
    }
    return s * big;
  }
  /** arm and hand in one piece */
  function limb(x, y, z) {
    const a = (x - wx) * H.a[0] + (y - wy) * H.a[1] + (z - wz) * H.a[2];
    if (a < -0.06) return arm(x, y, z);
    const h = hand(x, y, z);
    return a > 0.04 ? h : melt(both(arm(x, y, z), a - 0.012, 0.01), h, 0.014);
  }
  // the foot points a little outwards
  const c0 = Math.cos(0.11),
    s0 = Math.sin(0.11);
  const toFoot = (x, y, z) => [(x - fx) * c0 - (z - fz) * s0, y, (x - fx) * s0 + (z - fz) * c0],
    foot = (x, y, z) => footAt((x - fx) * c0 - (z - fz) * s0, y, (x - fx) * s0 + (z - fz) * c0);
  /** leg and bare foot in one piece */
  const shank = (x, y, z) =>
    y > 0.2 ? leg(x, y, z) : y < 0.035 ? foot(x, y, z) : melt(both(leg(x, y, z), 0.055 - y, 0.02), foot(x, y, z), 0.026);
  function neck(x, y, z) {
    const r = 0.056 * b.neck;
    let s = bar(x, y, z, 0, 1.44, -0.03, 0, 1.56, -0.01, r * 1.06, r * 0.99);
    // the sinews that run from behind the ear to the notch between the collarbones
    s = melt(s, bar(x, y, z, 0.05 * b.neck, 1.55, -0.014, 0.012, 1.428, 0.026, 0.0115, 0.008), 0.02);
    s = melt(s, ball(x, y, z, 0, 1.487, 0.026, 0.011, 0.016, 0.011 + 0.006 * (1 - fem)), 0.02);
    return carve(s, ball(x, y, z, 0, 1.436, 0.05, 0.012, 0.012, 0.012), 0.02);
  }
  /** all of it below the head */
  function body(x, y, z) {
    x = abs(x);
    let s = y > 0.72 ? trunk(x, y, z) : 9;
    if (y > 0.7 && x > 0.08) s = melt(s, limb(x, y, z), y > 1.25 ? 0.03 - 0.012 * ss(sy - 0.02, sy - 0.09, y) : 0.004);
    if (y < 1.02) s = melt(s, shank(x, y, z), 0.035);
    if (y > 1.38) s = melt(s, neck(x, y, z), 0.03);
    return s;
  }
  return { trunk, arm, leg, hand, limb, foot, shank, neck, body, toHand, toFoot, T, thin, fem };
}
/** a bare foot: x across (the big toe at minus), y up from the ground, z forward from the ankle */
export function footAt(x, y, z) {
  let s = ball(x, y, z, 0.002, 0.034, -0.032, 0.0315, 0.036, 0.036); // heel
  s = melt(s, bar(x, y, z, 0, 0.075, 0.002, -0.004, 0.052, 0.055, 0.032, 0.028), 0.03); // instep
  s = melt(s, blade(x, y, z, 0.01, 0.024, 0.0, 0.016, 0.017, 0.12, 0.028, 0.03, 0, 1, 0, 0.62), 0.024); // outer edge
  s = melt(s, blade(x, y, z, -0.01, 0.04, 0.05, -0.018, 0.021, 0.125, 0.026, 0.0265, 0, 1, 0, 0.78), 0.024); // ball
  if (z > 0.08) {
    const toe = (bx, bz, tx, tz, r, h) =>
      melt(
        bar(x, y, z, bx, h + 0.002, bz, mix(bx, tx, 0.55), h + 0.002, mix(bz, tz, 0.55), r * 0.92, r * 0.9),
        ball(x, y, z, tx, h - 0.002, tz - r * 0.6, r, r * 0.88, r * 1.25),
        0.006,
      );
    let t = toe(-0.026, 0.135, -0.0225, 0.187, 0.0118, 0.0115);
    t = min(t, toe(-0.0035, 0.14, -0.0005, 0.186, 0.0082, 0.0098));
    t = min(t, toe(0.013, 0.134, 0.0158, 0.178, 0.0077, 0.0092));
    t = min(t, toe(0.0275, 0.124, 0.0302, 0.167, 0.0073, 0.0087));
    t = min(t, toe(0.041, 0.11, 0.0428, 0.153, 0.0071, 0.0083));
    s = melt(s, t, 0.007);
  }
  s = carve(s, ball(x, y, z, -0.04, 0.0, 0.045, 0.026, 0.017, 0.045), 0.016); // arch
  return both(s, 0.0005 - y, 0.004);
}

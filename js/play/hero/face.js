// The head. Distances again, measured from the middle of the skull at the height of the eyes: x to the side, y up, z forward.
// A face is a handful of numbers over one skull. Lids and lips are strips of their own laid round the openings, so that their edges are
// clean and can close; everything else is cut from the solid.
import { PI, TAU, abs, clamp, cos, exp, hypot, max, min, mix, sin, ss } from './maths.js';
import { ball, bar, blade, both, carve, melt } from './shapes.js';
import { EYE } from './rig.js';
import { normals, slope } from './mesh.js';

export const HEAD = [0, 1.612, 0]; // where that middle lies in the resting body
const E = [EYE[0] - HEAD[0], EYE[1] - HEAD[1], EYE[2] - HEAD[2]];
export const EAR = 0.0678; // how far out the ears stand
export const BALL = 0.0136; // radius of an eyeball
/** Faces: 1 is the average, or 0 for the things a face may do without */
export const FACE = {
  jaw: 1,
  chin: 1,
  cheek: 1,
  nose: 1,
  bridge: 1,
  lip: 1,
  mouth: 1,
  brow: 1,
  eye: 1,
  tilt: 0,
  fold: 0.5,
  long: 1,
  full: 0.3,
  fem: 0,
  old: 0,
};
const N2 = (a, b) => exp(-a * a - b * b);
/** Nobody's face is the same on both sides: nose and mouth a millimetre to the left, the chin to the right, one corner of the mouth and one brow
 * higher. Moves the corners P in place; uneven() in shade.js is its twin */
export function uneven(P) {
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i],
      y = P[i + 1] - HEAD[1],
      front = ss(0.03, 0.06, P[i + 2]);
    P[i] += front * (0.0009 * ss(0, -0.03, y) - 0.0021 * ss(-0.066, -0.092, y) * ss(-0.13, -0.112, y));
    P[i + 1] +=
      front *
      (0.0009 * clamp(x / 0.026, -1, 1) * N2((y + 0.072) / 0.016, 0) +
        0.0012 * ss(-0.004, 0.02, x) * N2((y - 0.024) / 0.0085, 0));
  }
}

export function face(f) {
  const j = f.jaw * mix(0.94, 0.77, f.fem),
    ch = f.chin * mix(1, 0.8, f.fem),
    br = f.brow * mix(0.62, 0, f.fem),
    ck = f.cheek * mix(1, 1.02, f.fem),
    old = f.old, // 0 grown up .. 1 old
    ns = f.nose * mix(1, 0.85, f.fem) * (1 + 0.07 * old),
    lp = f.lip * mix(1, 1.24, f.fem) * (1 - 0.26 * old),
    fu = f.full,
    lo = f.long * mix(1, 0.965, f.fem), // of everything below the eyes
    wide = 0.0139 * f.eye * mix(1, 1.04, f.fem), // half the opening of the eye
    // passers-by (plain) keep narrower eyes: the wider ones have only been looked at on the player
    open = (f.plain ? 0.0046 : 0.0056) * f.eye * mix(1, 1.15, f.fem) * (1 - 0.16 * old),
    tilt = 0.075 + 0.1 * f.tilt,
    mw = 0.0252 * f.mouth * mix(1, 0.95, f.fem); // half the mouth
  const cran = (x, y, z) => {
    let s = ball(x, y, z, 0, 0.034, -0.013, 0.0685, 0.0765, 0.0895);
    s = melt(s, ball(x, y, z, 0, 0.01, -0.036, 0.0615, 0.068, 0.059), 0.05); // back of the head
    return melt(s, ball(x, y, z, 0, 0.037, 0.034, 0.0545, 0.043, 0.0535), 0.05); // forehead
  };
  // edges of the lids at x: the upper one fuller towards the nose, the lower one towards the temple
  const lids = (x) => {
    const u = clamp((x - E[0]) / wide, -1, 1),
      q = 1 - u * u,
      line = E[1] + tilt * (x - E[0]) - 0.0006;
    return [line + open * q ** 0.6 * (1 - 0.12 * u), line - open * 0.84 * q ** 0.75 * (1 + 0.18 * u), q];
  };
  // the line on which the lips meet, and how high each is
  const lips = (x) => {
    const t = min(abs(x) / mw, 1),
      k = max(0, 1 - t ** 2.4) ** 0.72;
    return [
      -0.0722 - 0.0007 * N2(x / 0.0052, 0) + 0.0004 * N2((abs(x) - 0.0095) / 0.006, 0) + 0.0013 * ss(0.4, 1, t),
      0.0082 * lp * k * (1 - 0.17 * N2(x / 0.0034, 0) + 0.1 * N2((abs(x) - 0.0066) / 0.0045, 0)) * (1 - 0.18 * t),
      0.0101 * lp * k * (1 - 0.12 * t),
    ];
  };
  const roll = (t) =>
    t <= 0 || t > 1.3 ? 0 : t < 0.42 ? max(0, 1 - (1 - t / 0.42) ** 2) ** 0.5 : 0.5 + 0.5 * cos(((t - 0.42) / 0.88) * Math.PI);
  /** the skin, its openings closed */
  function skin(x, y, z) {
    const X = hypot(x, 0.0075); // so that nothing creases down the middle
    x = abs(x);
    if (y < 0) y /= lo;
    let s = cran(x, y, z);
    s = melt(s, ball(x, y, z, 0.0, -0.034, 0.03, mix(0.0475, 0.0435, f.fem) * mix(1, ck, 0.5), 0.066, 0.0445), 0.045);
    s = melt(s, ball(X, y, z, 0.0405 * ck, -0.0225, 0.0475, 0.0225, 0.0175, 0.0235), 0.034); // cheekbone
    s = melt(s, bar(x, y, z, 0.046 * ck, -0.0175, 0.05, 0.0625, -0.01, 0.01, 0.0085, 0.007), 0.024); // its arch, back to the ear
    s = melt(s, bar(X, y, z, 0.0405 * j, -0.0645, 0.009, 0.0125 * j, -0.0965, 0.065, 0.0105, 0.0105), 0.028); // jaw
    s = melt(s, bar(x, y, z, 0.0555, -0.02, -0.004, 0.0405 * j, -0.0645, 0.007, 0.0105, 0.0105), 0.03);
    s = melt(s, ball(X, y, z, 0.0055 * ch, -0.0995, 0.0735, 0.0165 * ch, 0.0135, 0.0125 * ch), 0.024); // chin
    s = melt(s, ball(X, y, z, 0.029, -0.048, 0.049, 0.023 + 0.005 * fu, 0.029, 0.0205 + 0.006 * fu), 0.036); // cheek
    s = melt(s, ball(X, y, z, 0.013, -0.088, 0.02, 0.026, 0.018, 0.04), 0.028); // floor of the mouth
    s = melt(s, ball(x, y, z, 0, -0.069, 0.0615, 0.0275, 0.0235, 0.0255), 0.018); // the round of the teeth, under the lips
    if (old > 0) {
      // the cheek has sunk under its bone, the skin hangs a little at the jaw and under the chin
      s += 0.0034 * old * N2((x - 0.047) / 0.013, (y + 0.05) / 0.017) * ss(0.0, 0.03, z);
      s += 0.0022 * old * N2((x - 0.0575) / 0.012, (y - 0.02) / 0.016) * ss(0.02, 0.045, z); // temples
      s = melt(s, ball(X, y, z, 0.0305 * j, -0.0865, 0.0415, 0.0115 * old, 0.0125 * old, 0.0165 * old), 0.02);
      s = melt(s, bar(x, y, z, 0.007, -0.103, 0.05, 0.012, -0.135, 0.012, 0.004 * old, 0.004 * old), 0.018);
    }
    s += 0.0045 * N2((z + 0.001) / 0.0105, (y + 0.013) / 0.0125) * ss(0.045, 0.058, x); // room for the bowl of the ear
    // brow, and the shallow hollow below it
    s = melt(s, bar(X, y, z, 0.012, 0.0205, 0.0815, 0.0415, 0.0215, 0.0675, 0.0056 + 0.0022 * br, 0.005 + 0.002 * br), 0.032);
    s = carve(s, ball(x, y, z, E[0] - 0.004, 0.001, E[2] + 0.0252, 0.0165, 0.0095, 0.0095), 0.022);
    // nose: ridge, its sides, tip, wings that arch over the nostrils, the bridge between those
    const nz = 0.0018 * (f.bridge - 1),
      w = 0.0142 * ns;
    let n = bar(x, y, z, 0, 0.012, 0.0742 + nz, 0, -0.0315, 0.0908 + nz * 0.5, 0.0062, 0.0084);
    n = melt(n, bar(x, y, z, 0.0045, 0.0, 0.0688, 0.0098 * ns, -0.0375, 0.0795, 0.0062, 0.0072), 0.013);
    n = melt(n, ball(x, y, z, 0, -0.0382, 0.0942, 0.0102 * ns, 0.0086, 0.0092), 0.011);
    n = melt(n, ball(x, y, z, 0.0042 * ns, -0.0392, 0.0948, 0.0062 * ns, 0.0064, 0.0068), 0.008);
    let a = bar(x, y, z, 0.0092 * ns, -0.0408, 0.0922, w, -0.0418, 0.0848, 0.0041, 0.0046);
    a = melt(a, bar(x, y, z, w, -0.0418, 0.0848, 0.0136 * ns, -0.0458, 0.0782, 0.0046, 0.0036), 0.003);
    n = melt(n, a, 0.0062);
    n = melt(n, bar(x, y, z, 0, -0.0425, 0.0955, 0, -0.0478, 0.0835, 0.0034, 0.0036), 0.006);
    s = melt(s, n, 0.0095);
    s += 0.0008 * N2((x - 0.0204 * ns) / 0.003, (y + 0.0425) / 0.008) * ss(0.068, 0.076, z); // groove round the wing
    if (!f.plain) s = carve(s, bar(x, y, z, 0.0068 * ns, -0.0425, 0.0905, 0.0082 * ns, -0.0482, 0.0862, 0.0022, 0.0034), 0.002); // nostrils
    if (old > 0 && z > 0.035) {
      // from the wing of the nose past the corner of the mouth, and from there down to the jaw
      const t = clamp((-0.04 - y) / 0.036),
        line = mix(0.0205 * ns, mw + 0.0085, t ** 0.8),
        run = ss(-0.036, -0.043, y) * ss(-0.083, -0.07, y);
      s += 0.0021 * old * run * N2((x - line) / 0.0026, 0) - 0.0013 * old * run * N2((x - line - 0.0075) / 0.0058, 0);
      s += 0.0012 * old * N2((x - mw - 0.004 - 0.1 * (-0.074 - y)) / 0.0026, 0) * ss(-0.074, -0.08, y) * ss(-0.1, -0.09, y);
      // bags under the eyes
      const u = (x - E[0]) / 0.0165,
        bag = E[1] - 0.0142 + 0.0052 * u * u;
      s += (0.0011 * N2((y - bag) / 0.0021, 0) - 0.001 * N2((y - bag - 0.0042) / 0.0026, 0)) * old * ss(1.15, 0.6, abs(u));
    }
    // the lid over the ball, with its fold, deep or hardly there
    if (hypot(x - E[0], y - E[1], z - E[2]) < 0.035) {
      const [up, down, q] = lids(x),
        lid = hypot(x - E[0], y - E[1], z - E[2]) - BALL - 0.0016;
      s = melt(s, lid, 0.0095);
      s += 0.0012 * f.fold * N2((y - up - 0.0034 - 0.0018 * f.fold) / 0.0011, 0) * ss(0, 0.4, q);
      s -= 0.0006 * N2((y - down + 0.0056) / 0.0024, 0) * ss(0.0, 0.5, q);
    }
    if (z > 0.045 && y < -0.045) {
      const [part, ut, lt] = lips(x),
        c = ss(1.12, 0.93, x / mw);
      s -= (0.0036 * roll((y - part) / max(ut, 5e-4)) + 0.0046 * roll((part - y) / max(lt, 5e-4))) * c * min(1, 0.3 + ut * 92);
      s += 0.0007 * N2((y - part) / 0.0009, 0) * c;
      s += 0.0009 * N2((x - mw - 0.0005) / 0.005, (y - part + 0.0005) / 0.0055); // corners
      s += 0.0016 * N2(X / 0.017, (y + 0.0885) / 0.0048); // the hollow over the chin
      s +=
        (0.0011 * exp(-((x / 0.0034) ** 2)) - 0.0004 * exp(-(((x - 0.0062) / 0.0026) ** 2))) *
        ss(-0.053, -0.0575, y) *
        ss(-0.0665, -0.062, y); // groove under the nose
    }
    return s;
  }
  // the ear: a shell with a rolled rim, standing a little off the head
  function ear(x, y, z) {
    const a = 0.36, // away from the head behind
      dx = abs(x) - EAR,
      dz = z + 0.004,
      X = dx * cos(a) + dz * sin(a),
      Z = -dx * sin(a) + dz * cos(a),
      u = Z * 0.987 + (y + 0.01) * 0.159, // forward
      v = -Z * 0.159 + (y + 0.01) * 0.987, // up
      w = 0.0168 * mix(0.62, 1, ss(-0.03, 0.006, v)), // wide above, narrow at the lobe
      h = v > 0 ? 0.0315 : 0.0325,
      k = hypot((u + 0.0035) / w, v / h),
      rim = (k - 1) * min(w, 0.017),
      n = X - mix(0.0046, 0.0082, ss(0.38, 0.62, k)) - 0.0042 * ss(0.55, 1.0, k) * mix(1, 0.4, ss(-0.006, 0.006, u));
    let s = both(max(n - 0.0025, -n - mix(0.0065, 0.003, ss(0.62, 0.85, k))), rim, 0.002);
    s = melt(s, hypot(rim + 0.0026, n - 0.001) - 0.0031 * ss(-0.026, -0.012, v) - 0.0006, 0.0028); // rolled edge
    // the inner ridge, forked above, only behind the bowl
    s = melt(s, hypot((k - 0.64) * 0.0165, n - 0.0004) - 0.0034 * ss(-0.022, -0.012, v) * ss(0.0075, 0.0005, u) - 0.0002, 0.0018);
    s = melt(s, bar(u, v, X, 0.0115, 0.0035, 0.0052, 0.0005, 0.0022, 0.0034, 0.0021, 0.0012), 0.003); // where the rim begins, in the bowl
    s = melt(s, ball(u, v, X, 0.0116, -0.0062, 0.0052, 0.0034, 0.0056, 0.0036), 0.005); // the flap over the hole
    s = melt(s, ball(u, v, X, 0.0012, -0.0165, 0.0072, 0.0052, 0.003, 0.0028), 0.004); // its counterpart
    s = melt(s, ball(u, v, X, 0.0022, -0.0268, 0.0062, 0.0066, 0.0068, 0.0032), 0.006); // lobe
    return melt(s, blade(u, v, X, 0.006, 0.016, -0.004, 0.005, -0.018, -0.004, 0.008, 0.007, 1, 0, 0, 0.8), 0.006); // root
  }
  const H = HEAD[1],
    skull = (x, y, z) => melt(cran(abs(x), y - H, z), ball(x, y - H, z, 0.0, -0.034, 0.032, 0.049, 0.066, 0.052), 0.045);
  return {
    skin: (x, y, z) => skin(x, y - H, z),
    ear: (x, y, z) => ear(x, y - H, z),
    skull, // without features, for hair and hats
    lids,
    lips: (x) => lips(x).map((q, i) => (i ? q * lo : q * lo)),
    wide,
    mw,
    lo,
  };
}

// ---- strips round the openings ----
/** first point of the surface seen from the front at x, y */
const fromFront = (f, x, y, z = 0.12) => {
  for (let i = 0; i < 40; i++) {
    const d = f(x, y, z);
    if (d < 2e-5) break;
    z -= max(d * 0.9, 1e-5);
  }
  return z;
};
const G = [0, 0, 0, 1];
/**
 * A strip of rings round an opening. rows[i](j) -> { p, w, on }: place, weight (kept in W), and whether it lies on the solid f, which then
 * gives the normal
 */
function rings(f, rows, cols, W) {
  const n = rows.length,
    P = new Float32Array(n * cols * 3),
    I = [],
    w = [],
    on = [];
  rows.forEach((r, i) => {
    for (let c = 0; c < cols; c++) {
      const q = r(c);
      P.set(q.p, (i * cols + c) * 3);
      w.push(q.w ?? 0);
      on.push(q.on);
      if (i + 1 < n) {
        const a = i * cols + c,
          b = i * cols + ((c + 1) % cols);
        I.push(a, a + cols, b + cols, a, b + cols, b);
      }
    }
  });
  const N = normals(P, I);
  for (let i = 0; i < on.length; i++)
    if (on[i]) {
      slope(f, P[i * 3], P[i * 3 + 1], P[i * 3 + 2], G);
      const k = on[i] === true ? 1 : on[i];
      for (let q = 0; q < 3; q++) N[i * 3 + q] = mix(N[i * 3 + q], G[q], k);
    }
  return { P, N, I, cols, [W]: w };
}
const OUT = [0.0008, 0.0019, 0.0033, 0.0052, 0.0077, 0.0105, 0.013, 0.0165],
  // the outer rings slip under the skin that goes on from there
  under = (d, a, b) => 0.0007 * ss(a, b, d);
/** how far forward the edge of a lid lies at x, y: on the ball, but in the corners never further behind the skin than `deep` */
export const rim = (skin, x, y, r, deep) =>
  max(max(1e-6, r * r - (x - E[0]) ** 2 - (y - E[1]) ** 2) ** 0.5 + E[2], fromFront(skin, x, y + HEAD[1]) - deep);
/** The left eye's lids. weights: how far a corner follows the closing lid, plus for the upper and minus for the lower. */
export function eyelid(F, detail = 1) {
  const cols = detail > 0.7 ? 34 : detail > 0.3 ? 18 : 12,
    H = HEAD[1],
    out = detail > 0.3 ? OUT : [0.0019, 0.0052, 0.0095, 0.0165],
    edge = (c) => {
      const a = (c / cols) * TAU,
        x = E[0] + F.wide * cos(a),
        [up, down] = F.lids(x),
        s = sin(a);
      return [x, s >= 0 ? up : down, s, a];
    },
    ball_ = (x, y, r, deep) => rim(F.skin, x, y, r, deep),
    part = (s) => Math.sign(s) * abs(s) ** 0.6;
  const rows = [
    (c) => {
      // behind the edge it runs on under the ball; in the corners, where the opening is wider than the ball, a web of skin closes the gap
      const [x, y, s, a] = edge(c),
        X = x - Math.sign(cos(a)) * (cos(a) > 0 ? 0.0024 : 0.0036) * ss(0.72, 1, abs(cos(a)));
      return { p: [X, y + H + s * 0.0006, ball_(X, y, BALL - 0.0007, 0.0036)], w: part(s) };
    },
    (c) => {
      const [x, y, s] = edge(c);
      return { p: [x, y + H, ball_(x, y, BALL + 0.0012, 0.0012)], w: part(s) };
    },
  ];
  for (const d of out)
    rows.push((c) => {
      const [x, y, s, a] = edge(c),
        nx = cos(a) * 0.55,
        l = 1 / hypot(nx, s),
        X = x + nx * l * d,
        Y = y + s * l * d;
      return {
        p: [X, Y + H, fromFront(F.skin, X, Y + H) - under(d, 0.0085, 0.0165)],
        w: part(s) * ss(0.0105, 0.001, d),
        on: d < 0.001 ? 0.6 : true,
      };
    });
  return rings(F.skin, rows, cols, 'lid');
}
/** The lips, both sides. weights: 0 stays with the head .. 1 goes with the jaw */
export function mouth(F, jawShare, detail = 1) {
  const cols = detail > 0.7 ? 44 : detail > 0.3 ? 20 : 12, // what this leaves over is spent on inside()
    H = HEAD[1],
    out = detail > 0.3 ? [0.0011, 0.0026, 0.0046, 0.0069, 0.0095, 0.0125, 0.0155, 0.0185] : [0.0026, 0.0069, 0.0115, 0.0185],
    edge = (c) => {
      const a = (c / cols) * TAU,
        x = F.mw * cos(a);
      return [x, F.lips(x)[0], sin(a), a];
    };
  const inner = (d, z, on) => (c) => {
    const [x, y, s] = edge(c),
      Y = y + s * d;
    return { p: [x * (1 - 6 * abs(z)), Y + H, fromFront(F.skin, x, y + H) + z], w: s < 0 ? min(1, -s * 6) : 0, on };
  };
  const rows = [inner(0.004, -0.012), inner(0.0006, -0.005), inner(0, -0.0003, 0.7)];
  for (const d of out)
    rows.push((c) => {
      const [x, y, s, a] = edge(c),
        nx = cos(a) * 0.42,
        l = 1 / hypot(nx, s),
        X = x + nx * l * d,
        Y = y + s * l * d + H,
        z = fromFront(F.skin, X, Y),
        near = ss(0.013, 0.004, d);
      return {
        p: [X, Y, z - under(d, 0.0105, 0.0185)],
        w: mix(jawShare(X, Y, z), s < 0 ? min(1, -s * 6) : 0, near),
        on: true,
      };
    });
  return rings(F.skin, rows, cols, 'jaw');
}
/** what is behind the lips, seen when they open: a dark hollow, and the upper teeth, eight of them, each a little rounded; for people further off
 * one plain row in few triangles. Without it one looks through an open mouth out of the back of the head, which is drawn from outside only */
export function inside(F, detail = 1) {
  const H = HEAD[1],
    grid = (nx, ny, at, shade) => {
      const P = [],
        I = [],
        ao = [];
      for (let j = 0; j <= ny; j++)
        for (let i = 0; i <= nx; i++) {
          P.push(...at((i / nx) * 2 - 1, j / ny));
          ao.push(shade(i, j));
          if (i < nx && j < ny) {
            const a = j * (nx + 1) + i,
              b = a + nx + 1;
            I.push(a, b, b + 1, a, b + 1, a + 1);
          }
        }
      return { P: Float32Array.from(P), N: normals(P, I), I, ao };
    },
    front = (x, y) => fromFront(F.skin, x, y + H),
    line = F.lips(0)[0],
    tn = detail > 0.7 ? 32 : detail > 0.3 ? 8 : 6;
  return {
    hollow: grid(...(detail > 0.7 ? [8, 5] : detail > 0.3 ? [4, 3] : [3, 2]), (u, v) => {
      const x = u * F.mw * 1.05,
        y = line + 0.014 - 0.034 * v,
        rim = max(abs(u), abs(v * 2 - 1)) ** 4;
      return [x, y + H, front(x * 0.9, line) - mix(0.034, 0.012, rim)];
    }, () => 0.4), // prettier-ignore
    teeth: grid(tn, detail > 0.7 ? 3 : 1, (u, v) => {
      const x = u * F.mw * 0.9,
        gap = abs(sin(u * 4 * PI)) ** 0.25;
      return [x, line + 0.0065 - (0.0105 - 0.002 * u * u - 0.0003 * (1 - gap)) * v + H, front(x, line) - 0.0135 - 0.0008 * (1 - gap)];
    }, (i, j) => (i % 4 || tn < 32 ? 1 : 0.86) * [0.75, 1, 1, 1][j] * (1 - 0.85 * abs((2 * i) / tn - 1) ** 3)), // prettier-ignore
  };
}
/** is a point of the skin covered by the strips? */
export const covered = (F) => (x, y, z) => {
  if (z < 0.05) return false;
  x = abs(x);
  y -= HEAD[1];
  const u = (x - E[0]) / (F.wide + 0.0105),
    [up, down] = F.lids(clamp(x, E[0] - F.wide * 0.98, E[0] + F.wide * 0.98)),
    m = (up + down) / 2,
    v = (y - m) / ((up - down) / 2 + 0.0105);
  if (u * u + v * v < 1) return true;
  const a = x / (F.mw + 0.011),
    b = (y - F.lips(min(x, F.mw))[0]) / 0.012;
  return a * a + b * b < 1 && z > 0.06;
};

// The bodies of the images of the Buddha, each of one piece: limbs, trunk and robe grow out of one another without a seam, hands have a palm and
// fingers, feet have toes. figures.js gives them their heads and asks for them from near by; in the distance its tubes will do.
// Measures are shares of the height, as there: seated from the seat to the crown, standing from the ground, lying from the crown to the soles.
import { curve } from './mesh.js';
import { Flesh, flip, lay, limb, trunk } from './flesh.js';
const { sin, max, min, abs, hypot, PI, floor } = Math;
const unit = (v) => { const l = hypot(...v) || 1; return v.map((q) => q / l); }; // prettier-ignore
const ease = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; // prettier-ignore
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// ---- hands and feet ----
// a hand from the wrist at 0, 0, 0 along -y, its palm towards -z, the thumb at -x. All four fingers are of nearly one length, as the canon has it
const handOf = (bend) =>
  new Flesh([
    { of: limb([[0, 0.012, 0, 0.0265], [0, 0, 0, 0.0275], [0, -0.05, 0.004, 0.024]], 2) }, // prettier-ignore
    { of: [0, 1, 2, 3].map((i) => [-0.014 + i * 0.01, -0.03, 0.002, 0.021, -0.034 + i * 0.0232, -0.112, 0.003, 0.0135]), k: 0.016, join: 0.03 }, // prettier-ignore
    ...[0.088, 0.1, 0.098, 0.084].map((l, i) => {
      const x = -0.034 + i * 0.0232, out = (i - 1.5) * 0.0035; // prettier-ignore
      return { of: limb([[x, -0.1, 0.003, 0.0125], [x + out * 0.5, -0.115 - l * 0.45, -bend * 0.02, 0.0112], [x + out, -0.115 - l * 0.8, -bend * 0.06, 0.009], [x + out * 1.2, -0.115 - l, -bend * 0.08 + 0.002, 0.0055]]), join: 0.011 }; // prettier-ignore
    }),
    { of: limb([[-0.018, -0.03, -0.004, 0.019], [-0.048, -0.066, -0.01, 0.0155], [-0.06, -0.1, -0.012, 0.0125], [-0.06, -0.136, -0.009, 0.0065]]), join: 0.016 }, // prettier-ignore
  ]);
const REST = handOf(0.3),
  STRAIGHT = handOf(0.06);
// a foot on level ground, the ankle over 0, 0, -0.03, toes towards +z, all five of one length
const footOf = (ankle, floor) =>
  new Flesh(
    [
      { of: limb(ankle, 2) }, // prettier-ignore
      { of: [0, 1, 2, 3, 4].map((i) => [(i - 2) * 0.004, 0.036, -0.012, 0.019, (i - 2) * 0.0115, 0.0125, 0.056, 0.0115]), k: 0.014, join: 0.03 }, // prettier-ignore
      ...[0, 1, 2, 3, 4].map((i) => ({ of: limb([[(i - 2) * 0.0128, 0.0115, 0.056, 0.0072], [(i - 2) * 0.0142, 0.0098, 0.075, 0.0064], [(i - 2) * 0.0145, 0.0084, 0.087, 0.0068], [(i - 2) * 0.0144, 0.0074, 0.093, 0.0054]], 2), join: 0.0035 })), // prettier-ignore
    ],
    { floor },
  );
const FOOT = footOf(
    [
      [0, 0.09, -0.03, 0.022],
      [0, 0.05, -0.028, 0.0235],
      [0, 0.026, -0.036, 0.0245],
    ],
    0,
  ),
  POINTED = footOf(
    [
      [0, 0.034, -0.05, 0.0245],
      [0, 0.03, -0.028, 0.0245],
      [0, 0.026, -0.036, 0.0235],
    ],
    null,
  ); // lies in one line with the shin
// turns the frame so that a hand's fingers point along f and its palm faces p
export function aim(g, f, p) {
  const u = (v) => { const l = hypot(...v); return v.map((q) => q / l); }, F = u(f), k = F[0] * p[0] + F[1] * p[1] + F[2] * p[2], P = u(p.map((q, i) => q - k * F[i])), X = [F[1] * P[2] - F[2] * P[1], F[2] * P[0] - F[0] * P[2], F[0] * P[1] - F[1] * P[0]], m = g.m; // prettier-ignore
  g.m = [X, F.map((q) => -q), P.map((q) => -q)].flatMap((v) => [0, 1, 2].map((i) => m[i] * v[0] + m[3 + i] * v[1] + m[6 + i] * v[2])).concat(m.slice(9)); // prettier-ignore
  return g;
}
// for the distance, made of tubes: a left hand (side -1: a right one) of four fingers and a thumb: from the wrist at 0, 0, 0 along -y, its palm towards -z
export function hand(g, k, bend = 0.2, side = 1, thumb = 1) {
  g.push().size(side * k, k, k);
  g.tube([[0, 0, 0, 0.028], [0, -0.05, 0.006, 0.04], [0, -0.1, 0.006, 0.043], [0, -0.13, 0, 0.036]], 7, { flat: 0.5 }); // prettier-ignore
  if (g.shows(0.05))
    for (let i = 0; i < 4; i++) {
      const x = -0.033 + i * 0.022, l = [0.085, 0.098, 0.096, 0.082][i]; // all of nearly the same length, as the canon has it
      g.tube([[x * 0.9, -0.115, 0.004, 0.0125], [x, -0.115 - l * 0.5, -bend * 0.03, 0.0115], [x * 1.05, -0.115 - l, -bend * 0.09, 0.004]], 5); // prettier-ignore
    }
  else g.tube([[0, -0.12, 0, 0.036], [0, -0.21, -bend * 0.08, 0.02]], 5, { flat: 0.4 }); // prettier-ignore
  if (thumb && g.shows(0.04)) g.tube([[-0.03, -0.03, 0, 0.016], [-0.058, -0.075, -0.004, 0.0145], [-0.062, -0.125, -0.008, 0.005]], 5); // prettier-ignore
  g.pop();
}
// lays a hand or a foot at p, its length along f, palm or sole towards q. s: its size, less than 0: the other hand
function place(g, ink, what, p, f, q, s) {
  if (!g.close && g.scale < 4 && (what === REST || what === STRAIGHT)) {
    ink(g, 'skin');
    hand(aim(g.push().move(...p), f, q), abs(s), what === REST ? 0.25 : 0.1, s < 0 ? -1 : 1);
    return void g.pop();
  }
  const F = unit(f), k = F[0] * q[0] + F[1] * q[1] + F[2] * q[2], Q = unit(q.map((c, i) => c - k * F[i])), foot = what === FOOT || what === POINTED, Y = foot ? Q.map((c) => -c) : F.map((c) => -c), Z = foot ? F : Q.map((c) => -c), X = cross(Y, Z), m = g.push().m; // prettier-ignore
  const at = (v) => [0, 1, 2].map((i) => m[i] * v[0] + m[3 + i] * v[1] + m[6 + i] * v[2]);
  g.m = [...at(X), ...at(Y), ...at(Z), ...at(p).map((c, i) => c + m[9 + i])];
  g.size(s, abs(s), abs(s));
  // a finger is 12 mm thick on a figure of a metre, and wants two cells across it
  const c = foot
    ? [0.013, g.scale > 6 ? 0.0044 : g.scale > 2.4 ? 0.0055 : 0.0066]
    : [0.0085, g.scale > 6 ? 0.0058 : g.scale > 4 ? 0.0066 : 0.0085];
  lay(g, what, max(c[+g.close], (g.close ? 0.013 : 0.03) / g.scale), [[() => ink(g, 'skin')]]);
  g.pop();
}
// ---- seated ----
const TORSO = [[0.02, 0.2, 0.15, -0.05], [0.12, 0.185, 0.14, -0.045], [0.2, 0.156, 0.112, -0.04], [0.28, 0.15, 0.104, -0.035], [0.37, 0.17, 0.114, -0.03], [0.46, 0.202, 0.124, -0.026], [0.54, 0.22, 0.12, -0.028], [0.6, 0.208, 0.102, -0.034], [0.64, 0.16, 0.082, -0.036], [0.664, 0.1, 0.068, -0.034], [0.69, 0.066, 0.06, -0.028], [0.74, 0.058, 0.057, -0.02], [0.775, 0.053, 0.053, -0.015], [0.81, 0.036, 0.038, -0.006]]; // prettier-ignore
const shoulder = [0.212, 0.566, -0.036, 0.059], elbow = [0.302, 0.4, -0.045, 0.047], ramp = [0.5, 0.58, 0.006, 0.06]; // prettier-ignore
const breast = [[0.07, 0.535, 0.04, 0.055, 0.125, 0.55, 0.02, 0.05]];
const LEGS = [
  // the right leg lies on the left one
  { of: limb([[-0.1, 0.105, -0.03, 0.115], [-0.405, 0.088, 0.14, 0.085], [0.145, 0.138, 0.262, 0.036]], 1), k: 0.03, join: 0.05 }, // prettier-ignore
  { of: limb([[0.1, 0.105, -0.03, 0.115], [0.405, 0.084, 0.14, 0.083], [-0.08, 0.05, 0.3, 0.049], [-0.2, 0.042, 0.29, 0.035]], 1), k: 0.03, join: 0.02 }, // prettier-ignore
];
const inLap = (up) => [shoulder, elbow, [0.23, 0.275 + up, 0.09, 0.042], [0.112, 0.208 + up, 0.186, 0.027], [0.09, 0.204 + up, 0.191, 0.0255], [0.068, 0.203 + up, 0.193, 0.017]]; // prettier-ignore
// k: how much wider than usual the shoulders are; waist, lap and hands stay where they are
const wider = (k) => ([x, y, z, r]) => [x * (1 + (k - 1) * ease(0.24, 0.52, y)), y, z, r]; // prettier-ignore
const seat = (right, k = 1) => {
  const w = wider(k), arm = (L) => limb(L.map(w)), chest = breast.map(([a, b, c, r, d, e, f, s]) => [a * k, b, c, r, d * k, e, f, s]); // prettier-ignore
  const torso = TORSO.map(([y, a, b, z]) => [y, a * (1 + (k - 1) * ease(0.24, 0.5, y) * ease(0.69, 0.62, y)), b, z]);
  return new Flesh([{ of: trunk(torso) }, ...LEGS, { of: flip(arm(right)), join: ramp }, { of: arm(inLap(0)), join: ramp }, { of: [...chest, ...flip(chest)], k: 0.02, join: 0.06 }], { floor: 0.002 }); // prettier-ignore
};
const DOWN = [shoulder, elbow, [0.338, 0.268, 0.14, 0.035], [0.345, 0.225, 0.236, 0.0275], [0.345, 0.216, 0.256, 0.0255], [0.345, 0.198, 0.268, 0.017]]; // prettier-ignore
const SEATED = new Map(); // kept for good, for their nets are used again
const seated = (pose, k) => {
  k = min(1.25, max(0.85, floor(k * 50 + 0.5) / 50));
  const key = pose + k;
  if (!SEATED.has(key)) SEATED.set(key, seat(pose === 'earth' ? DOWN : inLap(0.024), k));
  return SEATED.get(key);
};
// more than 0 where the robe lies: it leaves the right shoulder bare, and ends at the wrist and the ankles
const seatedRobe = (b) => (p) => {
  const [x, y] = p,
    line = max(0.585 + 1.1 * x - y, 0.34 - y);
  return min(line, 0.04 - b.nearer(p, 3, [0, 1, 2]), -min(b.nearer(p, 4, [0, 1, 2]), 0.135 - x), -min(b.nearer(p, 1, [0, 2, 4]), x - 0.1), -min(b.nearer(p, 2, [0, 1]), -0.14 - x)); // prettier-ignore
};
// ---- standing and walking ----
const ROBE = [[0.045, 0.104, 0.056, 0.004], [0.1, 0.1, 0.056, 0.004], [0.235, 0.1, 0.06, 0.004], [0.375, 0.104, 0.065, 0.006], [0.485, 0.11, 0.071, 0.0], [0.54, 0.113, 0.074, -0.004], [0.595, 0.102, 0.067, -0.004], [0.655, 0.093, 0.058, 0], [0.715, 0.102, 0.063, 0.002], [0.775, 0.12, 0.067, 0.002], [0.815, 0.118, 0.058, -0.003], [0.845, 0.09, 0.047, -0.006], [0.862, 0.056, 0.04, -0.006], [0.876, 0.039, 0.037, -0.002], [0.9, 0.036, 0.036, 0.002]]; // prettier-ignore
const top = [[0.1, 0.815, -0.004, 0.0335], [0.137, 0.795, -0.006, 0.0335]]; // prettier-ignore
const raised = limb([...top, [0.16, 0.73, -0.012, 0.028], [0.168, 0.674, -0.006, 0.026], [0.166, 0.654, 0.03, 0.0235], [0.16, 0.672, 0.074, 0.0195], [0.155, 0.704, 0.099, 0.0165], [0.154, 0.72, 0.104, 0.016], [0.154, 0.736, 0.105, 0.011]]); // prettier-ignore
const hanging = limb([...top, [0.168, 0.71, -0.012, 0.028], [0.182, 0.62, -0.01, 0.025], [0.188, 0.54, 0.004, 0.021], [0.186, 0.475, 0.018, 0.0165], [0.186, 0.46, 0.02, 0.011]]); // prettier-ignore
const high = [0.745, 0.8, 0.004, 0.034];
const sway = (y) => (y > 0.9 ? 0 : 0.026 * sin((PI * y) / 0.9) * min(1, (0.9 - y) / 0.12));
const thigh = (walk) =>
  walk
    ? [limb([[-0.03, 0.5, 0.0, 0.07], [-0.028, 0.3, 0.05, 0.05], [-0.045, 0.1, 0.03, 0.035]]), limb([[0.07, 0.5, -0.004, 0.066], [0.085, 0.3, 0.02, 0.048], [0.062, 0.1, -0.085, 0.034]])] // prettier-ignore
    : [limb([[0.05, 0.5, 0.006, 0.066], [0.05, 0.3, 0.016, 0.052], [0.048, 0.09, 0.006, 0.038]]), flip(limb([[0.05, 0.5, 0.006, 0.066], [0.05, 0.3, 0.016, 0.052], [0.048, 0.09, 0.006, 0.038]]))]; // prettier-ignore
const stand = (right, left, walk) => new Flesh([{ of: trunk(walk ? ROBE.map(([y, a, b, z]) => [y, a * (y < 0.45 ? 0.9 : 1), b * (y < 0.45 ? 0.72 : 1), y < 0.45 ? z - 0.012 : z]) : ROBE, { sq: 2.2, warp: walk ? sway : null }) }, ...thigh(walk).map((of) => ({ of, join: 0.05 })), { of: flip(right), join: high }, { of: left, join: high }], { floor: 0.045 }); // prettier-ignore
const STANDING = { both: stand(raised, raised), one: stand(raised, hanging), down: stand(hanging, hanging), walking: stand(hanging, raised, true) }; // prettier-ignore
const standingRobe = (b) => (p) => {
  const [x, y] = p,
    line = 0.815 + 0.6 * x - y,
    wrist = b === STANDING.both || b === STANDING.walking ? min(p[2] - 0.05, y - 0.69) : 0.5 - y;
  return min(line, -b.nearer(p, 3, [0, 1, 2]), -min(b.nearer(p, 4, [0, 1, 2]), wrist));
};
// ---- lying on the right side, the head towards -x ----
const LYING = new Flesh([
  { of: trunk([[-0.3, 0.04, 0.04, 0.118], [-0.285, 0.052, 0.085, 0.125], [-0.25, 0.064, 0.114, 0.13], [-0.2, 0.068, 0.118, 0.126], [-0.12, 0.062, 0.1, 0.105], [-0.05, 0.06, 0.09, 0.094], [0.03, 0.068, 0.099, 0.101], [0.1, 0.071, 0.1, 0.101], [0.22, 0.063, 0.085, 0.086], [0.34, 0.053, 0.07, 0.071], [0.45, 0.047, 0.061, 0.063], [0.472, 0.045, 0.058, 0.062]], { along: 'x' }) }, // prettier-ignore
  { of: limb([[-0.25, 0.195, 0.004, 0.038], [-0.215, 0.232, 0.018, 0.0335], [-0.12, 0.213, 0.034, 0.026], [-0.02, 0.19, 0.04, 0.0215], [0.058, 0.199, 0.036, 0.0165], [0.074, 0.198, 0.036, 0.011]]), join: 0.016 }, // prettier-ignore
  { of: limb([[-0.25, 0.066, 0.012, 0.034], [-0.29, 0.036, 0.04, 0.03], [-0.345, 0.027, 0.05, 0.026], [-0.368, 0.045, 0.038, 0.0225], [-0.376, 0.085, 0.02, 0.0185], [-0.376, 0.112, 0.01, 0.0165], [-0.389, 0.119, 0.01, 0.011]]), join: 0.016 }, // prettier-ignore
  { of: limb([[-0.27, 0.128, 0, 0.05], [-0.3, 0.147, 0.002, 0.038], [-0.335, 0.167, 0.002, 0.036]]), join: 0.03 }, // prettier-ignore
], { floor: 0 }); // prettier-ignore
const lyingRobe = (p) => {
  const [x, y] = p;
  return min(
    x + 0.235 + 0.42 * (y - 0.13),
    -LYING.nearer(p, 2, [0]),
    -LYING.nearer(p, 3, [0]),
    -min(LYING.nearer(p, 1, [0]), x - 0.03),
  );
};
// ---- what is laid over them ----
/** cells for a figure h metres high, or 0 where tubes will do */
export function cellOf(g, h) {
  if (!g.fine) return 0;
  const c = g.close
    ? max(h > 6 ? 0.0135 : h > 4 ? 0.021 : 0.028, h < 0.9 ? 0.042 / h : min(0.046, 0.05 / h))
    : h > 1.28 && h < 2.2
      ? 0.044 // a small one: as light as the tubes, but with its robe and its folds
      : max(0.024, 0.06 / h);
  return c > 0.047 ? 0 : c;
}
// How the folds of a robe of cloth run: [across them, along them, how deep 0..1]; the shader draws them. From the left shoulder they fan out over
// the trunk; over the lap they run along the legs, and in standing they fall straight. A gilded robe clings and has none, as on the old images.
// Angles are the same to the left and to the right (abs), or they would jump by a whole turn at the back.
// Between the two ways lies a strip without any: no triangle of the net may reach from one into the other
const fan = (x, y, sx, sy) => [Math.atan2(x - sx, sy - y), hypot(x - sx, y - sy)];
const seatedFolds = ([x, y, z]) => {
  const k = ease(0.25, 0.34, y), [a, d] = y > 0.21 ? fan(x, y, 0.19, 0.68) : [2.6 * y + 1.1 * z + 0.9 * hypot(x, 0.12), abs(x) * 1.6]; // prettier-ignore
  return [a, d, y > 0.21 ? k * ease(0.05, 0.16, d) : 0.7 * ease(0.175, 0.11, y)];
};
const standingFolds = ([x, y, z]) => {
  const k = ease(0.54, 0.64, y), [a, d] = y > 0.48 ? fan(x, y, 0.12, 0.86) : [abs(Math.atan2(x, z)), y]; // prettier-ignore
  return [a, d, y > 0.48 ? k * ease(0.03, 0.09, d) : ease(0.42, 0.3, y)];
};
const lyingFolds = ([x, y, z]) => [abs(Math.atan2(z, y - 0.09)) * 1.3, x, 0.8 * ease(-0.24, -0.16, x)];
// the body, its robe a little thicker than the skin, with a hem along every edge
function dress(g, ink, b, cell, where, robe) {
  const cloth = () => (ink(g, 'robe'), robe && g.ink('cloth', robe, { glow: 0.6 }));
  const hems = [];
  g.folds = robe ? (b === LYING ? lyingFolds : Object.values(STANDING).includes(b) ? standingFolds : seatedFolds) : null;
  lay(g, b, cell, [[cloth, where, 0.0035], [() => ink(g, 'skin')]], (line, closed) => hems.push([line, closed])); // prettier-ignore
  g.folds = null;
  if (!g.shows(0.02)) return cloth;
  // seams and pleats are a few millimetres thick: the weave of the cloth round them would look like rope
  const seam = () => (ink(g, 'robe'), robe && g.ink('plain', robe, { glow: 0.6 }));
  seam();
  for (const [L, closed] of hems) {
    // evenly spaced, and smoothed: the net's own steps must not show
    const step = max(cell * 0.9, 0.016), Q = [L[0]]; // prettier-ignore
    let far = 0;
    for (let i = 1; i < L.length; i++) {
      far += hypot(...L[i].map((q, k) => q - L[i - 1][k]));
      if (far >= step) (Q.push(L[i]), (far = 0));
    }
    if (Q.length < 5) continue;
    const n = Q.length, w = (i) => (closed ? Q[(i + n) % n] : Q[max(0, min(n - 1, i))]); // prettier-ignore
    const S = Q.map((q, i) => b.on(...q.map((c, k) => (w(i - 1)[k] + 2 * c + w(i + 1)[k]) / 4), 0.002));
    g.tube(S.map((q) => [...q, 0.0036]), 5, { smooth: 2, closed, caps: !closed }); // prettier-ignore
  }
  return seam;
}
// the three soft folds of the neck, round its front from side to side: heights, and how thick
function folds(g, ink, b, ys, z, r) {
  if (!g.close || !g.shows(r * 2)) return;
  ink(g, 'skin');
  const n = g.scale > 4 ? 16 : 8;
  for (const y of ys) g.tube(Array.from({ length: n + 1 }, (_, i) => { const a = ((i * 2) / n - 1) * 1.9, k = Math.cos((a / 1.9) * (PI / 2)); return [...b.on(0.06 * sin(a), y - 0.008 * k, z + 0.06 * Math.cos(a), -r * 0.72), r * (0.25 + 0.75 * k)]; }), 6, { smooth: 1 }); // prettier-ignore
}
// the folded cloth over the left shoulder: along points on the skin, w wide, ending in a fishtail
function sash(g, b, cloth, line, w) {
  cloth();
  const L = curve(line, 4), m = L.length - 1; // prettier-ignore
  g.sheet((u, v) => {
    const t = v * m, i = min(m - 1, floor(t)), k = t - i, c = L[i].map((q, e) => q + (L[i + 1][e] - q) * k), tail = v > 0.93 ? (v - 0.93) * 0.35 * abs(u - 0.5) * 2 : 0; // prettier-ignore
    const fold = (u * 4) % 1, over = 1 + 0.12 * ease(0.8, 1, v); // each pleat lies on the edge of the next one, and they open a little towards the end
    return b.on(c[0] + (0.5 - u) * w * over, c[1] - tail - 0.006 * fold * ease(0.9, 1, v), c[2], 0.0065 + 0.0065 * min(fold * 1.15, (1 - fold) * 7.5));
  }, ...(g.close ? (g.scale > 4 ? [17.5, 26] : g.scale > 2 ? [12.5, 22] : [10, 11]) : [8, 16]), { thick: g.close && g.scale > 4 ? 0.003 : 0 }); // prettier-ignore
}
/** the body of a pose in cells of size `cell`, in shares of the height; false if there is none for it */
export function bodyOf(g, ink, pose, cell, { robe, hands, shoulder: k = 1 } = {}) {
  if (pose === 'earth' || pose === 'meditation') {
    const b = seated(pose, k),
      cloth = dress(g, ink, b, cell, seatedRobe(b), robe);
    folds(g, ink, b, [0.69, 0.709, 0.728], -0.026, 0.0042);
    sash(g, b, cloth, [[0.1, 0.45, -0.17], [0.12, 0.57, -0.15], [0.138, 0.625, -0.09], [0.142, 0.64, -0.036], [0.132, 0.62, 0.02], [0.1, 0.55, 0.1], [0.088, 0.45, 0.11], [0.074, 0.35, 0.1], [0.066, 0.29, 0.09]].map(wider(k)), 0.06); // prettier-ignore
    // cloth that falls between the knees
    g.sheet((u, v) => [(u - 0.5) * (0.17 + 0.17 * (1 - v)), 0.003 + 0.062 * v, 0.335 + 0.045 * (1 - v) * sin(PI * u) + 0.005 * sin(u * 22) * (1 - v * 0.6)], g.sides(22, 8), 4); // prettier-ignore
    if (pose === 'earth') place(g, ink, STRAIGHT, [-0.345, 0.216, 0.258], [0, -0.86, 0.5], [0, -0.5, -0.86], -0.92);
    else place(g, ink, REST, [-0.09, 0.228, 0.192], [1, 0, 0.12], [0, 1, 0], -0.92);
    place(g, ink, REST, [0.09, 0.204, 0.192], [-1, 0, 0.12], [0, 1, 0], 0.92);
    // soles up, the right one on the left thigh
    place(g, ink, POINTED, [0.186, 0.186, 0.25], [0.86, 0.1, -0.5], [0.1, 1, 0.25], 1.45);
    place(g, ink, POINTED, [-0.24, 0.09, 0.29], [-1, 0.02, -0.3], [0, 1, 0.3], -1.45);
    return true;
  }
  if (pose === 'reclining') {
    dress(g, ink, LYING, cell, lyingRobe, robe);
    for (const y of [0.034, 0.094]) place(g, ink, FOOT, [0.477, y, 0.018], [0.12, 0, 1], [1, 0, -0.1], 0.98);
    place(g, ink, REST, [0.058, 0.199, 0.036], [1, -0.04, 0], [0, -1, 0], 0.6);
    place(g, ink, STRAIGHT, [-0.376, 0.112, 0.01], [-0.883, 0.469, 0], [0.469, 0.883, 0], -0.6);
    return true;
  }
  const walk = pose === 'walking', how = walk ? 'walking' : hands === 'down' || hands === 'one' ? hands : 'both', b = STANDING[how]; // prettier-ignore
  const cloth = dress(g, ink, b, cell * 0.72, standingRobe(b), robe);
  folds(g, ink, b, [0.868, 0.877, 0.886], 0, 0.0022);
  sash(g, b, cloth, [[0.052, 0.72, -0.08], [0.06, 0.82, -0.07], [0.066, 0.868, -0.01], [0.062, 0.835, 0.05], [0.055, 0.76, 0.08], [0.047, 0.68, 0.08], [0.042, 0.6, 0.08], [0.04, 0.53, 0.09]], 0.034); // prettier-ignore
  // the hem over the feet
  if (g.shows(0.02)) g.tube(Array.from({ length: 28 }, (_, i) => [...b.on((walk ? sway(0.06) : 0) + 0.1 * sin((i / 28) * 2 * PI), 0.056, 0.06 * sin(PI / 2 - (i / 28) * 2 * PI), 0.003), 0.004]), 5, { closed: true, caps: false, smooth: 1.4 }); // prettier-ignore
  // wings of the robe at both sides, down from the arms
  if (g.shows(0.02)) g.both((g, s) => g.sheet((u, v) => { const y = 0.07 + 0.47 * v, w = 0.09 + 0.075 * (1 - v) ** 0.7 * (0.3 + 0.7 * u); return [w + (walk ? s * sway(y) : 0), y - 0.02 * u * (1 - v), -0.006 - 0.022 * u * (1 - v) + 0.004 * sin(v * 9 + u * 4) * u]; }, g.sides(4, 2), g.sides(14, 8), { thick: 0.005 })); // prettier-ignore
  const up = (s) => place(g, ink, STRAIGHT, [s * 0.154, 0.72, 0.104], [0, 1, 0.06], [0, -0.06, 1], s * 0.58);
  const down = (s) => place(g, ink, REST, [s * 0.186, 0.475, 0.018], [0, -1, 0.12], [-s, 0, 0], s * 0.6);
  (how === 'both' || how === 'one' ? up : down)(-1);
  (how === 'both' || walk ? up : down)(1);
  if (walk) {
    place(g, ink, FOOT, [-0.045, 0, 0.062], [0.06, 0, 1], [0, -1, 0], 1);
    place(g, ink, FOOT, [0.062, 0.03, -0.062], [0, -0.3, 1], [0, -1, -0.3], 1);
  } else for (const s of [-1, 1]) place(g, ink, FOOT, [s * 0.044, 0, 0.034], [s * 0.1, 0, 1], [0, -1, 0], 1);
  return true;
}

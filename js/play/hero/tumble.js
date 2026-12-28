// Being knocked over: the same fall for the player (acts.js) and for everybody in the street (js/th/folk/fallen.js). Nobody is hurt: one flies,
// lands, slides, lies there for a moment, sits up, gets up and brushes the dust off. Only numbers in here, no drawing and no browser.
//
//   const f = fall([vx, vz], yaw, { kind?, dice })    the push, metres a second in the scene; yaw: which way they looked
//   const a = at(f, t, yaw)  -> { fig, facing, phase, over }   t: seconds since; fig for figure() below, share: how much of it counts
//   facing: which way they look in the end, as yaw; whoever moves the body turns it that way as soon as it lies. yaw: how the body is turned
//   just then. The figure looks the same whatever that is: a turn from one picture to the next is not seen
//   go(f, t)             -> [vx, vz] how fast they are carried along just then
//   figure(m, p, fig, w) puts body m = { rest, c: Chain } into it, or w of the way there; p is a pose of pose.js
//   slope(m, p, q)       ... on ground that is turned by q
//   quick: the player, who wants to go on: hardly lies there, and gets up in one go
//   KINDS                back, roll, bonnet, sit, stumble; f.kind says which one it has become, f.time how long all of it takes
import { clamp, mix, qmul, spin, ss, turn } from './maths.js';
import { BONE, SIDES, handFrame } from './rig.js';
import { get, set } from './pose.js';
import { grip } from './limbs.js';

const { PI, abs, atan2, cos, exp, hypot, max, min, sin } = Math,
  [X, Y, Z] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], // prettier-ignore
  TAU = 2 * PI,
  euler = (x, y, z) => qmul(spin(Y, y), qmul(spin(X, x), spin(Z, z))),
  wrap = (a) => a - TAU * Math.round(a / TAU);
export const KINDS = ['back', 'roll', 'bonnet', 'sit', 'stumble'];

// A figure: at: the hips, metres; pose: pitch (forward plus), roll, spin about the body's own length; back, neck; arms: forward, out, turned
// in, elbow, turn of the hand, its bend; legs: forward, out, turned out, knee, foot, toes
const arm = (l, r) => ({ armL: l, armR: r }),
  leg = (l, r) => ({ legL: l, legR: r });
export const FIGURES = {
  stand: { touch: 0, at: [0, 0.945, 0], pose: [0, 0, 0], back: [0, 0, 0], neck: [0, 0, 0], ...arm([0.1, 0.12, 0.1, 0.3, 0, 0], [0.1, 0.12, 0.1, 0.3, 0, 0]), ...leg([0.02, 0, 0, 0.04, 0, 0], [0.02, 0, 0, 0.04, 0, 0]), grip: 0.25 },
  // the blow: the hips are carried off, head and hands come after them
  hit: { touch: 0, at: [0, 0.92, -0.05], pose: [-0.15, 0.05, 0], back: [0.6, 0.15, 0], neck: [0.3, 0, 0], ...arm([0.95, 0.4, 0.1, 0.7, 0, 0], [1.1, 0.5, 0.1, 0.6, 0, 0]), ...leg([0.45, 0.08, 0, 0.35, 0, 0], [0.2, 0.08, 0, 0.45, 0.2, 0]), grip: 0.1 },
  hitBehind: { touch: 0, at: [0, 0.92, 0.05], pose: [0.12, 0.05, 0], back: [-0.35, 0.12, 0], neck: [-0.35, 0, 0], ...arm([-0.5, 0.45, 0, 0.5, 0, 0], [-0.3, 0.6, 0, 0.6, 0, 0]), ...leg([-0.15, 0.08, 0, 0.5, 0.3, 0], [0.35, 0.08, 0, 0.4, 0, 0]), grip: 0.1 },
  // in the air
  flyBack: { touch: 0, at: [0, 0.82, -0.08], pose: [-0.85, 0.12, 0], back: [0.4, 0.1, 0], neck: [0.5, 0, 0], ...arm([1.35, 0.6, 0, 0.5, 0, 0], [1.05, 0.85, 0, 0.7, 0, 0]), ...leg([1.0, 0.14, 0, 0.8, 0.1, 0], [0.6, 0.14, 0, 0.4, 0.1, 0]), grip: 0.12 },
  flyFront: { touch: 0, at: [0, 0.74, 0.1], pose: [0.95, -0.08, 0], back: [-0.2, 0, 0], neck: [-0.5, 0.2, 0], ...arm([1.95, 0.3, 0.1, 0.55, 0, 0.5], [1.75, 0.35, 0.1, 0.7, 0, 0.5]), ...leg([-0.2, 0.08, 0, 0.6, 0.6, 0], [0.25, 0.1, 0, 0.95, 0.4, 0]), grip: 0.05 },
  loose: { touch: 0, at: [0, 1.25, 0], pose: [1.5, 0.1, 0], back: [0.35, 0.1, 0.05], neck: [0.3, 0, 0], ...arm([1.5, 0.5, 0, 0.5, 0, 0], [1.1, 0.8, 0, 0.7, 0, 0]), ...leg([0.35, 0.12, 0, 0.6, 0.4, 0], [0.75, 0.16, 0, 0.9, 0.3, 0]), grip: 0.12 },
  rolled: { touch: 1, at: [0, 0.16, 0], pose: [-1.5, 0, 0], back: [0.35, 0, 0], neck: [0.4, 0, 0], ...arm([0.7, 0.12, 0.5, 1.5, 0, 0], [0.7, 0.12, 0.5, 1.4, 0, 0]), ...leg([0.35, 0.06, 0, 0.6, 0.3, 0], [0.2, 0.06, 0, 0.45, 0.3, 0]), grip: 0.45 },
  // on the ground
  back: { touch: 1, at: [0, 0.115, 0], pose: [-1.5, 0.04, 0], back: [0.06, 0.05, 0.05], neck: [0.12, 0.35, 0], ...arm([-0.98, 1.2, -0.01, 1.05, 0.41, -0.28], [-0.25, 0.47, -0.29, 2.1, 0.35, 0.6]), ...leg([0.58, 0.12, 0.25, 1.15, 0.45, 0], [0.07, 0.12, 0.35, 0.07, 0.55, 0]), grip: 0.35 },
  front: { touch: 1, at: [0, 0.125, 0], pose: [1.5, 0.03, 0], back: [0.07, 0.05, 0.05], neck: [0.34, 0.19, 0], ...arm([2.63, -0.05, 1.6, 1.84, -0.47, -1.1], [0.13, 0.74, 1.31, 2.08, 1.22, -0.7]), ...leg([0.11, 0.28, 0.3, 0.21, 0.75, 0], [0.03, 0.07, 0.25, 0.04, 0.95, 0]), grip: 0.3 },
  // half up on an arm, and sitting: one hand behind, the other at the head
  prop: { touch: 1, at: [0, 0.13, 0], pose: [-0.95, -0.12, 0], back: [0.45, -0.15, 0.08], neck: [0.35, 0, 0], ...arm([0.55, 0.25, 0.2, 0.7, 0, 0], [-0.51, 0.43, 0.85, 0.93, -0.23, 0.59]), ...leg([1.33, 0.12, 0.15, 1.49, 0.35, 0], [0.82, 0.16, 0.25, 0.46, 0.45, 0]), grip: 0.15 },
  sat: { touch: 1, at: [0, 0.12, 0], pose: [-0.3, -0.04, 0], back: [0.5, 0, 0.03], neck: [0.3, 0.1, 0], ...arm([1.43, -0.05, 0.05, 2.1, 0, 0.19], [-0.48, 0.26, -0.3, 0.08, 0.01, -0.2]), ...leg([1.97, 0.16, 0.12, 1.38, 0.05, 0], [1.64, 0.2, 0.15, 0.74, 0.2, 0]), grip: 0.12 },
  plump: { touch: 1, at: [0, 0.12, 0], pose: [-0.5, 0, 0], back: [0.45, 0, 0], neck: [0.25, 0, 0], ...arm([-0.54, 0.29, -0.69, 0.08, 0.99, 0.24], [-0.6, 0.17, 0.53, 0.09, -0.03, -0.53]), ...leg([1.66, 0.2, 0.1, 1.17, 0.1, 0], [1.47, 0.24, 0.12, 0.79, 0.15, 0]), grip: 0.08 },
  // up again
  turnUp: { touch: 1, at: [0, 0.3, 0.02], pose: [0.35, -0.12, 0], back: [0.45, -0.2, 0.08], neck: [-0.1, -0.1, 0], ...arm([0.95, 0.2, 0.2, 0.75, 0, 0], [0.35, 0.4, -0.3, 0.2, 0.2, -1]), ...leg([1.95, 0.08, 0.1, 2.0, 0.1, 0], [1.0, 0.24, 0.3, 1.75, 0.4, -0.3]), grip: 0.1 },
  fours: { touch: 1, at: [0, 0.46, -0.1], pose: [1.05, 0, 0], back: [0.1, 0, 0], neck: [-0.35, 0, 0], ...arm([1.11, 0.09, 0.2, 0.15, -0.45, 0.22], [1.14, 0.01, 0.39, 0.14, 0, -0.22]), ...leg([1.0, 0.1, 0, 1.55, 0.55, 0], [1.05, 0.1, 0, 1.6, 0.55, 0]), grip: 0.05 },
  knee: { touch: 1, at: [0, 0.5, 0.02], pose: [0.35, 0, 0], back: [0.35, 0, 0], neck: [-0.25, 0, 0], ...arm([0.56, 0.15, -0.17, 0.93, 0, 0], [0.28, 0.03, 0.2, 0.8, 0, 0]), ...leg([1.72, 0.08, 0, 1.72, -0.28, 0], [0.28, 0.06, 0, 1.72, 0.45, -0.7]), grip: 0.3 },
  halfUp: { touch: 1, at: [0, 0.72, 0.04], pose: [0.55, 0, 0], back: [0.4, 0, 0], neck: [-0.25, 0, 0], ...arm([0.7, 0.14, 0.2, 0.55, 0, 0], [0.45, 0.16, 0.2, 0.6, 0, 0]), ...leg([1.35, 0.08, 0, 1.15, 0, 0], [0.5, 0.06, 0, 1.0, 0.1, -0.25]), grip: 0.28 },
}; // prettier-ignore
const tween = (a, b, k) => {
  const o = {};
  for (const n in a) o[n] = Array.isArray(a[n]) ? a[n].map((v, i) => mix(v, b[n][i], k)) : mix(a[n], b[n], k);
  return o;
};
const but = (f, more) => ({ ...f, ...more });

/** how it goes on for somebody who is hit; dice: 0..1, the same for everybody who watches */
export function fall([vx, vz], yaw, { kind = null, dice = 0.5, quick = false, over = 0 } = {}) {
  const v = hypot(vx, vz),
    way = v > 0.05 ? atan2(vx, -vz) : yaw + PI, // the way they are carried, as yaw counts
    from = wrap(way - yaw), // 0: hit from behind, PI: from in front, plus: carried to their right
    behind = abs(from) < 1.25,
    r = (n) => (dice * (7.31 + 3.7 * n) + 0.137 * n) % 1;
  kind ??= v < 2.2 ? (r(1) < 0.6 ? 'stumble' : 'sit') : v < 4.5 ? ['sit', 'back', 'roll'][(r(1) * 2.99) | 0] : ['bonnet', 'roll', 'bonnet', 'back'][(r(1) * 3.99) | 0]; // prettier-ignore
  const f = { kind, v, dir: [sin(way), -cos(way)], behind, dice, yaw };
  if (kind === 'stumble') {
    // three quick steps that catch it: legs and body do that by themselves, arms.js and gestures.js move the arms
    return Object.assign(f, { time: 1.5, land: 0, turn: 0, speed: clamp(v * 0.75, 1.2, 2.6), keys: null });
  }
  let round = [0, 0];
  // which way they lie in the end, against the way they looked
  const side = from > 0 ? 1 : -1,
    lies = kind === 'roll' ? way + side * (PI / 2) : behind && kind !== 'sit' ? way : way + PI;
  f.turn = wrap(lies - yaw);
  const up = kind === 'bonnet' ? max(clamp(0.75 + v * 0.05, 0.9, 1.45), over && (over + 0.3 - 0.75) / 0.5) : 0, // over: how high the car is
    land = (f.land = kind === 'sit' ? 0.42 : kind === 'bonnet' ? 0.95 + 0.12 * (up - 0.9) : 0.62);
  f.speed = kind === 'sit' ? clamp(v * 0.5, 0.8, 2) : kind === 'bonnet' ? clamp(v * 0.42, 2, 6) : clamp(v * 0.62, 1.8, 6.5);
  const front = behind && kind !== 'roll' && kind !== 'sit',
    K = [[0, FIGURES.stand]],
    // whoever has gone once round gets up from there: the same figure, a whole turn further
    more = (fig) => but(fig, { pose: [fig.pose[0] + round[0], fig.pose[1], fig.pose[2] + round[1]] }),
    hit = behind ? FIGURES.hitBehind : FIGURES.hit;
  if (kind === 'sit')
    K.push(
      [0.14, but(FIGURES.hit, { at: [0, 0.8, -0.1] })],
      [land, FIGURES.plump],
      [land + (quick ? 0.35 : 1.1 + r(2) * 0.9), FIGURES.plump],
    );
  else {
    let down = front ? FIGURES.front : FIGURES.back,
      t = land;
    K.push([0.13, hit]);
    if (kind === 'back') K.push([0.36, front ? FIGURES.flyFront : FIGURES.flyBack], [land, down]);
    else if (kind === 'bonnet') {
      // the legs are swept away, over it head first, and down on the other side: once round
      const s = front ? -1 : 1,
        lift = (y, p) => ({ at: [0, y, 0], pose: [p * s, 0.12 * side, 0] });
      round = [s * TAU, 0];
      down = more(down);
      K.push([0.3, but(FIGURES.loose, lift(0.95 + up * 0.25, 1.15))], [0.58, but(FIGURES.loose, lift(0.75 + up * 0.5, 2.9))]);
      K.push([0.8, but(FIGURES.loose, { ...lift(0.62, 4.1), back: [0.7, 0, 0], neck: [0.6, 0, 0] })], [land, down]);
    } else {
      // over their own length, once or twice, the way they are carried
      const n = v > 5.5 ? 2 : 1,
        lies = (k) => but(FIGURES.rolled, { pose: [-1.5, 0, round[1] * k] });
      round = [0, side * TAU * n];
      down = more(down);
      t = land + 0.35 + 0.4 * n;
      K.push(
        [0.34, but(FIGURES.flyBack, { pose: [-0.9, 0, round[1] * 0.12] })],
        [land, lies(0.3)],
        [t - 0.22, lies(0.93)],
        [t, down],
      );
    }
    f.slid = t;
    K.push([t + 0.5 + (quick ? -0.2 : r(2) * 1.3 + min(v, 10) * 0.06), down]);
  }
  // ---- and up again ----
  const lay = K[K.length - 1][0];
  f.lies = lay;
  const past = (dt, fig) => K.push([K[K.length - 1][0] + dt, more(fig)]);
  const k = quick ? 0.72 : 1;
  if (front) (past(0.75 * k, FIGURES.fours), quick || past(0.35, FIGURES.fours));
  else if (kind === 'sit') quick || (past(0.45, FIGURES.sat), past(0.8, FIGURES.sat));
  else (past(0.5 * k, FIGURES.prop), past(0.45 * k, FIGURES.sat), quick || past(0.75 + r(3) * 0.8, FIGURES.sat));
  f.rises = K[K.length - 1][0];
  if (!front) past(0.5 * k, FIGURES.turnUp);
  (past(0.45 * k, FIGURES.knee), past(0.35 * k, FIGURES.halfUp), past(0.45 * k, FIGURES.stand));
  f.stands = K[K.length - 1][0];
  f.time = f.stands + 2.2; // brushes the dust off
  f.keys = K;
  return f;
}
/** what the body does t seconds after the blow */
export function at(f, t, yaw = f.yaw) {
  const phase = t < f.land ? 'air' : !f.keys || t >= f.stands ? 'brush' : t < f.lies ? 'lie' : t < f.rises ? 'sit' : 'up',
    out = { phase, over: t >= f.time, fig: null, facing: f.yaw + f.turn, share: 0, shut: 0 };
  if (!f.keys || t >= f.stands) return out;
  const K = f.keys;
  let i = 0;
  while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const [a, A] = K[i],
    [b, B] = K[i + 1],
    u = clamp((t - a) / (b - a)),
    // in the air things go on evenly, and only the ends are soft; whoever lies or gets up starts and stops
    k = b <= f.land || (f.kind === 'roll' && b <= f.slid) ? (i ? u : u * u) : ss(0, 1, u),
    fig = tween(A, B, k),
    late = t - f.land;
  // it bounces once, and arms and legs come down after the rest
  if (late > 0 && late < 1 && f.kind !== 'sit') {
    fig.at[1] += 0.05 * exp(-late * 7) * abs(sin(late * 13));
    fig.touch = max(0, 1 - 1.4 * exp(-late * 7) * abs(sin(late * 13)));
  }
  if (late > -0.2 && late < 1 && f.kind !== 'sit') {
    const o = 0.4 * exp(-max(late, 0) * 6) * ss(-0.2, 0, late) * (f.kind === 'roll' ? 0.2 : 1);
    for (const n of ['armL', 'armR', 'legL', 'legR']) fig[n][0] += o * (n[0] === 'a' ? 1 : 0.6);
  }
  // somebody who lies there breathes, and shakes their head as they sit up
  if (t > f.land + 0.8) fig.back[0] += 0.012 * sin(t * 1.9);
  if (t > f.lies + 0.6 && t < f.rises + 0.2)
    fig.neck[1] += 0.28 * sin((t - f.lies) * 7) * ss(0.6, 0.9, t - f.lies) * ss(1.7, 1.2, t - f.lies);
  // while they fly they turn the way they will lie
  const w = yaw - f.yaw - f.turn * ss(0.05, f.land * 0.95, t);
  fig.hips = qmul(spin(Y, w), qmul(euler(fig.pose[0], 0, fig.pose[1]), spin(Y, fig.pose[2])));
  const [x, , z] = fig.at;
  ((fig.at[0] = x * cos(w) + z * sin(w)), (fig.at[2] = z * cos(w) - x * sin(w)));
  out.fig = fig;
  // how much of all this counts against what the body did before and does afterwards
  out.share = ss(0, 0.1, t) * ss(f.stands, f.stands - 0.45, t);
  out.shut = f.kind === 'sit' ? 0 : ss(f.land - 0.1, f.land, t) * ss(f.lies + 0.2, f.lies, t);
  return out;
}
/** how fast they are carried along at that moment, metres a second in the scene: through the air evenly, over the ground less and less */
export function go(f, t) {
  let v = f.speed;
  if (f.kind === 'stumble') v *= ss(1.1, 0.35, t);
  else if (t > f.land) v = max(0, v * 0.8 - (f.kind === 'roll' ? 4.2 : 6.5) * (t - f.land));
  return [f.dir[0] * v, f.dir[1] * v];
}

// ---- a body put into a figure ----
const slerp_ = (a, b, t) => {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const s = d < 0 ? -1 : 1,
    q = a.map((x, i) => x * (1 - t) + b[i] * t * s),
    l = 1 / Math.hypot(...q);
  return q.map((x) => x * l);
};
/** a pose from a few angles: hips [x, y, z] and their turn, back, arms and legs; what falling, lying and getting up are made of */
export function figure(m, p, F, w = 1) {
  const at = p.at.slice(),
    mixQ = (n, q) => set(p, n, w >= 1 ? q : slerp_(get(p, n), q, w)),
    H = m.rest[0];
  p.at = at.map((q, i) => mix(q, F.at[i] - H[i], w));
  mixQ('hips', F.hips);
  ['spine1', 'spine2', 'chest'].forEach((n) => mixQ(n, euler(F.back[0] / 3, F.back[1] / 3, F.back[2] / 3)));
  mixQ('neck', euler(F.neck[0] * 0.45, F.neck[1] * 0.45, F.neck[2] * 0.45));
  mixQ('head', euler(F.neck[0] * 0.55, F.neck[1] * 0.55, F.neck[2] * 0.55));
  const was = w < 1 ? p.q.slice() : null;
  for (const s of SIDES) {
    const q = s === 'L' ? 1 : -1,
      a = F['arm' + s],
      l = F['leg' + s];
    m.c.arm(p, s, { flex: a[0], out: a[1], roll: a[2], elbow: a[3], twist: a[4] ?? 0, hand: [a[5] ?? 0, 0] });
    set(p, 'clav' + s, spin(Z, 0));
    grip(p, s, F.grip ?? 0.3);
    // thigh: forward, outwards, about its length; knee; foot
    set(p, 'thigh' + s, qmul(spin(X, -l[0]), qmul(spin(Z, q * l[1]), spin(Y, q * (l[2] ?? 0)))));
    set(p, 'shin' + s, spin(X, l[3]));
    set(p, 'foot' + s, spin(X, l[4] ?? 0));
    set(p, 'toe' + s, spin(X, l[5] ?? 0));
    if (was) for (const n of ['arm', 'fore', 'hand', 'clav', 'thigh', 'shin', 'foot', 'toe']) {
        const i = BONE[n + s] * 4;
        p.q.set(slerp_([was[i], was[i + 1], was[i + 2], was[i + 3]], [p.q[i], p.q[i + 1], p.q[i + 2], p.q[i + 3]], w), i);
      } // prettier-ignore
  }
  settle(m, p, (F.touch ?? 0) * w);
  rests(m, p);
  m.free = true;
  m.stiff = true;
}
const PARTS = [['head', 0.1, [0, 0.07, -0.02]], ['hips', 0.105, [0, -0.02, -0.02]], ['chest', 0.115], ['shinL', 0.05], ['shinR', 0.05], ['footL', 0.045, [0, -0.035, -0.02]], ['footR', 0.045, [0, -0.035, -0.02]], ['toeL', 0.018], ['toeR', 0.018], ['foreL', 0.04], ['foreR', 0.04]]; // prettier-ignore
/** nothing goes through the ground; touch 1: and the lowest part lies on it */
export function settle(m, p, touch) {
  let low = 9;
  for (const [n, r, off] of PARTS) {
    const B = m.c.of(p, n);
    low = min(low, B.p[1] + (off ? turn(B.r, off)[1] : 0) - r);
  }
  p.at[1] -= low < 0 ? low : low * touch;
}
// hands lie on the ground instead of going into it, and do not hold the body up either: the wrist is lifted by as much as the fingers are too low
const HAND = handFrame();
function rests(m, p) {
  for (const s of SIDES) {
    const B = m.c.of(p, 'hand' + s),
      q = s === 'L' ? 1 : -1,
      way = (v) => turn(B.r, [v[0] * q, v[1], v[2]]),
      along = way(HAND.a),
      deep = max(0.035 - B.p[1], 0.012 - B.p[1] - along[1] * 0.17);
    if (deep <= 0) continue;
    const e = m.c.of(p, 'fore' + s).p,
      a = m.c.of(p, 'arm' + s).p;
    m.c.reach(p, s, [B.p[0], B.p[1] + deep, B.p[2]], { pole: [e[0] - a[0], e[1] - a[1] + 0.05 + 2 * max(0, 0.12 - e[1]), e[2] - a[2]], palm: way(HAND.c), along, w: ss(0, 0.05, deep) }); // prettier-ignore
  }
}
/** the whole of it on ground that is turned by q about the spot where the body is */
export function slope(m, p, q) {
  const H = m.rest[0],
    o = turn(q, [H[0] + p.at[0], H[1] + p.at[1], H[2] + p.at[2]]);
  p.at = [o[0] - H[0], o[1] - H[1], o[2] - H[2]];
  set(p, 'hips', qmul(q, get(p, 'hips')));
}

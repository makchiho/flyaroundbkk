// Swimming clothes for whole figures, out of the corners they have already: what was a shirt, a jacket and trousers is drawn in to a body, and
// painted (shade-whole.js) as a long-sleeved rash shirt and shorts. Only place and normal of the corners change; bones and triangles stay.
import { BONE, SIDES } from './rig.js';
import { bell, clamp, hypot, mix, ss } from './maths.js';

/** half as wide and half as deep as the trunk, from the hips (0) to the root of the neck (1): share of the height between, metres at 1.72 m */
const TRUNK = {
    0: [[-0.3, 0.15, 0.1], [0, 0.156, 0.108], [0.27, 0.136, 0.094], [0.55, 0.15, 0.104], [0.78, 0.162, 0.112], [0.9, 0.158, 0.092], [1, 0.1, 0.075], [1.1, 0.062, 0.062]], // prettier-ignore
    1: [[-0.3, 0.155, 0.105], [0, 0.156, 0.108], [0.3, 0.112, 0.083], [0.55, 0.122, 0.096], [0.72, 0.133, 0.108], [0.9, 0.134, 0.084], [1, 0.08, 0.064], [1.1, 0.05, 0.05]], // prettier-ignore
  },
  // along the arm: 0 the shoulder, 1 the elbow, 2 the wrist
  ARM = {
    0: [[0, 0.058], [0.45, 0.051], [0.9, 0.042], [1.25, 0.042], [2, 0.029]],
    1: [[0, 0.05], [0.45, 0.041], [0.9, 0.034], [1.25, 0.034], [2, 0.024]],
  }; // prettier-ignore
/** between the rows of such a list */
function row(list, x) {
  if (x <= list[0][0]) return list[0].slice(1);
  for (let i = 1; i < list.length; i++)
    if (x <= list[i][0]) {
      const t = (x - list[i - 1][0]) / (list[i][0] - list[i - 1][0]);
      return list[i].slice(1).map((q, e) => mix(list[i - 1][e + 1], q, t * t * (3 - 2 * t)));
    }
  return list[list.length - 1].slice(1);
}
/**
 * in steps of some milliseconds. A: a body from figures.js; mask(u, v) -> [r, g, b] 0..1 of its picture of what is what (js/th/humans/looks.js)
 * -> { pos, normal, inside, waist, hem, ankle }: inside: for each corner, metres from the edge of the shirt at neck and wrist, less than 0: skin; and
 * how much it is an arm. On a bare foot: metres below its upper edge; and 3
 */
export function* swimming(A, mask) {
  const { fem, tall } = A.body,
    f = fem > 0.5 ? 1 : 0,
    k = tall / 1.72,
    at = (n) => A.bind[BONE[n]],
    pos = A.pos.slice(),
    normal = A.whole.normal.slice(),
    count = A.pos.length / 3,
    inside = new Float32Array(count * 2),
    low = at('hips')[1],
    high = at('neck')[1],
    collar = high + 0.022,
    joints = ['hips', 'spine1', 'spine2', 'chest', 'neck', 'head'].map(at),
    middle = (y) =>
      row(
        joints.map((q) => [q[1], q[2]]),
        y,
      )[0];
  // the feet of the second index: their own corners, up to somewhere on the shin
  const bare = new Uint8Array(count),
    shod = new Uint8Array(count);
  for (const i of A.index) shod[i] = 1;
  for (const i of A.whole.barefoot ?? []) if (!shod[i] && mask(A.uv[i * 2], A.uv[i * 2 + 1])[1] > 0.5) bare[i] = 1; // the rest of them closes the hem
  const legs = SIDES.map((s) => {
    const [thigh, knee, foot] = ['thigh', 'shin', 'foot'].map((n) => at(n + s));
    let top = 0,
      ring = [];
    for (let i = 0; i < count; i++)
      if (bare[i] && Math.sign(A.pos[i * 3]) === Math.sign(foot[0])) top = Math.max(top, A.pos[i * 3 + 1]);
    for (let i = 0; i < count; i++)
      if (bare[i] && Math.sign(A.pos[i * 3]) === Math.sign(foot[0]) && A.pos[i * 3 + 1] > top - 0.018)
        ring.push([A.pos[i * 3], A.pos[i * 3 + 2]]);
    const end = ring.length ? [0, 1].map((e) => ring.reduce((a, q) => a + q[e], 0) / ring.length) : [foot[0], foot[2]],
      r = ring.length ? ring.reduce((a, q) => a + hypot(q[0] - end[0], q[1] - end[1]), 0) / ring.length : 0.036 * k;
    top ||= foot[1] + 0.01;
    return { thigh, knee, foot: [end[0], top, end[1]], r, top };
  });
  const hem = mix(legs[0].thigh[1], legs[0].knee[1], f ? 0.36 : 0.66),
    waist = mix(low, high, f ? 0.16 : 0.06),
    loose = f ? 0.004 : 0.021;

  /** on to the leg: horizontal slices about its bones */
  const leg = ([x, y, z], { thigh, knee, foot, r, top }) => {
    const above = y > knee[1],
      t = above ? clamp((thigh[1] - y) / (thigh[1] - knee[1]), -0.3, 1) : clamp((knee[1] - y) / (knee[1] - top)),
      [a, b] = above ? [thigh, knee] : [knee, foot],
      c = [mix(a[0], b[0], t), mix(a[2], b[2], t)],
      d = [x - c[0], z - c[1]],
      l = hypot(...d) || 1e-4,
      behind = -d[1] / l,
      kneecap = (f ? 0.047 : 0.053) * k;
    // the calf stands out behind, a third of the way down; the front of the thigh is fuller than its back
    let R = above
      ? mix((f ? 0.083 : 0.08) * k, kneecap, ss(0, 1, t)) * (1 - 0.06 * behind * bell(t, 0.4, 0.3))
      : mix(kneecap, r, ss(0, 0.95, t)) + bell(t, 0.3, 0.24) * k * (0.004 + 0.015 * Math.max(0, behind + 0.25));
    if (y > hem) R = l > R ? Math.min(l, R + loose) : R; // cloth hangs a little off the leg
    if (y < top + 0.004) R *= 0.72; // what is left of the trousers disappears in the foot
    return [c[0] + (d[0] / l) * R, y < top - 0.02 ? top - 0.02 : y, c[1] + (d[1] / l) * R];
  };
  const trunk = ([x, y, z]) => {
    const [a, b] = row(TRUNK[f], (y - low) / (high - low)).map((q) => q * k),
      m = middle(y),
      q = hypot(x / a, (z - m) / b) || 1e-4,
      // drawn in to it; where there was less, half of what is missing
      s = q > 1 ? 1 / q : mix(1, 1 / q, 0.6 * ss(0.55, 0.85, q) * ss(1, 0.8, (y - low) / (high - low)));
    return [x * s, y, m + (z - m) * s];
  };
  /** -> [place, metres before the wrist] */
  const arm = (p, s) => {
    const [a, b, c] = ['arm', 'fore', 'hand'].map((n) => at(n + s)),
      way = (u, w) => {
        const d = [0, 1, 2].map((e) => w[e] - u[e]),
          l2 = d.reduce((r, q) => r + q * q, 0),
          t = d.reduce((r, q, e) => r + q * (p[e] - u[e]), 0) / l2;
        return { t, l: Math.sqrt(l2), d };
      },
      first = way(a, b),
      second = way(b, c),
      lower = second.t > 0 && first.t > 0.8,
      { t, l, d } = lower ? second : first,
      u = lower ? b : a,
      on = [0, 1, 2].map((e) => u[e] + d[e] * clamp(t, 0, 1.2)),
      o = [0, 1, 2].map((e) => p[e] - on[e]),
      r = hypot(...o) || 1e-4,
      [most] = row(ARM[f], lower ? 1 + t : t).map((q) => q * k),
      // both ways, so that nothing is left of the edge of a short sleeve
      s_ = r > most ? most / r : mix(1, most / r, ss(0.1, 0.35, lower ? 1 + t : t) * ss(1.95, 1.7, lower ? 1 + t : t));
    return [on.map((q, e) => q + o[e] * s_), lower ? (1 - t) * l : 1];
  };

  for (let i = 0; i < count; i++) {
    if (i % 600 === 599) yield;
    const p = [0, 1, 2].map((e) => A.pos[i * 3 + e]),
      [red, green, blue] = mask(A.uv[i * 2], A.uv[i * 2 + 1]),
      share = { leg: [0, 0], arm: [0, 0], trunk: 0, still: 0 };
    for (let e = 0; e < 4; e++) {
      const w = A.shares[i * 4 + e] / 255,
        b = A.bones[i * 4 + e];
      if (!w) continue;
      const s = SIDES.findIndex((q) => ['thigh', 'shin', 'foot', 'toe'].some((n) => BONE[n + q] === b)),
        g = SIDES.findIndex((q) => ['arm', 'fore'].some((n) => BONE[n + q] === b));
      if (s >= 0) share.leg[s] += w;
      else if (g >= 0) share.arm[g] += w;
      else if (['hips', 'spine1', 'spine2', 'chest', 'neck', 'clavL', 'clavR'].some((n) => BONE[n] === b)) share.trunk += w;
      else share.still += w;
    }
    const hair = red - Math.min(red, blue) > 0.5 && green < 0.5 && p[1] > mix(low, high, 0.6);
    inside[i * 2] = collar - p[1];
    inside[i * 2 + 1] = share.arm[0] + share.arm[1] + share.still;
    if (bare[i]) ((inside[i * 2] = legs[0].top - p[1]), (inside[i * 2 + 1] = 3));
    if (hair || bare[i]) continue;
    const foot = p[1] < legs[0].top + 0.06 && share.leg[0] + share.leg[1] > 0.5;
    if (foot && !A.whole.barefoot && !(red > 0.5 && blue > 0.5)) continue; // shoes that cannot be taken off
    const to = p.map((q) => q * share.still);
    const put = (q, w) => q.forEach((v, e) => (to[e] += v * w));
    if (share.trunk) put(trunk(p), share.trunk);
    share.leg.forEach((w, s) => w && put(leg(p, legs[s]), w));
    share.arm.forEach((w, s) => {
      if (!w) return;
      const [q, left] = arm(p, SIDES[s]);
      put(q, w);
      if (w > 0.3) inside[i * 2] = Math.min(inside[i * 2], left - 0.012);
    });
    if (share.still > 0.5 && p[1] < high - 0.1) inside[i * 2] = Math.min(inside[i * 2], -0.02); // hands
    // the more a corner has moved, the more its normal points straight out
    const [c, w] = share.leg[0] + share.leg[1] > 0.5 ? [legs[share.leg[0] > share.leg[1] ? 0 : 1], 1] : [null, 0];
    let moved = clamp(hypot(...to.map((q, e) => q - p[e])) / 0.012);
    let out;
    if (w) {
      const above = p[1] > c.knee[1],
        [a, b] = above ? [c.thigh, c.knee] : [c.knee, c.foot],
        t = clamp((a[1] - p[1]) / (a[1] - b[1]));
      out = [to[0] - mix(a[0], b[0], t), 0, to[2] - mix(a[2], b[2], t)];
    } else if (share.arm[0] + share.arm[1] > 0.5) {
      const s = SIDES[share.arm[0] > share.arm[1] ? 0 : 1],
        [a, b, d] = ['arm', 'fore', 'hand'].map((n) => at(n + s)),
        [u, v] = to[1] < b[1] ? [b, d] : [a, b],
        g = [0, 1, 2].map((e) => v[e] - u[e]),
        t = clamp(g.reduce((r, q, e) => r + q * (to[e] - u[e]), 0) / g.reduce((r, q) => r + q * q, 0));
      out = [0, 1, 2].map((e) => to[e] - u[e] - g[e] * t);
    } else {
      const [a, b] = row(TRUNK[f], (p[1] - low) / (high - low));
      out = [to[0] / (a * a), 0, (to[2] - middle(p[1])) / (b * b)];
    }
    const l = hypot(...out) || 1,
      lining = out.reduce((r, q, e) => r + q * normal[i * 4 + e], 0) < 0; // the inner side of a jacket now lies outside too
    if (lining && inside[i * 2] > -0.02) moved = 1;
    // on a limb and a trunk drawn in this far nothing of the old folds is wanted
    if (inside[i * 2] > 0)
      moved = Math.max(moved, w || share.arm[0] + share.arm[1] > 0.5 ? 1 : 0.85 * ss(high - 0.02, high - 0.08, p[1]));
    const n = [0, 1, 2].map((e) => mix(normal[i * 4 + e], out[e] / l, moved)),
      m = hypot(...n) || 1;
    for (let e = 0; e < 3; e++) ((pos[i * 3 + e] = to[e]), (normal[i * 4 + e] = n[e] / m));
  }
  return { pos, normal, inside, waist, hem, ankle: A.whole.barefoot ? 0 : legs[0].top };
}
/** all of it at once */
export function swimwear(A, mask) {
  const it = swimming(A, mask);
  let q;
  while (!(q = it.next()).done);
  return q.value;
}

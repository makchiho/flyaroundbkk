// Swimming clothes for whole figures, out of the corners they have already: what was a shirt, a jacket and trousers is drawn in to a body, and
// painted (shade-whole.js) as a long-sleeved rash shirt and shorts. The wide triangles of trousers are divided first (mend.js).
import { BONE, SIDES } from './rig.js';
import { dividing } from './mend.js';
import { bell, clamp, hypot, mix, ss } from './maths.js';

/** half as wide and half as deep as the trunk, from the hips (0) to the root of the neck (1): share of the height between, metres at 1.72 m */
const TRUNK = {
    0: [[-0.3, 0.15, 0.1], [0, 0.156, 0.108], [0.27, 0.136, 0.094], [0.52, 0.15, 0.106], [0.7, 0.162, 0.111], [0.86, 0.16, 0.088], [1, 0.1, 0.068], [1.1, 0.062, 0.062]], // prettier-ignore
    1: [[-0.3, 0.155, 0.105], [0, 0.156, 0.108], [0.3, 0.112, 0.083], [0.55, 0.122, 0.096], [0.72, 0.133, 0.108], [0.9, 0.134, 0.084], [1, 0.08, 0.064], [1.1, 0.05, 0.05]], // prettier-ignore
  },
  // along the arm: 0 the shoulder, 1 the elbow, 2 the wrist
  ARM = {
    0: [[0, 0.058], [0.45, 0.051], [0.9, 0.042], [1.25, 0.042], [2, 0.029]],
    1: [[0, 0.05], [0.45, 0.041], [0.9, 0.034], [1.25, 0.034], [2, 0.024]],
  }; // prettier-ignore
const CUFF = 0.03;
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
export function* swimming(A0, mask) {
  const { fem, tall } = A0.body,
    f = fem > 0.5 ? 1 : 0,
    k = tall / 1.72,
    at = (n) => A0.bind[BONE[n]],
    hem = mix(at('thighL')[1], at('shinL')[1], f ? 0.36 : 0.66),
    sleeve = mix(Math.abs(at('armL')[0]), Math.abs(at('foreL')[0]), 0.45), // from here outwards it is all arm
    // how far before the wrist a corner lies, along the arm; the sleeves end CUFF before it
    before = (P, i) => {
      const s = P[i * 3] * at('handL')[0] > 0 ? 'L' : 'R',
        [a, b] = [at('fore' + s), at('hand' + s)],
        d = b.map((q, e) => q - a[e]),
        l = hypot(...d),
        t = [0, 1, 2].reduce((r, e) => r + ((b[e] - P[i * 3 + e]) * d[e]) / l, 0),
        off = hypot(...[0, 1, 2].map((e) => b[e] - P[i * 3 + e] - (d[e] / l) * t));
      return off < 0.075 && t > -0.03 && t < 0.13 ? t : null;
    },
    more = yield* dividing(A0, A0.whole.barefoot ?? A0.index, (P, i, j, far) => {
      const [y, z] = [P[i * 3 + 1], P[j * 3 + 1]],
        [u, v] = [before(P, i), before(P, j)];
      if (u !== null && v !== null) {
        const [p, q] = [u - CUFF, v - CUFF];
        return p * q < 0 && Math.min(Math.abs(p), Math.abs(q)) > 0.002 ? p / (p - q) : far > 0.03 ? 0.5 : 0;
      }
      // an arm has few corners round it, a sleeve many: drawn in to the same width the arm would lie some millimetres inside, and the hem be an edge
      if (Math.min(Math.abs(P[i * 3]), Math.abs(P[j * 3])) > sleeve && Math.min(y, z) > at('handL')[1])
        return far > 0.02 ? 0.5 : 0;
      if (Math.max(y, z) > hem + 0.1 || Math.abs(P[i * 3]) > 0.3) return 0;
      if ((y - hem) * (z - hem) < 0 && Math.min(Math.abs(y - hem), Math.abs(z - hem)) > 0.002) return (hem - y) / (z - y); // corners along the hem
      return far > (f ? 0.05 : 0.034) && Math.min(y, z) > 0.12 ? 0.5 : 0;
    }),
    A = { ...A0, ...more, whole: { ...A0.whole, normal: more.normal } };
  yield;
  const pos = A.pos.slice(),
    normal = A.whole.normal.slice(),
    bones = A.bones.slice(),
    shares = A.shares.slice(),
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
  yield;
  shod.fill(1, more.from); // divided are only trousers
  for (const i of A0.index) shod[i] = 1;
  yield;
  for (const i of A.whole.barefoot ?? []) if (!shod[i] && mask(A.uv[i * 2], A.uv[i * 2 + 1])[1] > 0.5) bare[i] = 1; // the rest of them closes the hem
  yield;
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
    // its edge on every side, how far from there and how high, for it is cut at a slant: the leg ends just outside it
    const side = [];
    for (let i = 0; i < count; i++)
      if (bare[i] && Math.sign(A.pos[i * 3]) === Math.sign(foot[0]) && A.pos[i * 3 + 1] > top - 0.05) {
        const [x, z] = [A.pos[i * 3] - end[0], A.pos[i * 3 + 2] - end[1]];
        side.push([Math.atan2(x, z), hypot(x, z), A.pos[i * 3 + 1]]);
      }
    const rim = Array.from({ length: 24 }, (_, q) => {
      const a = (q / 24) * 2 * Math.PI,
        off = ([b]) => Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))),
        near = side.filter((c) => off(c) < 0.35).sort((c, d) => d[2] - c[2])[0];
      return near ? [near[1] + 0.0006, near[2]] : [r, top];
    });
    return { thigh, knee, foot: [end[0], top, end[1]], rim, top };
  });
  const waist = mix(low, high, f ? 0.16 : 0.06),
    loose = f ? 0.004 : 0.021;

  /** on to the leg: horizontal slices about its bones */
  const leg = ([x, y, z], { thigh, knee, foot, rim, top }) => {
    const above = y > knee[1],
      t = above ? clamp((thigh[1] - y) / (thigh[1] - knee[1]), -0.3, 1) : clamp((knee[1] - y) / (knee[1] - top)),
      [a, b] = above ? [thigh, knee] : [knee, foot],
      c = [mix(a[0], b[0], t), mix(a[2], b[2], t)],
      d = [x - c[0], z - c[1]],
      l = hypot(...d) || 1e-4,
      behind = -d[1] / l,
      turn = ((Math.atan2(d[0], d[1]) / (2 * Math.PI) + 1) % 1) * 24,
      [r, edge] = [0, 1].map((e) => mix(rim[Math.floor(turn) % 24][e], rim[Math.ceil(turn) % 24][e], turn % 1)),
      kneecap = (f ? 0.047 : 0.053) * k;
    // the calf stands out behind, a third of the way down; the front of the thigh is fuller than its back
    let R = above
      ? mix((f ? 0.083 : 0.08) * k, kneecap, ss(0, 1, t)) * (1 - 0.06 * behind * bell(t, 0.4, 0.3))
      : mix(kneecap, r, ss(0, 0.95, t)) + bell(t, 0.3, 0.24) * k * (0.004 + 0.015 * Math.max(0, behind + 0.25));
    // cloth hangs a little off the leg, more and more down to the hem: a sudden step there would make the edge ragged wherever its corners stand unevenly
    const cloth = R + loose * ss(hem - 0.07, hem + 0.02, y);
    if (y > hem - 0.07) R = mix(cloth, l > R ? Math.min(l, R + loose) : R, ss(hem + 0.05, hem + 0.12, y));
    if (y < edge - 0.006) R *= 0.72; // what is left of the trousers disappears in the foot
    return [c[0] + (d[0] / l) * R, Math.max(y, edge - 0.02), c[1] + (d[1] / l) * R];
  };
  const trunk = ([x, y, z]) => {
    const [a, b] = row(TRUNK[f], (y - low) / (high - low)).map((q) => q * k),
      m = middle(y),
      q = hypot(x / a, (z - m) / b) || 1e-4,
      // drawn in to it; where there was less, filled: no tie, no lapel shows through
      s = q > 1 ? 1 / q : mix(1, 1 / q, ss(0.3, 0.5, q) * ss(1.02, 0.94, (y - low) / (high - low)));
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

  // some of the collar is marked as hair in the picture; short hair does not reach down there. -> [a scrap of the collar, hair: stays where it is]
  const painted = (p, red, green, blue, trunk) => {
      const dark = red - Math.min(red, blue) > 0.5 && green < 0.5 && p[1] > mix(low, high, 0.6),
        scrap = dark && !f && trunk > 0.5 && p[1] < collar + (p[2] < -0.005 ? 0.04 : -0.015), // further forward the beard is near
        chin = p[1] > collar + 0.016 && p[2] > 0.055; // whatever it is marked as
      return [scrap, (dark && !scrap) || chin];
    },
    // where hair meets skin two corners lie in one place; both stay, or one looks in through a crack
    place = (p) => p.map((q) => Math.round(q * 5000)).join(),
    stays = new Set();
  const still = ['head', 'armL', 'armR'].map((n) => BONE[n]); // above the collar no others play a part
  for (let i = 0; i < count; i++) {
    if (i % 400 === 399) yield;
    const p = [0, 1, 2].map((e) => A.pos[i * 3 + e]);
    if (p[1] < collar || Math.abs(p[0]) > 0.2) continue;
    let trunk = 0;
    for (let e = 0; e < 4; e++) if (!still.includes(A.bones[i * 4 + e])) trunk += A.shares[i * 4 + e] / 255;
    if (painted(p, ...mask(A.uv[i * 2], A.uv[i * 2 + 1]), trunk)[1]) stays.add(place(p));
  }
  for (let i = 0; i < count; i++) {
    if (i % 200 === 199) yield;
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
    const [scrap, hair] = painted(p, red, green, blue, share.trunk);
    inside[i * 2] = scrap ? Math.max(0.01, collar - p[1]) : collar - p[1];
    inside[i * 2 + 1] = share.arm[0] + share.arm[1] + share.still;
    if (bare[i]) ((inside[i * 2] = legs[0].top - p[1]), (inside[i * 2 + 1] = 3));
    if (hair || bare[i] || (p[1] > collar && stays.has(place(p)))) continue;
    // the folds of trousers hang on two bones unevenly; a leg bends evenly at the knee
    share.leg.forEach((w, s) => {
      const [thigh, shin] = ['thigh', 'shin'].map((n) => BONE[n + SIDES[s]]);
      // round the hem nothing hangs on the hips any more, or its layers part in a step
      const free = ss(hem + 0.13, hem + 0.05, p[1]);
      if (
        w > 0.5 &&
        w < 0.98 &&
        free > 0 &&
        [0, 1, 2, 3].every((e) => !A.shares[i * 4 + e] || [thigh, shin, BONE.hips].includes(A.bones[i * 4 + e]))
      ) {
        const all = mix(w, 1, free),
          bent = Math.round(255 * all * ss(legs[s].knee[1] + 0.06, legs[s].knee[1] - 0.06, p[1])),
          held = Math.round(255 * (1 - all));
        bones.set([thigh, shin, BONE.hips, 0], i * 4);
        shares.set([255 - bent - held, bent, held, 0], i * 4);
        share.leg[s] = all;
        share.trunk = 1 - all;
        return;
      }
      if (w < 0.98 || ![0, 1, 2, 3].every((e) => !A.shares[i * 4 + e] || [thigh, shin].includes(A.bones[i * 4 + e]))) return;
      const low_ = Math.round(255 * ss(legs[s].knee[1] + 0.06, legs[s].knee[1] - 0.06, p[1]));
      bones.set([thigh, shin, 0, 0], i * 4);
      shares.set([255 - low_, low_, 0, 0], i * 4);
    });
    // a wide sleeve hangs partly on the trunk beside it, down to the elbow; drawn in to the arm it goes with that alone, and bends evenly
    share.arm.forEach((w, s) => {
      const names = ['arm', 'fore'].map((n) => BONE[n + SIDES[s]]);
      if (!w || w + share.trunk < 0.98) return;
      const [upper, fore, hand] = ['arm', 'fore', 'hand'].map((n) => at(n + SIDES[s])),
        along = (a, b) => b.reduce((r, q, e) => r + (q - a[e]) * (p[e] - a[e]), 0) / b.reduce((r, q, e) => r + (q - a[e]) ** 2, 0),
        free = ss(0.2, 0.42, along(upper, fore)),
        all = mix(w, ss(0.3, 0.5, w), free),
        rest = share.trunk ? (1 - all) / share.trunk : 0,
        bent = ss(-0.2, 0.2, along(fore, hand)),
        sum = new Map([[names[0], all * (1 - bent)], [names[1], all * bent]]); // prettier-ignore
      for (let e = 0; e < 4; e++) {
        const b = bones[i * 4 + e];
        if (shares[i * 4 + e] && !names.includes(b)) sum.set(b, (sum.get(b) ?? 0) + (shares[i * 4 + e] / 255) * rest);
      }
      const four = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4),
        total = four.reduce((r, q) => r + q[1], 0),
        part = four.map((q) => Math.round((q[1] / total) * 255));
      part[0] += 255 - part.reduce((r, q) => r + q, 0);
      for (let e = 0; e < 4; e++) ((bones[i * 4 + e] = four[e]?.[0] ?? 0), (shares[i * 4 + e] = part[e] ?? 0));
      share.arm[s] = all;
      share.trunk = 1 - all;
      inside[i * 2 + 1] = share.arm[0] + share.arm[1] + share.still;
    });
    // the cuff of a shirt goes with the arm: it ends as the sleeve does
    if (green < 0.5) {
      const s = p[0] * at('handL')[0] > 0 ? 'L' : 'R',
        d = hypot(...p.map((q, e) => q - at('hand' + s)[e]));
      if (share.still > 0.1 && d < 0.06) {
        share.arm[SIDES.indexOf(s)] += share.still;
        share.still = 0;
      }
    }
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
      if (w > 0.3) inside[i * 2] = Math.min(inside[i * 2], left - CUFF);
    });
    if (share.still > 0.5 && p[1] < high - 0.1) inside[i * 2] = Math.min(inside[i * 2], (before(A.pos, i) ?? -0.03) - CUFF); // hands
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
        off = (u, v) => {
          const g = [0, 1, 2].map((e) => v[e] - u[e]),
            t = g.reduce((r, q, e) => r + q * (to[e] - u[e]), 0) / g.reduce((r, q) => r + q * q, 0);
          return { t, o: [0, 1, 2].map((e) => to[e] - u[e] - g[e] * t) };
        },
        [upper, lower] = [off(a, b), off(b, d)],
        w_ = ss(0.88, 1.1, upper.t);
      out = [0, 1, 2].map((e) => mix(upper.o[e], lower.o[e], w_)); // goes over from one to the other round the elbow
    } else {
      const [a, b] = row(TRUNK[f], (p[1] - low) / (high - low));
      out = [to[0] / (a * a), 0, (to[2] - middle(p[1])) / (b * b)];
    }
    const l = hypot(...out) || 1,
      lining = out.reduce((r, q, e) => r + q * normal[i * 4 + e], 0) < 0; // the inner side of a jacket now lies outside too
    if (lining && inside[i * 2] > -0.02) moved = 1;
    // on a limb and a trunk drawn in this far nothing of the old folds is wanted
    if (inside[i * 2] > 0)
      moved = Math.max(moved, w || share.arm[0] + share.arm[1] > 0.5 ? 1 : ss(high + 0.01, high - 0.03, p[1]));
    const n = [0, 1, 2].map((e) => mix(normal[i * 4 + e], out[e] / l, moved)),
      m = hypot(...n) || 1;
    for (let e = 0; e < 3; e++) ((pos[i * 3 + e] = to[e]), (normal[i * 4 + e] = n[e] / m));
  }
  yield;
  // lapels hang on the bones otherwise than the shirt under them; now that they lie in one surface each goes as its neighbours do
  const breast = [];
  for (let i = 0; i < count; i++)
    if (
      !bare[i] &&
      inside[i * 2] > 0 &&
      inside[i * 2 + 1] < 0.02 &&
      pos[i * 3 + 2] > 0.03 &&
      Math.abs(pos[i * 3]) < 0.13 &&
      pos[i * 3 + 1] > high - 0.24
    )
      breast.push(i);
  const even = [];
  for (const [n, i] of breast.entries()) {
    if (n % 40 === 39) yield;
    const sum = new Map();
    for (const j of breast) {
      const w = 0.03 - hypot(pos[i * 3] - pos[j * 3], pos[i * 3 + 1] - pos[j * 3 + 1], pos[i * 3 + 2] - pos[j * 3 + 2]);
      if (w > 0) for (let e = 0; e < 4; e++) sum.set(bones[j * 4 + e], (sum.get(bones[j * 4 + e]) ?? 0) + w * shares[j * 4 + e]);
    }
    even.push([...sum].sort((a, b) => b[1] - a[1]).slice(0, 4));
  }
  breast.forEach((i, n) => {
    const all = even[n].reduce((r, q) => r + q[1], 0),
      part = [0, 1, 2, 3].map((e) => Math.round(((even[n][e]?.[1] ?? 0) / all) * 255));
    part[0] += 255 - part.reduce((r, q) => r + q, 0);
    for (let e = 0; e < 4; e++) ((bones[i * 4 + e] = even[n][e]?.[0] ?? 0), (shares[i * 4 + e] = part[e]));
  });
  const made = {
    pos,
    normal,
    bones,
    shares,
    uv: more.uv,
    tangent: more.tangent,
    index: more.index,
    inside,
    waist,
    hem,
    ankle: A.whole.barefoot ? 0 : legs[0].top,
  };
  yield;
  // the end of the old sleeve, or the torn layers a jacket leaves there, go under a new one
  for (const s of SIDES) (cuff(made, at('fore' + s), at('hand' + s), BONE['fore' + s], BONE['hand' + s], f ? 0.0014 : 0), yield);
  yield* lining(made, (t) => {
    const u = mix(f ? 0.3 : 0.2, 0.93, t),
      y = mix(low, high, u);
    const [a, b] = row(TRUNK[f], u);
    return [y, a * k - 0.005, b * k - 0.02, middle(y)];
  });
  return made;
}

/** how far before the wrist each ring of a cuff lies, and how far outside whatever is in it */
const RINGS = [[0.072, -0.002], [0.058, 0.001], [0.03, 0.0015], [0.016, 0.0015], [0.002, 0.0018], [-0.012, 0.002], [-0.026, 0.002], [-0.037, 0.002], [-0.0365, -0.003]], // prettier-ignore
  ROUND = 14;
/**
 * a new end for a sleeve, close round the wrist and up to the ball of the thumb; what it covers is drawn in and bends
 * as it does. S: see swimming(); spare: room for a hand of few corners, whose triangles stand out between them
 */
function cuff(S, a, b, fore, hand, spare) {
  const d = b.map((q, e) => q - a[e]),
    l = hypot(...d),
    n = d.map((q) => q / l),
    m = hypot(n[1], n[0]),
    u = [-n[1] / m, n[0] / m, 0], // two ways across the arm
    v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]],
    dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2],
    under = [];
  for (let i = 0; i < S.pos.length / 3; i++) {
    const o = [0, 1, 2].map((e) => S.pos[i * 3 + e] - b[e]),
      left = -dot(o, n),
      [x, y] = [dot(o, u), dot(o, v)];
    if (left > -0.062 && left < 0.09 && hypot(x, y) < 0.07) under.push({ i, left, r: hypot(x, y), turn: Math.atan2(y, x) });
  }
  const bent = (left) => Math.round(255 * ss(0.05, -0.035, left)),
    wide = RINGS.map(([left]) => {
      const reach = spare && left < -0.02 ? 0.016 : 0.011;
      return Array.from({ length: ROUND }, (_, q) => {
        const turn = (q / ROUND) * 2 * Math.PI;
        let most = 0.024;
        for (const c of under)
          if (Math.abs(c.left - left) < reach && Math.cos(c.turn - turn) > 0.93)
            most = Math.max(most, c.r * Math.cos(c.turn - turn));
        return most;
      });
    }),
    // even along the arm and round it
    even = (g, j, q) => {
      let sum = 0;
      for (const y of [-1, 0, 1])
        for (const x of [-1, 0, 1]) sum += g[clamp(j + y, 0, RINGS.length - 1)][(q + x + ROUND) % ROUND];
      return sum / 9;
    },
    smooth = wide.map((w, j) => w.map((_, q) => even(wide, j, q)));
  for (const { i, left } of under) {
    if (left < (spare ? -0.045 : -0.037) || left > 0.07) continue;
    const k = 1 - (spare ? 0.55 : 0.35) * ss(0.07, 0.05, left) * ss(-0.045, spare ? -0.035 : -0.028, left);
    for (let e = 0; e < 3; e++) {
      const on = b[e] - n[e] * left;
      S.pos[i * 3 + e] = on + (S.pos[i * 3 + e] - on) * k;
    }
    S.bones.set([fore, hand, 0, 0], i * 4);
    S.shares.set([255 - bent(left), bent(left), 0, 0], i * 4);
  }
  const from = S.pos.length / 3,
    more = { pos: [], normal: [], bones: [], shares: [], uv: [], tangent: [], inside: [], index: [] },
    // some place in the picture that is cloth: its colour is painted over
    cloth = under.find((c) => S.inside[c.i * 2] > 0.02)?.i ?? 0;
  RINGS.forEach(([left, out], j) => {
    for (let q = 0; q < ROUND; q++) {
      const turn = (q / ROUND) * 2 * Math.PI,
        o = [0, 1, 2].map((e) => u[e] * Math.cos(turn) + v[e] * Math.sin(turn)),
        r = smooth[j][q] + out + (left < 0.01 ? spare : 0);
      more.pos.push(...o.map((w, e) => b[e] - n[e] * left + w * r));
      more.normal.push(...o, 0);
      more.tangent.push(...n, 1);
      more.uv.push(S.uv[cloth * 2], S.uv[cloth * 2 + 1]);
      more.bones.push(fore, hand, 0, 0);
      more.shares.push(255 - bent(left), bent(left), 0, 0);
      more.inside.push(0.0395 + left, 1);
      if (j) {
        const [c, e] = [from + (j - 1) * ROUND, from + j * ROUND],
          w = (q + 1) % ROUND;
        more.index.push(c + q, e + q, c + w, c + w, e + q, e + w);
      }
    }
  });
  append(S, more);
}
function append(S, more) {
  for (const k in more) {
    const all = new S[k].constructor(S[k].length + more[k].length);
    all.set(S[k]);
    all.set(more[k], S[k].length);
    S[k] = all;
  }
}

/**
 * the shirt has no side under the arm, only the sleeve that hung there: when the arm swings back one would look in, on to the far side. This closes
 * it: the same trunk once more, some millimetres smaller, on the bones of what lies round it. form(t) -> [y, half as wide, half as deep, z of its middle]
 */
function* lining(S, form) {
  const [rows, round] = [8, 20],
    from = S.pos.length / 3,
    more = { pos: [], normal: [], bones: [], shares: [], uv: [], tangent: [], inside: [], index: [] },
    trunk = [],
    arms = ['arm', 'fore', 'hand'].flatMap((n) => SIDES.map((s) => BONE[n + s]));
  for (let i = 0; i < from; i++)
    if (
      S.inside[i * 2] > 0.02 &&
      S.inside[i * 2 + 1] < 0.02 &&
      [0, 1, 2, 3].every((e) => !S.shares[i * 4 + e] || !arms.includes(S.bones[i * 4 + e]))
    )
      trunk.push(i);
  for (let j = 0; j < rows; j++) {
    yield;
    const [y, a, b, z] = form(j / (rows - 1));
    for (let q = 0; q < round; q++) {
      const turn = (q / round) * 2 * Math.PI,
        [sin, cos] = [Math.sin(turn), Math.cos(turn)],
        P = [a * sin, y, z + b * cos],
        l = hypot(sin / a, cos / b),
        sum = new Map();
      // the nearer the more
      for (const i of trunk) {
        const dy = S.pos[i * 3 + 1] - y;
        if (Math.abs(dy) > 0.06) continue;
        const w = 1 / (1e-4 + (S.pos[i * 3] - P[0]) ** 2 + dy * dy + (S.pos[i * 3 + 2] - P[2]) ** 2) ** 2;
        for (let e = 0; e < 4; e++)
          if (S.shares[i * 4 + e]) sum.set(S.bones[i * 4 + e], (sum.get(S.bones[i * 4 + e]) ?? 0) + w * S.shares[i * 4 + e]);
      }
      const four = [...sum].sort((c, d) => d[1] - c[1]).slice(0, 4),
        all = four.reduce((n, c) => n + c[1], 0),
        part = [0, 1, 2, 3].map((e) => Math.round(((four[e]?.[1] ?? 0) / all) * 255));
      part[0] += 255 - part.reduce((n, c) => n + c, 0);
      more.pos.push(...P);
      more.normal.push(sin / a / l, 0, cos / b / l, 0);
      more.tangent.push(cos, 0, -sin, 1);
      more.uv.push(S.uv[trunk[0] * 2], S.uv[trunk[0] * 2 + 1]);
      more.bones.push(...[0, 1, 2, 3].map((e) => four[e]?.[0] ?? 0));
      more.shares.push(...part);
      more.inside.push(0.05, 0);
      if (j && Math.abs(Math.cos(turn + Math.PI / round)) < 0.72) {
        // only the sides
        const [c, d] = [from + (j - 1) * round, from + j * round],
          w = (q + 1) % round;
        more.index.push(c + q, c + w, d + q, d + q, c + w, d + w);
      }
    }
  }
  append(S, more);
}
/** all of it at once */
export function swimwear(A, mask) {
  const it = swimming(A, mask);
  let q;
  while (!(q = it.next()).done);
  return q.value;
}

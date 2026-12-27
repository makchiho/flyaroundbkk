// The patterns the clothes are cut from. Each is a function of the body (form.js) and a few measures and gives a solid that is a little
// larger than the body, with its hems: distances that are positive where there is cloth. The folds come by themselves (cloth.js).
import { abs, cos, curve, hypot, max, min, mix, ss } from './maths.js';
import { bar, both, melt } from './shapes.js';
import { BONE } from './rig.js';

/** how far along the bone from a to b a point lies, 0..1, and how far that is in metres */
const along = (a, b) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    l = hypot(...d);
  return (x, y, z) => ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / l;
};
/** a tube round the trunk that comes in below the chest no faster than cling, so that cloth hangs from what sticks out most */
function tube(F, { from, to, ease, cling, flare = 0, waist = 0 }) {
  const n = 60,
    K = [];
  let w = 0,
    f = 0,
    b = 0;
  for (let i = 0; i <= n; i++) {
    const y = mix(from, to, i / n),
      dy = (from - to) / n,
      e = ease + flare * max(0, from - 0.3 - y);
    const pinch = waist * Math.exp(-(((y - 1.07) / 0.07) ** 2));
    w = max(F.T(y, 0) + e - pinch, w - cling * dy);
    f = max(F.T(y, 1) + e - pinch, f - cling * 0.7 * dy);
    b = max(F.T(y, 2) + e - pinch * 0.6, b - cling * 1.1 * dy);
    K.push([y, w, f, b]);
  }
  const C = curve(K.reverse(), 90);
  return (x, y, z) => {
    const W = C(y, 0),
      D = z > 0 ? C(y, 1) : C(y, 2),
      u = abs(x) / W,
      v = abs(z) / D,
      k = (u ** 2.4 + v ** 2.4) ** (1 / 2.4) + 1e-6;
    return (k - 1) / max(hypot((u / k) ** 1.4 / W, (v / k) ** 1.4 / D), 3);
  };
}
/** Everything worn on the trunk: T-shirt, shirt, blouse, vest, raincoat. sleeve: metres down the arm, 0 for none */
export function top(F, at, o = {}) {
  const {
    ease = 0.017,
    hem = 0.89,
    sleeve = 0.19,
    cuff = 0.056,
    cling = 0.05,
    neck = 0,
    deep = 0,
    flare = 0,
    waist = 0,
    thick = 0.0022,
    wide = 1,
  } = o;
  const S = at[BONE.armL],
    E = at[BONE.foreL],
    H = at[BONE.handL],
    trunk = tube(F, { from: 1.4, to: 0.7, ease, cling, flare, waist }),
    t = along(S, E),
    t2 = along(E, H),
    L = hypot(E[0] - S[0], E[1] - S[1], E[2] - S[2]),
    armhole = mix(0.071, 0.063, F.fem) * wide,
    end = min(sleeve, L);
  const solid = (x, y, z) => {
    x = abs(x);
    // shoulders lie close, the rest hangs
    let s = F.trunk(x, y, z) - 0.006 - ease * 0.35;
    if (y < 1.42) s = melt(s, both(trunk(x, y, z), y - 1.37, 0.05), 0.02);
    if (sleeve > 0) {
      const k = 1 / L;
      // it lies on the arm and hangs from it, so its middle is lower than the arm's
      let a = bar(
        x,
        y,
        z,
        S[0] - 0.022,
        S[1] - 0.018,
        S[2],
        mix(S[0], E[0], end * k) - 0.009,
        mix(S[1], E[1], end * k) - 0.008,
        mix(S[2], E[2], end * k),
        armhole,
        cuff,
      );
      if (sleeve > L) a = melt(a, bar(x, y, z, E[0], E[1], E[2], H[0], H[1], H[2], cuff, cuff * (o.gather ?? 0.72)), 0.02);
      s = melt(s, a, 0.045);
      s = melt(s, F.arm(x, y, z) - 0.006, 0.01);
    }
    return s;
  };
  // the hole for the neck leans forward
  const nx = mix(0.074, 0.07, F.fem) + neck * 0.02,
    ring = (x, y, z) => {
      const v = z + 0.034 - (y - 1.47) * 0.4, // the neck leans forward
        rz = v > 0 ? 0.093 + neck * 0.022 + deep * 0.1 * ss(0.09, 0.0, abs(x)) : 0.046 + neck * 0.01;
      return y < (v > 0 ? 1.36 - deep * 0.2 : 1.39) ? 0.1 : (hypot(x / nx, v / rz) - 1) * 0.062;
    },
    hems = [(x, y) => y - hem - (o.tail ? o.tail * (abs(x) / 0.17) ** 2 : 0), ring];
  // the flank below the armpit is no part of the sleeve
  const flank = (x, y, d) => 5 * max(0, -d - (x - S[0]) * 0.75 - (y - S[1]) * 0.66);
  if (sleeve > L) hems.push((x, y, z) => ((x = abs(x)), sleeve - L - t2(x, y, z) + flank(x, y, 0.2) + max(0, E[0] - x) * 5));
  else if (sleeve > 0) hems.push((x, y, z) => ((x = abs(x)), sleeve - t(x, y, z) + flank(x, y, 0.085)));
  else hems.push((x, y) => ((x = abs(x)), S[0] - 0.02 + (o.strap ?? 0) + 0.35 * max(0, 1.33 - y) + 2.5 * max(0, 1.255 - y) - x)); // a hole for the arm
  // sleeves ride up when the arms are raised: the skin goes on further below them
  return {
    solid,
    hems,
    drape: o.drape ?? { full: 1.045, stiff: 0.06 }, // a little too much cloth, so that it falls in folds
    slips: [0.03, 0.022, sleeve ? min(0.085, sleeve * 0.45) : 0.022],
    part: null,
    thick,
    kind: 'top',
    step: 0.0153,
    pinned: (x, y) =>
      max(
        ss(1.44, 1.47, y) * 0.6,
        0.035 * ss(0.03, 0.09, (x - S[0]) * 0.66 - (y - S[1]) * 0.75) * ss(-0.1, -0.06, (x - S[0]) * 0.75 + (y - S[1]) * 0.66),
      ),
    over: true,
  };
}
const H_ = (a, b) => hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
/** Trousers and shorts. hem: height above the ground; the leg is given by its radius at the top, the knee and the hem */
export function legs(F, at, o = {}) {
  const {
      hem = 0.5,
      ease = 0.01,
      high = 0.985,
      radius = [0.098, 0.086, 0.082],
      gather = 0,
      seat = 0.012,
      thick = 0.0025,
      coarse = 1,
    } = o,
    step = 0.0153,
    gap = max(0.012, step * coarse * 0.56); // each side of the middle: together wider than a cell of the net, or it joins the two legs
  const T = at[BONE.thighL],
    K = at[BONE.shinL],
    A = at[BONE.footL];
  const at_ = (y) =>
    y > K[1]
      ? [mix(K[0], T[0], (y - K[1]) / (T[1] - K[1])), mix(K[2], T[2], (y - K[1]) / (T[1] - K[1]))]
      : [mix(A[0], K[0], (y - A[1]) / (K[1] - A[1])), mix(A[2], K[2], (y - A[1]) / (K[1] - A[1]))];
  const R = curve(
    [
      [0.02, radius[3] ?? radius[2]],
      ...(gather ? [[hem + 0.035, gather], [hem + 0.1, radius[2]]] : [[max(hem, 0.05), radius[2]]]),
      ...(hem < 0.36 ? [[0.475, radius[1]]] : []),
      [0.82, radius[0]],
      [0.95, radius[0] + 0.004],
    ], // prettier-ignore
    90,
  );
  const solid = (x, y, z) => {
    x = abs(x);
    let s = y > 0.72 ? both(F.trunk(x, y, z) - ease - seat * ss(1.0, 0.9, y), 0.755 - y, 0.03) : 9;
    if (y < 1.0) {
      const [cx, cz] = at_(y),
        r = R(y),
        l = hypot(x - cx, (z - cz + 0.004) * 0.97) - r;
      s = melt(s, both(l, y - 0.9, 0.05), 0.045);
      s = melt(s, F.leg(x, y, z) - 0.005, 0.01);
      // wide legs stay two: else a web of cloth would be stretched between them
      if (y < 0.75) s = both(s, gap * ss(0.75, 0.7, y) - x, 0.012);
    }
    return s;
  };
  return {
    solid,
    hems: [(x, y) => y - hem, (x, y, z) => high - 0.012 * ss(-0.05, 0.05, z) - y],
    part: null,
    thick,
    kind: 'legs',
    step,
    // long legs hang from the waist, and the cloth does not grow longer by its weight
    pinned: (x, y) => max(ss(high - 0.045, high - 0.02, y), 0.03 * ss(0.8, 0.7, y)),
  };
}
/** A skirt, or a dress if a bodice is asked for */
export function skirt(F, at, o = {}) {
  const { hem = 0.47, high = 1.04, ease = 0.006, flare = 0.3, bodice = false, cling = 0.4, thick = 0.0016, straps = 0.02 } = o;
  const solid = (x, y, z) => {
    x = abs(x);
    const top_ = min(y, 1.0),
      drop = max(0, high - 0.02 - y),
      w = F.T(max(top_, 0.9), 0) + ease + drop * flare * 0.62 + 0.012 * ss(0, 0.08, drop),
      d = (z > 0 ? F.T(max(top_, 0.9), 1) : F.T(max(top_, 0.9), 2)) + ease + drop * flare * 0.72 + 0.012 * ss(0, 0.08, drop),
      u = x / w,
      v = z / d,
      k = hypot(u, v) + 1e-6;
    let s = ((k - 1) * 1) / max(hypot(u / k / w, v / k / d), 2.5);
    s = both(s, y - high - 0.02, 0.03);
    if (y > 0.8) s = melt(s, F.trunk(x, y, z) - ease, 0.02);
    return s;
  };
  const S = at[BONE.armL],
    hems = [(x, y) => y - hem];
  if (bodice)
    hems.push(
      (x, y, z) => {
        x = abs(x);
        const edge = 1.335 + 0.012 * cos(x * 30) - (z < 0 ? 0.03 : 0),
          strap = straps - abs(x - 0.085);
        return y > edge - 0.02 ? max(edge - y, min(strap, 0.02)) : 1;
      },
      // the armhole is cut high, close under the arm: when running the arms swing far back
      (x, y) => max(1.325 - y, S[0] - 0.012 - abs(x) + 0.3 * max(0, 1.335 - y)),
    );
  else hems.push((x, y) => high - y);
  return {
    solid,
    hems,
    drape: o.drape,
    part: 'skirt',
    thick,
    kind: 'skirt',
    step: 0.0165,
    pinned: bodice ? (x, y) => max(0.7 * ss(1.02, 1.1, y), 0.015) : (x, y) => max(ss(high - 0.045, high - 0.015, y), 0.02),
    cling,
  };
}

// Repairs to the corners of whole figures: a step smoothed away, wide triangles divided. Plain lists of numbers, no three.js.
import { BONE, SIDES } from './rig.js';
import { hypot, mix, ss } from './maths.js';

/** corners in the same place count as one: for each its first */
function welded(pos) {
  const first = new Map();
  return Int32Array.from({ length: pos.length / 3 }, (_, i) => {
    const key = `${Math.round(pos[i * 3] * 5000)},${Math.round(pos[i * 3 + 1] * 5000)},${Math.round(pos[i * 3 + 2] * 5000)}`;
    if (!first.has(key)) first.set(key, i);
    return first.get(key);
  });
}
/** The hands were set into the arms with a sharp step all round, which looks like the edge of a glove when one's own hands hold a wheel:
 *  here the skin is drawn smooth over it. A: a body from figures.js, changed in place; back: how far up the arm there are steps, metres */
export function wrists(A, back = 0.024) {
  const [FOLD, SOFT] = [Math.min(back + 0.006, 0.055), 0.022]; // metres before and behind the joint over which the skin goes from the arm to the hand
  const { pos, index, bind, bones, shares } = A,
    normal = A.whole.normal,
    of = welded(pos),
    zone = new Map(); // corner -> how much it gives way
  for (const s of SIDES) {
    const [a, b] = ['fore', 'hand'].map((n) => bind[BONE[n + s]]),
      d = b.map((q, e) => q - a[e]),
      l = hypot(...d),
      own = new Set(['fore', 'hand'].map((n) => BONE[n + s]));
    for (let i = 0; i < of.length; i++) {
      // turned against the arm the hand would tear at it in one place
      const along = [0, 1, 2].reduce((r, e) => r + ((pos[i * 3 + e] - a[e]) * d[e]) / l, 0) - l;
      if (along > -FOLD && along < SOFT && hypot(...b.map((q, e) => pos[i * 3 + e] - q)) < 0.06) {
        let held = 0;
        for (let e = 0; e < 4; e++) if (own.has(bones[i * 4 + e])) held += shares[i * 4 + e];
        if (held === 255) {
          const hand = Math.round(255 * ss(-FOLD, SOFT, along));
          bones.set([BONE['fore' + s], BONE['hand' + s], 0, 0], i * 4);
          shares.set([255 - hand, hand, 0, 0], i * 4);
        }
      }
      if (of[i] !== i) continue;
      const t = [0, 1, 2].reduce((r, e) => r + ((pos[i * 3 + e] - a[e]) * d[e]) / l, 0) - l;
      if (t < -back || t > 0.04 || hypot(...b.map((q, e) => pos[i * 3 + e] - q)) > back + 0.046) continue;
      let w = 0;
      for (let e = 0; e < 4; e++) if (own.has(bones[i * 4 + e])) w += shares[i * 4 + e] / 255;
      if (w > 0.6) zone.set(i, 0.6 * Math.min(ss(-back, 0.02 - back, t), ss(0.04, 0.02, t)));
    }
  }
  const near = new Map([...zone.keys()].map((i) => [i, new Set()])),
    faces = [];
  for (let t = 0; t < index.length; t += 3) {
    const T = [of[index[t]], of[index[t + 1]], of[index[t + 2]]];
    if (!T.some((i) => zone.has(i))) continue;
    faces.push(T);
    for (const i of T) for (const j of T) if (i !== j) near.get(i)?.add(j);
  }
  for (let round = 0; round < (back > 0.05 ? 20 : 10); round++) {
    const to = [...zone].map(([i, w]) => {
      const n = near.get(i);
      return [0, 1, 2].map((e) => {
        let sum = 0;
        for (const j of n) sum += pos[j * 3 + e];
        return n.size ? pos[i * 3 + e] + (sum / n.size - pos[i * 3 + e]) * w : pos[i * 3 + e];
      });
    });
    [...zone.keys()].forEach((i, k) => to[k].forEach((v, e) => (pos[i * 3 + e] = v)));
  }
  const up = new Map([...zone.keys()].map((i) => [i, [0, 0, 0]]));
  for (const [a, b, c] of faces) {
    const u = [0, 1, 2].map((e) => pos[b * 3 + e] - pos[a * 3 + e]),
      v = [0, 1, 2].map((e) => pos[c * 3 + e] - pos[a * 3 + e]),
      n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const i of [a, b, c]) up.get(i)?.forEach((_, e, q) => (q[e] += n[e]));
  }
  for (let i = 0; i < of.length; i++) {
    const n = up.get(of[i]);
    if (!n) continue;
    const l = hypot(...n) || 1,
      w = Math.min(1, zone.get(of[i]) * 1.7),
      m = n.map((q, e) => normal[i * 4 + e] * (1 - w) + (q / l) * w),
      k = hypot(...m) || 1;
    for (let e = 0; e < 3; e++) ((pos[i * 3 + e] = pos[of[i] * 3 + e]), (normal[i * 4 + e] = m[e] / k));
  }
}

/** the four strongest of the bones of two corners, t of the way from a to b */
function hung(A, a, b, t) {
  const sum = new Map();
  for (const [i, w] of [
    [a, 1 - t],
    [b, t],
  ])
    // prettier-ignore
    for (let e = 0; e < 4; e++)
      if (A.shares[i * 4 + e]) sum.set(A.bones[i * 4 + e], (sum.get(A.bones[i * 4 + e]) ?? 0) + A.shares[i * 4 + e] * w);
  const best = [...sum].sort((x, y) => y[1] - x[1]).slice(0, 4),
    all = best.reduce((r, q) => r + q[1], 0) || 1,
    shares = best.map((q) => Math.floor((q[1] / all) * 255));
  shares[0] += 255 - shares.reduce((r, q) => r + q, 0);
  return [0, 1, 2, 3].map((e) => [best[e]?.[0] ?? 0, shares[e] ?? 0]);
}
/**
 * Trousers have triangles as wide as half a leg, which would cut straight through a leg they are drawn in to; and a hem needs corners along it.
 * cut(a, b) -> where to divide the edge between two corners, 0..1, or 0. It has to say the same for equal places, or there are cracks
 * In steps of some milliseconds
 * -> { pos, uv, normal, tangent, bones, shares, index, from }: corners from `from` on are new
 */
export function* dividing(A, index, cut) {
  const from = A.pos.length / 3,
    size = { pos: 3, uv: 2, normal: 4, tangent: 4, bones: 4, shares: 4 },
    was = { pos: A.pos, uv: A.uv, normal: A.whole.normal, tangent: A.whole.tangent, bones: A.bones, shares: A.shares },
    L = {},
    half = new Map(); // edge -> the corner in it
  let room = 0,
    count = from,
    work = 0;
  const grow = (n) => {
    room = n;
    for (const k in size) {
      const a = new was[k].constructor(n * size[k]);
      a.set(L[k] ?? was[k]);
      L[k] = a;
    }
  };
  grow(Math.ceil(from * 1.6));
  yield;
  const middle = (a, b, t) => {
    const key = a < b ? a * 1e6 + b : b * 1e6 + a,
      had = half.get(key);
    if (had !== undefined) return had;
    if (count === room) grow(room * 2);
    for (const k of ['pos', 'uv', 'normal', 'tangent'])
      for (let e = 0, n = size[k]; e < n; e++) L[k][count * n + e] = L[k][a * n + e] * (1 - t) + L[k][b * n + e] * t;
    hung(L, a, b, t).forEach(([bone, share], e) => ((L.bones[count * 4 + e] = bone), (L.shares[count * 4 + e] = share)));
    half.set(key, count);
    return count++;
  };
  const far = (i, j) =>
      hypot(L.pos[i * 3] - L.pos[j * 3], L.pos[i * 3 + 1] - L.pos[j * 3 + 1], L.pos[i * 3 + 2] - L.pos[j * 3 + 2]),
    done = [],
    todo = [];
  for (let t = 0; t < index.length; t += 3) {
    todo.push(index[t], index[t + 1], index[t + 2], 0);
    while (todo.length) {
      if (++work % 250 === 0) yield;
      const deep = todo.pop(),
        c = todo.pop(),
        b = todo.pop(),
        a = todo.pop(),
        T = [a, b, c];
      let best = -1,
        at = 0,
        long = 0;
      if (deep < 18)
        for (let e = 0; e < 3; e++) {
          const i = T[e],
            j = T[(e + 1) % 3],
            l = far(i, j),
            w = cut(L.pos, i, j, l);
          // a hem first, then the longest: of two neighbours both choose the same edge sooner or later
          if (w && (w !== 0.5 ? 9 : l) > long) ((best = e), (at = w), (long = w !== 0.5 ? 9 : l));
        }
      if (best < 0) {
        done.push(a, b, c);
        continue;
      }
      const [i, j, k] = [T[best], T[(best + 1) % 3], T[(best + 2) % 3]],
        m = middle(i, j, at);
      todo.push(i, m, k, deep + 1, m, j, k, deep + 1);
    }
  }
  yield;
  const out = { index: new Uint32Array(done), from };
  for (const k in size) out[k] = L[k].slice(0, count * size[k]);
  return out;
}
/** all of it at once */
export function divide(...a) {
  const it = dividing(...a);
  let q;
  while (!(q = it.next()).done);
  return q.value;
}

/** Cheeks and jaws of flat pieces: every slope becomes the mean of those round it, again and again; mouth, nose and ears keep theirs */
export function smoothed(pos, normal, index, rounds = 7) {
  const of = welded(pos),
    zone = new Map(),
    near = new Map();
  for (const i of index) {
    const j = of[i],
      [x, y, z] = [Math.abs(pos[j * 3]), pos[j * 3 + 1], pos[j * 3 + 2]];
    if (zone.has(j) || y < 1.46 || y > 1.58 || z < 0) continue;
    const mouth = ss(0.034, 0.027, x) * ss(1.505, 1.512, y),
      ear = ss(0.06, 0.064, x) * ss(0.022, 0.012, z);
    const w = ss(1.46, 1.475, y) * ss(1.58, 1.565, y) * ss(0, 0.012, z) * (1 - mouth) * (1 - ear);
    if (w > 0) (zone.set(j, w), near.set(j, new Set()));
  }
  for (let t = 0; t < index.length; t += 3) {
    const T = [of[index[t]], of[index[t + 1]], of[index[t + 2]]];
    for (const i of T) for (const j of T) if (i !== j) near.get(i)?.add(j);
  }
  const at = (i) => [normal[i * 4], normal[i * 4 + 1], normal[i * 4 + 2]];
  for (let r = 0; r < rounds; r++) {
    const next = [...zone].map(([i, w]) => {
      const n = at(i),
        sum = n.slice();
      // what faces elsewhere belongs to a lip, a lobe or a strand of hair
      for (const j of near.get(i)) {
        const m = at(j);
        if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0.3) m.forEach((q, e) => (sum[e] += q));
      }
      const l = hypot(...sum) || 1,
        to = n.map((q, e) => mix(q, sum[e] / l, w)),
        k = hypot(...to) || 1;
      return to.map((q) => q / k);
    });
    [...zone.keys()].forEach((i, k) => next[k].forEach((q, e) => (normal[i * 4 + e] = q)));
  }
  // the others in the same place, unless they have an edge there on purpose
  for (let i = 0; i < of.length; i++)
    if (of[i] !== i && zone.has(of[i])) {
      const [n, m] = [at(i), at(of[i])];
      if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0.3) m.forEach((q, e) => (normal[i * 4 + e] = q));
    }
}

/** Under a short sleeve the bare arm hangs partly on the trunk and is wider than below it: with the arm forward it came out of the sleeve in points.
 *  From the middle of the upper arm down it goes with the arm alone, and is drawn in to it where the sleeve ends */
export function elbows(A) {
  const { pos, bind, bones, shares } = A,
    ours = SIDES.map((s) => ['arm', 'fore', 'hand'].map((n) => BONE[n + s]));
  SIDES.forEach((s, k) => {
    const [a, b] = ['arm', 'fore'].map((n) => bind[BONE[n + s]]),
      d = b.map((q, e) => q - a[e]),
      l2 = d.reduce((r, q) => r + q * q, 0);
    for (let i = 0; i < pos.length / 3; i++) {
      if (pos[i * 3] * b[0] < 0) continue;
      const t = d.reduce((r, q, e) => r + q * (pos[i * 3 + e] - a[e]), 0) / l2,
        o = d.map((q, e) => pos[i * 3 + e] - a[e] - q * t),
        r = hypot(...o);
      if (t < 0.5 || t > 1.3 || r > 0.09) continue;
      let held = 0;
      for (let e = 0; e < 4; e++) if (ours[k].includes(bones[i * 4 + e])) held += shares[i * 4 + e];
      if (held < 100) continue; // the side of the shirt
      const free = ss(0.5, 0.68, t),
        up = mix(1, 255 / held, free);
      let sum = 0,
        most = 0;
      for (let e = 0; e < 4; e++) {
        shares[i * 4 + e] = Math.round(shares[i * 4 + e] * (ours[k].includes(bones[i * 4 + e]) ? up : 1 - free));
        sum += shares[i * 4 + e];
        if (shares[i * 4 + e] > shares[i * 4 + most]) most = e;
      }
      shares[i * 4 + most] += 255 - sum;
      // below the hem, where it is wider than the elbow
      const wide = 0.05,
        in_ = r > wide ? mix(1, wide / r, ss(0.76, 0.79, t) * ss(1, 0.9, t)) : 1;
      for (let e = 0; e < 3; e++) pos[i * 3 + e] += o[e] * (in_ - 1);
    }
  });
}

/**
 * A chin that ends in an edge: from its tip to the neck runs one flat piece. The long edges there are divided and the corners drawn to their neighbours,
 * so its outline is round too. A: a body from figures.js, changed in place; tip: height of the edge, metres
 */
export function chinned(A, tip) {
  const inside = (P, i) =>
      Math.abs(P[i * 3]) < 0.045 && P[i * 3 + 1] > tip - 0.014 && P[i * 3 + 1] < tip + 0.03 && P[i * 3 + 2] > 0.015,
    // the triangles beside a divided edge have both its ends, so two corners inside are enough to find them all
    ours = (T) => T.filter((i) => inside(A.pos, i)).length > 1,
    split = (index) => {
      const [some, rest] = [[], []];
      for (let t = 0; t < index.length; t += 3) {
        const T = [index[t], index[t + 1], index[t + 2]];
        (ours(T) ? some : rest).push(...T);
      }
      return [some, rest];
    },
    [some, rest] = split(A.index),
    more = divide(A, some, (P, i, j, far) =>
      far > 0.02 && inside(P, i) && inside(P, j) && Math.max(P[i * 3 + 2], P[j * 3 + 2]) > 0.05 ? 0.5 : 0,
    ),
    joined = (r) => new A.index.constructor([...r, ...more.index]);
  const bare = A.whole.barefoot && joined(split(A.whole.barefoot)[1]);
  A.index = joined(rest);
  A.groups = [{ start: 0, count: A.index.length }];
  for (const k of ['pos', 'uv', 'bones', 'shares']) A[k] = more[k];
  Object.assign(A.whole, { normal: more.normal, tangent: more.tangent }, bare && { barefoot: bare });
  const { pos } = A,
    { normal } = A.whole,
    of = welded(pos),
    near = new Map(),
    give = new Map();
  for (const i of more.index) {
    const [x, y, z] = [0, 1, 2].map((e) => pos[of[i] * 3 + e]);
    near.set(of[i], new Set());
    give.set(of[i], ss(0.02, 0.045, z) * ss(tip + 0.03, tip + 0.012, y) * ss(0.045, 0.035, Math.abs(x)));
  }
  const faces = [];
  for (let t = 0; t < more.index.length; t += 3) {
    const T = [0, 1, 2].map((e) => of[more.index[t + e]]);
    faces.push(T);
    for (const i of T) for (const j of T) if (i !== j) near.get(i).add(j);
  }
  for (let round = 0; round < 5; round++) {
    const to = [...near].map(([i, n]) =>
      [0, 1, 2].map((e) => mix(pos[i * 3 + e], [...n].reduce((r, j) => r + pos[j * 3 + e], 0) / n.size, 0.5 * give.get(i))),
    );
    [...near.keys()].forEach((i, k) => pos.set(to[k], i * 3));
  }
  // slopes of what it is now
  const slope = new Map([...near.keys()].map((i) => [i, [0, 0, 0]]));
  for (const T of faces) {
    const [a, b, c] = T.map((i) => [0, 1, 2].map((e) => pos[i * 3 + e])),
      [u, v] = [b, c].map((q) => q.map((w, e) => w - a[e])),
      n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const i of T) n.forEach((q, e) => (slope.get(i)[e] += q));
  }
  for (const i of new Set(more.index)) {
    const j = of[i],
      w = give.get(j);
    if (!w) continue;
    pos.set(pos.slice(j * 3, j * 3 + 3), i * 3);
    const l = hypot(...slope.get(j)),
      m = slope.get(j).map((q, e) => mix(normal[i * 4 + e], q / l, w)),
      k = hypot(...m);
    m.forEach((q, e) => (normal[i * 4 + e] = q / k));
  }
}

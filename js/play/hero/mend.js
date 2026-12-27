// Repairs to the corners of whole figures: a step smoothed away, wide triangles divided. Plain lists of numbers, no three.js.
import { BONE, SIDES } from './rig.js';
import { hypot, ss } from './maths.js';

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
    L = { pos: [...A.pos], uv: [...A.uv], normal: [...A.whole.normal], tangent: [...A.whole.tangent], bones: [...A.bones], shares: [...A.shares] },
    size = { pos: 3, uv: 2, normal: 4, tangent: 4 }; // prettier-ignore
  const half = new Map(),
    middle = (a, b, t) => {
      const key = a < b ? a * 1e6 + b : b * 1e6 + a;
      if (!half.has(key)) {
        for (const n in size)
          for (let e = 0; e < size[n]; e++) L[n].push(L[n][a * size[n] + e] * (1 - t) + L[n][b * size[n] + e] * t);
        for (const [bone, share] of hung(L, a, b, t)) (L.bones.push(bone), L.shares.push(share));
        half.set(key, L.pos.length / 3 - 1);
      }
      return half.get(key);
    };
  const todo = [],
    done = [];
  let work = 0;
  for (let t = 0; t < index.length; t += 3) todo.push([index[t], index[t + 1], index[t + 2], 0]);
  while (todo.length) {
    if (++work % 700 === 0) yield;
    const [a, b, c, deep] = todo.pop(),
      T = [a, b, c],
      far = (i, j) => hypot(...[0, 1, 2].map((e) => L.pos[i * 3 + e] - L.pos[j * 3 + e]));
    let best = -1,
      at = 0,
      long = 0;
    if (deep < 18)
      for (let e = 0; e < 3; e++) {
        const [i, j] = [T[e], T[(e + 1) % 3]],
          t = cut(L.pos, i, j, far(i, j));
        // a hem first, then the longest: of two neighbours both choose the same edge sooner or later
        if (t && (t !== 0.5 ? 9 : far(i, j)) > long) ((best = e), (at = t), (long = t !== 0.5 ? 9 : far(i, j)));
      }
    if (best < 0) {
      done.push(a, b, c);
      continue;
    }
    const [i, j, k] = [T[best], T[(best + 1) % 3], T[(best + 2) % 3]],
      m = middle(i, j, at);
    todo.push([i, m, k, deep + 1], [m, j, k, deep + 1]);
  }
  return {
    pos: new Float32Array(L.pos),
    uv: new A.uv.constructor(L.uv),
    normal: new Float32Array(L.normal),
    tangent: new Float32Array(L.tangent),
    bones: new Uint8Array(L.bones),
    shares: new Uint8Array(L.shares),
    index: new Uint32Array(done),
    from,
  };
}
/** all of it at once */
export function divide(...a) {
  const it = dividing(...a);
  let q;
  while (!(q = it.next()).done);
  return q.value;
}

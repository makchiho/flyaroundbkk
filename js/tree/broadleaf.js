// A broad-leaved tree out of a short description (js/tree/kinds.js): trunk with its roots, limbs, twigs, and leaves for each of the three weights.
import { add, mul, dot, cross, len, unit, mix, lerp, clamp, smooth, Luck, UP, TAU } from './maths.js';
import { colonise, thicken, calm, limbsOf } from './skeleton.js';
import { Mesh, way, lightField } from './mesh.js';

// how wide the crown is at share q of its height, from points [q, r]
const curve = (L, q) => {
  let i = 0;
  while (i < L.length - 2 && q > L[i + 1][0]) i++;
  const [a, b] = [L[i], L[i + 1]],
    t = clamp((q - a[0]) / (b[0] - a[0]));
  return lerp(a[1], b[1], t);
};
/**
 * o: H height, R radius of the crown, fork, low: shares of the height where the trunk divides and where the crown begins
 *    trunk: radius; lean; wave: how crooked
 *    form: [[share of the crown's height, radius 0..1]...] outline of the crown
 *    clumps: masses of leaves, clump: their radius in metres, flat: how flat they lie, shell: share of the depth of the crown that is leafy
 *    limbs: main limbs, steep: their angle above the level, reach: their length to begin with
 *    leaf: { spray, bough: tiles; size: [arm's length, near, mid] in metres, count: the same, flat: 0 any way .. 1 level, hang }
 *    root: { n, high, wide, sharp, run } , bark: sort
 */
export function skeleton(o, seed) {
  const T = new Luck(seed),
    { H, R } = o,
    y0 = o.low * H,
    yh = H - y0;
  // the crown is not round: a few directions had more light
  const lobes = [2, 3, 5].map((k) => [k, T.u(0, TAU), T.u(0.4, 1)]),
    wide = (a) => 1 + (o.uneven ?? 0.13) * lobes.reduce((s, [k, p, w]) => s + w * Math.sin(k * a + p), 0),
    high = (a) => 1 + (o.uneven ?? 0.13) * 0.35 * Math.sin(2 * a + lobes[0][1] * 2);
  const spot = (q, a, k) => {
    const r = curve(o.form, q) * R * wide(a) * k;
    return [Math.cos(a) * r, y0 + q * yh * high(a) * lerp(0.9, 1, k), Math.sin(a) * r];
  };
  // masses of leaves, spread evenly over the outline: of a few tries the one with most room is taken
  const C = [];
  // the share of each height in the surface
  const area = [];
  for (let i = 0; i <= 40; i++) {
    const q = i / 40,
      e = 0.02,
      dr = (curve(o.form, Math.min(1, q + e)) - curve(o.form, Math.max(0, q - e))) / (2 * e);
    area.push((area[i - 1] || 0) + (curve(o.form, q) + 0.03) * Math.hypot(dr * R, yh));
  }
  const height = () => {
    const x = T.r() * area[40];
    let i = 0;
    while (area[i] < x) i++;
    return clamp((i - T.r()) / 40);
  };
  for (let i = 0; i < o.clumps; i++) {
    let best,
      most = -1;
    for (let k = 0; k < 9; k++) {
      const inner = T.r() < (o.inner ?? 0.2),
        p = spot(height(), T.r() * TAU, inner ? T.u(1 - o.shell * 2.2, 1 - o.shell) : T.u(1 - o.shell, 1.02));
      let d = 1e9;
      for (const c of C) d = Math.min(d, len(mul(add(p, c.p, -1), 1)) / (c.r + 0.01));
      if (d > most) {
        most = d;
        best = p;
      }
    }
    C.push({ p: best, r: o.clump * T.u(0.7, 1.35) });
  }
  const points = [];
  for (const c of C) {
    const n = Math.round(o.points * (c.r / o.clump) ** 2);
    for (let i = 0; i < n; i++) {
      const d = T.dir(-1, 1),
        k = Math.cbrt(T.r()) * c.r;
      points.push([c.p[0] + d[0] * k, c.p[1] + d[1] * k * o.flat, c.p[2] + d[2] * k]);
    }
  }
  // the trunk, then the first limbs
  const S = [],
    a0 = T.u(0, TAU),
    fork = o.fork * H,
    n = Math.max(3, Math.round(fork / o.step));
  for (let i = 0; i <= n; i++) {
    const q = i / n,
      l = (o.lean ?? 0.05) * fork * q,
      b = (o.wave ?? 0.02) * fork * Math.sin(q * 5 + a0);
    S.push({
      p: [Math.cos(a0) * l + Math.sin(a0) * b, q * fork, Math.sin(a0) * l - Math.cos(a0) * b],
      up: i - 1,
      shy: i < n ? 3 : 1.3,
    });
  }
  const top = n;
  // a limb leaves the stem steeply, leans out, and divides again; no two do it at the same height
  const limb = (up, a, e0, e1, l, split) => {
    const k = Math.max(2, Math.round(l / o.step)),
      bend = T.u(-0.35, 0.35);
    let p = S[up].p;
    for (let j = 1; j <= k; j++) {
      const q = j / k,
        el = lerp(e0, e1, smooth(0, 1, q)) + T.u(-0.07, 0.07),
        w = a + bend * q + T.u(-0.08, 0.08);
      p = add(p, [Math.cos(w) * Math.cos(el), Math.sin(el), Math.sin(w) * Math.cos(el)], l / k);
      S.push({ p, up });
      up = S.length - 1;
    }
    if (split)
      for (const s of [-1, 1])
        limb(up, a + bend + s * T.u(0.25, 0.6), e1 + s * T.u(-0.1, 0.2), e1 * T.u(0.65, 1.05), l * T.u(0.5, 0.8), split - 1);
  };
  for (let i = 0; i < o.limbs; i++)
    limb(
      Math.max(1, top - (i ? Math.round((i / o.limbs) * (o.whorl ?? 0) + T.u(-0.5, 0.5)) : 0)),
      a0 + ((i * 0.618) % 1) * TAU + T.u(-0.3, 0.3),
      lerp(o.steep, 1.45, 0.62),
      o.steep * T.u(0.8, 1.2),
      o.reach * T.u(0.75, 1.3),
      o.split ?? 1,
    );
  const N = colonise(S, points, { step: o.step, keep: o.keep ?? 0.7, rise: o.rise ?? 0.05, kill: o.kill ?? o.step * 1.2 });
  // the last shoots of every branch: what the leaves sit on
  const m = N.length;
  for (let i = S.length; i < m; i++) {
    const kids = N[i].kids.length;
    if (kids > 1) continue;
    for (let j = kids ? 1 : 0; j < 2; j++) {
      const s = T.dir(-0.2, 0.7),
        d = unit(add(mul(N[i].d, 0.8), s, 0.8));
      N[i].kids.push(N.length);
      N.push({ p: add(N[i].p, d, o.step * T.u(0.55, 1)), up: i, kids: [], d, twig: 1 });
    }
  }
  thicken(N, { tip: o.tip ?? 0.007, foot: o.trunk, power: o.power ?? 2.3 });
  // the trunk gathers its limbs: it widens toward the fork instead of ending in a waist
  for (let i = 1; i <= n; i++) N[i].r *= 1 + 0.3 * smooth(0.45, 1, i / n) * (o.fork < 0.3 ? 1 : 0.35);
  calm(N, 9, n + 1);
  // and hands its width on little by little, or there is a ledge above the fork that hides the foot of the next limb
  for (let i = n, r = N[n].r; N[i].kids.length;) {
    const k = N[i].kids.reduce((a, c) => (N[c].r > N[a].r ? c : a));
    r *= Math.exp(-0.62 * len(add(N[k].p, N[i].p, -1)));
    if (N[k].r >= r) break;
    N[k].r = r;
    i = k;
  }
  // long limbs give way under their weight and rise again at their ends
  if (o.sag)
    for (const q of N)
      q.p[1] -= o.sag * R * Math.sin(Math.PI * clamp(Math.hypot(q.p[0], q.p[2]) / R)) * smooth(fork, fork + 2, q.p[1]);
  for (const q of N) if (q.up >= 0) q.d = unit(add(q.p, N[q.up].p, -1));
  return { N, T, C, stem: n };
}
/** the foot of a trunk: r(angle, height above the ground, radius there) */
export function rootSwell(T, o) {
  const f = o.root || {},
    n = f.n ?? 6,
    K = Array.from({ length: n }, (_, i) => ({ a: ((i + T.u(-0.3, 0.3)) / n) * TAU, s: T.u(0.6, 1.25), h: T.u(0.75, 1.3) })),
    high = f.high ?? 0.5,
    wide = f.wide ?? 0.8,
    sharp = f.sharp ?? 6;
  const f2 = (a, y, r) => {
    const u = Math.max(y, -0.15);
    let k = 1 + (f.cone ?? 0.3) * wide * Math.exp(-u / (high * 0.45)) + 0.04 * wide * Math.exp(-Math.max(u, 0) / 0.07);
    for (const q of K) {
      const c = Math.cos((a - q.a) / 2),
        e = Math.pow(c * c, sharp);
      // a flute runs on up the trunk, long after the root itself has ended
      k +=
        e *
        q.s *
        (wide * Math.exp(-Math.max(u, 0) / (high * q.h * 0.62)) +
          0.25 * wide * Math.exp(-Math.max(u, 0) / 0.08) +
          (f.flute ?? 0.07) * Math.exp(-Math.max(u, 0) / (high * 6)));
    }
    return r * k;
  };
  f2.K = K;
  return f2;
}
// roots that run on over the ground before they go under
function surfaceRoots(T, o, swell) {
  const f = o.root || {},
    out = [];
  if (!f.run) return out;
  for (const q of swell.K) {
    if (q.s < 0.75) continue;
    const l = f.run * q.s * T.u(0.55, 0.95),
      r0 = o.trunk * 0.3 * q.s,
      n = 12;
    let a = q.a,
      x = Math.cos(a) * o.trunk * 1.3,
      z = Math.sin(a) * o.trunk * 1.3;
    const P = [];
    for (let i = 0; i <= n; i++) {
      const s = i / n,
        r = r0 * (1 - 0.97 * Math.pow(s, 0.8));
      // only its back shows, now more, now less; and it goes under soon, or it would hang in the air where the ground falls away
      P.push({
        p: [x, -r * lerp(0.25, 1.05, s) - 0.38 * l * s * s + 0.28 * r * Math.sin(s * 11 + q.a * 5), z],
        r: r * (1 + 0.12 * Math.sin(i * 2.3 + q.a)),
      });
      a += T.u(-0.28, 0.28);
      x += (Math.cos(a) * l) / n;
      z += (Math.sin(a) * l) / n;
    }
    out.push(P);
  }
  return out;
}
// a banyan lets roots down from its limbs: most are strings in the air, some have reached the ground and carry the limb like a post
function hangingRoots(T, o, N, stem) {
  const f = o.aerial,
    out = [];
  if (!f) return out;
  const L = N.filter((n, i) => i > stem + 1 && n.r > 0.045 && Math.hypot(n.p[0], n.p[2]) > o.trunk * 1.4);
  for (let i = 0; i < f.n && L.length; i++) {
    const n = L[Math.floor(T.r() * L.length)],
      post = i < f.posts,
      l = post ? n.p[1] + 0.4 : Math.min(n.p[1] - 0.6, T.u(0.12, 0.75) * n.p[1]),
      r = post ? 0.05 + 0.2 * T.r() ** 2 : T.u(0.007, 0.02),
      a = T.r() * TAU,
      P = [];
    if (l < 0.5) continue;
    for (let j = 0; j <= 8; j++) {
      const q = j / 8,
        w = (post ? 0.09 * l : 0.05) * Math.sin(q * 5 + a) * q * (post ? 1.6 - 1.5 * q : 1);
      P.push({
        p: [n.p[0] + Math.cos(a) * w, n.p[1] - n.r * 0.5 - l * q, n.p[2] + Math.sin(a) * w],
        r: post ? r * (0.75 + 0.9 * Math.exp(-(1 - q) * 9) + 0.5 * Math.exp(-q * 9)) : r * (1 - 0.6 * q),
      });
    }
    out.push({ P, post });
    // roots come in bunches: two or three more close by
    if (!post)
      for (let k = 0; k < 3; k++) {
        const d = [T.u(-0.12, 0.12), 0, T.u(-0.12, 0.12)],
          s = T.u(0.5, 1.05);
        out.push({
          P: P.map((q) => ({ p: [q.p[0] + d[0], P[0].p[1] + (q.p[1] - P[0].p[1]) * s, q.p[2] + d[2]], r: q.r * 0.7 })),
          post,
        });
      }
  }
  return out;
}
// a mangrove stands on arches that spring from the stem and fork on their way down
function stilts(T, o) {
  const f = o.stilts,
    out = [];
  if (!f) return out;
  for (let i = 0; i < f.n; i++) {
    const q = i / f.n,
      a = i * 2.39996 + T.u(-0.3, 0.3),
      y = f.high * (0.25 + 0.75 * q),
      l = f.wide * (0.45 + 0.7 * q) * T.u(0.8, 1.15),
      r = o.trunk * T.u(0.24, 0.4),
      arch = (a, l, y, x0, r) => {
        const P = [];
        for (let j = 0; j <= 8; j++) {
          const s = j / 8,
            x = x0 + l * (1 - Math.pow(1 - s, 1.7));
          P.push({
            p: [Math.cos(a) * x, y * (1 - s * s) + 0.12 * y * Math.sin(Math.PI * s) - 0.35 * s * s, Math.sin(a) * x],
            r: r * (1 - 0.35 * s),
          });
        }
        out.push(P);
        return P;
      },
      P = arch(a, l, y, 0, r);
    if (T.r() < 0.7) {
      const m = P[4].p;
      const b = a + T.u(-0.9, 0.9),
        Q = [];
      for (let j = 0; j <= 5; j++) {
        const s = j / 5;
        Q.push({
          p: [m[0] + Math.cos(b) * l * 0.45 * s, m[1] * (1 - s * s) - 0.35 * s * s, m[2] + Math.sin(b) * l * 0.45 * s],
          r: r * 0.7 * (1 - 0.3 * s),
        });
      }
      out.push(Q);
    }
  }
  return out;
}
/** where leaves can be: every node thin enough, those at the ends first */
function leafing(o, N, T, stem) {
  const L = [],
    lim = o.leaf.wood ?? 0.02;
  N.forEach((n, i) => i > stem && n.r < lim && L.push({ n, k: n.kids.length ? T.u(0.2, 1) : T.u(0, 0.75) }));
  return L.sort((a, b) => a.k - b.k).map((q) => q.n);
}
function cards(o, N, T, stem, w) {
  const f = o.leaf,
    at = leafing(o, N, T, stem),
    size = f.size[w],
    count = f.count[w],
    out = [],
    mid = [0, (o.low * 0.6 + 0.25) * o.H, 0];
  if (!at.length) return out;
  // the lighter models take twigs that stand apart from one another
  const room = w ? size * 0.42 : 0,
    G = new Map(),
    free = (p) => {
      if (!room) return true;
      const [i, j, k] = p.map((x) => Math.floor(x / room));
      for (let a = -1; a < 2; a++)
        for (let b = -1; b < 2; b++)
          for (let c = -1; c < 2; c++)
            for (const q of G.get(i + a + ',' + (j + b) + ',' + (k + c)) || []) if (len(add(q, p, -1)) < room) return false;
      const key = i + ',' + j + ',' + k;
      G.get(key)?.push(p) || G.set(key, [p]);
      return true;
    };
  const put = (n) => {
    const out_ = unit(add(n.p, mid, -1)),
      a = T.r() * TAU,
      Y = unit(add(add(mul(n.d, f.along ?? 0.75), [Math.cos(a), T.u(-0.35, 0.35), Math.sin(a)], 0.7), UP, f.hang ?? 0.12)),
      tilt = T.dir(-1, 1),
      face0 = add(add(mul(UP, f.flat ?? 0.8), out_, 1 - (f.flat ?? 0.8) * 0.6), tilt, f.loose ?? 0.55),
      face = unit(add(face0, Y, -dot(face0, Y))),
      X = unit(cross(Y, face)),
      s = size * T.u(0.75, 1.22),
      bloom = f.flower && out_[1] > -0.15 && T.r() < f.flowers;
    if (bloom && f.droop) {
      // strings of flowers hang straight down from the twig
      const x = unit([Math.cos(a), 0, Math.sin(a)]),
        l = Math.min(size, 0.9) * T.u(0.85, 1.2) * (w ? 1.15 : 1);
      out.push({
        foot: add(n.p, UP, -l),
        Y: [0, l, 0],
        X: mul(x, l * 0.5),
        tile: f.flower,
        N: unit(add(add([-x[2], 0.2, x[0]], out_, 0.8), UP, 0.2)),
        tone: T.u(0.3, 0.7),
        flex: 1,
        bend: 0,
        rank: T.r() * 0.98,
      });
      return;
    }
    out.push({
      foot: add(n.p, Y, -0.08 * s),
      Y: mul(Y, s),
      X: mul(X, s * 0.5 * (T.r() < 0.5 ? -1 : 1)),
      tile: bloom ? f.flower : w ? f.bough : f.spray,
      N: unit(add(add(mul(face, 0.6), out_, 0.55), UP, 0.2)),
      tone: clamp(0.5 + T.u(-0.2, 0.2) + 0.12 * out_[1]),
      dry: f.dry && T.r() < 0.9 ? f.dry * T.u(0.6, 1) : 0,
      flex: 1,
      rank: T.r() * 0.98,
    });
  };
  for (const n of at) {
    if (out.length >= count) break;
    if (free(n.p)) put(n);
  }
  for (let i = 0; out.length < count; i++) put(at[Math.floor(T.r() * at.length)]);
  return out;
}
export function broadleaf(o, seed) {
  const { N, T, stem } = skeleton(o, seed),
    limbs = limbsOf(N),
    swell = rootSwell(T, o),
    roots = surfaceRoots(T, o, swell),
    hang = hangingRoots(T, o, N, stem),
    legs = stilts(T, o),
    sets = [0, 1, 2].map((w) => cards(o, N, T, stem, w)),
    B = { r: 0, y: 0 };
  for (const c of sets[1])
    for (const [x, y] of [
      [0, 1],
      [0.7, 0.7],
      [-0.7, 0.7],
    ]) {
      const p = add(add(c.foot, c.Y, y), c.X, x);
      B.r = Math.max(B.r, Math.hypot(p[0], p[2]));
      B.y = Math.max(B.y, p[1]);
    }
  const area = o.leaf.size[1] ** 2 * 0.45,
    light = lightField(
      sets[1].flatMap((c) => [0.3, 0.6, 0.9].map((q) => ({ p: add(c.foot, c.Y, q), a: area / 3 }))),
      B.r,
      B.y,
      o.thick,
    );
  const weights = [0, 1, 2].map((w) => {
    const M = new Mesh(light, w, o.H);
    for (const l of limbs) {
      const P = way(N, l),
        first = l.from < 0,
        r = P[P.length > 3 ? 3 : 0].r;
      if (first) {
        // down into the ground, with rings close together where the roots begin
        const Q = [{ p: [P[0].p[0], -0.7, P[0].p[2]], r: P[0].r }];
        for (const y of w === 0
          ? [-0.12, 0.05, 0.16, 0.3, 0.48, 0.7, 1, 1.4, 1.9]
          : w === 1
            ? [0, 0.14, 0.4, 0.9, 1.6]
            : [0, 0.25, 0.8])
          if (y < P[Math.min(P.length - 1, stem)].p[1] * 0.9) {
            let i = 0;
            while (i < stem - 1 && P[i + 1].p[1] < y) i++;
            const t = clamp((y - P[i].p[1]) / Math.max(0.01, P[i + 1].p[1] - P[i].p[1]));
            Q.push({ p: y < 0 ? add(P[0].p, UP, y) : mix(P[i].p, P[i + 1].p, t), r: lerp(P[i].r, P[i + 1].r, t) });
          }
        const last = Q[Q.length - 1].p[1];
        for (const q of P) if (q.p[1] > last + (w ? 0.4 : 0.2)) Q.push(q);
        // sharp buttresses need more sides than a round trunk, or they run together into a cone
        M.tube(Q, { bark: o.bark, swell, sides: o.root?.cone && w < 2 ? (w || M.w.slim ? 28 : 44) : undefined });
      } else
        M.tube(P, { bark: o.bark, flex: clamp(1 - r / 0.12) * 0.6, rank: r > 0.06 ? 1 : clamp(0.35 + r * 9 + T.u(-0.1, 0.1)) });
    }
    if (w < 2) for (const P of roots) M.tube(P, { bark: o.bark });
    for (const P of legs) M.tube(P, { bark: o.bark });
    for (const [i, { P, post }] of hang.entries())
      if (post || (w === 0 && !(M.w.slim && i % 3)))
        M.tube(P, { bark: o.bark, flex: post ? 0 : 0.8, sides: post ? undefined : 3 });
    // from further off a bunch of them is a few thin strips
    if (w === 1)
      hang.forEach(
        ({ P, post }, i) =>
          !post &&
          i % 4 === 0 &&
          M.tube(
            [P[0], P[8]].map((q) => ({ p: q.p, r: Math.max(q.r, 0.031) })),
            { bark: o.bark, sides: 3 },
          ),
      );
    // on phones one leaf in five stays away
    sets[w].forEach((c, i) => (w || !M.w.slim || i % 5) && M.card(c));
    return M.done();
  });
  return { r: B.r, y: B.y, arm: weights[0], near: weights[1], mid: weights[2], N, sets };
}
export { mul, dot, cross };

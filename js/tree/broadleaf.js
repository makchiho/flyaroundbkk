// A broad-leaved tree out of a short description (js/tree/kinds.js): trunk with its roots, limbs, twigs, and leaves for each of the three weights.
import { add, mul, dot, cross, len, unit, mix, lerp, clamp, smooth, Luck, UP, TAU } from './maths.js';
import { colonise, thicken, calm, limbsOf } from './skeleton.js';
import { Mesh, way, lightField, wanted, tile, GREEN } from './mesh.js';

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
  // and hands its width on little by little, or there is a ledge at the fork that hides the foot of the next limb. From the ground on: the first limbs leave
  // below the top of the stem. Gently at first, where it is widest it would have a corner
  for (let i = 1, r = N[1].r, far = 0; N[i].kids.length;) {
    const k = N[i].kids.reduce((a, c) => (N[c].r > N[a].r ? c : a)),
      l = len(add(N[k].p, N[i].p, -1));
    far += l;
    r *= Math.exp(-0.62 * l * smooth(0, 1.1, far));
    if (N[k].r >= r) {
      if (k > n) break;
      r = N[k].r;
      far = 0;
    }
    N[k].r = r;
    i = k;
  }
  // the bend from the stem into its strongest limb is spread over both: thick as it is there, a corner would fold the bark over itself
  const run = [1];
  while (N[run[run.length - 1]].kids.length && run.length < n + 6)
    run.push(N[run[run.length - 1]].kids.reduce((a, c) => (N[c].r > N[a].r ? c : a)));
  for (let t = 0; t < 8; t++) {
    const Q = run.map((i, j) =>
      j < n - 3 || j < 1 || j > run.length - 2 ? N[i].p : mix(N[i].p, mix(N[run[j - 1]].p, N[run[j + 1]].p, 0.5), 0.6),
    );
    run.forEach((i, j) => (N[i].p = Q[j]));
  }
  // long limbs give way under their weight and rise again at their ends
  if (o.sag)
    for (const q of N)
      q.p[1] -= o.sag * R * Math.sin(Math.PI * clamp(Math.hypot(q.p[0], q.p[2]) / R)) * smooth(fork, fork + 2, q.p[1]);
  for (const q of N) if (q.up >= 0) q.d = unit(add(q.p, N[q.up].p, -1));
  return { N, T, C, stem: n };
}
/** the foot of a trunk: r(angle, height above the ground, radius there); r.crowd(angle): where a ring needs its corners */
export function rootSwell(T, o) {
  const f = o.root || {},
    n = f.n ?? 6,
    // lobes of very unequal reach, none quite where the next would expect it
    K = Array.from({ length: n }, (_, i) => ({
      a: ((i + T.u(-0.36, 0.36)) / n) * TAU,
      s: [1.3, 0.75, 1.05, 0.6][i % 4] * T.u(0.85, 1.2),
      h: T.u(0.7, 1.35),
    })),
    high = f.high ?? 0.5,
    wide = f.wide ?? 0.8,
    sharp = f.sharp ?? 14,
    toe = 0.05 + 0.1 * high;
  const lobe = (a, q, k) => {
    const c = Math.cos((a - q.a) / 2);
    return Math.pow(c * c, k);
  };
  const f2 = (a, y, r) => {
    const u = Math.max(y, 0),
      under = 1 + 2.2 * clamp(-y / 0.3) * 0.3; // under the ground they go on spreading: the line where they meet it is never a cut edge
    let k = 1 + (f.cone ?? 0.16) * wide * Math.exp(-u / (high * 0.4));
    for (const q of K) {
      // a back that falls steeply and then runs out flat; wider toward the ground; a flute runs on up the trunk, long after the root has ended
      const low = Math.exp(-u / (high * q.h * 0.55)),
        flat = Math.exp(-u / toe);
      k +=
        q.s *
        (lobe(a, q, sharp) * wide * 0.72 * low * under +
          lobe(a, q, sharp * 1.7) * wide * 0.75 * flat * under +
          lobe(a, q, sharp * 0.7) * (f.flute ?? 0.07) * Math.exp(-u / (high * 6)));
    }
    return r * k;
  };
  f2.K = K;
  f2.crowd = (a) => K.reduce((m, q) => m + 2.4 * lobe(a, q, sharp * 0.8), 1);
  return f2;
}
// roots that run on over the ground before they go under, each out of the toe of its lobe
function surfaceRoots(T, o, swell) {
  const f = o.root || {},
    out = [];
  if (!f.run) return out;
  for (const q of swell.K) {
    const l = f.run * q.s * T.u(0.5, 1),
      r0 = o.trunk * 0.24 * Math.min(1.2, q.s),
      n = 12,
      from = o.trunk * (0.9 + (f.wide ?? 0.8) * q.s * 1.12);
    let a = q.a,
      x = Math.cos(a) * from,
      z = Math.sin(a) * from;
    const P = [];
    for (let i = 0; i <= n; i++) {
      const s = i / n,
        r = r0 * (1 - 0.97 * Math.pow(s, 0.8));
      // only its back shows, now more, now less; and it goes under soon, or it would hang in the air where the ground falls away
      P.push({
        p: [x, -r * lerp(0.35, 1.05, s) - 0.26 * l * s * s + 0.28 * r * Math.sin(s * 11 + q.a * 5), z],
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
// what has fallen lies in the hollows between the roots, over the line where bark meets the ground
function litter(T, o, swell, tile) {
  return Array.from({ length: 22 }, (_, i) => {
    const a = i * 2.39996 + T.u(-0.3, 0.3),
      r = swell(a, 0, o.trunk) + T.u(-0.06, 0.4),
      b = T.r() * TAU,
      s = T.u(0.26, 0.48),
      Y = [Math.cos(b) * s, T.u(-0.02, 0.05), Math.sin(b) * s];
    return {
      foot: add([Math.cos(a) * r, 0.03 + 0.004 * (i % 5), Math.sin(a) * r], Y, -0.5),
      Y,
      X: [-Math.sin(b) * s * 0.45, 0.02, Math.cos(b) * s * 0.45],
      N: UP,
      tile,
      tone: T.u(0.2, 0.7),
      dry: 1,
      flex: 0,
      rank: T.r() * 0.6,
    };
  });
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
/**
 * What lives on old trees: bird's nest ferns in the forks, small ferns in rows along the back of the limbs. o.guests: { nests, ferns } how many of each.
 * -> strips of leaf for each weight, as Mesh.quad() takes them. They have luck of their own, the tree stays the same with and without them
 */
function guests(o, N, stem, limbs, seed) {
  const out = [[], [], []],
    f = o.guests;
  if (!f) return out;
  const T = new Luck(seed * 7 + 3),
    // a blade: from its foot out and up at angle e, then over in an arch. uv(s, t): along and across
    blade = (w, P, a, e, L, W, droop, parts, look, uv) => {
      const side = [-Math.sin(a), 0, Math.cos(a)],
        tilt = (n, k) => unit(add(n, side, 0.45 * k)),
        at = [];
      let p = P;
      for (let i = 0; i <= parts; i++) {
        const s = i / parts,
          el = e - droop * (look.bend || ((q) => q * q))(s),
          d = [Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)],
          half = W * look.wide(s);
        at.push({ l: add(p, side, -half), r: add(p, side, half), n: unit(add(cross(side, d), UP, 0.25)), s });
        if (at[i].n[1] < 0) at[i].n = mul(at[i].n, -1);
        p = add(p, d, L / parts);
      }
      for (let i = 0; i < parts; i++) {
        const A = at[i],
          B = at[i + 1];
        out[w].push({
          p: [A.l, A.r, B.r, B.l],
          uv: [uv(A.s, 0), uv(A.s, 1), uv(B.s, 1), uv(B.s, 0)],
          // hollow along the middle, as far as the light can tell
          Ns: [tilt(A.n, 1), tilt(A.n, -1), tilt(B.n, -1), tilt(B.n, 1)],
          N: A.n,
          tone: look.tone,
          flex: 0.12 + 0.3 * A.s,
          dry: look.dry || 0,
          kind: 10, // a leaf that stays when the crown opens round the eye (js/shade/tree.js)
          rank: 1,
          extra: look.extra,
        });
      }
    },
    // a frond of the big ones: narrow at its foot, widest beyond the middle, pointed
    strap = { wide: (s) => Math.max(0.05, Math.sin(Math.PI * (0.06 + 0.94 * s) ** 1.15)) };
  // on limbs that can carry one, low enough to be looked at and out where nothing hides it; one below the first fork's height at most, none beside another
  const homes = [],
    far = ({ p }) => Math.hypot(p[0] - N[stem].p[0], p[2] - N[stem].p[2]),
    good = N.map((n, i) => ({ n, i, v: n.p[1] + Math.abs(far(n) - 1.6) * 0.8 + T.r() * 1.5 }))
      .filter(({ n, i }) => i > stem && n.r > 0.085 && far(n) > 0.7)
      .sort((a, b) => a.v - b.v);
  for (const { n } of good) {
    if (homes.length >= f.nests) break;
    if (homes.every((h) => len(add(h.p, n.p, -1)) > 2)) homes.push(n);
  }
  for (const [j, n] of homes.entries()) {
    const big = T.u(0.95, 1.3) * (j ? 0.9 : 1),
      // it sits on the side that looks away from the trunk's axis, and its roots hold on to the bark
      out_ = unit([n.p[0] - N[stem].p[0], 0.9, n.p[2] - N[stem].p[2]]),
      foot = add(n.p, out_, n.r * 0.9),
      leaf = (s, t) => GREEN(t, lerp(-0.17, 0.25, s)), // between two slits of the banana leaf
      many = 24;
    for (let i = 0; i < many; i++) {
      const q = i / (many - 1), // the outer ones first: they lean out, the young ones in the middle stand
        a = i * 2.39996 + T.u(-0.2, 0.2),
        e = lerp(0.6, 1.35, q) + T.u(-0.1, 0.1),
        L = big * lerp(1.1, 0.65, q) * T.u(0.85, 1.12),
        droop = lerp(1.1, 0.5, q) * T.u(0.8, 1.2),
        W = 0.052 * big,
        look = { ...strap, tone: lerp(0.4, 1, q) },
        from = add(foot, [Math.cos(a), 0, Math.sin(a)], 0.03 + 0.06 * (1 - q));
      blade(0, from, a, e, L, W, droop, 5, look, leaf);
      // the rib, dark brown, a little above the blade
      blade(
        0,
        add(from, UP, 0.006),
        a,
        e,
        L * 0.92,
        0.0045 * big,
        droop * 0.9,
        5,
        { wide: (s) => 1 - 0.7 * s, tone: 0, dry: 1, extra: true },
        leaf,
      );
      if (i % 2) blade(1, from, a, e, L, W * 1.35, droop, 2, look, leaf);
      if (i % 6 === 0) blade(2, from, a, e, L, W * 2.4, droop, 1, look, leaf);
    }
    // one or two of last year's: brown and thin, they hang down along the bark and roll up at the end. Not in the lighter models
    for (let i = 0; i < 1 + (j % 2); i++) {
      const a = T.r() * TAU,
        look = { wide: (s) => 1 - 0.75 * s, bend: (s) => Math.min(1, s * 3) * 0.55 + 0.45 * s ** 4, tone: 0.1, dry: 1 };
      blade(
        0,
        add(foot, [Math.cos(a), 0, Math.sin(a)], 0.05),
        a,
        0.1,
        0.55 * big * T.u(0.8, 1.2),
        0.022 * big,
        3.4,
        9,
        look,
        leaf,
      );
    }
  }
  // the small ones: a feather of the sheet each (it is two tiles wide), on the upper side of what lies more level than steep
  const [u0, v0] = tile(26),
    [, , u1, v1] = tile(27),
    feather = (s, t) => [lerp(u0, u1, 0.12 + 0.88 * s), lerp(v0, v1, 0.14 + 0.72 * t)],
    seats = [];
  for (const l of limbs) {
    for (let k = 1; k < l.at.length; k++) {
      const A = N[l.at[k - 1]],
        B = N[l.at[k]],
        d = add(B.p, A.p, -1),
        L = len(d);
      if (l.at[k] <= stem || B.r < 0.09 || Math.abs(d[1]) / L > 0.96) continue;
      for (let i = 0; i < L / 0.05; i++) seats.push({ A, B, d: mul(d, 1 / L), t: T.r() });
    }
  }
  // in colonies, not evenly
  const lot = seats.filter(({ A }) => Math.sin(A.p[0] * 1.7 + A.p[2] * 1.3 + seed) > -0.35 && A.p[1] < N[stem].p[1] + 5),
    skip = Math.max(1, lot.length / f.ferns);
  for (let i = 0, c = 0; i < lot.length; i += skip, c++) {
    const { A, B, d, t } = lot[Math.floor(i)],
      r = lerp(A.r, B.r, t),
      across = unit(cross(d, UP)),
      up = unit(cross(across, d)),
      q = T.u(-1.25, 1.25),
      n = unit(add(mul(up, Math.cos(q)), across, Math.sin(q))),
      p = add(mix(A.p, B.p, t), n, r * 0.92),
      a = Math.atan2(n[2], n[0]) + T.u(-1.3, 1.3),
      L = T.u(0.3, 0.55),
      look = { wide: () => 1, tone: T.u(0.3, 0.9), dry: T.r() < 0.08 ? 1 : 0 };
    blade(0, p, a, T.u(0.5, 1.2), L, L * 0.24, T.u(0.9, 1.7), 3, look, feather);
    blade(0, p, a + T.u(1.4, 2.6), T.u(0.4, 1.1), L * 0.8, L * 0.2, 1.2, 2, { ...look, extra: true }, feather);
    if (c % 3 === 0) blade(1, p, a, 0.8, L * 1.35, L * 0.3, 0.8, 1, look, feather);
  }
  return out;
}
export function broadleaf(o, seed) {
  const { N, T, stem } = skeleton(o, seed),
    limbs = limbsOf(N),
    swell = rootSwell(T, o),
    roots = surfaceRoots(T, o, swell),
    hang = hangingRoots(T, o, N, stem),
    legs = stilts(T, o),
    others = guests(o, N, stem, limbs, seed),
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
    if (!wanted.weights.includes(w)) return null;
    const M = new Mesh(light, w, o.H);
    for (const l of limbs) {
      const P = way(N, l),
        first = l.from < 0,
        r = P[P.length > 3 ? 3 : 0].r;
      if (first) {
        // down into the ground, with rings close together where the roots begin
        const Q = [{ p: [P[0].p[0], -0.7, P[0].p[2]], r: P[0].r }];
        for (const y of w === 0
          ? [-0.28, 0, 0.05, 0.12, 0.22, 0.36, 0.54, 0.78, 1.1, 1.5, 2]
          : w === 1
            ? [-0.28, 0, 0.1, 0.28, 0.6, 1.1, 1.8]
            : [-0.2, 0.05, 0.3, 0.9])
          if (y < P[Math.min(P.length - 1, stem)].p[1] * 0.9) {
            let i = 0;
            while (i < stem - 1 && P[i + 1].p[1] < y) i++;
            const t = clamp((y - P[i].p[1]) / Math.max(0.01, P[i + 1].p[1] - P[i].p[1]));
            Q.push({ p: y < 0 ? add(P[0].p, UP, y) : mix(P[i].p, P[i + 1].p, t), r: lerp(P[i].r, P[i + 1].r, t) });
          }
        const last = Q[Q.length - 1].p[1];
        for (const q of P) if (q.p[1] > last + (w ? 0.4 : 0.2)) Q.push(q);
        // roots need more sides than a round trunk, or they run together into a cone; where there are too few sides they spread less
        const spread = [1, 0.8, 0.5][w],
          foot = (a, y, r0) => r0 + (swell(a, y, r0) - r0) * spread;
        foot.crowd = swell.crowd;
        M.tube(Q, { bark: o.bark, swell: foot, sides: o.root?.high > 0.15 ? [M.w.slim ? 28 : 48, 28, 14][w] : undefined });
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
    if (o.root?.high > 0.15 && w < 2) litter(T, o, swell, sets[w][0].tile).forEach((c, i) => (w ? i % 3 : 1) && M.card(c));
    // on phones one leaf in five stays away
    sets[w].forEach((c, i) => (w || !M.w.slim || i % 5) && M.card(c));
    // phones do without the ribs, and without the second frond of the small ones
    for (const q of others[w]) if (!(M.w.slim && q.extra)) M.quad(q);
    return M.done();
  });
  return { r: B.r, y: B.y, arm: weights[0], near: weights[1], mid: weights[2], N, sets };
}
export { mul, dot, cross };

// Worker: grows one model of every kind of tree. Limbs reach for pads of foliage, twigs carry sprays of leaves (js/tree/leaves.webp), and every spray
// remembers how much light reaches it from each side. Each kind comes in two weights: near (about 4,000 triangles) and mid (about 1,200).
import { SPECIES } from './species.js';
import { blob, again } from './data.js';
import { KINDS } from './tree/kinds.js';
import { COLS, ROWS, lighten, wanted } from './tree/mesh.js';
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len = (a) => Math.hypot(a[0], a[1], a[2]),
  unit = (a) => mul(a, 1 / Math.max(len(a), 1e-6)),
  mix = (a, b, t) => add(mul(a, 1 - t), b, t),
  lerp = (a, b, t) => a + (b - a) * t;
const UP = [0, 1, 0];

class Tree {
  constructor(seed, H) {
    this.s = seed * 7919 + 13;
    this.H = H;
    this.cards = []; // { c, X, Y, tile, N, tone, flex, dry }   X and Y are half axes
    this.quads = []; // { p: 4 points, uv: 4 pairs, N, tone, flex, dry, near }   parts of fronds
    this.tubes = []; // { P, R, sides, near, flex }
  }
  r() {
    this.s = (this.s * 1664525 + 1013904223) >>> 0;
    return this.s / 4294967296;
  }
  u(a, b) {
    return a + (b - a) * this.r();
  }
  dir(lo = -1, hi = 1) {
    const y = this.u(lo, hi),
      a = this.r() * 6.2832,
      q = Math.sqrt(Math.max(0, 1 - y * y));
    return [Math.cos(a) * q, y, Math.sin(a) * q];
  }
  tube(P, R, o = {}) {
    this.tubes.push({ P, R, sides: 5, near: false, flex: 0, ...o });
  }
  // a spray facing along n; upright sprays keep their drawing the right way up
  spray(c, n, size, tile, N, o = {}) {
    n = unit(n);
    let X = cross(UP, n);
    X = len(X) < 0.05 ? [1, 0, 0] : unit(X);
    let Y = cross(n, X);
    if (!o.upright) {
      const a = this.r() * 6.2832,
        q = Math.cos(a),
        s = Math.sin(a),
        x = add(mul(X, q), Y, s);
      Y = add(mul(Y, q), X, -s);
      X = x;
    }
    const f = this.r() < 0.5 ? -1 : 1;
    if (o.hang) c = add(c, Y, -size * 0.9);
    this.cards.push({ c, X: mul(X, size * f), Y: mul(Y, size), tile, N: unit(N), tone: 0.5, flex: 1, dry: 0, ...o });
  }
}

// ---- limbs that branch toward a list of targets, thick where many depend on them ----
function limbs(T, root, dirRoot, targets, o) {
  const N = [{ p: root, d: dirRoot, up: -1, l: 0, kids: [] }];
  for (const t of targets) {
    let best = 0,
      bs = 1e9;
    N.forEach((n, i) => {
      const v = add(t, n.p, -1),
        l = len(v),
        al = l > 1e-3 ? dot(v, n.d) / l : 0;
      const s = l * (1 + 0.55 * (1 - al)) + 0.3 * n.l;
      if (n.kids.length < 3 && s < bs) {
        bs = s;
        best = i;
      }
    });
    const a = N[best],
      L = len(add(t, a.p, -1)),
      k = Math.max(2, Math.min(7, Math.round(L / o.step))),
      m0 = mul(a.d, L * 0.9),
      m1 = mul(unit([t[0] - root[0], (t[1] - root[1]) * 0.3 + o.rise * L, t[2] - root[2]]), L * 0.8);
    let up = best,
      prev = a.p;
    for (let i = 1; i <= k; i++) {
      const q = i / k,
        q2 = q * q,
        q3 = q2 * q;
      let p = add(add(add(mul(a.p, 2 * q3 - 3 * q2 + 1), m0, q3 - 2 * q2 + q), t, 3 * q2 - 2 * q3), m1, q3 - q2);
      if (i < k) p = add(p, T.dir(), L * o.knot * (1 - q * 0.5));
      const d = unit(add(p, prev, -1));
      N.push({ p, d, up, l: N[up].l + L / k, kids: [] });
      N[up].kids.push(N.length - 1);
      up = N.length - 1;
      prev = p;
    }
  }
  for (let i = N.length - 1; i >= 0; i--)
    N[i].r = N[i].kids.length
      ? Math.pow(
          N[i].kids.reduce((s, k) => s + N[k].r ** 2.15, 0),
          1 / 2.15,
        ) + 0.0012
      : o.tip;
  const k = o.trunk / N[0].r;
  for (const n of N) n.r = Math.max(o.tip, lerp(n.r, n.r * k, Math.min(1, n.r / N[0].r + 0.35)));
  // walk each limb along its thickest child; the others start limbs of their own
  const go = (i, from) => {
    const P = [],
      R = [];
    if (from >= 0) {
      P.push(N[from].p);
      R.push(Math.min(N[from].r * 0.8, N[i].r * 1.5));
    } else {
      // rooted inside the trunk, so that no gap shows where the two meet
      P.push(add(root, dirRoot, -2 * N[0].r));
      R.push(N[0].r * 0.7);
    }
    const start = N[i].l;
    let fork = 0; // where the last side limb leaves
    for (let j = i; j >= 0;) {
      P.push(N[j].p);
      R.push(N[j].r);
      const K = N[j].kids.slice().sort((a, b) => N[b].r - N[a].r);
      if (K.length > 1) fork = R.length - 1;
      for (const q of K.slice(1)) go(q, j);
      j = K.length ? K[0] : -1;
    }
    // from there on it thins to a twig, or it would end like a sawn beam
    for (let j = fork + 1; j < R.length; j++)
      R[j] = Math.max(o.tip * 0.5, R[j] * (1 - (0.85 * (j - fork)) / (R.length - 1 - fork)));
    if (P.length > 1)
      T.tube(P, R, { sides: R[0] > 0.16 ? 8 : R[0] > 0.07 ? 5 : 4, near: R[0] < 0.05, flex: Math.min(1, start / (T.H * 0.7)) });
  };
  go(0, -1);
  return N;
}

function trunk(T, h, r, lean, o = {}) {
  const a = T.r() * 6.2832,
    P = [],
    R = [],
    Q = [0, 0.05, 0.13, 0.26, 0.42, 0.6, 0.8, 1], // close together at the foot, where the roots spread
    n = 7;
  for (let i = 0; i <= n; i++) {
    const q = Q[i],
      b = Math.sin(q * 2.6 + a) * lean * 0.4;
    P.push([
      Math.cos(a) * lean * q * h + b * Math.sin(a) * h * 0.5,
      q * h - (i ? 0 : 0.3),
      Math.sin(a) * lean * q * h + b * Math.cos(a) * h * 0.5,
    ]);
    R.push(r * (1 + (o.flare ?? 0.7) * Math.exp(-q * 7) - 0.12 * q));
  }
  // it closes in a shoulder from which the limbs leave: an open end would stand round them like a collar
  const top = P[n],
    d = unit(add(top, P[n - 1], -1));
  for (const [up, k] of [
    [0.8, 0.8],
    [1.5, 0.42],
  ]) {
    P.push(add(top, d, r * up));
    R.push(r * k);
  }
  T.tube(P, R, { sides: 12, bark: 1 });
  return top;
}

// Broad-leaved trees: a dome of foliage pads carried by limbs.
function broadleaf(T, o) {
  const H = T.H,
    CR = o.wide * H,
    fork = trunk(T, o.fork * H, o.trunk, o.lean ?? 0.08, o),
    yc = o.mid * H,
    ry = H - yc,
    pads = [];
  const n = o.pads;
  for (let i = 0; i < n; i++) {
    const inner = i % 6 === 5,
      ct = 1 - ((i + 0.5) / n) * (1 - Math.cos((o.cap * Math.PI) / 180)),
      a = i * 2.39996 + T.u(-0.35, 0.35),
      st = Math.sqrt(Math.max(0, 1 - ct * ct)),
      rp = o.pad * CR * T.u(0.72, 1.3),
      k = (inner ? T.u(0.3, 0.6) : T.u(0.86, 1.06)) * (1 - 0.72 * o.pad),
      y = Math.sign(ct) * Math.pow(Math.abs(ct), o.flatTop);
    pads.push({
      c: [Math.cos(a) * st * CR * k, yc + y * ry * k * (1 + T.u(-0.12, 0.08)) - rp * o.squash * 0.5, Math.sin(a) * st * CR * k],
      r: rp,
    });
  }
  const centre = [0, yc * 0.92, 0],
    low = pads.map((p) => add(p.c, [0, -p.r * o.squash * 0.35, 0])).sort((a, b) => len(add(a, fork, -1)) - len(add(b, fork, -1)));
  const N = limbs(T, fork, unit([T.u(-0.2, 0.2), 1, T.u(-0.2, 0.2)]), low, {
    step: H * 0.085,
    knot: o.knot ?? 0.07,
    rise: o.rise ?? 0.25,
    tip: 0.022,
    trunk: o.trunk * 0.9,
  });
  const A = pads.reduce((s, p) => s + p.r * p.r, 0);
  for (const p of pads) {
    const m = Math.max(4, Math.round((o.cards * p.r * p.r) / A)),
      out = unit(add(p.c, centre, -1));
    for (let i = 0; i < 4; i++) {
      const d = T.dir(-0.1, 1),
        e = [p.c[0] + d[0] * p.r * 0.8, p.c[1] + d[1] * p.r * 0.8 * o.squash, p.c[2] + d[2] * p.r * 0.8],
        s = add(p.c, [0, -p.r * o.squash * 0.35, 0]);
      T.tube([s, add(mix(s, e, 0.5), T.dir(), p.r * 0.12), e], [0.03, 0.02, 0.008], { sides: 3, near: true, flex: 0.8 });
    }
    for (let i = 0; i < m; i++) {
      const under = T.r() < o.under,
        d = under ? T.dir(-0.75, 0.1) : T.dir(-0.15, 1),
        q = T.u(0.62, 1.08),
        c = [p.c[0] + d[0] * p.r * q, p.c[1] + d[1] * p.r * q * o.squash, p.c[2] + d[2] * p.r * q],
        bloom = o.flower !== undefined && !under && T.r() < o.flowers,
        hang = bloom && o.hangFlower,
        n = hang ? unit([d[0] + T.u(-0.5, 0.5), T.u(-0.1, 0.1), d[2] + T.u(-0.5, 0.5)]) : add(mul(d, 0.85), T.dir(), 0.75);
      T.spray(
        hang ? add(c, [0, -p.r * 0.35, 0]) : c,
        n,
        (bloom ? (o.flowerSize ?? o.leaf) : o.leaf) * T.u(0.78, 1.25),
        bloom ? o.flower : o.tile,
        add(add(mul(d, 0.62), out, 0.45), UP, 0.22),
        {
          upright: hang || o.upright,
          hang,
          tone: Math.max(0, Math.min(1, 0.44 + 0.2 * d[1] + T.u(-0.12, 0.12))),
        },
      );
    }
  }
  return { N, pads, fork };
}

// ---- palms, bananas ----
// one frond: a strip bent by its own weight, each half falling away from the stalk
function frond(T, base, az, el, L, W, tile, o = {}) {
  const n = o.segs ?? 6,
    P = [base],
    D = [];
  let e = el;
  for (let i = 0; i < n; i++) {
    const d = [Math.cos(az) * Math.cos(e), Math.sin(e), Math.sin(az) * Math.cos(e)];
    D.push(d);
    P.push(add(P[i], d, L / n));
    e -= (o.droop ?? 1.5) * ((i + 1) / n) * (2 / n) * (1 + 0.4 * T.u(-1, 1) * (i / n));
    e = Math.max(e, -1.45);
  }
  D.push(D[n - 1]);
  const side = [-Math.sin(az), 0, Math.cos(az)],
    [u0, v0, u1, v1] = tile,
    tone = T.u(0.3, 0.75);
  for (const s of [-1, 1]) {
    const E = P.map((p, i) => {
      const up = cross(side, D[i]),
        nn = up[1] < 0 ? mul(up, -1) : up,
        f = (o.fold ?? 0.45) + 0.25 * (i / n);
      return { q: add(add(p, side, s * W * Math.cos(f)), nn, -W * Math.sin(f)), N: unit(add(nn, side, s * 0.45)) };
    });
    for (let i = 0; i < n; i++) {
      const a = i / n,
        b = (i + 1) / n,
        vm = (v0 + v1) / 2,
        ve = s > 0 ? v1 : v0,
        uv = o.stand
          ? [
              [(u0 + u1) / 2, lerp(v1, v0, a)],
              [(u0 + u1) / 2, lerp(v1, v0, b)],
              [s > 0 ? u1 : u0, lerp(v1, v0, b)],
              [s > 0 ? u1 : u0, lerp(v1, v0, a)],
            ]
          : [
              [lerp(u0, u1, a), vm],
              [lerp(u0, u1, b), vm],
              [lerp(u0, u1, b), ve],
              [lerp(u0, u1, a), ve],
            ];
      T.quads.push({
        p: [P[i], P[i + 1], E[i + 1].q, E[i].q],
        uv,
        N: unit(add(E[i].N, UP, 0.25)),
        tone,
        flex: 0.25 + 0.75 * b,
        dry: o.dry ?? 0,
        near: o.near,
        cover: 0.62,
      });
    }
  }
}
const OLD = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 23, 24, 25, 26, 27]; // places of the old sheet of leaves on the new one
const tile = (i, w = 1) => (
  (i = OLD[i]),
  [
    ((i % COLS) + 0.004) / COLS,
    (Math.floor(i / COLS) + 0.004) / ROWS,
    ((i % COLS) + w - 0.004) / COLS,
    (Math.floor(i / COLS) + 0.996) / ROWS,
  ]
);
function palm(T, o) {
  const H = T.H,
    h = H - o.top,
    a = T.r() * 6.2832,
    P = [],
    R = [],
    n = 12;
  for (let i = 0; i <= n; i++) {
    const q = i / n,
      b = o.lean * h * Math.pow(q, 1.6) * (1 - 0.35 * q);
    P.push([Math.cos(a) * b, q * h - (i ? 0 : 0.2), Math.sin(a) * b]);
    R.push(o.trunk * (1 + o.flare * Math.exp(-q * 9) + (o.belly || 0) * Math.sin(Math.min(1, q * 1.15) * Math.PI) - 0.28 * q));
  }
  T.tube(P, R, { sides: 9, bark: 2 });
  const c = P[n];
  if (o.shaft)
    T.tube([c, add(c, UP, o.shaft * 0.5), add(c, UP, o.shaft)], [o.trunk * 0.78, o.trunk * 0.8, o.trunk * 0.35], {
      sides: 8,
      bark: 3,
    });
  const b = add(c, UP, o.shaft ? o.shaft * 0.92 : 0);
  for (let i = 0; i < o.fronds; i++) {
    const q = (i + 0.5) / o.fronds;
    frond(
      T,
      add(b, UP, 0.15 * (1 - q)),
      i * 2.39996 + T.u(-0.15, 0.15),
      lerp(1.35, o.low, Math.pow(q, 0.85)) + T.u(-0.1, 0.1),
      o.L * T.u(0.85, 1.1),
      o.W,
      tile(o.tile, 2),
      {
        droop: o.droop * T.u(0.8, 1.2),
      },
    );
  }
  for (let i = 0; i < (o.dead || 0); i++)
    frond(T, b, T.r() * 6.2832, -0.9, o.L * 0.8, o.W * 0.6, tile(o.tile, 2), { droop: 0.8, dry: 1, near: true });
  for (let i = 0; i < (o.nuts || 0); i++) {
    const d = i * 1.15 + T.u(-0.2, 0.2),
      p = add(b, [Math.cos(d) * 0.3, -0.18 - 0.16 * (i % 2), Math.sin(d) * 0.3]);
    T.tube([add(p, UP, 0.14), add(p, UP, 0.03), add(p, UP, -0.13)], [0.05, 0.13, 0.03], { sides: 5, near: true, bark: 4 });
  }
}

const GROW = {
  rain: (T) =>
    broadleaf(T, {
      wide: 0.72,
      fork: 0.24,
      trunk: 0.5,
      mid: 0.6,
      cap: 96,
      flatTop: 0.62,
      pads: 34,
      pad: 0.27,
      squash: 0.52,
      cards: 2325,
      under: 0.16,
      leaf: 0.93,
      tile: 0,
      rise: 0.12,
      knot: 0.08,
    }),
  rain2: (T) =>
    broadleaf(T, {
      wide: 0.84,
      fork: 0.2,
      trunk: 0.55,
      mid: 0.62,
      cap: 98,
      flatTop: 0.55,
      pads: 38,
      pad: 0.24,
      squash: 0.48,
      cards: 2325,
      under: 0.16,
      leaf: 0.89,
      tile: 0,
      rise: 0.08,
      knot: 0.1,
      lean: 0.14,
    }),
  fig(T) {
    const { N } = broadleaf(T, {
      wide: 0.62,
      fork: 0.2,
      trunk: 0.62,
      mid: 0.5,
      cap: 118,
      flatTop: 0.8,
      pads: 40,
      pad: 0.29,
      squash: 0.72,
      cards: 2635,
      under: 0.2,
      leaf: 0.7,
      tile: 1,
      flare: 1.1,
    });
    // aerial roots: some reach the ground and have become trunks
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + T.u(-0.2, 0.2),
        q = T.u(0.35, 0.8);
      T.tube(
        [
          [Math.cos(a) * q * 1.5, -0.2, Math.sin(a) * q * 1.5],
          [Math.cos(a) * q, T.H * 0.1, Math.sin(a) * q],
          [Math.cos(a + 0.5) * 0.3, T.H * 0.23, Math.sin(a + 0.5) * 0.3],
        ],
        [0.2, 0.15, 0.16],
        { sides: 5 },
      );
    }
    const Q = N.filter((n) => n.p[1] > T.H * 0.28 && n.p[1] < T.H * 0.62 && n.r > 0.035 && Math.hypot(n.p[0], n.p[2]) > 1.4);
    for (let i = 0; i < 26 && Q.length; i++) {
      const n = Q[Math.floor(T.r() * Q.length)],
        down = T.r() < 0.35,
        y = down ? -0.1 : n.p[1] * T.u(0.25, 0.7),
        r = down ? T.u(0.03, 0.07) : 0.012;
      T.tube(
        [
          n.p,
          [n.p[0] + T.u(-0.15, 0.15), (n.p[1] + y) / 2, n.p[2] + T.u(-0.15, 0.15)],
          [n.p[0] + T.u(-0.2, 0.2), y, n.p[2] + T.u(-0.2, 0.2)],
        ],
        [r, r * 0.9, r * (down ? 1.4 : 0.6)],
        { sides: down ? 5 : 3, near: !down, flex: down ? 0 : 0.5 },
      );
    }
  },
  tamarind: (T) =>
    broadleaf(T, {
      wide: 0.5,
      fork: 0.24,
      trunk: 0.38,
      mid: 0.52,
      cap: 122,
      flatTop: 0.9,
      pads: 34,
      pad: 0.31,
      squash: 0.74,
      cards: 2325,
      under: 0.2,
      leaf: 0.7,
      tile: 0,
    }),
  mango: (T) =>
    broadleaf(T, {
      wide: 0.5,
      fork: 0.22,
      trunk: 0.26,
      mid: 0.52,
      cap: 130,
      flatTop: 0.95,
      pads: 30,
      pad: 0.34,
      squash: 0.82,
      cards: 1782,
      under: 0.16,
      leaf: 0.59,
      tile: 2,
      upright: true,
    }),
  angsana: (T) =>
    broadleaf(T, {
      wide: 0.52,
      fork: 0.28,
      trunk: 0.32,
      mid: 0.56,
      cap: 118,
      flatTop: 0.85,
      pads: 36,
      pad: 0.29,
      squash: 0.66,
      cards: 2480,
      under: 0.22,
      leaf: 0.73,
      tile: 3,
      rise: 0.4,
    }),
  shrub(T) {
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        q = Math.sqrt((i + 0.3) / n) * 1.25,
        c = [Math.cos(a) * q, T.u(0.9, 1.6) * (1.15 - 0.35 * q), Math.sin(a) * q],
        r = T.u(0.6, 0.9);
      T.tube([[c[0] * 0.2, -0.05, c[2] * 0.2], add(mul(c, 0.55), [0, 0.1, 0]), c], [0.035, 0.026, 0.012], { sides: 3 });
      for (let j = 0; j < 62; j++) {
        const d = T.dir(-0.5, 1),
          p = add(c, [d[0] * r, d[1] * r * 1.05, d[2] * r], T.u(0.6, 1.05)),
          f = T.r() < 0.42;
        p[1] = Math.max(0.16, p[1]);
        T.spray(
          p,
          add(mul(d, 0.9), T.dir(), 0.7),
          T.u(0.3, 0.48),
          f ? 10 : 7,
          add(add(mul(d, 0.8), unit([c[0], 0.4, c[2]]), 0.35), UP, 0.2),
          { tone: Math.min(1, 0.42 + 0.25 * d[1] + T.u(-0.2, 0.2)), flex: 0.5 },
        );
      }
    }
  },
  mast(T) {
    const H = T.H;
    T.tube(
      [
        [0, -0.2, 0],
        [0.04, H * 0.3, 0],
        [-0.03, H * 0.65, 0.03],
        [0, H * 0.97, 0],
      ],
      [0.19, 0.14, 0.09, 0.02],
      { sides: 7 },
    );
    for (let i = 0; i < 900; i++) {
      const q = Math.pow(T.r(), 0.9),
        y = H * (0.13 + 0.85 * q),
        w = H * 0.128 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.13 + q * 0.87)), 0.55) * (1 - 0.32 * q),
        a = T.r() * 6.2832,
        k = T.u(0.55, 1.05) * (0.86 + 0.24 * Math.sin(a * 3 + y * 1.9)),
        d = [Math.cos(a), 0, Math.sin(a)];
      if (i % 9 === 0)
        T.tube([[0, y, 0], add([0, y - 0.05, 0], d, w * 0.55), add([0, y - 0.35, 0], d, w)], [0.03, 0.02, 0.01], {
          sides: 3,
          near: true,
          flex: 0.5,
        });
      T.spray(
        [d[0] * w * k, y, d[2] * w * k],
        add(add(d, UP, T.u(0.05, 0.5)), T.dir(), 0.35),
        T.u(0.62, 0.95),
        4,
        add(d, UP, 0.4 + 0.5 * q),
        { upright: true, hang: true, tone: T.u(0.25, 0.75), flex: 0.7 },
      );
    }
  },
  flame: (T) =>
    broadleaf(T, {
      wide: 0.78,
      fork: 0.24,
      trunk: 0.27,
      mid: 0.6,
      cap: 92,
      flatTop: 0.6,
      pads: 30,
      pad: 0.27,
      squash: 0.44,
      cards: 2015,
      under: 0.18,
      leaf: 0.63,
      tile: 0,
      flower: 8,
      flowers: 0.72,
      rise: 0.12,
      lean: 0.12,
    }),
  shower: (T) =>
    broadleaf(T, {
      wide: 0.46,
      fork: 0.26,
      trunk: 0.17,
      mid: 0.52,
      cap: 122,
      flatTop: 0.9,
      pads: 24,
      pad: 0.34,
      squash: 0.76,
      cards: 1627,
      under: 0.15,
      leaf: 0.49,
      tile: 3,
      flower: 9,
      flowers: 0.56,
      flowerSize: 0.58,
      hangFlower: true,
      rise: 0.5,
    }),
  trumpet: (T) =>
    broadleaf(T, {
      wide: 0.44,
      fork: 0.3,
      trunk: 0.2,
      mid: 0.55,
      cap: 116,
      flatTop: 0.9,
      pads: 27,
      pad: 0.3,
      squash: 0.62,
      cards: 1782,
      under: 0.1,
      leaf: 0.53,
      tile: 3,
      flower: 10,
      flowers: 0.88,
      flowerSize: 0.59,
      rise: 0.6,
    }),
  frangipani(T) {
    const tips = [];
    const go = (p, d, l, r, k) => {
      const e = add(p, d, l),
        m = add(mix(p, e, 0.5), [0, -0.05 * l, 0]);
      T.tube([p, m, e], [r, r * 0.92, r * 0.86], { sides: k < 2 ? 7 : 5, flex: k * 0.15 });
      if (k >= 4) return tips.push([e, d]);
      const n = k ? (T.r() < 0.45 ? 3 : 2) : 3,
        a = T.r() * 6.2832;
      for (let i = 0; i < n; i++) {
        const b = a + (i / n) * 6.2832 + T.u(-0.3, 0.3);
        go(e, unit(add(add(mul(d, 0.55), [Math.cos(b), 0, Math.sin(b)], 0.75), UP, 0.42)), l * T.u(0.72, 0.92), r * 0.74, k + 1);
      }
    };
    go([0, -0.1, 0], unit([0.1, 1, 0.05]), 1.25, 0.15, 0);
    for (const [e, d] of tips)
      for (let j = 0; j < 4; j++) {
        const a = j * 1.571 + T.u(-0.3, 0.3),
          n = j < 3 ? [Math.cos(a), 0.55, Math.sin(a)] : [0.1, 1, 0.1];
        T.spray(add(e, UP, 0.16), n, T.u(0.5, 0.62), 5, add(add(UP, d, 0.5), [e[0], 0, e[2]], 0.25), {
          upright: true,
          tone: T.u(0.35, 0.7),
          flex: 0.5,
        });
      }
  },
  bamboo(T) {
    const H = T.H;
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4,
        q = Math.sqrt((i + 0.5) / 24),
        b = [Math.cos(a) * q * 0.75, -0.1, Math.sin(a) * q * 0.75],
        l = H * T.u(0.75, 1.08),
        out = 0.16 + 0.34 * q * T.u(0.7, 1.3),
        az = a + T.u(-0.5, 0.5),
        P = [],
        R = [];
      for (let j = 0; j <= 8; j++) {
        const s = j / 8;
        P.push([
          b[0] + Math.cos(az) * out * l * s ** 2.2,
          b[1] + l * (s - 0.34 * out * 2 * s ** 3.2),
          b[2] + Math.sin(az) * out * l * s ** 2.2,
        ]);
        R.push(0.05 * (1 - 0.86 * s) + 0.004);
      }
      T.tube(P, R, { sides: 4, flex: 0.6, bark: 5 });
      for (let j = 0; j < 40; j++) {
        const s = T.u(0.26, 1),
          k = Math.min(7, Math.floor(s * 8)),
          p = mix(P[k], P[k + 1], s * 8 - k),
          d = T.dir(-0.4, 0.5);
        T.spray(
          add(p, d, T.u(0.15, 0.75) * (1.1 - 0.5 * s)),
          add([d[0], 0.25, d[2]], T.dir(), 0.4),
          T.u(0.55, 0.85),
          6,
          add(add(d, UP, 0.6), [Math.cos(az), 0, Math.sin(az)], 0.35),
          { upright: true, tone: T.u(0.2, 0.8) },
        );
      }
    }
  },
  coconut: (T) =>
    palm(T, {
      top: 1.2,
      trunk: 0.17,
      flare: 0.75,
      lean: 0.2,
      fronds: 26,
      low: -0.75,
      L: 4.7,
      W: 0.95,
      tile: 12,
      droop: 1.35,
      nuts: 7,
      dead: 3,
    }),
  // tall and slim in its row, a light crown on a bare stem; the slanting cut the milk runs down, and the cup under it
  rubber(T) {
    broadleaf(T, {
      wide: 0.27,
      fork: 0.42,
      trunk: 0.115,
      mid: 0.68,
      cap: 126,
      flatTop: 0.95,
      pads: 22,
      pad: 0.36,
      squash: 0.8,
      cards: 1250,
      under: 0.24,
      leaf: 0.62,
      tile: 3,
      rise: 0.75,
      knot: 0.04,
      lean: 0.03,
      flare: 0.45,
    });
    const P = [],
      R = [];
    for (let i = 0; i <= 5; i++) {
      const a = 0.4 + i * 0.52;
      P.push([Math.cos(a) * 0.128, 1.5 - i * 0.055, Math.sin(a) * 0.128]);
      R.push(0.017);
    }
    T.tube(P, R, { sides: 4, near: true, bark: 6 });
    const a = 3.05,
      c = [Math.cos(a) * 0.19, 1.08, Math.sin(a) * 0.19];
    T.tube([c, add(c, UP, 0.03), add(c, UP, 0.1)], [0.02, 0.055, 0.068], { sides: 7, near: true, bark: 7 });
  },
  // a ball of stiff fans on a black pole, last year's leaves hanging below
  sugar(T) {
    const h = T.H - 1.5,
      P = [],
      R = [];
    for (let i = 0; i <= 10; i++) {
      const q = i / 10;
      P.push([0.25 * Math.sin(q * 2.2), q * h - (i ? 0 : 0.2), 0.12 * Math.sin(q * 3.4)]);
      R.push(0.2 * (1 + 0.9 * Math.exp(-q * 14) + 0.18 * Math.exp(-(((q - 0.6) * 5) ** 2)) - 0.18 * q));
    }
    T.tube(P, R, { sides: 9, bark: 2 });
    const top = P[10],
      n = 34;
    for (let i = 0; i < n + 9; i++) {
      const dead = i >= n,
        q = (i + 0.5) / n,
        az = i * 2.39996 + T.u(-0.2, 0.2),
        el = dead ? T.u(-1.35, -1.05) : lerp(1.45, -0.62, Math.pow(q, 0.8)),
        d = [Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)],
        side = [-Math.sin(az), 0, Math.cos(az)],
        up = cross(side, d)[1] < 0 ? mul(cross(side, d), -1) : cross(side, d),
        stalk = dead ? 0.7 : T.u(0.95, 1.25),
        c = add(add(top, d, stalk), UP, dead ? 0 : 0.12),
        L = T.u(0.88, 1.08) * (dead ? 0.8 : 1),
        tone = T.u(0.3, 0.75);
      T.tube([top, add(mix(top, c, 0.5), UP, 0.05), c], [0.035, 0.022, 0.016], { sides: 3, near: true, flex: 0.3, bark: 3 });
      const blades = 11,
        [u0, v0, u1, v1] = tile(11);
      for (let j = 0; j < blades; j++) {
        const a = lerp(-2.15, 2.15, j / (blades - 1)),
          b = unit(add(add(mul(d, Math.cos(a)), side, Math.sin(a)), up, 0.22 + 0.16 * (j & 1))),
          w = unit(cross(b, up)),
          l = L * (1 - 0.13 * Math.abs(a) * 0.6),
          W = 0.3,
          m = add(c, b, l * 0.55),
          e = add(add(c, b, l), UP, -0.12 * l);
        for (const [p, r, w0, w1, k0, k1] of [
          [c, m, 0.45, 1, 0.12, 0.55],
          [m, e, 1, 0.75, 0.55, 1],
        ])
          T.quads.push({
            p: [add(p, w, -W * w0), add(r, w, -W * w1), add(r, w, W * w1), add(p, w, W * w0)],
            uv: [
              [u0, lerp(v1, v0, k0)],
              [u0, lerp(v1, v0, k1)],
              [u1, lerp(v1, v0, k1)],
              [u1, lerp(v1, v0, k0)],
            ],
            N: unit(add(add(up, UP, 0.3), d, 0.5)),
            tone,
            flex: 0.5,
            dry: dead ? 1 : 0,
            near: dead && i & 1,
          });
      }
    }
  },
  royal: (T) =>
    palm(T, {
      top: 3,
      trunk: 0.26,
      flare: 0.35,
      belly: 0.22,
      lean: 0.01,
      shaft: 1.7,
      fronds: 17,
      low: -0.35,
      L: 3.9,
      W: 0.95,
      tile: 14,
      droop: 1.7,
      dead: 1,
    }),
  banana(T) {
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + 0.4,
        q = i ? T.u(0.45, 0.95) : 0,
        h = (i ? T.u(0.35, 0.8) : 1) * 2.7,
        b = [Math.cos(a) * q, 0, Math.sin(a) * q],
        t = [b[0] * 1.25, h, b[2] * 1.25];
      T.tube([add(b, UP, -0.1), mix(b, t, 0.5), t], [0.13, 0.11, 0.06], { sides: 7, bark: 3 });
      const n = i ? 7 : 9;
      for (let j = 0; j < n; j++)
        frond(T, t, j * 2.4 + i, lerp(1.35, 0.35, j / n), (i ? 1.7 : 2.2) * T.u(0.8, 1.1), (i ? 0.62 : 0.78) * 1.25, tile(11), {
          segs: 4,
          droop: 2.1,
          stand: true,
          fold: 0.3,
          dry: j === n - 1 ? 0.8 : 0,
        });
    }
  },
};

// ---- light: how much gets through to a point from every side, kept as an average and a direction ----
const DIRS = Array.from({ length: 18 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 18,
    a = i * 2.39996,
    q = Math.sqrt(1 - y * y);
  return [Math.cos(a) * q, y, Math.sin(a) * q];
});
function lightField(T, B) {
  const G = 26,
    R = Math.max(B.r, 0.5) * 1.05,
    cell = [(2 * R) / G, (B.y * 1.05) / G, (2 * R) / G],
    d = new Float32Array(G * G * G),
    V = cell[0] * cell[1] * cell[2],
    at = (x, y, z) => {
      const i = Math.floor((x + R) / cell[0]),
        j = Math.floor(y / cell[1]),
        k = Math.floor((z + R) / cell[2]);
      return i < 0 || j < 0 || k < 0 || i >= G || j >= G || k >= G ? -1 : (j * G + k) * G + i;
    },
    put = (p, a) => {
      const i = at(p[0], p[1], p[2]);
      if (i >= 0) d[i] += a / V;
    };
  for (const c of T.cards) {
    const a = 4 * len(c.X) * len(c.Y) * 0.42;
    for (const [s, t] of [
      [-0.45, -0.45],
      [0.45, -0.45],
      [-0.45, 0.45],
      [0.45, 0.45],
    ])
      put(add(add(c.c, c.X, s), c.Y, t), a / 4);
  }
  for (const q of T.quads)
    put(
      mul(add(add(q.p[0], q.p[1]), add(q.p[2], q.p[3])), 0.25),
      len(cross(add(q.p[1], q.p[0], -1), add(q.p[3], q.p[0], -1))) * 0.5,
    );
  const st = Math.min(cell[0], cell[1]) * 1.05;
  return (p, N) => {
    let a = 0;
    const b = [0, 0, 0],
      o = add(p, N, st * 0.35);
    for (const w of DIRS) {
      let s = 0;
      for (let i = 0; i < 24; i++) {
        const k = st * (i + 0.6),
          j = at(o[0] + w[0] * k, o[1] + w[1] * k, o[2] + w[2] * k);
        if (j < 0) break;
        s += d[j];
      }
      const t = Math.exp(-s * st * 0.36);
      a += t / 18;
      for (let c = 0; c < 3; c++) b[c] += (3 * t * w[c]) / 18;
    }
    return [a, b[0], b[1], b[2]];
  };
}

// ---- into buffers ----
const c8 = (x) => Math.max(0, Math.min(255, Math.round(x * 255))),
  s8 = (x) => Math.max(-127, Math.min(127, Math.round(x * 127))),
  c16 = (x) => Math.max(0, Math.min(65535, Math.round(x * 65535)));
function pack(T, light, near, B) {
  const p = [],
    n = [],
    u = [],
    l = [],
    k = [],
    I = [];
  let rank = 1;
  const vert = (q, N, uv, L, K) => {
    p.push(q[0], q[1], q[2]);
    n.push(s8(N[0]), s8(N[1]), s8(N[2]), s8(rank));
    u.push(c16(uv[0]), c16(uv[1]));
    l.push(c8(L[1] * 0.5 + 0.5), c8(L[2] * 0.5 + 0.5), c8(L[3] * 0.5 + 0.5), c8(L[0]));
    k.push(...K);
  };
  // K: tone, flex, kind (0 leaf, 40.. wood by bark type), dry
  for (const t of T.tubes) {
    if (!near && (t.near || t.R[0] < 0.03)) continue;
    const S = near ? t.sides : Math.max(3, Math.min(6, t.sides - 2)),
      P = t.P,
      m = P.length,
      skip = !near && m > 5 ? 2 : 1;
    let ref = Math.abs(unit(add(P[1], P[0], -1))[1]) > 0.8 ? [1, 0, 0] : UP,
      along = 0,
      rows = 0;
    const b0 = p.length / 3;
    for (let i = 0; i < m; i++) {
      if (i) along += len(add(P[i], P[i - 1], -1));
      if (i % skip && i !== m - 1) continue;
      const d = unit(add(P[Math.min(m - 1, i + 1)], P[Math.max(0, i - 1)], -1)),
        X = unit(cross(ref, d)),
        Y = cross(d, X);
      ref = Y.map((v) => v);
      ref = unit(cross(d, X));
      const L = light(P[i], [0, 0, 0]);
      for (let j = 0; j <= S; j++) {
        const a = (j / S) * 6.2832,
          N = add(mul(X, Math.cos(a)), Y, Math.sin(a)),
          // big trunks are fluted near the ground
          f = t.bark === 1 && i < 4 ? 1 + 0.16 * Math.sin(a * 5 + 1) * (1 - i / 4) : 1;
        vert(add(P[i], N, t.R[i] * f), N, [j / S / 16, along / 0.8 / 256], L, [
          128,
          c8(t.flex * (i / (m - 1)) * 0.6 + t.flex * 0.4),
          40 + 20 * (t.bark || 0),
          0,
        ]);
      }
      if (rows) {
        const b = b0 + (rows - 1) * (S + 1);
        for (let j = 0; j < S; j++) I.push(b + j, b + j + S + 1, b + j + 1, b + j + 1, b + j + S + 1, b + j + S + 2);
      }
      rows++;
    }
  }
  const wood = I.length / 3;
  T.cards.forEach((c, i) => {
    rank = ((i * 0.6180339) % 1) * 0.98;
    if (!near && (i * 5) % 13 > 4) return;
    const s = near ? 1 : 1.42,
      [u0, v0, u1, v1] = tile(c.tile),
      L = light(c.c, c.N),
      K = [c8(c.tone), c8(c.flex), 0, c8(c.dry)],
      b = p.length / 3;
    for (const [x, y, uu, vv] of [
      [-1, -1, u0, v1],
      [1, -1, u1, v1],
      [1, 1, u1, v0],
      [-1, 1, u0, v0],
    ])
      vert(add(add(c.c, c.X, x * s), c.Y, y * s), c.N, [uu, vv], L, K);
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  rank = 1;
  for (const q of T.quads) {
    if (!near && q.near) continue;
    const m = mul(add(add(q.p[0], q.p[1]), add(q.p[2], q.p[3])), 0.25),
      L = light(m, q.N),
      b = p.length / 3;
    q.p.forEach((v, i) => vert(v, q.N, q.uv[i], L, [c8(q.tone), c8(q.flex), 0, c8(q.dry)]));
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  return {
    p: new Float32Array(p),
    n: new Int8Array(n),
    u: new Uint16Array(u),
    l: new Uint8Array(l),
    k: new Uint8Array(k),
    i: p.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I),
    wood,
  };
}
export function grow(slot, s = SPECIES[slot]) {
  if (KINDS[s.id]) {
    const { r, y, arm, near, mid } = KINDS[s.id](slot * 31 + 5);
    return { slot, r, y, arm, near, mid };
  }
  const T = new Tree(slot * 31 + 5, s.H);
  GROW[s.id](T);
  const B = { r: 0, y: 0 };
  const see = (q) => {
    B.r = Math.max(B.r, Math.hypot(q[0], q[2]));
    B.y = Math.max(B.y, q[1]);
  };
  for (const c of T.cards)
    for (const [x, y] of [
      [-0.8, -0.8],
      [0.8, 0.8],
      [-0.8, 0.8],
      [0.8, -0.8],
    ])
      see(add(add(c.c, c.X, x), c.Y, y));
  for (const q of T.quads) q.p.forEach(see);
  const L = lightField(T, B);
  return { slot, r: B.r, y: B.y, arm: pack(T, L, true, B), near: pack(T, L, true, B), mid: pack(T, L, false, B) };
}
if (typeof self !== 'undefined' && self.name === 'grow')
  self.onmessage = async (e) => {
    if (e.data.small) lighten();
    wanted.weights = e.data.weights || [0, 1, 2];
    if (e.data.bark) {
      // the sheets of bark, unpacked here because it takes a while
      try {
        const b = await again(async () => createImageBitmap(await blob(e.data.bark), { colorSpaceConversion: 'none' })),
          // phones: half the size, a quarter of the memory
          k = e.data.small ? 2 : 1,
          [w, h] = [b.width / k, b.height / k],
          c = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true });
        c.imageSmoothingQuality = 'high';
        // sheet by sheet, or the edge of one would run into the next
        for (let y = 0; y < b.height; y += b.width) c.drawImage(b, 0, y, b.width, b.width, 0, y / k, w, w);
        b.close();
        const d = new Uint8Array(c.getImageData(0, 0, w, h).data.buffer);
        self.postMessage({ bark: d, w, h }, [d.buffer]);
      } catch (err) {
        self.postMessage({ bark: null, err: String(err) });
      }
      return;
    }
    const { slot, part } = e.data;
    try {
      const g = grow(slot),
        tr = new Set();
      g.part = part;
      for (const m of [g.arm, g.near, g.mid]) for (const k in m) if (m[k].buffer) tr.add(m[k].buffer);
      self.postMessage(g, [...tr]);
    } catch (e) {
      self.postMessage({ slot, part, err: String(e.stack || e) });
    }
  };

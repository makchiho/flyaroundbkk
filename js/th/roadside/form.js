// The modelling kit of the roadside: plain numbers in, packed vertices out. No three.js, so it runs in a worker and in Node.
// A model is a function (f) => { ... } that is run once for each level of detail; f.q says which (0 near .. 3 far). Small parts leave
// themselves out of the coarser levels, round ones get fewer corners and bevels go, so one description gives all levels.
// Metres; +x along the road, +y up, +z towards the carriageway. Every face carries its own measure in metres (u, v) for grain and stains.
export const M = {
  paint: 0, // painted metal: chips, rust, runs of dirt
  steel: 1, // galvanised
  concrete: 2,
  plastic: 3,
  wood: 4, // grain runs along u
  cloth: 5, // light shines through it
  leaf: 6,
  glass: 7,
  gold: 8,
  rubber: 9,
  fruit: 10, // smooth skins with a shine
  crisp: 11, // grilled and fried things
  weave: 12, // baskets, mats, bamboo
  lamp: 13, // lit after dark
  bulb: 14, // burns day and night
  ember: 15,
  ice: 16,
  card: 17, // paper, cardboard, foam boxes
  tile: 18, // roof tiles; rows across v
  earth: 19,
  grain: 20, // rice, sugar, spices
  flower: 21, // garlands
  chrome: 22,
  mark: 23, // paint on the road
  reflex: 24, // cat's eyes, reflectors
  lens: 25, // traffic light: u = 0 red, 1 amber, 2 green
  digits: 26, // u 0..2, v 0..1: two figures of a countdown
  liquid: 27, // drinks, petrol in bottles
  bark: 28,
  led: 29, // price board and shop light, own colour
  sheen: 30, // car paint, glazed pots
  dark: 31, // holes, insides
  print: 32, // on the printed sheet: u, v are places on it
  cell: 33, // from here on a block of the printed sheet, its cell picked by the copy (sheet.js); u, v 0..1
  stain: 44, // what has dripped, been spilt or been trodden in: u, v -1..1 across the patch
  water: 45,
  bush: 46, // the inside of a clipped bush or a crown: leaf upon leaf, holes along its outline
  crown: 47, // the same with larger leaves, for trees
  net: 56, // 4 cm mesh, seen through
};
// What can hang loose: a corner of one of these that has been given some play (hang()) is packed as material FREE + its place in this list
export const FREE = 48,
  LOOSE = [M.cloth, M.leaf, M.flower, M.plastic, M.print, M.cell + 4, M.card, M.cell];
const TAU = Math.PI * 2,
  smallest = [0, 0.045, 0.13, 0.38], // parts smaller than this stay out of a level
  corners = [1, 0.7, 0.5, 0.36];
export function rnd(seed) {
  let s = (Math.floor(Math.abs(seed) * 7919.31) ^ 0x9e3779b9) >>> 0;
  const r = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.in = (a, b) => a + (b - a) * r();
  r.pick = (l) => l[Math.floor(r() * l.length)];
  r.is = (p) => r() < p;
  return r;
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  unit = (a) => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const TINT = -1; // ink that takes the colour of the copy

export class Form {
  constructor(q = 0) {
    this.q = q;
    this.P = [];
    this.N = [];
    this.C = [];
    this.K = [];
    this.U = [];
    this.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; // columns x, y, z, then the place
    this.stack = [];
    this.lamps = []; // x, y, z, strength: what shines on the model itself after dark
    this.col = 0x808080;
    this.mat = 0;
    this.keep = false;
    this.W = []; // how loose each corner hangs, 0..1
    this.play = null;
  }
  // ---- where ----
  push() {
    this.stack.push([this.m, this.col, this.mat]);
    return this;
  }
  pop() {
    [this.m, this.col, this.mat] = this.stack.pop();
    return this;
  }
  mul(b) {
    const a = this.m,
      o = new Array(12);
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 3; r++)
        o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2] + (c === 3 ? a[9 + r] : 0);
    this.m = o;
    return this;
  }
  move(x, y = 0, z = 0) {
    return this.mul([1, 0, 0, 0, 1, 0, 0, 0, 1, x, y, z]);
  }
  turn(a) {
    const c = Math.cos(a),
      s = Math.sin(a);
    return this.mul([c, 0, -s, 0, 1, 0, s, 0, c, 0, 0, 0]);
  }
  // about x, then about z
  tilt(a, b = 0) {
    const c = Math.cos(a),
      s = Math.sin(a),
      C = Math.cos(b),
      S = Math.sin(b);
    if (a) this.mul([1, 0, 0, 0, c, s, 0, -s, c, 0, 0, 0]);
    return b ? this.mul([C, S, 0, -S, C, 0, 0, 0, 1, 0, 0, 0]) : this;
  }
  size(x, y = x, z = x) {
    return this.mul([x, 0, 0, 0, y, 0, 0, 0, z, 0, 0, 0]);
  }
  // f() somewhere else
  at(x, y, z, a, f) {
    this.push().move(x, y, z);
    if (a) this.turn(a);
    f(this);
    return this.pop();
  }
  // ---- what ----
  ink(col, mat = M.paint) {
    this.col = col;
    this.mat = mat;
    return this;
  }
  world(x, y, z) {
    const m = this.m;
    return [
      m[0] * x + m[3] * y + m[6] * z + m[9],
      m[1] * x + m[4] * y + m[7] * z + m[10],
      m[2] * x + m[5] * y + m[8] * z + m[11],
    ];
  }
  lamp(x, y, z, s = 1) {
    this.lamps.push([...this.world(x, y, z), s]);
    return this;
  }
  // what f draws moves in the wind: play(x, y, z), in the metres of the place we are at now, says how much, 0 fast .. 1 the loose end
  hang(play, f) {
    const was = this.play,
      m = this.m,
      q = [m[0] ** 2 + m[1] ** 2 + m[2] ** 2, m[3] ** 2 + m[4] ** 2 + m[5] ** 2, m[6] ** 2 + m[7] ** 2 + m[8] ** 2];
    this.play = (X) => {
      const [x, y, z] = [X[0] - m[9], X[1] - m[10], X[2] - m[11]];
      return play(
        (m[0] * x + m[1] * y + m[2] * z) / q[0],
        (m[3] * x + m[4] * y + m[5] * z) / q[1],
        (m[6] * x + m[7] * y + m[8] * z) / q[2],
      );
    };
    f(this);
    this.play = was;
    return this;
  }
  // is a part of this size left out of this level?
  tiny(size) {
    return !this.keep && size < smallest[this.q];
  }
  // whatever is drawn in here stays in every level
  always(f) {
    const k = this.keep;
    this.keep = true;
    f(this);
    this.keep = k;
    return this;
  }
  seg(n, least = 3) {
    return Math.max(least, Math.round(n * corners[this.q]));
  }
  tri(a, b, c, N = null, U = null) {
    const m = this.m,
      X = [this.world(...a), this.world(...b), this.world(...c)],
      face = unit(cross(sub(X[1], X[0]), sub(X[2], X[0])));
    for (let i = 0; i < 3; i++) {
      this.P.push(X[i][0], X[i][1], X[i][2]);
      let n = face;
      if (N) {
        const g = N[i],
          e = [
            g[0] / (m[0] ** 2 + m[1] ** 2 + m[2] ** 2),
            g[1] / (m[3] ** 2 + m[4] ** 2 + m[5] ** 2),
            g[2] / (m[6] ** 2 + m[7] ** 2 + m[8] ** 2),
          ];
        n = unit([
          m[0] * e[0] + m[3] * e[1] + m[6] * e[2],
          m[1] * e[0] + m[4] * e[1] + m[7] * e[2],
          m[2] * e[0] + m[5] * e[1] + m[8] * e[2],
        ]);
      }
      this.N.push(n[0], n[1], n[2]);
      U ? this.U.push(U[i][0], U[i][1]) : this.U.push(0, 0);
      this.C.push(this.col);
      this.K.push(this.mat);
      this.W.push(this.play && LOOSE.includes(this.mat) ? Math.max(0, Math.min(1, this.play(X[i]))) : 0);
    }
    return this;
  }
  // corners a, b, c, d in turn; without U its measure is in metres from a, u along a-b
  quad(a, b, c, d, N = null, U = null) {
    if (!U) {
      const w = dist(a, b),
        h = dist(b, c);
      U = [
        [0, 0],
        [w, 0],
        [w, h],
        [0, h],
      ];
    }
    this.tri(a, b, c, N && [N[0], N[1], N[2]], [U[0], U[1], U[2]]);
    return this.tri(a, c, d, N && [N[0], N[2], N[3]], [U[0], U[2], U[3]]);
  }
  // l along x, h up from y, w along z. top: how much narrower above; r: bevel. The underside is drawn when it is off the ground
  box(x, y, z, l, h, w, { top = 1, r = 0, topZ = top, sides = 63 } = {}) {
    if (this.tiny(Math.max(l, h, w))) return this;
    const a = l / 2,
      b = w / 2,
      e = this.q === 0 ? Math.min(r, l * 0.3, h * 0.3, w * 0.3) : 0,
      P = (i, j, k, dx = 0, dy = 0, dz = 0) => {
        const s = j ? top : 1,
          t = j ? topZ : 1;
        return [x + i * (a * s - dx), y + (j ? h - dy : dy), z + k * (b * t - dz)];
      },
      long = l >= h && l >= w ? 0 : h >= w ? 1 : 2, // which way the grain runs
      low = y < 0.03,
      F = [
        // which side; its corners as i j k; the two axes it lies in
        [1, '-0+ +0+ +1+ -1+', 0, 1],
        [2, '+0- -0- -1- +1-', 0, 1],
        [4, '+0+ +0- +1- +1+', 2, 1],
        [8, '-0- -0+ -1+ -1-', 2, 1],
        [16, '-1+ +1+ +1- -1-', 0, 2],
        [32, '-0- +0- +0+ -0+', 0, 2],
      ],
      sg = { '-': -1, '+': 1, 0: 0, 1: 1 };
    for (const [side, q, u, v] of F) {
      if (!(sides & side) || (side === 32 && (low || this.q > 1))) continue;
      const out = side < 4 ? 2 : side < 16 ? 0 : 1,
        c = q.split(' ').map(([i, j, k]) => P(sg[i], sg[j], sg[k], out === 0 ? 0 : e, out === 1 ? 0 : e, out === 2 ? 0 : e)),
        U = c.map((p) => (long === u ? [p[u] + p[out], p[v]] : [p[v] + p[out], p[u]]));
      this.quad(...c, null, U);
    }
    if (!e) return this;
    // bevels: the four uprights with their corners, then round the top and the bottom
    for (const i of [-1, 1])
      for (const k of [-1, 1]) {
        const nz = [0, 0, k],
          nx = [i, 0, 0];
        this.quad(P(i, 0, k, e, e, 0), P(i, 0, k, 0, e, e), P(i, 1, k, 0, e, e), P(i, 1, k, e, e, 0), [nz, nx, nx, nz]);
        for (const j of low ? [1] : [0, 1])
          this.tri(P(i, j, k, e, e, 0), P(i, j, k, 0, e, e), P(i, j, k, e, 0, e), [nz, nx, [0, j ? 1 : -1, 0]]);
      }
    for (const j of low ? [1] : [0, 1]) {
      const ny = [0, j ? 1 : -1, 0];
      for (const s of [-1, 1]) {
        const nz = [0, 0, s],
          nx = [s, 0, 0];
        this.quad(P(-1, j, s, e, e, 0), P(1, j, s, e, e, 0), P(1, j, s, e, 0, e), P(-1, j, s, e, 0, e), [nz, nz, ny, ny]);
        this.quad(P(s, j, -1, 0, e, e), P(s, j, 1, 0, e, e), P(s, j, 1, e, 0, e), P(s, j, -1, e, 0, e), [nx, nx, ny, ny]);
      }
    }
    return this;
  }
  // a round body: outline [[radius, height], ...] from the bottom up; ry: how deep it is against its width
  lathe(prof, n = 12, x = 0, y = 0, z = 0, { ry = 1, turn = 0, from = 0, to = 1 } = {}) {
    let big = 0;
    for (const [r, h] of prof) big = Math.max(big, r * 2, Math.abs(h - prof[0][1]));
    if (this.tiny(big)) return this;
    if (this.q > 1 && prof.length > 5) prof = prof.filter((_, i) => i === 0 || i === prof.length - 1 || i % 2 === 0);
    n = this.seg(n, 4);
    const c = [],
      s = [];
    for (let i = 0; i <= n; i++) {
      const a = turn + (from + ((to - from) * i) / n) * TAU;
      c.push(Math.cos(a));
      s.push(-Math.sin(a) * ry);
    }
    // normals run smoothly over gentle bends of the outline and stay sharp at edges
    const slope = (j) => {
      const d = [prof[j + 1][1] - prof[j][1], prof[j][0] - prof[j + 1][0]],
        q = Math.hypot(...d) || 1;
      return [d[0] / q, d[1] / q];
    };
    let up = 0;
    for (let k = 0; k + 1 < prof.length; k++) {
      const [r0, h0] = prof[k],
        [r1, h1] = prof[k + 1],
        l = Math.hypot(h1 - h0, r0 - r1);
      if (l < 1e-6) continue;
      const here = slope(k),
        soft = (j) => {
          if (j < 0 || j + 2 > prof.length) return here;
          const o = slope(j);
          if (o[0] * here[0] + o[1] * here[1] < 0.6) return here;
          const v = [o[0] + here[0], o[1] + here[1]],
            q = Math.hypot(...v);
          return [v[0] / q, v[1] / q];
        },
        n0 = soft(k - 1),
        n1 = soft(k + 1),
        g = (q, j) => [c[j] * q[0], q[1], s[j] * q[0]],
        R = Math.max(r0, r1) * TAU * (to - from);
      for (let i = 0; i < n; i++) {
        const A = [x + c[i] * r0, y + h0, z + s[i] * r0],
          B = [x + c[i + 1] * r0, y + h0, z + s[i + 1] * r0],
          C = [x + c[i + 1] * r1, y + h1, z + s[i + 1] * r1],
          D = [x + c[i] * r1, y + h1, z + s[i] * r1],
          Q = [g(n0, i), g(n0, i + 1), g(n1, i + 1), g(n1, i)],
          u0 = (i / n) * R,
          u1 = ((i + 1) / n) * R,
          U = [
            [u0, up],
            [u1, up],
            [u1, up + l],
            [u0, up + l],
          ];
        if (r1 < 1e-4) this.tri(A, B, C, [Q[0], Q[1], Q[2]], [U[0], U[1], U[2]]);
        else if (r0 < 1e-4) this.tri(A, C, D, [Q[0], Q[2], Q[3]], [U[0], U[2], U[3]]);
        else this.quad(A, B, C, D, Q, U);
      }
      up += l;
    }
    return this;
  }
  // a round bar from a to b
  rod(a, b, r, r2 = r, n = 6, caps = false) {
    return this.tube([a, b], [r, r2], n, caps);
  }
  // a hose, rail or garland through points; r one number or one for each point
  tube(pts, r, n = 6, caps = false) {
    const many = Array.isArray(r);
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += dist(pts[i], pts[i - 1]);
    if (this.tiny(Math.min(len, (many ? Math.max(...r) : r) * 26))) return this;
    if (this.q > 0 && pts.length > 4) {
      const some = (_, i) => i % (this.q + 1) === 0 || i === pts.length - 1;
      if (many) r = r.filter(some);
      pts = pts.filter(some);
    }
    const R = (i) => (many ? r[i] : r);
    n = this.seg(n, 3);
    const ring = [],
      ways = [];
    let side = null,
      run = 0;
    for (let i = 0; i < pts.length; i++) {
      const t = unit(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]));
      side ??= unit(cross(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      const up = unit(cross(side, t));
      side = unit(cross(t, up));
      if (i) run += dist(pts[i], pts[i - 1]);
      const q = [],
        w = [];
      for (let k = 0; k <= n; k++) {
        const a = (k / n) * TAU,
          d = add([side[0] * Math.cos(a), side[1] * Math.cos(a), side[2] * Math.cos(a)], up, Math.sin(a));
        w.push(d);
        q.push([add(pts[i], d, R(i)), [run, (k / n) * TAU * R(i)]]);
      }
      ring.push(q);
      ways.push(w);
    }
    for (let i = 0; i + 1 < pts.length; i++)
      for (let k = 0; k < n; k++) {
        const [A, B, C, D] = [ring[i][k], ring[i][k + 1], ring[i + 1][k + 1], ring[i + 1][k]];
        this.quad(
          ...[A, B, C, D].map((q) => q[0]),
          [ways[i][k], ways[i][k + 1], ways[i + 1][k + 1], ways[i + 1][k]],
          [A, B, C, D].map((q) => q[1]),
        );
      }
    if (caps && this.q < 2)
      for (const i of [0, pts.length - 1])
        for (let k = 1; k + 1 < n; k++) this.tri(ring[i][0][0], ring[i][k][0], ring[i][k + 1][0]);
    return this;
  }
  // an egg: half axes a, b (up), c about its middle
  ball(x, y, z, a, b = a, c = a, n = 8) {
    if (this.tiny(Math.max(a, b, c) * 1.7)) return this;
    const m = Math.max(2, Math.round(this.seg(n) * 0.55)),
      prof = [];
    for (let i = 0; i <= m; i++) {
      const t = (i / m - 0.5) * Math.PI;
      prof.push([i % m ? Math.cos(t) * a : 0, Math.sin(t) * b]);
    }
    const from = this.N.length;
    this.always(() => this.lathe(prof, n, x, y, z, { ry: c / a }));
    if (Math.max(a, b, c) / Math.min(a, b, c) > 1.4) return this;
    // true normals of a ball
    const o = this.world(x, y, z);
    for (let i = from; i < this.N.length; i += 3) {
      const q = unit([this.P[i] - o[0], this.P[i + 1] - o[1], this.P[i + 2] - o[2]]);
      for (const k of [0, 1, 2]) this.N[i + k] = q[k];
    }
    return this;
  }
  // a hull through stations [x, middle height, half width, half height, z], n corners round each; pw: squareness (2 round, 4 boxy)
  hull(rows, n = 8, caps = true, pw = 2) {
    n = this.seg(n, 4);
    const S = rows.map(([x, y, w, h, z = 0, tip = 0]) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const a = ((i + 0.5) / n) * TAU,
          c = Math.cos(a),
          s = Math.sin(a),
          k = (Math.abs(c) ** pw + Math.abs(s) ** pw) ** (-1 / pw),
          f = (t) => Math.sign(t) * Math.abs(t * k) ** (pw - 1);
        // tip: the slice stands square to a way that climbs by this angle
        const [ts, tc] = [Math.sin(tip), Math.cos(tip)];
        return [
          [x - s * k * h * ts, y + s * k * h * tc, z + c * k * w],
          unit([-f(s) * w * ts, f(s) * w * tc, f(c) * h]),
          [x + y * ts, a * w],
        ];
      }),
    );
    for (let k = 0; k + 1 < S.length; k++)
      for (let i = 0; i < n; i++) {
        const q = [S[k][i], S[k][i + 1], S[k + 1][i + 1], S[k + 1][i]];
        this.quad(
          ...q.map((t) => t[0]),
          q.map((t) => t[1]),
          q.map((t) => t[2]),
        );
      }
    if (caps) for (const e of [S[0], S.at(-1)]) for (let i = 1; i < n - 1; i++) this.tri(e[0][0], e[i][0], e[i + 1][0]);
    return this;
  }
  // a disc or ring facing along 'x', 'y' or 'z'
  disc(x, y, z, r, r0 = 0, n = 14, axis = 'z') {
    if (this.tiny(r * 2)) return this;
    n = this.seg(n, 5);
    const p = (a, q) => {
        const u = Math.cos(a) * q,
          v = Math.sin(a) * q;
        return axis === 'z' ? [x + u, y + v, z] : axis === 'y' ? [x + u, y, z - v] : [x, y + v, z - u];
      },
      uv = (q) => (axis === 'z' ? [q[0], q[1]] : axis === 'y' ? [q[0], q[2]] : [q[2], q[1]]);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        b = ((i + 1) / n) * TAU,
        q = r0 ? [p(a, r0), p(a, r), p(b, r), p(b, r0)] : [[x, y, z], p(a, r), p(b, r)];
      r0 ? this.quad(...q, null, q.map(uv)) : this.tri(...q, null, q.map(uv));
    }
    return this;
  }
  // an upright picture: middle x, y, z, width, height; to: the way it looks, 0 +x, 1 -x, 2 +z, 3 -z; rect: [u0, v0, u1, v1]
  face(x, y, z, w, h, to, rect = [0, 0, 1, 1]) {
    if (this.tiny(Math.max(w, h))) return this;
    const a = w / 2,
      d = to < 2 ? [0, to ? 1 : -1] : [to === 2 ? 1 : -1, 0],
      [u0, v0, u1, v1] = rect,
      P = (i, j) => [x + i * d[0] * a, y + (j * h) / 2, z + i * d[1] * a];
    return this.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), null, [
      [u0, v0],
      [u1, v0],
      [u1, v1],
      [u0, v1],
    ]);
  }
  // a flat picture lying on the ground, u along x
  flat(x, y, z, l, w, [u0, v0, u1, v1] = [0, 0, l, w]) {
    const a = l / 2,
      b = w / 2;
    return this.quad([x - a, y, z + b], [x + a, y, z + b], [x + a, y, z - b], [x - a, y, z - b], null, [
      [u0, v0],
      [u1, v0],
      [u1, v1],
      [u0, v1],
    ]);
  }
  // cloth or sheet metal between four corners (a-b, then d-c beyond), nu x nv pieces; bend(u, v) -> [dx, dy, dz] off the flat
  sheet(a, b, c, d, nu, nv, bend = null, U = null) {
    nu = Math.max(1, Math.round(nu * corners[this.q]));
    nv = Math.max(1, Math.round(nv * corners[this.q]));
    const w = dist(a, b),
      h = dist(b, c),
      at = (u, v) => {
        const p = [0, 1, 2].map((i) => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (d[i] * (1 - u) + c[i] * u) * v);
        return bend ? add(p, bend(u, v)) : p;
      },
      nor = (u, v) => unit(cross(sub(at(u + 0.02, v), at(u - 0.02, v)), sub(at(u, v + 0.02), at(u, v - 0.02))));
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const q = [
          [i / nu, j / nv],
          [(i + 1) / nu, j / nv],
          [(i + 1) / nu, (j + 1) / nv],
          [i / nu, (j + 1) / nv],
        ];
        this.quad(
          ...q.map(([u, v]) => at(u, v)),
          bend ? q.map(([u, v]) => nor(u, v)) : null,
          q.map(([u, v]) => (U ? [U[0] + (U[2] - U[0]) * u, U[1] + (U[3] - U[1]) * v] : [u * w, v * h])),
        );
      }
    return this;
  }
  // an outline in x-y given a thickness along z; convex, counter-clockwise
  plate(c, z, t) {
    const at = ([x, y], s) => [x, y, z + (s * t) / 2];
    for (let i = 1; i + 1 < c.length; i++) {
      this.tri(at(c[0], 1), at(c[i], 1), at(c[i + 1], 1), null, [c[0], c[i], c[i + 1]]);
      this.tri(at(c[0], -1), at(c[i + 1], -1), at(c[i], -1), null, [c[0], c[i + 1], c[i]]);
    }
    if (this.q < 3) c.forEach((p, i) => ((q) => this.quad(at(p, -1), at(q, -1), at(q, 1), at(p, 1)))(c[(i + 1) % c.length]));
    return this;
  }
  // leaves on the skin of an egg-shaped bush or crown: n leaves of length s, colours to pick from; open: how far some sit inside
  leaves(x, y, z, a, b, c, n, s, cols, seed = 1, open = 0.25) {
    if (this.tiny(Math.max(a, b, c) * 2)) return this;
    const r = rnd(seed),
      less = [1, 0.5, 0.22, 0.1][this.q],
      m = Math.max(6, Math.round(n * less)),
      big = s * Math.min(3.2, Math.sqrt(1 / less));
    for (let i = 0; i < m; i++) {
      const t = 1 - ((i + 0.5) / m) * 2,
        g = i * 2.39996 + r() * 0.5,
        q = Math.sqrt(1 - t * t),
        n0 = [Math.cos(g) * q, t, Math.sin(g) * q],
        k = 1 - r() * open,
        p = [x + n0[0] * a * k, y + n0[1] * b * k, z + n0[2] * c * k],
        n1 = unit([n0[0] / a, n0[1] / b, n0[2] / c]),
        ta = unit(cross(n1, Math.abs(n1[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
        tb = cross(n1, ta),
        w = r() * TAU,
        d = unit(
          add(add([ta[0] * Math.cos(w), ta[1] * Math.cos(w), ta[2] * Math.cos(w)], tb, Math.sin(w)), n1, r.in(-0.2, 0.75)),
        ),
        e = unit(cross(d, n1)),
        L = big * r.in(0.7, 1.25),
        mid = add(p, d, L * 0.45);
      this.col = cols[Math.floor(r() * cols.length)];
      // each leaf nods about its stalk, the higher in the bush the more
      const was = this.play,
        foot = this.world(...p);
      if (this.q < 2)
        this.play = (X) =>
          (0.3 + 0.7 * Math.min(1, Math.hypot(X[0] - foot[0], X[1] - foot[1], X[2] - foot[2]) / L)) * (0.55 + 0.45 * t);
      this.quad(
        p,
        add(mid, e, L * 0.3),
        add(p, d, L),
        add(mid, e, -L * 0.3),
        [n1, n1, n1, n1],
        [
          [0.5, 0],
          [1, 0.45],
          [0.5, 1],
          [0, 0.45],
        ],
      );
      this.play = was;
    }
    return this;
  }
}

// ---- light and shade worked into the corners ----
// The model as a grid of filled dots; from each corner some rays look round: how much sky they see, and how much of the model's own lamps.
const CLEAR = new Set([M.glass, M.leaf, M.mark, M.liquid, M.lamp, M.bulb, M.stain, M.water]);
function shades(f, ground) {
  const P = f.P,
    n = P.length / 3,
    lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < P.length; i++) {
    lo[i % 3] = Math.min(lo[i % 3], P[i]);
    hi[i % 3] = Math.max(hi[i % 3], P[i]);
  }
  const span = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], 0.2),
    c = Math.max(0.035, span / 72),
    D = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / c) + 3),
    G = new Uint8Array(D[0] * D[1] * D[2]),
    spot = (x, y, z) => {
      const i = Math.floor((x - lo[0]) / c) + 1,
        j = Math.floor((y - lo[1]) / c) + 1,
        k = Math.floor((z - lo[2]) / c) + 1;
      return i < 0 || j < 0 || k < 0 || i >= D[0] || j >= D[1] || k >= D[2] ? -1 : (k * D[1] + j) * D[0] + i;
    },
    full = (x, y, z) => G[spot(x, y, z)] > 0;
  for (let t = 0; t < n; t += 3) {
    if (CLEAR.has(f.K[t])) continue;
    const a = t * 3,
      e1 = [P[a + 3] - P[a], P[a + 4] - P[a + 1], P[a + 5] - P[a + 2]],
      e2 = [P[a + 6] - P[a], P[a + 7] - P[a + 1], P[a + 8] - P[a + 2]],
      s = Math.max(1, Math.ceil((Math.max(Math.hypot(...e1), Math.hypot(...e2)) / c) * 1.3));
    for (let i = 0; i <= s; i++)
      for (let j = 0; i + j <= s; j++) {
        const u = i / s,
          v = j / s;
        G[spot(P[a] + e1[0] * u + e2[0] * v, P[a + 1] + e1[1] * u + e2[1] * v, P[a + 2] + e1[2] * u + e2[2] * v)] = 1;
      }
  }
  const RAYS = 14,
    ao = new Float32Array(n),
    glow = new Float32Array(n),
    seen = new Map();
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]],
      [nx, ny, nz] = [f.N[i * 3], f.N[i * 3 + 1], f.N[i * 3 + 2]],
      key = [x, y, z, nx, ny, nz].map((v) => Math.round(v * 200)).join(),
      had = seen.get(key);
    if (had) {
      [ao[i], glow[i]] = had;
      continue;
    }
    // look from a point a little inside the triangle, not from its very corner
    const t = (i - (i % 3)) * 3,
      in_ = (k, v) => v + ((P[t + k] + P[t + 3 + k] + P[t + 6 + k]) / 3 - v) * 0.12,
      ox = in_(0, x) + nx * c * 1.6,
      oy = in_(1, y) + ny * c * 1.6,
      oz = in_(2, z) + nz * c * 1.6;
    let open = 0;
    for (let r = 0; r < RAYS; r++) {
      const v = 1 - (2 * (r + 0.5)) / RAYS,
        a = r * 2.39996,
        h = Math.sqrt(1 - v * v),
        [dx, dy, dz] = unit([Math.cos(a) * h + nx * 1.02, v + ny * 1.02, Math.sin(a) * h + nz * 1.02]);
      let free = 1;
      for (let s = 1.2 * c, k = 0; k < 9 && s < 1.6; k++, s *= 1.42)
        if (full(ox + dx * s, oy + dy * s, oz + dz * s) || (ground && oy + dy * s < 0 && y > -0.05)) {
          free = Math.min(1, s / 1.6) * 0.85;
          break;
        }
      open += free;
    }
    ao[i] = Math.min(1, (open / RAYS) * 1.12);
    for (const [lx, ly, lz, s] of f.lamps) {
      const d = Math.hypot(lx - ox, ly - oy, lz - oz) || 1e-3,
        dx = (lx - ox) / d,
        dy = (ly - oy) / d,
        dz = (lz - oz) / d;
      let free = 1;
      for (let p = c * 1.2; p < d - c * 3; p += Math.max(c, d / 14))
        if (full(ox + dx * p, oy + dy * p, oz + dz * p)) {
          free = 0.22;
          break;
        }
      glow[i] += (s * (Math.max(0, dx * nx + dy * ny + dz * nz) * 0.85 + 0.15) * free) / (d * d + 0.18);
    }
    seen.set(key, [ao[i], glow[i]]);
  }
  return { ao, glow };
}

// ---- packed: four 32-bit numbers a corner, read back by js/th/roadside/shade.js ----
//   0: x, y   1: z, colour 5-6-5   2: normal folded on an octahedron 8 + 8, material 6, open sky 5, own lamps 5   3: u, v
//   what hangs loose has open sky 3, looseness 2 instead
// places in millimetres; u, v in millimetres too, or 0..65535 across the printed sheet
const s16 = (v) => Math.max(-32768, Math.min(32767, Math.round(v))) & 0xffff,
  s8 = (v) => Math.round(v * 127) & 0xff,
  u16 = (v) => Math.round(Math.max(0, Math.min(1, v)) * 65535);
export function pack(f, { ground = true } = {}) {
  const n = f.P.length / 3,
    { ao, glow } = shades(f, ground),
    o = new Uint32Array(n * 4),
    lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n; i++) {
    for (const k of [0, 1, 2]) {
      lo[k] = Math.min(lo[k], f.P[i * 3 + k]);
      hi[k] = Math.max(hi[k], f.P[i * 3 + k]);
    }
    const [x, y, z] = [f.P[i * 3], f.P[i * 3 + 1], f.P[i * 3 + 2]],
      c = f.C[i],
      m = f.K[i],
      l = Math.abs(f.N[i * 3]) + Math.abs(f.N[i * 3 + 1]) + Math.abs(f.N[i * 3 + 2]) || 1,
      [nx, ny, nz] = [f.N[i * 3] / l, f.N[i * 3 + 1] / l, f.N[i * 3 + 2] / l],
      a = ny < 0 ? (1 - Math.abs(nz)) * (nx < 0 ? -1 : 1) : nx,
      b = ny < 0 ? (1 - Math.abs(nx)) * (nz < 0 ? -1 : 1) : nz,
      u = f.U[i * 2],
      v = f.U[i * 2 + 1];
    // all ones means "the colour of the copy"; true white is one step less
    let ink = c === TINT ? 0xffff : (((c >> 19) & 31) << 11) | (((c >> 10) & 63) << 5) | ((c >> 3) & 31);
    if (c !== TINT && ink === 0xffff) ink = 0xffdf;
    const free = Math.round(f.W[i] * 3),
      sky = free ? (Math.round(ao[i] * 7) << 2) | free : Math.round(ao[i] * 31);
    o[i * 4] = s16(x * 1000) | (s16(y * 1000) << 16);
    o[i * 4 + 1] = s16(z * 1000) | (ink << 16);
    o[i * 4 + 2] =
      s8(a) |
      (s8(b) << 8) |
      ((free ? FREE + LOOSE.indexOf(m) : m) << 16) |
      (sky << 22) |
      (Math.min(31, Math.round(Math.sqrt(Math.min(glow[i], 4) / 4) * 31)) << 27);
    o[i * 4 + 3] = m >= M.print && m < M.stain ? u16(u) | (u16(v) << 16) : s16(u * 1000) | (s16(v * 1000) << 16);
  }
  return { data: o, n, lo, hi };
}
// all four levels of a model: { levels: [{ data, n }], lo, hi }; one that saves next to nothing is the one before it again
export function levels(model, o = {}) {
  const out = [];
  let lo = [0, 0, 0],
    hi = [0, 0, 0];
  for (let q = 0; q < 4; q++) {
    const f = new Form(q);
    model(f);
    const n = f.P.length / 3;
    if (q && (!n || n > out[q - 1].n * 0.85)) {
      out.push(out[q - 1]);
      continue;
    }
    const p = pack(f, o);
    if (!q) ({ lo, hi } = p);
    out.push({ data: p.data, n });
  }
  return { levels: out, lo, hi };
}

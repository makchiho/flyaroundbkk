// The modelling kit of trains, stations, boats and planes: solids in metres, x forward, y up, z to the right. Every corner has a colour, a
// share of artificial light, a kind of surface (skin.js), a seed, a slot of the livery (0: its own colour) and a coordinate on the surface
// in metres. No three.js in here, so that models can be counted and tested in Node.
export const rgb = (c) => (typeof c === 'number' ? [(c >> 16) & 255, (c >> 8) & 255, c & 255] : c);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = (a) => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
export class Shape {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.k = [];
    this.s = [];
    this.i = [];
    this.at = 0;
    this.m = null; // place and turn of what is being built, see put()
    this.stack = [];
    this.ink(0, 0xffffff);
  }
  get tris() {
    return this.i.length / 3;
  }
  // kind of surface, colour, { light: share of lamps inside, seed, slot: colour comes from the livery, more: one more number for the shader }
  ink(kind, color, { light = 0, seed = 0, slot = 0, more = 0 } = {}) {
    this.kind = kind;
    this.col = rgb(color);
    this.light = Math.round(light * 255);
    this.seed = seed & 255;
    this.slot = slot;
    this.more = more;
    return this;
  }
  // everything built inside f stands at x, y, z, turned by yaw (to the left, seen from above), then tilted: nose up by pitch
  put(x, y, z, yaw, f, pitch = 0, roll = 0) {
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch),
      cr = Math.cos(roll),
      sr = Math.sin(roll),
      // columns: where the axes of the part point
      X = [cp * cy, sp, -cp * sy],
      Y0 = [-sp * cy, cp, sp * sy],
      Z0 = [sy, 0, cy],
      Y = Y0.map((v, i) => v * cr + Z0[i] * sr),
      Z = Z0.map((v, i) => v * cr - Y0[i] * sr),
      was = this.m,
      T = (q) => [
        x + q[0] * X[0] + q[1] * Y[0] + q[2] * Z[0],
        y + q[0] * X[1] + q[1] * Y[1] + q[2] * Z[1],
        z + q[0] * X[2] + q[1] * Y[2] + q[2] * Z[2],
      ],
      D = (q) => [
        q[0] * X[0] + q[1] * Y[0] + q[2] * Z[0],
        q[0] * X[1] + q[1] * Y[1] + q[2] * Z[1],
        q[0] * X[2] + q[1] * Y[2] + q[2] * Z[2],
      ];
    this.m = was ? { T: (q) => was.T(T(q)), D: (q) => was.D(D(q)) } : { T, D };
    f(this);
    this.m = was;
    return this;
  }
  // what one bumps into or stands on, kept beside the picture for js/play/solid.js: an upright block, a slope of four corners, a pole
  get hard() {
    return (this.solid ??= { boxes: [], floors: [], kinds: [], posts: [] });
  }
  stop(x0, y0, z0, x1, y1, z1) {
    const T = this.m?.T ?? ((q) => q),
      D = this.m?.D ?? ((q) => q),
      c = T([(x0 + x1) / 2, 0, (z0 + z1) / 2]),
      d = D([1, 0, 0]);
    this.hard.boxes.push(c[0], c[2], Math.atan2(-d[2], d[0]), Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2, c[1] + y0, c[1] + y1);
    return this;
  }
  deck(q, kind = 0) {
    const [a, b, c, d] = q.map(this.m?.T ?? ((p) => p));
    this.hard.floors.push(...a, ...b, ...c, ...a, ...c, ...d);
    this.hard.kinds.push(kind, kind);
    return this;
  }
  pole(x, z, r, y0, y1) {
    const c = (this.m?.T ?? ((q) => q))([x, 0, z]);
    this.hard.posts.push(c[0], c[2], r, c[1] + y0, c[1] + y1);
    return this;
  }
  // a lamp that lights what is round it at night; kind 0: warm globes, 1: a white tube (lamps.js)
  shine(x, y, z, kind = 0) {
    const c = (this.m?.T ?? ((q) => q))([x, y, z]);
    (this.lamps ??= []).push(c[0], c[1], c[2], kind);
    return this;
  }
  v(q, n, s = 0, t = 0) {
    if (this.m) {
      q = this.m.T(q);
      n = this.m.D(n);
    }
    this.p.push(q[0], q[1], q[2]);
    this.n.push(Math.round(n[0] * 127), Math.round(n[1] * 127), Math.round(n[2] * 127), 0);
    this.c.push(this.col[0], this.col[1], this.col[2], this.light);
    this.k.push(this.kind, this.seed, this.slot, this.more);
    this.s.push(s, t);
    return this.at++;
  }
  // corners counter-clockwise seen from outside; S: [[s, t], ...] on the surface, or worked out in metres from the first corner
  face(q, S, N) {
    const n = N && !Array.isArray(N[0]) ? N : unit(cross(sub(q[1], q[0]), sub(q[q.length - 1], q[0])));
    if (!S) {
      const e = unit(sub(q[1], q[0])),
        f = cross(n, e);
      S = q.map((a) => {
        const d = sub(a, q[0]);
        return [d[0] * e[0] + d[1] * e[1] + d[2] * e[2], d[0] * f[0] + d[1] * f[1] + d[2] * f[2]];
      });
    }
    const a = this.at;
    q.forEach((p, i) => this.v(p, N && Array.isArray(N[0]) ? N[i] : n, S[i][0], S[i][1]));
    for (let i = 1; i + 1 < q.length; i++) this.i.push(a, a + i, a + i + 1);
    return this;
  }
  // from corner to corner; `open` lists the sides left out: any of 'x X y Y z Z' (small: the low side)
  box(x0, y0, z0, x1, y1, z1, open = '') {
    // the wrong way round it would be inside out
    if (x0 > x1) [x0, x1] = [x1, x0];
    if (y0 > y1) [y0, y1] = [y1, y0];
    if (z0 > z1) [z0, z1] = [z1, z0];
    const has = (k) => !open.includes(k);
    if (has('Z')) this.face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]); // prettier-ignore
    if (has('z')) this.face([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [[x1, y0], [x0, y0], [x0, y1], [x1, y1]]); // prettier-ignore
    if (has('X')) this.face([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [[z1, y0], [z0, y0], [z0, y1], [z1, y1]]); // prettier-ignore
    if (has('x')) this.face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [[z0, y0], [z1, y0], [z1, y1], [z0, y1]]); // prettier-ignore
    if (has('Y')) this.face([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]); // prettier-ignore
    if (has('y')) this.face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]); // prettier-ignore
    return this;
  }
  // round bar from a to b, n sides, thickness r (r2 at the far end); ends closed when `cap`
  rod(a, b, r, { n = 6, r2 = r, cap = false } = {}) {
    const d = unit(sub(b, a)),
      e = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      f = cross(d, e),
      L = Math.hypot(...sub(b, a)),
      o = this.at;
    for (let i = 0; i <= n; i++) {
      const w = (i / n) * 2 * Math.PI,
        N = [0, 1, 2].map((k) => e[k] * Math.cos(w) + f[k] * Math.sin(w)),
        u = (i / n) * 2 * Math.PI * r;
      this.v([0, 1, 2].map((k) => a[k] + N[k] * r), N, 0, u); // prettier-ignore
      this.v([0, 1, 2].map((k) => b[k] + N[k] * r2), N, L, u); // prettier-ignore
    }
    for (let i = 0; i < n; i++) {
      const q = o + i * 2;
      this.i.push(q, q + 2, q + 3, q, q + 3, q + 1);
    }
    if (cap)
      for (const [c, s, R] of [
        [a, -1, r],
        [b, 1, r2],
      ]) {
        // prettier-ignore
        const ring = [];
        for (let i = 0; i < n; i++) {
          const w = (i / n) * 2 * Math.PI * s;
          ring.push([0, 1, 2].map((k) => c[k] + (e[k] * Math.cos(w) + f[k] * Math.sin(w)) * R));
        }
        this.face(ring);
      }
    return this;
  }
  // a line of round bar through several points
  pipe(points, r, n = 6) {
    for (let i = 1; i < points.length; i++) this.rod(points[i - 1], points[i], r, { n });
    return this;
  }
  // wheel or drum: axle along z at (x, y), from z0 to z1. spin: turns with the way travelled (skin.js reads the place on the wheel from s, t)
  wheel(x, y, z0, z1, r, { n = 16, hub = 0 } = {}) {
    const o = [];
    for (let i = 0; i <= n; i++) {
      const w = (i / n) * 2 * Math.PI,
        c = Math.cos(w),
        s = Math.sin(w);
      o.push([c, s]);
    }
    for (let i = 0; i < n; i++) {
      const [a, b] = [o[i], o[i + 1]],
        P = (q, z, R = r) => [x + q[0] * R, y + q[1] * R, z],
        S = (q, R = r) => [q[0] * R, q[1] * R];
      this.face([P(a, z1), P(a, z0), P(b, z0), P(b, z1)], [S(a), S(a), S(b), S(b)], [[a[0], a[1], 0], [a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], 0]]); // prettier-ignore
      this.face([P(a, z1, hub), P(a, z1), P(b, z1), P(b, z1, hub)], [S(a, hub), S(a), S(b), S(b, hub)], [0, 0, 1]);
      this.face([P(b, z0, hub), P(b, z0), P(a, z0), P(a, z0, hub)], [S(b, hub), S(b), S(a), S(a, hub)], [0, 0, -1]);
    }
    return this;
  }
  // skin through rings of the same number of points ([[x, y, z], ...], counter-clockwise seen from +x), rounded where the angle allows
  loft(rings, { closed = true, sharp = 0.7, flip = false, uv = null } = {}) {
    const n = rings[0].length,
      m = closed ? n : n - 1,
      N = []; // normal of each piece
    for (let r = 0; r + 1 < rings.length; r++)
      for (let i = 0; i < m; i++) {
        const a = rings[r][i],
          b = rings[r][(i + 1) % n],
          c = rings[r + 1][(i + 1) % n],
          d = rings[r + 1][i];
        let q = cross(sub(c, a), sub(d, b));
        q = unit(q);
        N.push(flip ? q.map((v) => -v) : q);
      }
    const R = rings.length - 1,
      at = (r, i) => (r < 0 || r >= R || (!closed && (i < 0 || i >= m)) ? null : N[r * m + ((i + m) % m)]);
    const round = (own, r, i) => {
      // corner i of ring r: the pieces around it that are nearly in line with this one
      const s = [0, 0, 0];
      for (const q of [at(r - 1, i - 1), at(r - 1, i), at(r, i - 1), at(r, i)])
        if (q && q[0] * own[0] + q[1] * own[1] + q[2] * own[2] > sharp) for (let k = 0; k < 3; k++) s[k] += q[k];
      return s[0] || s[1] || s[2] ? unit(s) : own;
    };
    for (let r = 0; r < R; r++) {
      let t = 0;
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % n,
          q = [rings[r][i], rings[r][j], rings[r + 1][j], rings[r + 1][i]],
          own = at(r, i),
          l = Math.hypot(...sub(q[1], q[0]));
        if (l < 1e-6 && Math.hypot(...sub(q[2], q[3])) < 1e-6) continue;
        const M = [round(own, r, i), round(own, r, i + 1), round(own, r + 1, i + 1), round(own, r + 1, i)],
          S = uv ? uv(r, i, q) : [[q[0][0], t], [q[1][0], t + l], [q[2][0], t + l], [q[3][0], t]]; // prettier-ignore
        flip ? this.face([q[1], q[0], q[3], q[2]], [S[1], S[0], S[3], S[2]], [M[1], M[0], M[3], M[2]]) : this.face(q, S, M);
        t += l;
      }
    }
    return this;
  }
  // The side of a car: a wall along x with holes, following a profile y -> z. holes: [x0, y0, x1, y1]; rows: heights where the wall bends or
  // the colour changes, each [y, ink arguments from here up]. side 1: right, -1: left; `out` false: the inside of the wall
  wall(x0, x1, rows, zOf, holes, side, out = true) {
    const xs = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[2]])])]
        .filter((x) => x >= x0 && x <= x1)
        .sort((a, b) => a - b),
      base = rows.map((r) => r[0]),
      ys = [...new Set([...base, ...holes.flatMap((h) => [h[1], h[3]])])].filter((y) => y >= base[0] && y <= base[base.length - 1]).sort((a, b) => a - b), // prettier-ignore
      face = side * (out ? 1 : -1);
    for (let j = 0; j + 1 < ys.length; j++) {
      const y0 = ys[j],
        y1 = ys[j + 1],
        ym = (y0 + y1) / 2,
        row = rows.findLast((r) => r[0] <= ym);
      if (!row[1]) continue;
      this.ink(...row[1]);
      const z0 = zOf(y0) * side,
        z1 = zOf(y1) * side,
        slope = (zOf(y1) - zOf(y0)) / (y1 - y0),
        N = unit([0, -slope * (out ? 1 : -1), face]);
      let from = null;
      for (let i = 0; i + 1 < xs.length; i++) {
        const xm = (xs[i] + xs[i + 1]) / 2,
          open = holes.some((h) => xm > h[0] && xm < h[2] && ym > h[1] && ym < h[3]);
        if (!open && from === null) from = xs[i];
        if (from !== null && (open || i + 2 === xs.length)) {
          const a = from,
            b = open ? xs[i] : xs[i + 1],
            q = [[a, y0, z0], [b, y0, z0], [b, y1, z1], [a, y1, z1]], // prettier-ignore
            S = q.map((p) => [p[0], p[1]]);
          face > 0 ? this.face(q, S, N) : this.face([q[1], q[0], q[3], q[2]], [S[1], S[0], S[3], S[2]], N);
          from = null;
        }
      }
    }
    return this;
  }
  // the four narrow sides of a hole in a wall, from the outer skin to the inner one
  reveal([x0, y0, x1, y1], zOut, zIn, side) {
    const P = (x, y, o) => [x, y, (o ? zOut(y) : zIn(y)) * side],
      f = (a, b) => {
        const q = [P(...a, 1), P(...b, 1), P(...b, 0), P(...a, 0)];
        this.face(side > 0 ? q.reverse() : q);
      };
    f([x1, y0], [x0, y0]);
    f([x0, y1], [x1, y1]);
    f([x0, y0], [x0, y1]);
    f([x1, y1], [x1, y0]);
    return this;
  }
  // a pane or a flat cloth: four corners, seen from both sides (the material draws both)
  sheet(a, b, c, d, S) {
    return this.face([a, b, c, d], S);
  }
  // takes everything of another shape over, moved by x, y, z
  add(o, x = 0, y = 0, z = 0) {
    const a = this.at;
    for (let i = 0; i < o.p.length; i += 3) this.p.push(o.p[i] + x, o.p[i + 1] + y, o.p[i + 2] + z);
    for (const k of ['n', 'c', 'k', 's']) for (const v of o[k]) this[k].push(v);
    for (const v of o.i) this.i.push(v + a);
    this.at += o.at;
    return this;
  }
  // -> plain arrays for the card
  arrays() {
    return {
      at: this.at,
      position: new Float32Array(this.p),
      normal: new Int8Array(this.n),
      aC: new Uint8Array(this.c),
      aK: new Uint8Array(this.k),
      aS: new Float32Array(this.s),
      index: this.at > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i),
    };
  }
}

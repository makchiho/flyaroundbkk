// Bodies of one piece. A trunk and its limbs are given as fields (how far is a point from the skin?), which flow into one another where they
// meet, and a net of triangles is laid over the whole: shoulders without a seam, fingers that grow out of a palm. Pure sums, for the smith.
// image.js holds the bodies of the images of the Buddha that are made with it.
import { curve } from './mesh.js';
import { M } from './mats.js';
import { keep } from './keep.js';
import { thin } from '../karst-thin.js';
const { min, max, abs, hypot, ceil, sqrt, round, log } = Math;
const woven = keep(() => new WeakMap()); // body -> size of the cells -> its net
const SPARE = 0.08; // of a cell: how far the skin may move when corners are taken out of a net
/** a limb along points [x, y, z, radius], bent smoothly: a list of straight pieces that narrow */
export const limb = (pts, fine = 5) => {
  const C = pts.length > 2 ? curve(pts, fine) : pts;
  return C.slice(1).map((b, i) => [...C[i], ...b]);
};
export const flip = (pieces) => pieces.map(([a, b, c, r, d, e, f, s]) => [-a, b, c, r, -d, e, f, s]);
// two fields made one, with a soft seam k wide
const soft = (a, b, k) => {
  const h = k - abs(a - b);
  return min(a, b) - (h > 0 ? (h * h) / (4 * k) : 0);
};
/** a trunk of rings [height, half width, half depth, middle in depth]; sq: 2 round, more: squarer. along 'x': it lies, and its rings are
 *  [x, half depth, half height, middle height]. warp(y) shifts it sideways */
export function trunk(S, { sq = 2.3, along = 'y', warp } = {}) {
  const C = curve(S, 6), n = 96, y0 = C[0][0], y1 = C[C.length - 1][0], T = new Float32Array((n + 1) * 3), lies = along === 'x'; // prettier-ignore
  for (let i = 0, j = 0; i <= n; i++) {
    const y = y0 + ((y1 - y0) * i) / n;
    while (j < C.length - 2 && C[j + 1][0] < y) j++;
    const t = min(1, max(0, (y - C[j][0]) / (C[j + 1][0] - C[j][0] || 1)));
    for (let k = 0; k < 3; k++) T[i * 3 + k] = C[j][k + 1] + (C[j + 1][k + 1] - C[j][k + 1]) * t;
  }
  const f = (X, Y, Z) => {
    let x = lies ? Z : X, y = lies ? X : Y, z = lies ? Y : Z; // prettier-ignore
    const q = min(n - 1e-3, max(0, ((y - y0) / (y1 - y0)) * n)), i = q | 0, t = q - i, k = i * 3, a = T[k] + (T[k + 3] - T[k]) * t, b = T[k + 1] + (T[k + 4] - T[k + 1]) * t; // prettier-ignore
    z -= T[k + 2] + (T[k + 5] - T[k + 2]) * t;
    if (warp) x -= warp(y);
    const u = ((abs(x) / a) ** sq + (abs(z) / b) ** sq) ** (1 / sq), d = u < 1e-4 ? -min(a, b) : hypot(x, z) * (1 - 1 / u), o = y < y0 ? y0 - y : y > y1 ? y - y1 : 0; // prettier-ignore
    return o ? (d > 0 ? hypot(d, o) : o) : d;
  };
  const w = 1.4 * max(...S.map((s) => max(s[1], s[2]) + abs(s[3]))) + 0.03;
  f.box = lies ? [y0, -w, -w, y1, w, w] : [-w, y0, -w, w, y1, w];
  return f;
}
function pieces(L, k) {
  const n = L.length, A = new Float32Array(n * 9); // prettier-ignore
  L.forEach(([ax, ay, az, r, bx, by, bz, s], i) => A.set([ax, ay, az, bx - ax, by - ay, bz - az, r, s - r, 1 / ((bx - ax) ** 2 + (by - ay) ** 2 + (bz - az) ** 2 || 1)], i * 9)); // prettier-ignore
  const f = (x, y, z) => {
    let d = 9;
    for (let i = 0; i < n * 9; i += 9) {
      const X = x - A[i], Y = y - A[i + 1], Z = z - A[i + 2], u = A[i + 3], v = A[i + 4], w = A[i + 5]; // prettier-ignore
      const t = min(1, max(0, (X * u + Y * v + Z * w) * A[i + 8])), p = X - u * t, q = Y - v * t, r = Z - w * t; // prettier-ignore
      d = soft(d, sqrt(p * p + q * q + r * r) - A[i + 6] - A[i + 7] * t, k);
    }
    return d;
  };
  f.loose = (n * k) / 4; // so much nearer than its box the seams may bring it
  f.box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (const p of L)
    for (const o of [0, 4])
      for (let e = 0; e < 3; e++) {
        f.box[e] = min(f.box[e], p[o + e] - p[o + 3]);
        f.box[e + 3] = max(f.box[e + 3], p[o + e] + p[o + 3]);
      }
  return f;
}
/** A body of groups, each joined to those before it. A group: { of: a trunk, or pieces as limb() gives them, k: how softly the pieces flow into
 *  one another (as good as nothing along one bent limb, or it swells at every joint; 0.03 where limbs cross), join: how softly the group flows into the rest: one width, or [from height, to height, width below, width above], so that an arm
 *  grows into the shoulder and not into the ribs }. floor: it sits on level ground there. Keep a body for good: its nets are used again */
export class Flesh {
  constructor(groups, { floor = null } = {}) {
    this.floor = floor;
    this.G = groups.map(({ of, k = 0.0008, join = 0.03 }) => ({ f: typeof of === 'function' ? of : pieces(of, k), join }));
    this.box = [0, 1, 2, 3, 4, 5].map((e) => (e < 3 ? min : max)(...this.G.map((g) => g.f.box[e])));
    // where groups flow together the skin lies a little outside of both
    const out = 0.3 * max(0, ...groups.map(({ join = 0.03, k = 0 }) => max(k, ...[join].flat().slice(-2))));
    this.box = this.box.map((q, e) => q + (e < 3 ? -out : out));
    if (floor !== null) this.box[1] = max(this.box[1], floor);
  }
  at(x, y, z) {
    const { G } = this;
    let d = G[0].f(x, y, z);
    for (let i = 1; i < G.length; i++) {
      const j = G[i].join,
        f = G[i].f,
        b = f.box, // prettier-ignore
        k = typeof j === 'number' ? j : j[2] + (j[3] - j[2]) * min(1, max(0, (y - j[0]) / (j[1] - j[0])));
      // a group whose box is further away than that changes nothing here, and most are
      const far = d + k + (f.loose ?? 0), X = max(b[0] - x, 0, x - b[3]), Y = max(b[1] - y, 0, y - b[4]), Z = max(b[2] - z, 0, z - b[5]); // prettier-ignore
      if (far <= 0 || X * X + Y * Y + Z * Z < far * far) d = soft(d, f(x, y, z), k);
    }
    return this.floor === null ? d : max(d, this.floor - y);
  }
  // how much nearer group a is than the groups of list b: more than 0 on a itself
  nearer(p, a, b) {
    const d = this.G[a].f(...p);
    return min(...b.map((i) => this.G[i].f(...p) - d));
  }
  slope(x, y, z, e = 0.003) {
    const a = this.at(x + e, y, z) - this.at(x - e, y, z), b = this.at(x, y + e, z) - this.at(x, y - e, z), c = this.at(x, y, z + e) - this.at(x, y, z - e), l = hypot(a, b, c) || 1; // prettier-ignore
    return [a / l, b / l, c / l];
  }
  /** the point of the skin nearest to x, y, z, lifted by `up`: for hems and folds that lie on it */
  on(x, y, z, up = 0) {
    for (let i = 0; i < 10; i++) {
      const d = (this.at(x, y, z) - up) * 0.9;
      if (abs(d) < 1e-4) break;
      const n = this.slope(x, y, z);
      ((x -= n[0] * d), (y -= n[1] * d), (z -= n[2] * d));
    }
    return [x, y, z];
  }
  /** the net over cells of size s: { P, N corners and normals, A how open to the sky, I three to a triangle } */
  net(s) {
    s = 1.2 ** round(log(s) / log(1.2)); // few sizes, so that nets are used again
    const all = woven();
    if (!all.has(this)) all.set(this, new Map());
    const nets = all.get(this);
    if (!nets.has(s)) nets.set(s, this.weave(s));
    return nets.get(s);
  }
  weave(s) {
    const B = this.box, o = [0, 1, 2].map((e) => B[e] - 1.5 * s), n = [0, 1, 2].map((e) => ceil((B[e + 3] - B[e]) / s) + 4), X = n[0], XY = n[0] * n[1], F = new Float32Array(XY * n[2]).fill(9), K = 6; // prettier-ignore
    // whole blocks far from the skin are left out
    for (let c = 0; c < n[2]; c += K)
      for (let b = 0; b < n[1]; b += K)
        for (let a = 0; a < n[0]; a += K) {
          const m = ((K - 1) / 2) * s, d = this.at(o[0] + a * s + m, o[1] + b * s + m, o[2] + c * s + m), far = abs(d) > 2.34 * (m + s); // prettier-ignore
          for (let k = c; k < min(c + K, n[2]); k++)
            for (let j = b; j < min(b + K, n[1]); j++)
              for (let i = a; i < min(a + K, n[0]); i++) F[i + X * j + XY * k] = far ? d : this.at(o[0] + i * s, o[1] + j * s, o[2] + k * s); // prettier-ignore
        }
    const V = new Int32Array(F.length).fill(-1), P = [], N = [], A = [], I = [], C = [0, 1, X, X + 1, XY, XY + 1, XY + X, XY + X + 1], E = []; // prettier-ignore
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
    for (let k = 0; k + 1 < n[2]; k++)
      for (let j = 0; j + 1 < n[1]; j++)
        for (let i = 0; i + 1 < n[0]; i++) {
          const at = i + X * j + XY * k, out = F[at] > 0; // prettier-ignore
          if (C.every((c) => F[at + c] > 0 === out)) continue;
          let m = 0, x = 0, y = 0, z = 0; // prettier-ignore
          for (const [a, b] of E) {
            const p = F[at + C[a]], q = F[at + C[b]]; // prettier-ignore
            if (p > 0 === q > 0) continue;
            const t = p / (p - q);
            m++;
            x += (a & 1) + ((b & 1) - (a & 1)) * t;
            y += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
            z += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
          }
          ((x = o[0] + (i + x / m) * s), (y = o[1] + (j + y / m) * s), (z = o[2] + (k + z / m) * s));
          // the corner slides onto the true skin
          const g = this.slope(x, y, z, min(0.003, s * 0.4)), d = max(-s, min(s, this.at(x, y, z))) * 0.9; // prettier-ignore
          ((x -= g[0] * d), (y -= g[1] * d), (z -= g[2] * d));
          V[at] = P.length / 3;
          P.push(x, y, z);
          N.push(...g);
          A.push(min(1, max(0.25, 0.25 + 0.75 * (this.at(x + g[0] * 0.05, y + g[1] * 0.05, z + g[2] * 0.05) / 0.045))));
        }
    const l = (p, q) => hypot(P[p * 3] - P[q * 3], P[p * 3 + 1] - P[q * 3 + 1], P[p * 3 + 2] - P[q * 3 + 2]);
    const face = (a, b, c, d, turn) => {
      if (min(a, b, c, d) < 0) return;
      if (turn) [b, d] = [d, b];
      // cut along the shorter way across
      l(a, c) <= l(b, d) ? I.push(a, b, c, a, c, d) : I.push(a, b, d, b, c, d);
    };
    for (let k = 1; k + 1 < n[2]; k++)
      for (let j = 1; j + 1 < n[1]; j++)
        for (let i = 1; i + 1 < n[0]; i++) {
          const at = i + X * j + XY * k, out = F[at] > 0; // prettier-ignore
          if (out !== F[at + 1] > 0) face(V[at - X - XY], V[at - XY], V[at], V[at - X], out);
          if (out !== F[at + X] > 0) face(V[at - 1 - XY], V[at - 1], V[at], V[at - XY], out);
          if (out !== F[at + XY] > 0) face(V[at - 1 - X], V[at - X], V[at], V[at - 1], out);
        }
    // a chest or a thigh needs fewer corners than a finger
    const t = thin({ n: A.length, P, N, I }, s * SPARE);
    return {
      P: Float32Array.from(t.P),
      N: Float32Array.from(t.N),
      A: Float32Array.from(t.K, (k) => A[k]),
      I: Uint32Array.from(t.I),
    };
  }
}
// the borders of a region, handed over as many short pieces, as lines from end to end
function chains(cuts) {
  const at = new Map(), name = (c) => (typeof c === 'number' ? c : `(${[name(c[0]), name(c[1])].sort()})`); // prettier-ignore
  for (const [a, b] of cuts)
    for (const [p, q] of [[a, b], [b, a]]) at.set(name(p), [...(at.get(name(p)) || []), q]); // prettier-ignore
  const seen = new Set(), out = []; // prettier-ignore
  const walk = (from) => {
    const line = [from];
    seen.add(name(from));
    for (let c = from; ;) {
      c = at.get(name(c)).find((q) => !seen.has(name(q)));
      if (!c) return line;
      seen.add(name(c));
      line.push(c);
    }
  };
  const ends = cuts.flat().sort((a, b) => at.get(name(a)).length - at.get(name(b)).length);
  for (const c of ends) if (!seen.has(name(c))) out.push({ line: walk(c), closed: at.get(name(c)).length > 1 });
  return out;
}
// Cloth with folds. The net has long triangles where the body is flat, and on them the way the folds run (g.folds) would bend at every edge:
// an edge is halved while its middle is out by more than a tenth of a fold. Only its two ends decide that, so both sides of it agree
function robe(g, sides, up, least) {
  const seen = new Map(), mids = new Map(); // prettier-ignore
  const corner = (p, n, a) => {
    const id = p.map((v) => Math.round(v * 2e4)).join();
    if (!seen.has(id)) seen.set(id, { p, n, a, f: g.folds(p), id, k: -1 });
    return seen.get(id);
  };
  const half = (a, b) => {
    const id = a.id < b.id ? a.id + ' ' + b.id : b.id + ' ' + a.id;
    if (mids.has(id)) return mids.get(id);
    const d = hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]), mix = (s, t) => s.map((v, k) => (v + t[k]) / 2); // prettier-ignore
    let m = null;
    if (d > least) {
      const p = mix(a.p, b.p), f = g.folds(p); // prettier-ignore
      // (times the depth in the middle: where one way of the folds jumps to the other there are none, and nothing to halve for)
      if (abs(f[0] - (a.f[0] + b.f[0]) / 2) * f[2] > 0.018 || abs(f[2] - (a.f[2] + b.f[2]) / 2) > 0.12) {
        const n = mix(a.n, b.n), l = hypot(...n) || 1; // prettier-ignore
        m = corner(p, n.map((v) => v / l), (a.a + b.a) / 2); // prettier-ignore
      }
    }
    mids.set(id, m);
    return m;
  };
  const put = (c) => {
    if (c.k >= 0) return c.k;
    const keep = g.x, [u, w, much] = c.f; // prettier-ignore
    g.x = [0, 255 * max(much, 0.03)]; // never none: the shader would draw the weave there, with u and w that are no metres
    c.k = g.v(c.p.map((v, k) => v + c.n[k] * up), c.n, u, w, undefined, c.a); // prettier-ignore
    g.x = keep;
    return c.k;
  };
  // the longest of the edges that need it is halved, then both parts are looked at again; ten times at most, a sliver could go on for ever
  const long = (a, b) => (half(a, b) ? hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]) : 0);
  const side = (a, b, c, times) => {
    if (a === b || b === c || c === a) return;
    const x = long(a, b), y = long(b, c), z = long(c, a), l = max(x, y, z); // prettier-ignore
    if (!l || !times) return void g.face(put(a), put(b), put(c));
    if (l === y && l > x) [a, b, c] = [b, c, a];
    else if (l > x) [a, b, c] = [c, a, b];
    const m = half(a, b);
    (side(a, m, c, times - 1), side(m, b, c, times - 1));
  };
  for (const L of sides) {
    const c = L.map((q) => corner(...q));
    for (let i = 2; i < c.length; i++) side(c[0], c[i - 1], c[i], 10);
  }
}
/** Lays the net of a body over the frame in use. paint: [[dip, where, up = 0], ...]: dip() sets the ink, where(p) is more than 0 in the region
 *  meant for it, up lifts it off the skin; what no region wants goes to the last one, which has no `where`. The seams between regions are cut
 *  clean, and edge(line, closed, r) is told of each: points on the skin at the border of region r, for a hem */
export function lay(g, body, cell, paint, edge) {
  const { P, N, A, I } = body.net(cell), n = A.length, m = g.m, size = hypot(m[0], m[1], m[2]), lists = paint.map(() => []), cuts = paint.map(() => []); // prettier-ignore
  const S = paint.slice(0, -1).map(([, where]) => {
    const s = new Float32Array(n);
    for (let i = 0; i < n; i++) s[i] = where([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]);
    return s;
  });
  // a corner is a number, or [corner, corner, share] on the way between two
  // where the border crosses the edge from a to b: `where` is the least of several rules, so its two ends do not tell; it is looked for
  const cross = (r, a, b, wa, wb) => {
    if (typeof a !== 'number' || typeof b !== 'number') return wa / (wa - wb);
    if (a > b) return 1 - cross(r, b, a, wb, wa); // the same spot from both sides
    let lo = 0, hi = 1; // prettier-ignore
    for (let i = 0; i < 9; i++) {
      const t = (lo + hi) / 2, q = [0, 1, 2].map((k) => P[a * 3 + k] + (P[b * 3 + k] - P[a * 3 + k]) * t); // prettier-ignore
      paint[r][1](q) > 0 === wa > 0 ? (lo = t) : (hi = t);
    }
    return (lo + hi) / 2;
  };
  const worth = (s, c) => (typeof c === 'number' ? s[c] : worth(s, c[0]) * (1 - c[2]) + worth(s, c[1]) * c[2]);
  for (let i = 0; i < I.length; i += 3) {
    let rest = [I[i], I[i + 1], I[i + 2]];
    for (let r = 0; r < S.length && rest.length; r++) {
      const w = rest.map((c) => worth(S[r], c));
      if (w.every((q) => q > 0)) (lists[r].push(rest), (rest = []));
      else if (w.some((q) => q > 0)) {
        const a = [], b = []; // prettier-ignore
        rest.forEach((c, k) => {
          const l = (k + 1) % rest.length;
          (w[k] > 0 ? a : b).push(c);
          if (w[k] > 0 === w[l] > 0) return;
          const cut = [c, rest[l], cross(r, c, rest[l], w[k], w[l])];
          (a.push(cut), b.push(cut));
        });
        (lists[r].push(a), (rest = b));
        const c = a.filter((q) => typeof q !== 'number' && b.includes(q));
        if (c.length === 2) cuts[r].push(c);
      }
    }
    if (rest.length) lists[S.length].push(rest);
  }
  const read = (T, w, c) => {
    if (typeof c === 'number') return w === 3 ? [T[c * 3], T[c * 3 + 1], T[c * 3 + 2]] : [T[c]];
    const a = read(T, w, c[0]), b = read(T, w, c[1]); // prettier-ignore
    return a.map((q, k) => q + (b[k] - q) * c[2]);
  };
  const put = (c, up) => {
    const q = read(N, 3, c), p = read(P, 3, c).map((v, k) => v + q[k] * up); // prettier-ignore
    const k = size / g.big; // real metres, unless v() sees to it
    return g.v(p, q, (p[0] + 0.55 * p[2]) * k, (p[1] - 0.6 * p[2]) * k, undefined, read(A, 1, c)[0]);
  };
  paint.forEach(([dip, , up = 0], r) => {
    if (!lists[r].length) return;
    dip();
    if (g.folds && g.c[3] === M.cloth) return robe(g, lists[r].map((L) => L.map((c) => [read(P, 3, c), read(N, 3, c), read(A, 1, c)[0]])), up, cell * 0.3); // prettier-ignore
    const seen = new Int32Array(n).fill(-1);
    for (const L of lists[r]) {
      const k = L.map((c) => (typeof c !== 'number' ? put(c, up) : seen[c] < 0 ? (seen[c] = put(c, up)) : seen[c]));
      for (let i = 2; i < k.length; i++) g.face(k[0], k[i - 1], k[i]);
    }
  });
  if (edge) cuts.forEach((c, r) => c.length && chains(c).forEach((l) => edge(l.line.map((q) => read(P, 3, q)), l.closed, r))); // prettier-ignore
  return g;
}

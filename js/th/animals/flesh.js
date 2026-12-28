// From the description of a kind of animal (kinds/*.js) to what the graphics card draws: skin in three levels of detail, each point tied to
// the bones it follows, eyes, horns and claws, and close up a coat of single hairs or feathers. Pure numbers: worker, page or Node.
//
// A point: pos 3 floats; nor 4 bytes (normal, share of open sky); col 4 bytes: how much of the saddle, belly and point colours goes over the
// base colour (four colours that each animal brings along), and the matter; ski 4 bytes: a colour of its own (as square roots) and how much
// of it covers the coat; bon, wei 4 bytes each; aux 2 floats;
// flo 4 bytes: which way the hair lies
// Matter: 0 skin with its coat: aux.x is how wet it shines   1 eye: aux is where on the ball, seen along the gaze   2 horn, beak, claw
//         4 a hair of the coat: aux.x runs from 0 at the root to 1 at the tip   6 feather: aux across (-1 to 1) and along
import { Body, net, tighten, thin, clamp, ss, mix } from './field.js';
export const MATTER = { coat: 0, eye: 1, horn: 2, hair: 4, feather: 6 };
const hyp = Math.hypot,
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = (a) => {
    const l = hyp(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
export const dice = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;

// ---- which bones a point follows ----
class Ties {
  constructor(B) {
    this.B = B;
    const n = B.names.length;
    // steps from bone to bone along the skeleton
    this.far = Array.from({ length: n }, (_, a) => {
      const d = new Array(n).fill(99);
      d[a] = 0;
      for (let go = true; go;) {
        go = false;
        for (let i = 0; i < n; i++)
          if (B.up[i] >= 0) {
            const p = B.up[i];
            if (d[p] + 1 < d[i]) ((d[i] = d[p] + 1), (go = true));
            if (d[i] + 1 < d[p]) ((d[p] = d[i] + 1), (go = true));
          }
      }
      return d;
    });
  }
  // weights of all bones into W (length: number of bones); answers the part that is nearest
  of(x, y, z, W) {
    const B = this.B,
      zz = Math.abs(z),
      flip = z < 0;
    let best = 1e9,
      who = 0;
    const D = [];
    for (let i = 0; i < B.n; i++) {
      if (B.C[i]) continue;
      const d = B.one(i, x, y, zz);
      D.push([i, d]);
      if (d < best) [best, who] = [d, i];
    }
    W.fill(0);
    const own = B.parts[who].bone;
    for (const [i, d] of D) {
      const b = B.parts[i].bone;
      if (this.far[own][b] > 2) continue;
      const w = Math.exp(-(d - best) / (B.parts[i].soft ?? 0.22 * Math.min(B.parts[i].r, 0.5)));
      const k = flip ? B.twin[b] : b;
      if (w > W[k]) W[k] = w;
    }
    // near the middle both sides pull
    if (zz < 0.012 * B.size)
      for (let k = 0; k < W.length; k++)
        if (B.twin[k] > k) {
          const m = (W[k] + W[B.twin[k]]) / 2,
            t = zz / (0.012 * B.size);
          const a = W[k],
            c = W[B.twin[k]];
          W[k] = mix(m, a, t);
          W[B.twin[k]] = mix(m, c, t);
        }
    let s = 0;
    for (const w of W) s += w;
    for (let k = 0; k < W.length; k++) W[k] /= s;
    return who;
  }
}
// weights on a fine net are evened out along the skin, and found again from there for the coarser ones
function tie(B, M) {
  const T = new Ties(B),
    n = M.P.length / 3,
    nb = B.names.length,
    W = new Float32Array(n * nb),
    w = new Float64Array(nb),
    who = new Int16Array(n);
  for (let i = 0; i < n; i++) {
    who[i] = T.of(M.P[i * 3], M.P[i * 3 + 1], M.P[i * 3 + 2], w);
    W.set(w, i * nb);
  }
  const deg = new Float32Array(n),
    S = new Float32Array(n * nb);
  for (let turn = 0; turn < 4; turn++) {
    S.fill(0);
    deg.fill(0);
    for (let f = 0; f < M.I.length; f += 3)
      for (let k = 0; k < 3; k++) {
        const a = M.I[f + k],
          b = M.I[f + ((k + 1) % 3)];
        deg[a]++;
        for (let q = 0; q < nb; q++) S[a * nb + q] += W[b * nb + q];
      }
    for (let i = 0; i < n; i++)
      for (let q = 0; q < nb; q++) W[i * nb + q] = W[i * nb + q] * 0.4 + (S[i * nb + q] / (deg[i] || 1)) * 0.6;
  }
  // squares of a grid, to find the nearest point again
  const h = B.size * 0.03,
    G = new Map(),
    key = (x, y, z) => ((Math.floor(x / h) + 512) * 1024 + Math.floor(y / h) + 512) * 1024 + Math.floor(z / h) + 512;
  for (let i = 0; i < n; i++) {
    const k = key(M.P[i * 3], M.P[i * 3 + 1], M.P[i * 3 + 2]);
    G.has(k) ? G.get(k).push(i) : G.set(k, [i]);
  }
  return {
    nb,
    near(x, y, z) {
      let best = 1e9,
        at = 0;
      for (let r = 1; r < 4 && best > 1e8; r++)
        for (let a = -r; a <= r; a++)
          for (let b = -r; b <= r; b++)
            for (let c = -r; c <= r; c++) {
              const L = G.get(key(x + a * h, y + b * h, z + c * h));
              if (L)
                for (const i of L) {
                  const d = (M.P[i * 3] - x) ** 2 + (M.P[i * 3 + 1] - y) ** 2 + (M.P[i * 3 + 2] - z) ** 2;
                  if (d < best) [best, at] = [d, i];
                }
            }
      return at;
    },
    W,
    who,
  };
}
// the four strongest, as bytes that add up to 255
const four = (W, o, nb, bon, wei) => {
  const T = [];
  for (let k = 0; k < nb; k++) if (W[o + k] > 0.012) T.push([W[o + k], k]);
  T.sort((a, b) => b[0] - a[0]);
  T.length = Math.min(T.length, 4);
  const s = T.reduce((a, t) => a + t[0], 0);
  let left = 255;
  const b = [0, 0, 0, 0],
    w = [0, 0, 0, 0];
  T.forEach((t, i) => {
    b[i] = t[1];
    w[i] = Math.round((t[0] / s) * 255);
    left -= w[i];
  });
  w[0] += left;
  bon.push(...b);
  wei.push(...w);
};

// ---- the sculptor's bench: skin, and everything put on it ----
export class Flesh {
  constructor(B) {
    this.B = B;
    this.fine = 0; // level of detail in the making
    this.reset();
  }
  reset() {
    this.pos = [];
    this.nor = [];
    this.col = [];
    this.ski = [];
    this.bon = [];
    this.wei = [];
    this.aux = [];
    this.flo = [];
    this.ind = [];
    this.ink([1, 1, 1], 2);
  }
  // what follows is feathers or hair in the colours of the coat: shares of saddle, belly, points
  coat(over, m = MATTER.feather) {
    this.c = null;
    this.over = over;
    this.matter = m;
    return this;
  }
  ink(c, m = this.matter) {
    this.c = typeof c === 'number' ? [((c >> 16) / 255) ** 2.2, (((c >> 8) & 255) / 255) ** 2.2, ((c & 255) / 255) ** 2.2] : c;
    this.matter = m;
    return this;
  }
  // tie: [[bone, share], ...] or a name
  tied(t) {
    if (typeof t === 'string') t = [[t, 1]];
    const b = [0, 0, 0, 0],
      w = [0, 0, 0, 0];
    t.forEach(([n, s], i) => {
      b[i] = typeof n === 'number' ? n : this.B.no[n];
      if (b[i] === undefined) throw new Error('no bone ' + n);
      w[i] = Math.round(s * 255);
    });
    w[0] += 255 - w[0] - w[1] - w[2] - w[3];
    this.b = b;
    this.w = w;
    return this;
  }
  point(p, n, u = 0, v = 0, ao = 1, c = this.c, m = this.matter, b = this.b, w = this.w, over = this.over, own = c ? 1 : 0) {
    this.pos.push(p[0], p[1], p[2]);
    this.nor.push(...[0, 1, 2].map((k) => Math.round(clamp(n[k], -1, 1) * 127)), Math.round(clamp(ao) * 127));
    this.col.push(...(over || [0, 0, 0]).map((q) => Math.round(clamp(q) * 255)), m);
    // square roots spend the bytes where the eye looks
    this.ski.push(...(c || [0, 0, 0]).map((q) => Math.round(Math.sqrt(clamp(q)) * 255)), Math.round(own * 255));
    this.bon.push(...b);
    this.wei.push(...w);
    this.aux.push(u, v);
    this.flo.push(0, 0, 0, 0);
    return this.pos.length / 3 - 1;
  }
  // rows of points, P[i][j]; f(i, j) -> [u, v]; loop: the last column is the first
  sheet(P, { uv = () => [0, 0], out = null, flat = false, ties = null, both = false } = {}) {
    const R = P.length,
      C = P[0].length,
      ids = [];
    let sum = 0;
    const Ns = P.map((r, i) =>
      r.map((p, j) => {
        const loop = hyp(r[0][0] - r[C - 1][0], r[0][1] - r[C - 1][1], r[0][2] - r[C - 1][2]) < 1e-7,
          a = P[Math.min(i + 1, R - 1)][j],
          b = P[Math.max(i - 1, 0)][j],
          c = r[j < C - 1 ? j + 1 : loop ? 1 : j],
          d = r[j ? j - 1 : loop ? C - 2 : 0];
        let n = cross([a[0] - b[0], a[1] - b[1], a[2] - b[2]], [c[0] - d[0], c[1] - d[1], c[2] - d[2]]);
        if (hyp(...n) < 1e-12) {
          // an end drawn together to a point
          const q = P[i ? i - 1 : 1];
          n = [p[0] - (q[0][0] + q[C >> 1][0]) / 2, p[1] - (q[0][1] + q[C >> 1][1]) / 2, p[2] - (q[0][2] + q[C >> 1][2]) / 2];
          n.pole = true;
        }
        const m = unit(n);
        m.pole = n.pole;
        return m;
      }),
    );
    const mid = out && typeof out !== 'number' ? out : P.flat().reduce((a, p) => [a[0] + p[0] / (R * C), a[1] + p[1] / (R * C), a[2] + p[2] / (R * C)], [0, 0, 0]); // prettier-ignore
    if (typeof out === 'number') sum = out;
    else
      P.forEach((r, i) => {
        const c = flat ? mid : r.reduce((a, p) => [a[0] + p[0] / C, a[1] + p[1] / C, a[2] + p[2] / C], [0, 0, 0]);
        r.forEach((p, j) => Ns[i][j].pole || (sum += Ns[i][j][0] * (p[0] - (out ? mid : c)[0]) + Ns[i][j][1] * (p[1] - (out ? mid : c)[1]) + Ns[i][j][2] * (p[2] - (out ? mid : c)[2]))); // prettier-ignore
      });
    const s = sum < 0 ? -1 : 1;
    for (const side of both ? [1, -1] : [1]) {
      P.forEach((r, i) =>
        r.forEach((p, j) => {
          if (ties) this.tied(ties(i, j));
          const n = Ns[i][j],
            k = n.pole ? 1 : s * side;
          ids[i * C + j] = this.point(p, [n[0] * k, n[1] * k, n[2] * k], ...uv(i, j));
        }),
      );
      for (let i = 0; i < R - 1; i++)
        for (let j = 0; j < C - 1; j++) {
          const [a, b, c, d] = [ids[i * C + j], ids[i * C + j + 1], ids[(i + 1) * C + j + 1], ids[(i + 1) * C + j]];
          for (const [p, q, r] of [
            [a, b, c],
            [a, c, d],
          ]) {
            const g = (x, y) => hyp(this.pos[x * 3] - this.pos[y * 3], this.pos[x * 3 + 1] - this.pos[y * 3 + 1], this.pos[x * 3 + 2] - this.pos[y * 3 + 2]); // prettier-ignore
            if (g(p, q) < 1e-7 || g(q, r) < 1e-7 || g(p, r) < 1e-7) continue;
            s * side > 0 ? this.ind.push(p, r, q) : this.ind.push(p, q, r);
          }
        }
    }
    return this;
  }
  // a rod with a round or flattened section along points [x, y, z, radius]; up: which way the second radius points, sq: its share
  tube(P, seg = 7, { sq = 1, up = [0, 1, 0], ties = null, uv } = {}) {
    let L = [0];
    for (let i = 1; i < P.length; i++)
      L.push(L[i - 1] + hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]));
    const rows = P.map((p, i) => {
      const a = P[Math.max(i - 1, 0)],
        b = P[Math.min(i + 1, P.length - 1)],
        t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]),
        e = unit(cross(up, t)),
        f = cross(t, e);
      return Array.from({ length: seg + 1 }, (_, j) => {
        const w = (j / seg) * 2 * Math.PI,
          c = Math.cos(w) * p[3],
          s = Math.sin(w) * p[3] * sq;
        return [p[0] + e[0] * c + f[0] * s, p[1] + e[1] * c + f[1] * s, p[2] + e[2] * c + f[2] * s];
      });
    });
    const tot = L[L.length - 1] || 1;
    return this.sheet(rows, { ties, uv: uv || ((i, j) => [j / seg, L[i] / tot]) });
  }
  // a body along x out of cross sections [x, y of the middle, up, down, half width, how square]; bones: [[name, x], ...] from head to tail,
  // between which every point is shared; over(i 0..1 from head to tail, angle 0 top .. 1 bottom) -> shares of the colours
  loft(S, seg, bones, { over = () => [0, 0, 0], own = null, matter = 0, skin = null, flow = [-1, 0, 0], swell = null } = {}) {
    const n = S.length,
      tie = (x) => {
        for (let k = 0; k < bones.length - 1; k++) {
          const [a, xa] = bones[k],
            [b, xb] = bones[k + 1];
          if ((x - xa) * (x - xb) <= 0) {
            const t = (x - xa) / (xb - xa || 1);
            return [[a, 1 - t], [b, t]]; // prettier-ignore
          }
        }
        return [[(x - bones[0][1]) * (bones.at(-1)[1] - bones[0][1]) < 0 ? bones[0][0] : bones.at(-1)[0], 1]];
      },
      k0 = this.pos.length / 3,
      P = S.map(([x, y, up, dn, w, sq = 1]) =>
        Array.from({ length: seg + 1 }, (_, j) => {
          const a = (j / seg) * 2 * Math.PI,
            c = Math.cos(a),
            s = Math.sin(a),
            f = (q) => Math.sign(q) * Math.abs(q) ** (1 / sq);
          const e = swell
            ? 1 + swell(Math.abs(x - S[0][0]) / Math.abs(S[0][0] - S[n - 1][0]), 1 - Math.abs((j / seg) * 2 - 1))
            : 1; // ridges
          return [x, y + f(c) * (c > 0 ? up : dn) * e, f(s) * w * e];
        }),
      );
    this.coat([0, 0, 0], matter).sheet(P, {
      ties: (i) => tie(S[i][0]),
      uv: (i, j) => [i / (n - 1), 1 - Math.abs((j / seg) * 2 - 1)],
    });
    const L = Math.abs(S[0][0] - S[n - 1][0]);
    for (let i = 0; i < n; i++)
      for (let j = 0; j <= seg; j++) {
        const k = k0 + i * (seg + 1) + j,
          t = Math.abs(S[i][0] - S[0][0]) / L,
          a = 1 - Math.abs((j / seg) * 2 - 1),
          o = over(t, a);
        for (let q = 0; q < 3; q++) this.col[k * 4 + q] = Math.round(clamp(o[q] || 0) * 255);
        for (let q = 0; q < 3; q++) this.flo[k * 4 + q] = flow[q] * 127;
        const c = skin?.(t, a);
        if (c) for (let q = 0; q < 4; q++) this.ski[k * 4 + q] = Math.round((q < 3 ? Math.sqrt(clamp(c[q])) : (c[3] ?? 1)) * 255);
      }
    return this;
  }
  // a fin, wing or leaf: rows of points of any outline, seen from both sides; line A runs along the root, line B along the free edge
  fin(A, B, { ties, cols = 3, over = () => [0, 0, 0], matter = 6, up = [0, 0, 1] } = {}) {
    const R = A.length,
      k0 = this.pos.length / 3,
      P = A.map((a, i) => Array.from({ length: cols + 1 }, (_, j) => a.map((q, k) => q + ((B[i][k] - q) * j) / cols)));
    this.coat([0, 0, 0], matter).sheet(P, { out: [P[0][0][0] - up[0] * 99, P[0][0][1] - up[1] * 99, P[0][0][2] - up[2] * 99], flat: true, ties: typeof ties === 'function' ? (i, j) => ties(i / (R - 1), j / cols) : (ties && this.tied(ties), null), uv: (i, j) => [(i / (R - 1)) * 2 - 1, j / cols] }); // prettier-ignore
    for (let i = 0; i < R; i++)
      for (let j = 0; j <= cols; j++) {
        const o = over(i / (R - 1), j / cols);
        for (let q = 0; q < 3; q++) this.col[(k0 + i * (cols + 1) + j) * 4 + q] = Math.round(clamp(o[q] || 0) * 255);
      }
    return this;
  }
  ball(c, r, seg = 10, rows = 7, uv) {
    const R = typeof r === 'number' ? [r, r, r] : r,
      P = Array.from({ length: rows + 1 }, (_, i) => {
        const a = (i / rows - 0.5) * Math.PI;
        return Array.from({ length: seg + 1 }, (_, j) => {
          const b = (j / seg) * 2 * Math.PI;
          return [c[0] + Math.cos(b) * Math.cos(a) * R[0], c[1] + Math.sin(a) * R[1], c[2] + Math.sin(b) * Math.cos(a) * R[2]];
        });
      });
    return this.sheet(P, { out: c, uv: uv ? (i, j) => uv(P[i][j]) : undefined });
  }
  // both sides: f makes the right one, bones that end in R; the left one is its mirror image
  pair(f) {
    const n0 = this.pos.length / 3,
      i0 = this.ind.length;
    f(this);
    const n1 = this.pos.length / 3,
      i1 = this.ind.length,
      n = n1 - n0;
    for (let i = n0; i < n1; i++) {
      this.pos.push(this.pos[i * 3], this.pos[i * 3 + 1], -this.pos[i * 3 + 2]);
      this.nor.push(this.nor[i * 4], this.nor[i * 4 + 1], -this.nor[i * 4 + 2], this.nor[i * 4 + 3]);
      for (let k = 0; k < 4; k++) {
        this.col.push(this.col[i * 4 + k]);
        this.ski.push(this.ski[i * 4 + k]);
        this.bon.push(this.B.twin[this.bon[i * 4 + k]]);
        this.wei.push(this.wei[i * 4 + k]);
      }
      this.aux.push(this.aux[i * 2], this.aux[i * 2 + 1]);
      this.flo.push(this.flo[i * 4], this.flo[i * 4 + 1], -this.flo[i * 4 + 2], 0);
    }
    for (let i = i0; i < i1; i += 3) this.ind.push(this.ind[i] + n, this.ind[i + 2] + n, this.ind[i + 1] + n);
    return this;
  }
  // An ear: a leaf of two sides, the back in the colours of the coat, the hollow side bare. axis: points [x, y, z, half width] from root to
  // tip; face: which way the hollow side looks; cup: how deep, as a share of the width
  ear(
    bone,
    axis,
    face,
    { cup = 0.5, thick = 0.12, inside = [0.42, 0.24, 0.19], over = [0, 0, 0], own = 1, curl = 0, ties = null } = {},
  ) {
    const n = [9, 5, 3][this.fine],
      C = [8, 4, 2][this.fine],
      at = (t) => {
        // smooth through the points
        const s = t * (axis.length - 1),
          i = Math.min(Math.floor(s), axis.length - 2),
          f = s - i,
          q = (k) => axis[Math.max(0, Math.min(axis.length - 1, k))];
        return [0, 1, 2, 3].map((k) => {
          const [a, b, c, d] = [q(i - 1)[k], q(i)[k], q(i + 1)[k], q(i + 2)[k]];
          return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
        });
      },
      sides = [1, -1].map((side) =>
        Array.from({ length: n + 1 }, (_, i) => {
          const t = i / n,
            p = at(t),
            a = at(Math.max(0, t - 0.04)),
            b = at(Math.min(1, t + 0.04)),
            d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
          let e = unit(cross(d, face));
          const f = cross(e, d), // towards the hollow side
            w = Math.max(p[3], 1e-4);
          return Array.from({ length: C + 1 }, (_, j) => {
            const v = (j / C) * 2 - 1,
              deep = w * cup * (v * v - 0.6) * (1 - 0.5 * t) + w * curl * v,
              th = w * thick * (1 - v ** 4) * side * (1 - t * 0.7);
            return [0, 1, 2].map((k) => p[k] + e[k] * w * v + f[k] * (deep + th));
          });
        }),
      );
    if (!ties) this.tied(bone);
    this.ink(inside, 0).sheet(sides[0], { out: 1, ties });
    const k0 = this.pos.length / 3;
    this.coat(over, 0).sheet(sides[1], { out: -1, ties });
    // the two sides must face away from one another
    const m = this.ind.length;
    const dir = (o) => {
      const i = o * 3;
      return this.nor[o * 4] * face[0] + this.nor[o * 4 + 1] * face[1] + this.nor[o * 4 + 2] * face[2] || i * 0;
    };
    const mid = (n >> 1) * (C + 1) + (C >> 1),
      n0 = k0 - (n + 1) * (C + 1);
    if (dir(n0 + mid) < 0) this.flip(n0, k0, m);
    if (dir(k0 + mid) > 0) this.flip(k0, this.pos.length / 3, m);
    return this;
  }
  // turns the points a to b inside out
  flip(a, b, m = this.ind.length) {
    for (let i = a; i < b; i++) for (let k = 0; k < 3; k++) this.nor[i * 4 + k] *= -1;
    for (let i = 0; i < m; i += 3)
      if (this.ind[i] >= a && this.ind[i] < b) [this.ind[i + 1], this.ind[i + 2]] = [this.ind[i + 2], this.ind[i + 1]];
  }
  // an eyeball that looks along `gaze`; aux tells how far from the middle of the pupil, across and up
  eye(bone, c, r, gaze, colour) {
    gaze = unit(gaze);
    const e = unit(cross([0, 1, 0], gaze)),
      f = cross(gaze, e);
    this.tied(bone).ink(colour, MATTER.eye);
    const s = [16, 7, 5][this.fine],
      n = [10, 5, 3][this.fine];
    return this.ball(c, r, s, n, (p) => {
      const d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]].map((q) => q / r),
        g = d[0] * gaze[0] + d[1] * gaze[1] + d[2] * gaze[2];
      // behind the ball's middle the pattern goes on outwards
      const k = g < 0 ? 1 - g : 1,
        a = d[0] * e[0] + d[1] * e[1] + d[2] * e[2],
        b = d[0] * f[0] + d[1] * f[1] + d[2] * f[2],
        l = hyp(a, b) || 1;
      return [(a / l) * (g < 0 ? k : l), (b / l) * (g < 0 ? k : l)];
    });
  }
  out() {
    const nv = this.pos.length / 3;
    return {
      pos: Float32Array.from(this.pos),
      nor: Int8Array.from(this.nor),
      col: Uint8Array.from(this.col),
      ski: Uint8Array.from(this.ski),
      bon: Uint8Array.from(this.bon),
      wei: Uint8Array.from(this.wei),
      aux: Float32Array.from(this.aux),
      flo: Int8Array.from(this.flo),
      ind: nv < 65536 ? Uint16Array.from(this.ind) : Uint32Array.from(this.ind),
    };
  }
}

// ---- a whole animal ----
const REACH = [0.015, 0.04, 0.09, 0.18];
// slim: for phones, where the nearest body too is a modest one without single hairs
export function grow(K, levels = [0, 1, 2], slim = false) {
  const B = new Body(K.bones);
  B.size = K.size; // about how long, metres
  if (!K.shape) return loose(K, B, levels, slim);
  if (K.melt) B.k = K.melt;
  K.shape(B);
  B.pack();
  const fine = net(B, K.cell, K.close);
  tighten(B, fine.P, 2, K.cell);
  const W = tie(B, fine),
    F = new Flesh(B),
    weight = K.detail || (() => 1),
    out = [];
  let mesh = fine;
  F.shared = {}; // what one level may keep for the next
  for (const L of [0, 1, 2]) {
    const most = slim && !L ? Math.min(K.lods[0], 2.2 * K.lods[1]) : K.lods[L];
    if (most < mesh.I.length / 3) mesh = thin(mesh, most, weight, K.size);
    if (!levels.includes(L)) continue;
    F.fine = slim ? Math.max(L, 1) : L;
    F.reset();
    const P = Float64Array.from(mesh.P),
      g = [0, 0, 0];
    tighten(B, P, 3, K.size * 0.02);
    const n = P.length / 3,
      roots = [];
    for (let i = 0; i < n; i++) {
      const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
      B.normal(...p, g, K.size * (L ? 0.004 : 0.002));
      let ao = 1;
      REACH.forEach((r, q) => {
        const s = r * K.size,
          d = B.f(p[0] + g[0] * s, p[1] + g[1] * s, p[2] + g[2] * s);
        ao -= (clamp(s - d, 0, s) / s) * [0.3, 0.3, 0.25, 0.15][q];
      });
      const q = W.near(...p),
        part = B.parts[W.who[q]],
        t = K.paint(p[0], p[1], Math.abs(p[2]), { n: g, tag: part.tag, bone: B.names[part.bone], side: Math.sign(p[2]) }) || {};
      four(W.W, q * W.nb, W.nb, F.bon, F.wei);
      const b = F.bon.splice(-4),
        w = F.wei.splice(-4);
      F.point(p, g, t.wet ?? 0, t.v ?? 0, clamp(ao, 0.08, 1), t.skin ?? null, 0, b, w, t.over ?? null, t.skin ? (t.own ?? 1) : 0);
      const fl = t.flow || [-1, -0.3, 0],
        lean = fl[0] * g[0] + fl[1] * g[1] + (fl[2] ?? 0) * (p[2] < 0 ? -1 : 1) * g[2],
        d = unit([fl[0] - g[0] * lean, fl[1] - g[1] * lean, (fl[2] ?? 0) * (p[2] < 0 ? -1 : 1) - g[2] * lean]);
      F.flo.splice(-4, 4, ...d.map((q) => Math.round(q * 127)), Math.round(Math.min(1, t.hair ?? 1) * 127));
      roots.push(t);
    }
    F.ind.push(...mesh.I);
    F.skinned = n;
    if (K.fur && !L && !slim) hairs(F, K, roots);
    K.extras?.(F);
    out[L] = F.out();
  }
  return { bones: B.names, up: B.up, at: B.at, levels: out };
}
// Fish, snakes, crabs and insects are put together from rows of points alone, without a field
function loose(K, B, levels, slim) {
  const F = new Flesh(B),
    out = [];
  B.pack();
  for (const L of levels) {
    F.fine = slim ? Math.max(L, 1) : L;
    F.reset();
    K.build(F);
    out[L] = F.out();
  }
  return { bones: B.names, up: B.up, at: B.at, levels: out };
}
// Single hairs over the skin: thin triangles that lie along the coat, longer where the paint says so
function hairs(F, K, roots) {
  const { n, len, wide = 0.12, lift = 0.25 } = K.fur,
    r = dice(7),
    A = [],
    { pos, nor, ind } = F,
    v = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  let sum = 0;
  const end = ind.length;
  for (let f = 0; f < end; f += 3) {
    const [a, b, c] = [v(ind[f]), v(ind[f + 1]), v(ind[f + 2])],
      h = Math.max(0, ((roots[ind[f]].hair ?? 1) + (roots[ind[f + 1]].hair ?? 1) + (roots[ind[f + 2]].hair ?? 1)) / 3);
    sum +=
      (hyp(...cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])) / 2) *
      (h > 0.05 ? 1 / Math.max(h, 0.35) : 0);
    A.push(sum);
  }
  let f = 0;
  for (let i = 0; i < n; i++) {
    const s = ((i + r()) / n) * sum;
    while (A[f] < s) f++;
    let u = r(),
      w = r();
    if (u + w > 1) [u, w] = [1 - u, 1 - w];
    const T = [ind[f * 3], ind[f * 3 + 1], ind[f * 3 + 2]],
      k = [1 - u - w, u, w],
      own = T[k.indexOf(Math.max(...k))],
      at = (A, m, q) => A[T[0] * m + q] * k[0] + A[T[1] * m + q] * k[1] + A[T[2] * m + q] * k[2],
      p = [at(pos, 3, 0), at(pos, 3, 1), at(pos, 3, 2)],
      N = unit([at(nor, 4, 0), at(nor, 4, 1), at(nor, 4, 2)]),
      ao = at(nor, 4, 3) / 127,
      t = roots[own],
      flow = t.flow || [-1, -0.3, 0],
      h = (t.hair ?? 1) * len * (0.6 + 0.8 * r());
    if (h < len * 0.05) continue;
    // along the skin
    let d = [flow[0], flow[1], (flow[2] ?? 0) * (p[2] < 0 ? -1 : 1)],
      g = d[0] * N[0] + d[1] * N[1] + d[2] * N[2];
    d = unit([d[0] - N[0] * g, d[1] - N[1] * g, d[2] - N[2] * g]);
    const e = cross(d, N),
      lump =
        Math.sin((p[0] * 190) / K.size + Math.sin((p[1] * 140) / K.size) * 2) *
        Math.sin((p[1] * 170) / K.size + Math.sin((p[2] * 150) / K.size + p[0] * 60) * 2),
      sw = (r() - 0.5) * 0.35 + lump * 0.3;
    d = unit([d[0] + e[0] * sw, d[1] + e[1] * sw, d[2] + e[2] * sw]);
    const up = lift * (t.lift ?? 1) * (0.5 + r()),
      a = (h * wide) / 2,
      s2 = cross(d, N),
      q = (x, y, z) => [p[0] + d[0] * x * h + s2[0] * y + N[0] * z * h, p[1] + d[1] * x * h + s2[1] * y + N[1] * z * h, p[2] + d[2] * x * h + s2[2] * y + N[2] * z * h], // prettier-ignore
      c = t.over,
      b = F.bon.slice(own * 4, own * 4 + 4),
      wg = F.wei.slice(own * 4, own * 4 + 4),
      lean = unit([N[0] * 0.8 + d[0] * 0.35, N[1] * 0.8 + d[1] * 0.35, N[2] * 0.8 + d[2] * 0.35]),
      tint = clamp(0.5 + lump * 0.3 + (r() - 0.5) * 0.4),
      i0 = F.point(q(0, -a, -0.03), N, 0, tint, ao, t.skin ?? null, MATTER.hair, b, wg, c, t.skin ? (t.own ?? 1) : 0),
      i1 = F.point(q(0, a, -0.03), N, 0, tint, ao, t.skin ?? null, MATTER.hair, b, wg, c, t.skin ? (t.own ?? 1) : 0),
      i2 = F.point(
        q(1, 0, up),
        lean,
        1,
        tint,
        Math.min(1, ao * 1.15),
        t.skin ?? null,
        MATTER.hair,
        b,
        wg,
        c,
        t.skin ? (t.own ?? 1) : 0,
      );
    F.ind.push(i0, i1, i2);
  }
}

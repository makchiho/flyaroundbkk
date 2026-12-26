// How the body of an animal is modelled. It is described as muscles and bones: tapering rods and eggs that melt into one another (a
// field, negative inside). The skin is where that field is zero: a net is laid over it, drawn tight, thinned out where it is flat and
// kept dense round eyes, feet and ears, once for every level of detail. Runs in a worker, on the page and in Node alike.
//
// Rest pose: facing +x, y up, right side at +z, metres, the ground at 0. Only the right half is described; the left one mirrors it.
// Bones whose name ends in R have a twin ending in L.
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const ss = (a, b, x) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x));
const hyp = Math.hypot,
  STEP = 24; // numbers per part

export class Body {
  constructor(bones) {
    // bones: { name: [parent, x, y, z] }; the twins of the right side are added here
    this.names = [];
    this.at = [];
    this.up = [];
    for (const [name, [parent, x, y, z]] of Object.entries(bones)) {
      this.bone(name, parent, x, y, z);
      if (name.endsWith('R')) {
        const l = (s) => (s && s.endsWith('R') ? s.slice(0, -1) + 'L' : s);
        this.bone(l(name), l(parent), x, y, -z);
      }
    }
    this.no = Object.fromEntries(this.names.map((n, i) => [n, i]));
    this.up = this.up.map((p) => (p ? this.no[p] : -1));
    this.twin = this.names.map(
      (n) => this.no[n.endsWith('R') ? n.slice(0, -1) + 'L' : n.endsWith('L') ? n.slice(0, -1) + 'R' : n],
    );
    this.parts = [];
    this.k = 0.03; // how widely a new part melts into the rest, metres
    this.tag = 0;
  }
  bone(name, parent, x, y, z) {
    this.names.push(name);
    this.at.push([x, y, z]);
    this.up.push(parent);
  }
  // o: k melting width, cut: takes away instead, tag: a number the paint can ask for, flat: [direction, factor] squashes the round section
  part(type, bone, o, d, c, r) {
    this.parts.push({ type, bone: this.no[bone], k: o.k ?? this.k, cut: !!o.cut, tag: o.tag ?? this.tag, d, c, r, soft: o.soft });
    if (this.parts.at(-1).bone === undefined) throw new Error('no bone ' + bone);
    return this;
  }
  // a rod from a to b, ra and rb thick (radius) at its ends
  rod(bone, a, b, ra, rb = ra, o = {}) {
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1e-9,
      [n, s] = o.flat || [[0, 0, 0], 1],
      nl = hyp(...n) || 1,
      m = Math.max(ra, rb);
    return this.part(
      0,
      bone,
      o,
      [a[0], a[1], a[2], ...ab, 1 / l2, ra, rb - ra, n[0] / nl, n[1] / nl, n[2] / nl, s < 1 || s > 1 ? 1 / s - 1 : 0],
      [a[0] + ab[0] / 2, a[1] + ab[1] / 2, a[2] + ab[2] / 2],
      Math.sqrt(l2) / 2 + m * Math.max(1, s),
    );
  }
  // rods through many points [x, y, z, radius], as one part each
  chain(bones, P, o = {}) {
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1],
        b = P[i];
      this.rod(Array.isArray(bones) ? bones[Math.min(i - 1, bones.length - 1)] : bones, a, b, a[3], b[3], {
        ...o,
        k: i > 1 ? (o.join ?? a[3] * 0.4) : o.k,
      });
    }
    return this;
  }
  // an egg with half axes r, turned by yaw (about y), then pitch (about z), then roll (about x)
  egg(bone, c, r, [yaw = 0, pitch = 0, roll = 0] = [], o = {}) {
    if (typeof r === 'number') r = [r, r, r];
    const [cy, sy, cz, sz, cx, sx] = [
        Math.cos(yaw),
        Math.sin(yaw),
        Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(roll),
        Math.sin(roll),
      ],
      // columns: the egg's own axes
      X = [cy * cz, sz, -sy * cz],
      Y = [-cy * sz * cx + sy * sx, cz * cx, sy * sz * cx + cy * sx],
      Z = [cy * sz * sx + sy * cx, -cz * sx, -sy * sz * sx + cy * cx];
    return this.part(1, bone, o, [...c, ...X, ...Y, ...Z, ...r], c, Math.max(...r));
  }
  // packs the parts for the loops below. half: right side and middle only
  pack() {
    const P = this.parts,
      n = P.length,
      D = new Float64Array(n * STEP);
    P.forEach((p, i) => D.set(p.d, i * STEP));
    this.D = D;
    this.n = n;
    this.K = Float64Array.from(P, (p) => p.k);
    this.T = Uint8Array.from(P, (p) => p.type);
    this.C = Uint8Array.from(P, (p) => (p.cut ? 1 : 0));
    this.B = Float64Array.from(P.flatMap((p) => [...p.c, p.r]));
    this.all = Int32Array.from(P, (_, i) => i);
    return this;
  }
  one(i, x, y, z) {
    const D = this.D,
      o = i * STEP;
    if (this.T[i] === 0) {
      let px = x - D[o],
        py = y - D[o + 1],
        pz = z - D[o + 2];
      const bx = D[o + 3],
        by = D[o + 4],
        bz = D[o + 5];
      let t = (px * bx + py * by + pz * bz) * D[o + 6];
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      px -= bx * t;
      py -= by * t;
      pz -= bz * t;
      const r = D[o + 7] + D[o + 8] * t,
        f = D[o + 12];
      if (f === 0) return Math.sqrt(px * px + py * py + pz * pz) - r;
      // squashed across n: measure in stretched space, then bring the distance back to true size
      const nx = D[o + 9],
        ny = D[o + 10],
        nz = D[o + 11],
        q = (px * nx + py * ny + pz * nz) * f;
      px += nx * q;
      py += ny * q;
      pz += nz * q;
      const l = Math.sqrt(px * px + py * py + pz * pz) || 1e-9,
        g = (px * nx + py * ny + pz * nz) / l,
        s = 1 + f;
      return (l - r) / Math.sqrt(1 + g * g * (s * s - 1));
    }
    const px = x - D[o],
      py = y - D[o + 1],
      pz = z - D[o + 2],
      a = (px * D[o + 3] + py * D[o + 4] + pz * D[o + 5]) / D[o + 12],
      b = (px * D[o + 6] + py * D[o + 7] + pz * D[o + 8]) / D[o + 13],
      c = (px * D[o + 9] + py * D[o + 10] + pz * D[o + 11]) / D[o + 14],
      k0 = Math.sqrt(a * a + b * b + c * c);
    if (k0 < 1e-6) return -Math.min(D[o + 12], D[o + 13], D[o + 14]);
    const k1 = Math.sqrt((a / D[o + 12]) ** 2 + (b / D[o + 13]) ** 2 + (c / D[o + 14]) ** 2);
    return (k0 * (k0 - 1)) / k1;
  }
  // the field, from the parts listed (all of them unless given)
  f(x, y, z, L = this.all, n = L.length) {
    if (z < 0) z = -z;
    let d = 1e3;
    for (let j = 0; j < n; j++) {
      const i = L[j],
        e = this.one(i, x, y, z),
        k = this.K[i];
      if (this.C[i]) {
        const h = k - Math.abs(-d - e);
        d = Math.max(d, -e) + (h > 0 ? (h * h) / (4 * k) : 0);
      } else {
        const h = k - Math.abs(d - e);
        d = (d < e ? d : e) - (h > 0 ? (h * h) / (4 * k) : 0);
      }
    }
    return d;
  }
  // direction outwards
  normal(x, y, z, out = [0, 1, 0], e = 0.002) {
    const a = this.f(x + e, y, z) - this.f(x - e, y, z),
      b = this.f(x, y + e, z) - this.f(x, y - e, z),
      c = this.f(x, y, z + e) - this.f(x, y, z - e),
      l = Math.sqrt(a * a + b * b + c * c) || 1;
    out[0] = a / l;
    out[1] = b / l;
    out[2] = c / l;
    return out;
  }
}

// ---- the net: one point in every small box that the skin passes through ----
// h: size of the boxes; fine: [[x0, x1, y0, y1, z0, z1, h], ...]: ranges (right side) where they are smaller, for heads and feet
function lines(lo, hi, h, F) {
  const L = [lo];
  while (L[L.length - 1] < hi) {
    const x = L[L.length - 1];
    let s = h;
    // spacing grows by a fifth of the way from a fine range
    for (const [a, b, f] of F) s = Math.min(s, f + 0.25 * Math.max(0, a - x - f, x - b));
    L.push(x + s);
  }
  return L;
}
export function net(B, h, fine = []) {
  let lo = [1e9, 1e9],
    hi = [-1e9, -1e9],
    zz = 0;
  for (const p of B.parts) {
    if (p.cut) continue;
    for (const k of [0, 1]) {
      lo[k] = Math.min(lo[k], p.c[k] - p.r);
      hi[k] = Math.max(hi[k], p.c[k] + p.r);
    }
    zz = Math.max(zz, Math.abs(p.c[2]) + p.r);
  }
  const m = 2.5 * h,
    X = lines(lo[0] - m, hi[0] + m, h, fine.map((f) => [f[0], f[1], f[6]])), // prettier-ignore
    Y = lines(lo[1] - m, hi[1] + m, h, fine.map((f) => [f[2], f[3], f[6]])), // prettier-ignore
    R = lines(0, zz + m, h, fine.map((f) => [f[4], f[5], f[6]])), // prettier-ignore
    half = R.length - 1,
    Z = [
      ...R.slice(1)
        .reverse()
        .map((z) => -z),
      ...R,
    ], // a layer of points lies on the middle of the animal
    nx = X.length,
    ny = Y.length,
    nz = Z.length,
    F = new Float32Array(nx * ny * nz).fill(1),
    at = (i, j, k) => (k * ny + j) * nx + i,
    BL = 6,
    live = new Int32Array(B.n);
  // right half, block by block, with only the parts that can matter there
  for (let bk = half; bk < nz; bk += BL)
    for (let bj = 0; bj < ny; bj += BL)
      for (let bi = 0; bi < nx; bi += BL) {
        const ei = Math.min(bi + BL, nx),
          ej = Math.min(bj + BL, ny),
          ek = Math.min(bk + BL, nz),
          cx = (X[bi] + X[ei - 1]) / 2,
          cy = (Y[bj] + Y[ej - 1]) / 2,
          cz = (Z[bk] + Z[ek - 1]) / 2,
          r = Math.sqrt((X[ei - 1] - cx) ** 2 + (Y[ej - 1] - cy) ** 2 + (Z[ek - 1] - cz) ** 2);
        let ub = 1e9;
        for (let i = 0; i < B.n; i++) {
          if (B.C[i]) continue;
          const o = i * 4,
            d = Math.sqrt((cx - B.B[o]) ** 2 + (cy - B.B[o + 1]) ** 2 + (cz - B.B[o + 2]) ** 2) + B.B[o + 3] + r;
          if (d < ub) ub = d;
        }
        let n = 0,
          near = 1e9;
        for (let i = 0; i < B.n; i++) {
          const o = i * 4,
            d = Math.sqrt((cx - B.B[o]) ** 2 + (cy - B.B[o + 1]) ** 2 + (cz - B.B[o + 2]) ** 2) - B.B[o + 3] - r;
          if (d < ub + B.K[i] && d < h + 2 * B.K[i]) {
            live[n++] = i;
            if (!B.C[i]) near = Math.min(near, d);
          }
        }
        if (!n || near > 1.5 * h) continue;
        for (let k = bk; k < ek; k++)
          for (let j = bj; j < ej; j++)
            for (let i = bi; i < ei; i++) {
              const v = B.f(X[i], Y[j], Z[k], live, n);
              F[at(i, j, k)] = v;
              F[at(i, j, 2 * half - k)] = v;
            }
      }
  const P = [],
    ID = new Int32Array(nx * ny * nz).fill(-1);
  // corners of a cube and its edges
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], // prettier-ignore
    v = new Float64Array(8);
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let s = 0;
        const o = at(i, j, k);
        for (let c = 0; c < 8; c++) {
          v[c] = F[o + (c & 1) + (c & 2 ? nx : 0) + (c & 4 ? nx * ny : 0)];
          if (v[c] < 0) s |= 1 << c;
        }
        if (!s || s === 255) continue;
        let x = 0,
          y = 0,
          z = 0,
          n = 0;
        for (const [a, b] of E) {
          if (v[a] < 0 === v[b] < 0) continue;
          const t = v[a] / (v[a] - v[b]),
            A = [a & 1, (a >> 1) & 1, a >> 2],
            C = [b & 1, (b >> 1) & 1, b >> 2];
          x += A[0] + (C[0] - A[0]) * t;
          y += A[1] + (C[1] - A[1]) * t;
          z += A[2] + (C[2] - A[2]) * t;
          n++;
        }
        ID[o] = P.length / 3;
        P.push(mix(X[i], X[i + 1], x / n), mix(Y[j], Y[j + 1], y / n), mix(Z[k], Z[k + 1], z / n));
      }
  const I = [];
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const o = at(i, j, k),
          a = F[o] < 0;
        if (a !== F[o + 1] < 0) quad(ID[o - nx - nx * ny], ID[o - nx * ny], ID[o], ID[o - nx], !a);
        if (a !== F[o + nx] < 0) quad(ID[o - 1 - nx * ny], ID[o - 1], ID[o], ID[o - nx * ny], !a);
        if (a !== F[o + nx * ny] < 0) quad(ID[o - 1 - nx], ID[o - nx], ID[o], ID[o - 1], !a);
      }
  return { P: Float64Array.from(P), I: Uint32Array.from(I) };
}
// moves every point onto the skin
export function tighten(B, P, n = 3, most = 1) {
  const g = [0, 0, 0];
  for (let i = 0; i < P.length; i += 3)
    for (let q = 0; q < n; q++) {
      const d = B.f(P[i], P[i + 1], P[i + 2]);
      if (Math.abs(d) < 1e-5) break;
      B.normal(P[i], P[i + 1], P[i + 2], g, 0.0015);
      const s = clamp(d, -most, most) * 0.9;
      for (let k = 0; k < 3; k++) P[i + k] -= g[k] * s;
    }
}

// ---- fewer triangles ----
// Edges are folded up, cheapest first, by how far the surface would move (quadrics). weight(x, y, z): how much a place matters.
export function thin({ P, I }, want, weight = () => 1, size = 1) {
  const nv = P.length / 3,
    X = Float64Array.from(P, (x) => x / size), // about a metre long, whatever the animal
    nf = I.length / 3,
    T = Uint32Array.from(I),
    dead = new Uint8Array(nf),
    dirty = new Uint8Array(nf),
    Q = new Float64Array(nv * 10),
    N = new Float64Array(nf * 3),
    err = new Float64Array(nf * 4),
    W = new Float64Array(nv);
  let start = new Int32Array(nv),
    count = new Int32Array(nv),
    refT = [],
    refV = [];
  for (let i = 0; i < nv; i++) W[i] = weight(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  const nrm = (f, out, o) => {
    const [a, b, c] = [T[f * 3] * 3, T[f * 3 + 1] * 3, T[f * 3 + 2] * 3],
      ux = X[b] - X[a],
      uy = X[b + 1] - X[a + 1],
      uz = X[b + 2] - X[a + 2],
      vx = X[c] - X[a],
      vy = X[c + 1] - X[a + 1],
      vz = X[c + 2] - X[a + 2],
      x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx,
      l = Math.sqrt(x * x + y * y + z * z) || 1e-30;
    out[o] = x / l;
    out[o + 1] = y / l;
    out[o + 2] = z / l;
    return l;
  };
  for (let f = 0; f < nf; f++) {
    const l = nrm(f, N, f * 3),
      [a, b, c] = [N[f * 3], N[f * 3 + 1], N[f * 3 + 2]],
      v = T[f * 3] * 3,
      d = -(a * X[v] + b * X[v + 1] + c * X[v + 2]),
      w = Math.sqrt(l);
    for (let k = 0; k < 3; k++) {
      const o = T[f * 3 + k] * 10,
        s = W[T[f * 3 + k]] * w * 30;
      Q[o] += a * a * s;
      Q[o + 1] += a * b * s;
      Q[o + 2] += a * c * s;
      Q[o + 3] += a * d * s;
      Q[o + 4] += b * b * s;
      Q[o + 5] += b * c * s;
      Q[o + 6] += b * d * s;
      Q[o + 7] += c * c * s;
      Q[o + 8] += c * d * s;
      Q[o + 9] += d * d * s;
    }
  }
  const q = new Float64Array(10),
    p = [0, 0, 0],
    cost = (x, y, z) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9], // prettier-ignore
    // price of folding a-b into one point, which goes to p; long edges cost a little extra so that triangles stay well shaped
    fold = (a, b) => {
      for (let i = 0; i < 10; i++) q[i] = Q[a * 10 + i] + Q[b * 10 + i];
      const A = a * 3,
        C = b * 3,
        dx = X[A] - X[C],
        dy = X[A + 1] - X[C + 1],
        dz = X[A + 2] - X[C + 2],
        l2 = dx * dx + dy * dy + dz * dz,
        det = q[0] * (q[4] * q[7] - q[5] * q[5]) - q[1] * (q[1] * q[7] - q[5] * q[2]) + q[2] * (q[1] * q[5] - q[4] * q[2]);
      let best = 1e30;
      const m = [
        [(X[A] + X[C]) / 2, (X[A + 1] + X[C + 1]) / 2, (X[A + 2] + X[C + 2]) / 2],
        [X[A], X[A + 1], X[A + 2]],
        [X[C], X[C + 1], X[C + 2]],
      ];
      if (Math.abs(det) > 1e-9 * (q[0] + q[4] + q[7]) ** 3) {
        const c1 = -q[3],
          c2 = -q[6],
          c3 = -q[8],
          x = (c1 * (q[4] * q[7] - q[5] * q[5]) - q[1] * (c2 * q[7] - q[5] * c3) + q[2] * (c2 * q[5] - q[4] * c3)) / det,
          y = (q[0] * (c2 * q[7] - c3 * q[5]) - c1 * (q[1] * q[7] - q[5] * q[2]) + q[2] * (q[1] * c3 - c2 * q[2])) / det,
          z = (q[0] * (q[4] * c3 - q[5] * c2) - q[1] * (q[1] * c3 - c2 * q[2]) + c1 * (q[1] * q[5] - q[4] * q[2])) / det;
        if ((x - m[0][0]) ** 2 + (y - m[0][1]) ** 2 + (z - m[0][2]) ** 2 < l2) m.unshift([x, y, z]);
      }
      for (const c of m) {
        const e = Math.abs(cost(c[0], c[1], c[2]));
        if (e < best * 0.999) {
          best = e;
          p[0] = c[0];
          p[1] = c[1];
          p[2] = c[2];
        }
      }
      return best + 2e-6 * l2 * l2 * (W[a] + W[b]) * 30;
    };
  const price = (f) => {
    const a = T[f * 3],
      b = T[f * 3 + 1],
      c = T[f * 3 + 2];
    err[f * 4] = fold(a, b);
    err[f * 4 + 1] = fold(b, c);
    err[f * 4 + 2] = fold(c, a);
    err[f * 4 + 3] = Math.min(err[f * 4], err[f * 4 + 1], err[f * 4 + 2]);
  };
  for (let f = 0; f < nf; f++) price(f);
  const link = () => {
    count.fill(0);
    for (let f = 0; f < nf; f++) if (!dead[f]) for (let k = 0; k < 3; k++) count[T[f * 3 + k]]++;
    let s = 0;
    for (let i = 0; i < nv; i++) {
      start[i] = s;
      s += count[i];
      count[i] = 0;
    }
    refT = new Array(s);
    refV = new Array(s);
    for (let f = 0; f < nf; f++)
      if (!dead[f])
        for (let k = 0; k < 3; k++) {
          const v = T[f * 3 + k];
          refT[start[v] + count[v]] = f;
          refV[start[v] + count[v]++] = k;
        }
  };
  const drop = [new Uint8Array(4096), new Uint8Array(4096)];
  // would a triangle turn over or shrink to a sliver?
  const flips = (a, b, D) => {
    for (let k = 0; k < count[a]; k++) {
      const f = refT[start[a] + k],
        s = refV[start[a] + k];
      if (dead[f]) continue;
      const i1 = T[f * 3 + ((s + 1) % 3)],
        i2 = T[f * 3 + ((s + 2) % 3)];
      if (i1 === b || i2 === b) {
        D[k] = 1;
        continue;
      }
      D[k] = 0;
      let ux = X[i1 * 3] - p[0],
        uy = X[i1 * 3 + 1] - p[1],
        uz = X[i1 * 3 + 2] - p[2],
        vx = X[i2 * 3] - p[0],
        vy = X[i2 * 3 + 1] - p[1],
        vz = X[i2 * 3 + 2] - p[2];
      const lu = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1e-12,
        lv = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1e-12;
      if (Math.abs(ux * vx + uy * vy + uz * vz) > 0.995 * lu * lv) return true;
      const x = uy * vz - uz * vy,
        y = uz * vx - ux * vz,
        z = ux * vy - uy * vx,
        l = Math.sqrt(x * x + y * y + z * z) || 1e-12;
      if (x * N[f * 3] + y * N[f * 3 + 1] + z * N[f * 3 + 2] < 0.25 * l) return true;
    }
    return false;
  };
  let left = nf;
  for (let turn = 0; turn < 160 && left > want; turn++) {
    if (turn % 4 === 0) link();
    dirty.fill(0);
    const lim = 1e-12 * (turn + 3) ** 6;
    for (let f = 0; f < nf && left > want; f++) {
      if (dead[f] || dirty[f] || err[f * 4 + 3] > lim) continue;
      for (let k = 0; k < 3; k++) {
        if (err[f * 4 + k] > lim) continue;
        const a = T[f * 3 + k],
          b = T[f * 3 + ((k + 1) % 3)];
        fold(a, b);
        if (flips(a, b, drop[0]) || flips(b, a, drop[1])) continue;
        const [px, py, pz] = p;
        X[a * 3] = px;
        X[a * 3 + 1] = py;
        X[a * 3 + 2] = pz;
        for (let i = 0; i < 10; i++) Q[a * 10 + i] += Q[b * 10 + i];
        W[a] = Math.max(W[a], W[b]);
        const s = refT.length;
        for (const [v, D] of [
          [a, drop[0]],
          [b, drop[1]],
        ])
          for (let j = 0; j < count[v]; j++) {
            const g = refT[start[v] + j],
              c = refV[start[v] + j];
            if (dead[g]) continue;
            if (D[j]) {
              dead[g] = 1;
              left--;
              continue;
            }
            T[g * 3 + c] = a;
            dirty[g] = 1;
            nrm(g, N, g * 3);
            price(g);
            refT.push(g);
            refV.push(c);
          }
        start[a] = s;
        count[a] = refT.length - s;
        break;
      }
    }
  }
  const id = new Int32Array(nv).fill(-1),
    OP = [],
    OI = [];
  for (let f = 0; f < nf; f++)
    if (!dead[f])
      for (let k = 0; k < 3; k++) {
        const v = T[f * 3 + k];
        if (id[v] < 0) {
          id[v] = OP.length / 3;
          OP.push(X[v * 3] * size, X[v * 3 + 1] * size, X[v * 3 + 2] * size);
        }
        OI.push(id[v]);
      }
  return { P: Float64Array.from(OP), I: Uint32Array.from(OI) };
}

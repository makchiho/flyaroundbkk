// From a solid given as a distance to a mesh of even triangles (surface nets), on a grid that may be finer where it matters.
import { abs, hypot, max, min, sqrt } from './maths.js';

/** grid lines from a to b whose spacing follows step(x) */
export function lines(a, b, step) {
  const out = [a],
    s = typeof step === 'number' ? () => step : step;
  let x = a;
  while (x < b && out.length < 2000) out.push((x += s(x)));
  return out;
}
/**
 * f(x, y, z): distance, negative inside. X, Y, Z: grid lines. frame: { o, x, y, z } if the grid lies askew.
 * keep(x, y, z): false leaves a stretch of the surface out. -> { P, N, I }: places, normals, triangles
 */
export function net(f, X, Y, Z, { frame = null, keep = null, polish = 2 } = {}) {
  const nx = X.length,
    ny = Y.length,
    nz = Z.length,
    V = new Float32Array(nx * ny * nz).fill(NaN),
    O = frame?.o ?? [0, 0, 0],
    A = frame?.x ?? [1, 0, 0],
    B = frame?.y ?? [0, 1, 0],
    C = frame?.z ?? [0, 0, 1],
    w = (k, x, y, z) => O[k] + A[k] * x + B[k] * y + C[k] * z,
    F = frame ? (x, y, z) => f(w(0, x, y, z), w(1, x, y, z), w(2, x, y, z)) : f,
    id = (i, j, k) => (i * ny + j) * nz + k;
  // only blocks that the surface can pass through are looked at closely
  const S = 5,
    live = [];
  for (let i = 0; i < nx - 1; i += S)
    for (let j = 0; j < ny - 1; j += S)
      for (let k = 0; k < nz - 1; k += S) {
        const a = min(i + S, nx - 1),
          b = min(j + S, ny - 1),
          c = min(k + S, nz - 1),
          r = hypot(X[a] - X[i], Y[b] - Y[j], Z[c] - Z[k]) / 2;
        if (abs(F((X[a] + X[i]) / 2, (Y[b] + Y[j]) / 2, (Z[c] + Z[k]) / 2)) > r * 1.25 + 0.004) continue;
        live.push([i, j, k, a, b, c]);
        for (let p = i; p <= a; p++)
          for (let q = j; q <= b; q++)
            for (let s = k; s <= c; s++) {
              const n = id(p, q, s);
              if (V[n] !== V[n]) V[n] = F(X[p], Y[q], Z[s]);
            }
      }
  const cell = new Map(),
    P = [];
  const each = (g) => {
    for (const [i0, j0, k0, i1, j1, k1] of live) for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) for (let k = k0; k < k1; k++) g(i, j, k); // prettier-ignore
  };
  let sx, sy, sz, n;
  const edge = (a, b, c, d, e, g) => {
    const u = V[id(a, b, c)],
      v = V[id(d, e, g)];
    if (u < 0 === v < 0) return;
    const t = u / (u - v);
    sx += X[a] + (X[d] - X[a]) * t;
    sy += Y[b] + (Y[e] - Y[b]) * t;
    sz += Z[c] + (Z[g] - Z[c]) * t;
    n++;
  };
  each((i, j, k) => {
    sx = sy = sz = n = 0;
    for (let a = 0; a < 2; a++)
      for (let b = 0; b < 2; b++) {
        edge(i, j + a, k + b, i + 1, j + a, k + b);
        edge(i + a, j, k + b, i + a, j + 1, k + b);
        edge(i + a, j + b, k, i + a, j + b, k + 1);
      }
    if (!n) return;
    cell.set(id(i, j, k), P.length / 3);
    P.push(sx / n, sy / n, sz / n);
  });
  // faces across every grid edge that the surface crosses
  const I = [],
    D = (u, v) => hypot(P[u * 3] - P[v * 3], P[u * 3 + 1] - P[v * 3 + 1], P[u * 3 + 2] - P[v * 3 + 2]),
    quad = (a, b, c, d, flip) => {
      const p = cell.get(a),
        q = cell.get(b),
        r = cell.get(c),
        s = cell.get(d);
      if (p === undefined || q === undefined || r === undefined || s === undefined) return;
      const t = D(p, r) < D(q, s) ? [p, q, r, p, r, s] : [p, q, s, q, r, s];
      for (let m = 0; m < 6; m += 3) flip ? I.push(t[m], t[m + 1], t[m + 2]) : I.push(t[m], t[m + 2], t[m + 1]);
    };
  each((i, j, k) => {
    const u = V[id(i, j, k)] < 0;
    if (j && k && u !== V[id(i + 1, j, k)] < 0) quad(id(i, j, k), id(i, j - 1, k), id(i, j - 1, k - 1), id(i, j, k - 1), u); // prettier-ignore
    if (i && k && u !== V[id(i, j + 1, k)] < 0) quad(id(i, j, k), id(i, j, k - 1), id(i - 1, j, k - 1), id(i - 1, j, k), u);
    if (i && j && u !== V[id(i, j, k + 1)] < 0) quad(id(i, j, k), id(i - 1, j, k), id(i - 1, j - 1, k), id(i, j - 1, k), u);
  });
  // to model space, exactly on to the surface
  const Q = new Float32Array(P.length),
    N = new Float32Array(P.length);
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) Q[i + k] = w(k, P[i], P[i + 1], P[i + 2]);
  const m = { P: Q, N, I };
  settle(f, m, polish);
  return keep ? cut(m, keep) : m;
}
/** the way out of the solid at a point goes into g, with how fast it grows as the fourth; returns the distance */
export function slope(f, x, y, z, g, e = 0.0007) {
  const a = f(x + e, y - e, z - e),
    b = f(x - e, y - e, z + e),
    c = f(x - e, y + e, z - e),
    d = f(x + e, y + e, z + e);
  g[0] = a - b - c + d;
  g[1] = -a - b + c + d;
  g[2] = -a + b - c + d;
  const l = hypot(g[0], g[1], g[2]) || 1;
  g[3] = l / (4 * e);
  g[0] /= l;
  g[1] /= l;
  g[2] /= l;
  return (a + b + c + d) / 4;
}
const G = [0, 0, 0, 1];
/** moves every corner towards the middle of its neighbours, but only along the surface */
function smoothOut({ P, N, I }, even) {
  const n = P.length / 3,
    s = new Float32Array(n * 3),
    w = new Float32Array(n);
  for (let t = 0; t < I.length; t += 3)
    for (let e = 0; e < 3; e++) {
      const a = I[t + e],
        b = I[t + ((e + 1) % 3)];
      for (let k = 0; k < 3; k++) s[a * 3 + k] += P[b * 3 + k];
      w[a]++;
    }
  for (let i = 0; i < n; i++) {
    if (!w[i]) continue;
    const j = i * 3,
      dx = s[j] / w[i] - P[j],
      dy = s[j + 1] / w[i] - P[j + 1],
      dz = s[j + 2] / w[i] - P[j + 2],
      h = dx * N[j] + dy * N[j + 1] + dz * N[j + 2];
    P[j] += (dx - N[j] * h) * even;
    P[j + 1] += (dy - N[j + 1] * h) * even;
    P[j + 2] += (dz - N[j + 2] * h) * even;
  }
}
/** draws the corners on to the surface and takes the normals from the solid itself */
export function settle(f, m, rounds = 2, even = 0.5) {
  const { P, N } = m;
  for (let r = 0; r < rounds; r++) {
    if (r && even) smoothOut(m, even);
    for (let i = 0; i < P.length; i += 3)
      for (let k = 0; k < 2; k++) {
        const d = slope(f, P[i], P[i + 1], P[i + 2], G),
          s = max(-0.004, min(0.004, d / max(G[3], 0.35)));
        for (let q = 0; q < 3; q++) {
          P[i + q] -= G[q] * s;
          N[i + q] = G[q];
        }
        if (abs(d) < 5e-5) break;
      }
  }
  return m;
}
/** only the triangles of which keep() likes at least one corner; unused corners go */
export function cut(m, keep) {
  const n = m.P.length / 3,
    ok = new Uint8Array(n),
    I = [];
  for (let i = 0; i < n; i++) ok[i] = keep(m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]) ? 1 : 0;
  for (let t = 0; t < m.I.length; t += 3)
    if (ok[m.I[t]] || ok[m.I[t + 1]] || ok[m.I[t + 2]]) I.push(m.I[t], m.I[t + 1], m.I[t + 2]);
  return tidy({ ...m, I });
}
export function tidy(m) {
  const map = new Int32Array(m.P.length / 3).fill(-1),
    from = [],
    I = m.I.map((i) => (map[i] < 0 ? (from.push(i), (map[i] = from.length - 1)) : map[i])),
    pick = (A) => {
      const o = new Float32Array(from.length * 3);
      from.forEach((i, j) => ((o[j * 3] = A[i * 3]), (o[j * 3 + 1] = A[i * 3 + 1]), (o[j * 3 + 2] = A[i * 3 + 2])));
      return o;
    };
  return { ...m, P: pick(m.P), N: pick(m.N), I, from };
}
export const mirror = (m) => {
  const P = m.P.slice(),
    N = m.N.slice(),
    I = [];
  for (let i = 0; i < P.length; i += 3) ((P[i] = -P[i]), (N[i] = -N[i]));
  for (let t = 0; t < m.I.length; t += 3) I.push(m.I[t], m.I[t + 2], m.I[t + 1]);
  return { ...m, P, N, I };
};
/** normals from the triangles themselves, for cloth that has been moved */
export function normals(P, I, N = new Float32Array(P.length)) {
  N.fill(0);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3,
      b = I[t + 1] * 3,
      c = I[t + 2] * 3,
      ux = P[b] - P[a],
      uy = P[b + 1] - P[a + 1],
      uz = P[b + 2] - P[a + 2],
      vx = P[c] - P[a],
      vy = P[c + 1] - P[a + 1],
      vz = P[c + 2] - P[a + 2],
      x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx;
    for (const i of [a, b, c]) ((N[i] += x), (N[i + 1] += y), (N[i + 2] += z));
  }
  for (let i = 0; i < N.length; i += 3) {
    const l = sqrt(N[i] ** 2 + N[i + 1] ** 2 + N[i + 2] ** 2) || 1;
    N[i] /= l;
    N[i + 1] /= l;
    N[i + 2] /= l;
  }
  return N;
}

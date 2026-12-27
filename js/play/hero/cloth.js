// How a garment is cut and how it falls. A garment is a solid a little larger than the body with its hems given as distances; from that
// comes a sheet of even triangles, and a short simulation of real cloth (it does not stretch, it buckles, it lies on the skin) finds the
// folds for a few poses. What the folds add is kept with every corner and blended by the pose while the game runs.
import { abs, clamp, hypot, max, min, mix, ss } from './maths.js';
import { net, normals, slope, tidy } from './mesh.js';
import { blend, skinned } from './pose.js';
import { four } from './rig.js';

const G = [0, 0, 0, 1];
/** the sheet of a garment: { P, N, I, hem: metres to the nearest hem, edge: 1 on it } */
export function tailor(g, X, Y, Z, detail = 1) {
  const keep = (x, y, z) => {
      let m = 9;
      for (const h of g.hems) m = min(m, h(x, y, z));
      return m;
    },
    step = X[1] - X[0],
    m = net(g.solid, X, Y, Z, { keep: (x, y, z) => keep(x, y, z) > step * 0.32, polish: detail > 0.6 ? 3 : 2 }),
    { P, N, I } = m,
    n = P.length / 3,
    edge = new Uint8Array(n);
  // corners just outside are drawn along the surface to the line of the hem
  const draw = (P, N, j) => {
    for (let r = 0; r < 6; r++) {
      const d = slope(keep, P[j], P[j + 1], P[j + 2], G);
      if (abs(d) < 1e-4) break;
      const h = G[0] * N[j] + G[1] * N[j + 1] + G[2] * N[j + 2],
        t = [G[0] - N[j] * h, G[1] - N[j + 1] * h, G[2] - N[j + 2] * h],
        l = max(t[0] ** 2 + t[1] ** 2 + t[2] ** 2, 0.15),
        k = clamp(d / (G[3] * l), -step, step);
      for (let q = 0; q < 3; q++) P[j + q] -= t[q] * k;
      const e = slope(g.solid, P[j], P[j + 1], P[j + 2], G);
      for (let q = 0; q < 3; q++) ((P[j + q] -= (G[q] * e) / max(G[3], 0.4)), (N[j + q] = G[q]));
    }
  };
  for (let i = 0; i < n; i++) {
    if (keep(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) > step * 0.32) continue;
    edge[i] = 1;
    draw(P, N, i * 3);
  }
  const I2 = [];
  for (let t = 0; t < I.length; t += 3) if (!(edge[I[t]] && edge[I[t + 1]] && edge[I[t + 2]])) I2.push(I[t], I[t + 1], I[t + 2]);
  const o = tidy({ P, N, I: I2 });
  o.edge = o.from.map((i) => edge[i]);
  // two corners can arrive in the wrong order: the hem would run back on itself there and stand up as a small flap. So they are spread evenly
  const next = rim(o),
    last = new Map([...next].map(([a, b]) => [b, a]));
  for (let r = 0; r < 5; r++) {
    const was = o.P.slice();
    for (const [b, c] of next) {
      const a = last.get(b);
      if (a === undefined) continue;
      for (let q = 0; q < 3; q++) o.P[b * 3 + q] = was[b * 3 + q] * 0.4 + (was[a * 3 + q] + was[c * 3 + q]) * 0.3;
      draw(o.P, o.N, b * 3);
    }
  }
  o.hem = o.from.map((_, i) => max(0, keep(o.P[i * 3], o.P[i * 3 + 1], o.P[i * 3 + 2])));
  return o;
}
/** the open edges that are hems: corner -> the next one */
export function rim({ P, I, edge }) {
  const n = P.length / 3,
    has = new Set(),
    next = new Map();
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) has.add(I[t + e] * n + I[t + ((e + 1) % 3)]);
  for (const k of has) {
    const a = Math.floor(k / n),
      b = k % n;
    if (!has.has(b * n + a) && edge[a] && edge[b]) next.set(a, b);
  }
  return next;
}
/** who holds each corner, evened out over the sheet; below the height `apart` never from one side of the body to the other */
export function hold(m, weigh, part, rounds = 3, apart = 0) {
  const n = m.P.length / 3;
  let W = Array.from({ length: n }, (_, i) => new Map(sum(weigh([m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]], part))));
  if (rounds) {
    const { P } = m,
      same = (i) => (j) => (P[i * 3 + 1] > apart && P[j * 3 + 1] > apart) || P[i * 3] * P[j * 3] > 0;
    let near = neighbours(m.I, n);
    if (apart) near = near.map((l, i) => [...l].filter(same(i)));
    for (let r = 0; r < rounds; r++)
      W = W.map((w, i) => {
        if (!near[i].length) return w;
        const o = new Map(),
          k = 0.5 / near[i].length;
        for (const [b, s] of w) o.set(b, s * 0.5);
        for (const j of near[i]) for (const [b, s] of W[j]) o.set(b, (o.get(b) || 0) + s * k);
        return o;
      });
  }
  m.bones = new Uint8Array(n * 4);
  m.shares = new Float32Array(n * 4);
  W.forEach((w, i) => {
    const [b, s] = four([...w]);
    m.bones.set(b, i * 4);
    m.shares.set(s, i * 4);
  });
  return m;
}
/** Where one garment lies on another it is held by the same bones as the one below, so that neither comes through when the body moves */
export function follow(m, under, near = 0.02, far = 0.05) {
  const cell = far,
    grid = new Map(),
    key = (x, y, z) => (Math.floor(x / cell) + 40) * 10000 + (Math.floor(y / cell) + 40) * 100 + Math.floor(z / cell) + 40,
    { P } = under;
  for (let i = 0; i < P.length; i += 3) {
    const k = key(P[i], P[i + 1], P[i + 2]);
    grid.has(k) ? grid.get(k).push(i / 3) : grid.set(k, [i / 3]);
  }
  for (let i = 0; i < m.P.length / 3; i++) {
    const [x, y, z] = [m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2]],
      found = [];
    for (let a = -1; a < 2; a++)
      for (let b = -1; b < 2; b++)
        for (let c = -1; c < 2; c++)
          for (const j of grid.get(key(x + a * cell, y + b * cell, z + c * cell)) ?? []) {
            const d = hypot(P[j * 3] - x, P[j * 3 + 1] - y, P[j * 3 + 2] - z);
            if (d < far) found.push([d, j]);
          }
    if (!found.length) continue;
    found.sort((a, b) => a[0] - b[0]);
    const w = ss(far, near, found[0][0]),
      W = new Map(),
      take = (o, j, k) => {
        for (let e = 0; e < 4; e++) W.set(o.bones[j * 4 + e], (W.get(o.bones[j * 4 + e]) || 0) + o.shares[j * 4 + e] * k);
      },
      best = found.slice(0, 5),
      t = best.reduce((s, [d]) => s + 1 / (d + 0.004), 0);
    take(m, i, 1 - w);
    for (const [d, j] of best) take(under, j, w / (d + 0.004) / t);
    const [b, s] = four([...W]);
    m.bones.set(b, i * 4);
    m.shares.set(s, i * 4);
  }
}
const sum = (l) => {
  const m = new Map();
  for (const [b, w] of l) if (w > 0) m.set(b, (m.get(b) || 0) + w);
  return m;
};
export function neighbours(I, n) {
  const s = Array.from({ length: n }, () => new Set());
  for (let t = 0; t < I.length; t += 3)
    for (let e = 0; e < 3; e++) {
      const a = I[t + e],
        b = I[t + ((e + 1) % 3)];
      s[a].add(b);
      s[b].add(a);
    }
  return s.map((q) => [...q]);
}

/** the threads of a sheet: which corners keep their distance, and which pairs across an edge resist bending */
function weave(m) {
  const { P, I } = m,
    E = new Map(),
    n = P.length / 3,
    D = (a, b) => hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
  for (let t = 0; t < I.length; t += 3)
    for (let e = 0; e < 3; e++) {
      const a = I[t + e],
        b = I[t + ((e + 1) % 3)],
        c = I[t + ((e + 2) % 3)],
        k = min(a, b) * n + max(a, b);
      E.has(k) ? E.get(k).push(c) : E.set(k, [c]);
    }
  const A = [],
    B = [];
  for (const [k, c] of E) {
    const a = Math.floor(k / n),
      b = k % n;
    A.push([a, b, D(a, b)]);
    if (c.length === 2) B.push([c[0], c[1], D(c[0], c[1])]);
  }
  const pack = (L) => ({
    a: Int32Array.from(L, (q) => q[0]),
    b: Int32Array.from(L, (q) => q[1]),
    l: Float32Array.from(L, (q) => q[2]),
  });
  return { edges: pack(A), bends: pack(B) };
}
/** Posed skin and the clothes under this one, as distances on a grid: only a few centimetres round the surface are known. */
export class Shell {
  constructor(lo = [-0.8, -0.05, -0.45], hi = [0.8, 1.6, 0.95], step = 0.011) {
    this.lo = lo;
    this.step = step;
    this.n = lo.map((a, i) => Math.ceil((hi[i] - a) / step) + 1);
    this.d = new Float32Array(this.n[0] * this.n[1] * this.n[2]).fill(1);
  }
  /** adds a surface given by its corners and normals; reach in cells */
  add(P, N, reach = 3) {
    const { lo, n, step, d } = this,
      near = new Float32Array(d.length).fill(9),
      own = new Float32Array(d.length).fill(1),
      used = [];
    for (let i = 0; i < P.length; i += 3) {
      const c = [0, 1, 2].map((k) => Math.round((P[i + k] - lo[k]) / step));
      for (let a = max(0, c[0] - reach); a <= min(n[0] - 1, c[0] + reach); a++)
        for (let b = max(0, c[1] - reach); b <= min(n[1] - 1, c[1] + reach); b++)
          for (let e = max(0, c[2] - reach); e <= min(n[2] - 1, c[2] + reach); e++) {
            const x = lo[0] + a * step - P[i],
              y = lo[1] + b * step - P[i + 1],
              z = lo[2] + e * step - P[i + 2],
              l = x * x + y * y + z * z,
              q = (a * n[1] + b) * n[2] + e;
            if (l >= near[q]) continue;
            if (near[q] === 9) used.push(q);
            near[q] = l;
            own[q] = x * N[i] + y * N[i + 1] + z * N[i + 2];
          }
    }
    for (const q of used) d[q] = min(d[q], own[q]);
    return this;
  }
  /** distance at a point, the way out in g */
  at(x, y, z, g) {
    const { lo, n, step, d } = this,
      a = (x - lo[0]) / step,
      b = (y - lo[1]) / step,
      c = (z - lo[2]) / step,
      i = a | 0,
      j = b | 0,
      k = c | 0;
    if (a < 0 || b < 0 || c < 0 || i > n[0] - 2 || j > n[1] - 2 || k > n[2] - 2) return 1;
    const u = a - i,
      v = b - j,
      w = c - k,
      q = (i * n[1] + j) * n[2] + k,
      A = n[1] * n[2],
      B = n[2],
      s000 = d[q],
      s001 = d[q + 1],
      s010 = d[q + B],
      s011 = d[q + B + 1],
      s100 = d[q + A],
      s101 = d[q + A + 1],
      s110 = d[q + A + B],
      s111 = d[q + A + B + 1],
      x00 = mix(s000, s100, u),
      x01 = mix(s001, s101, u),
      x10 = mix(s010, s110, u),
      x11 = mix(s011, s111, u),
      y0 = mix(x00, x10, v),
      y1 = mix(x01, x11, v);
    g[0] = mix(mix(s100 - s000, s110 - s010, v), mix(s101 - s001, s111 - s011, v), w);
    g[1] = mix(x10 - x00, x11 - x01, w);
    g[2] = y1 - y0;
    const l = hypot(g[0], g[1], g[2]) || 1;
    g[0] /= l;
    g[1] /= l;
    g[2] /= l;
    return mix(y0, y1, w);
  }
}
/**
 * Lets the sheet fall on a posed body. m: from tailor() and hold(); frame: the posed bones; shell: what it falls on, in the same pose;
 * bars: [[ax, ay, az, bx, by, bz, ra, rb, only], ...] further round things it lies against. -> places in the pose
 */
export function drape(
  m,
  frame,
  shell,
  { rounds = 90, stiff = 0.12, weight = 1, off = 0.003, bars = [], full = 1.02, slack = 0.35, floor = true } = {},
) {
  const n = m.P.length / 3,
    X = skinned(m, frame.m).P,
    old = X.slice(),
    goal = X.slice(),
    { edges, bends } = (m.weave ??= weave(m)),
    held = m.pin ?? new Float32Array(n);
  const lift = (i) => {
    const j = i * 3,
      d = shell.at(X[j], X[j + 1], X[j + 2], G) - off;
    if (d > 0) return;
    const e = max(d, -0.012);
    for (let q = 0; q < 3; q++) {
      X[j + q] -= G[q] * e;
      old[j + q] = mix(old[j + q], X[j + q], 0.45); // skin holds cloth back a little
    }
  };
  const lean = (i) => {
    const j = i * 3;
    for (const [ax, ay, az, bx, by, bz, ra, rb, only] of bars) {
      if (only && !only[i]) continue;
      const dx = bx - ax,
        dy = by - ay,
        dz = bz - az,
        u = clamp(((X[j] - ax) * dx + (X[j + 1] - ay) * dy + (X[j + 2] - az) * dz) / (dx * dx + dy * dy + dz * dz)),
        px = X[j] - ax - dx * u,
        py = X[j + 1] - ay - dy * u,
        pz = X[j + 2] - az - dz * u,
        l = hypot(px, py, pz) || 1e-6,
        r = mix(ra, rb, u);
      if (l < r) ((X[j] += (px / l) * (r - l)), (X[j + 1] += (py / l) * (r - l)), (X[j + 2] += (pz / l) * (r - l)));
    }
  };
  const pull = (S, k, loose, grow) => {
    const { a, b, l } = S;
    for (let e = 0; e < a.length; e++) {
      const i = a[e] * 3,
        j = b[e] * 3,
        dx = X[j] - X[i],
        dy = X[j + 1] - X[i + 1],
        dz = X[j + 2] - X[i + 2],
        d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6,
        L = l[e] * grow,
        wa = 1 - held[a[e]],
        wb = 1 - held[b[e]],
        w = wa + wb;
      if (w < 1e-4) continue;
      const s = ((d - L) / d) * (d > L ? k : loose);
      const u = (s * wa) / w,
        v = (s * wb) / w;
      X[i] += dx * u;
      X[i + 1] += dy * u;
      X[i + 2] += dz * u;
      X[j] -= dx * v;
      X[j + 1] -= dy * v;
      X[j + 2] -= dz * v;
    }
  };
  const g = 0.00042 * weight;
  for (let r = 0; r < rounds; r++) {
    const damp = r < rounds * 0.75 ? 0.93 : 0.8;
    for (let i = 0; i < n; i++) {
      const j = i * 3,
        f = 1 - held[i];
      for (let q = 0; q < 3; q++) {
        const v = (X[j + q] - old[j + q]) * damp;
        old[j + q] = X[j + q];
        X[j + q] += clamp(v, -0.012, 0.012) * f - (q === 1 ? g * f : 0);
        if (held[i]) X[j + q] += (goal[j + q] - X[j + q]) * held[i];
      }
      if (floor && X[j + 1] < 0.02) X[j + 1] = 0.02;
    }
    for (let k = 0; k < 3; k++) {
      pull(edges, 0.92, slack, full);
      pull(bends, stiff, stiff, full);
    }
    for (let i = 0; i < n; i++) {
      if (bars.length) lean(i);
      lift(i);
    }
  }
  // evened out a little, then out of the skin once more
  const near = (m.near ??= neighbours(m.I, n)),
    Y = X.slice();
  for (let i = 0; i < n; i++) {
    if (m.edge[i]) continue;
    for (let q = 0; q < 3; q++) {
      let s = 0;
      for (const k of near[i]) s += Y[k * 3 + q];
      X[i * 3 + q] = mix(Y[i * 3 + q], s / near[i].length, 0.4);
    }
  }
  for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) lift(i);
  return X;
}
/** What a simulated pose adds to the resting shape: moves and normals, taken back through the bones */
export function takeBack(m, frame, X, first = null) {
  const n = m.P.length / 3,
    t = new Float32Array(12),
    dP = new Float32Array(n * 3),
    dN = new Float32Array(n * 3),
    N = normals(X, m.I);
  for (let i = 0; i < n; i++) {
    blend(frame.m, m.bones, m.shares, i, t);
    const a = inverse(t),
      j = i * 3,
      x = X[j] - t[3],
      y = X[j + 1] - t[7],
      z = X[j + 2] - t[11];
    let l = 0;
    const v = [0, 0, 0];
    for (let q = 0; q < 3; q++) {
      dP[j + q] = a[q * 3] * x + a[q * 3 + 1] * y + a[q * 3 + 2] * z - (first ? first.P[j + q] : 0);
      v[q] = t[q] * N[j] + t[q + 4] * N[j + 1] + t[q + 8] * N[j + 2];
      l += v[q] ** 2;
    }
    l = 1 / Math.sqrt(l || 1);
    for (let q = 0; q < 3; q++) dN[j + q] = v[q] * l - (first ? first.N[j + q] : 0);
  }
  return { P: dP, N: dN };
}
const inverse = (m) => {
  const [a, b, c, , d, e, f, , g, h, i] = m,
    A = e * i - f * h,
    B = f * g - d * i,
    C = d * h - e * g;
  let k = a * A + b * B + c * C;
  if (abs(k) < 0.08) k = 0.08 * (k < 0 ? -1 : 1);
  return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map((q) => q / k);
};
/**
 * Hems have a thickness: the edge is folded over and runs back up inside. Adds the corners and says for each which one it copies,
 * so that everything else (weights, folds) can be copied too. -> { I, copy: [index of the corner copied], P, N }
 */
export function hemmed(m, thick = 0.0022, back = 0.014) {
  const { P, N, I, edge } = m,
    n = P.length / 3,
    next = rim(m);
  // which way the cloth lies, seen from the edge
  const near = neighbours(I, n),
    id = new Map(),
    copy = [],
    Q = [],
    M = [],
    J = [];
  for (const [a, b] of next) for (const v of [a, b]) {
      if (id.has(v)) continue;
      let u = [0, 0, 0],
        c = 0;
      for (const w of near[v]) if (!edge[w]) ((u = u.map((q, k) => q + P[w * 3 + k] - P[v * 3 + k])), c++);
      if (!c) for (const w of near[v]) u = u.map((q, k) => q + P[w * 3 + k] - P[v * 3 + k]);
      const N_ = [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]],
        h = u[0] * N_[0] + u[1] * N_[1] + u[2] * N_[2];
      u = u.map((q, k) => q - N_[k] * h);
      const l = hypot(...u) || 1;
      u = u.map((q) => q / l);
      const at = n + copy.length;
      id.set(v, at);
      // outer face again with a normal that turns downwards, inner face at the edge, inner face further up
      const add = (o, up, na, nu) => {
        copy.push(v);
        for (let k = 0; k < 3; k++) {
          Q.push(P[v * 3 + k] - N_[k] * o + u[k] * up);
          M.push(N_[k] * na + u[k] * nu);
        }
      };
      add(thick * 0.45, -thick * 0.45, 0.3, -0.95);
      add(thick, 0, -0.9, -0.3);
      add(thick * 1.1, back, -1, 0);
    } // prettier-ignore
  for (const [a, b] of next) {
    const p = id.get(a),
      q = id.get(b),
      quad = (s, t, u, v) => J.push(s, u, t, t, u, v);
    quad(a, b, p, q);
    quad(p, q, p + 1, q + 1);
    quad(p + 1, q + 1, p + 2, q + 2);
  }
  return { P: Float32Array.from(Q), N: Float32Array.from(M), copy, I: J };
}

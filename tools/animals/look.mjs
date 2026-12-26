// Quick pictures of the animals without a browser: a small software renderer with a sun, sky light and a soft shadow on the ground.
//   node tools/animals/look.mjs KIND out.png [--lod 0] [--w 520 --h 400] [--n 3] [--set 0] [--pose "..."] "yaw,pitch,dist,x,y,z" ...
// yaw 0 looks at the right side with the head to the right, 90 from behind, -90 from the front; x, y, z is the point looked at.
import zlib from 'node:zlib';
import fs from 'node:fs';
import { grow } from '../../js/th/animals/flesh.js';
import { KINDS, COATS } from '../../js/th/animals/kinds/index.js';
import { stand } from './pose.mjs';
const png = (w, h, px) => {
  const crc = (b) => {
      let c = ~0;
      for (const x of b) {
        c ^= x;
        for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
      }
      return ~c >>> 0;
    },
    chunk = (t, d) => {
      const b = Buffer.concat([Buffer.from(t), d]),
        l = Buffer.alloc(4),
        c = Buffer.alloc(4);
      l.writeUInt32BE(d.length);
      c.writeUInt32BE(crc(b));
      return Buffer.concat([l, b, c]);
    },
    raw = Buffer.alloc(h * (w * 3 + 1)),
    H = Buffer.alloc(13);
  for (let y = 0; y < h; y++) Buffer.from(px.buffer, px.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1);
  H.writeUInt32BE(w, 0);
  H.writeUInt32BE(h, 4);
  H[8] = 8;
  H[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', H),
    chunk('IDAT', zlib.deflateSync(raw, { level: 6 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
};
const unit = (a) => {
    const l = Math.hypot(...a) || 1;
    return a.map((x) => x / l);
  },
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  SUN = unit([0.45, 0.75, 0.55]),
  hash = (x, y, z) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
    return s - Math.floor(s);
  },
  noise = (x, y, z) => {
    const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)],
      s = (t) => t * t * (3 - 2 * t),
      [f, g, h] = [s(x - i), s(y - j), s(z - k)];
    let v = 0;
    for (let c = 0; c < 8; c++)
      v += hash(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2)) * (c & 1 ? f : 1 - f) * (c & 2 ? g : 1 - g) * (c & 4 ? h : 1 - h);
    return v;
  };
export class View {
  constructor(w, h, bg = [0.62, 0.7, 0.8]) {
    this.w = w;
    this.h = h;
    this.c = new Float32Array(w * h * 3);
    this.z = new Float32Array(w * h).fill(1e9);
    for (let i = 0; i < w * h; i++) this.c.set(bg, i * 3);
  }
  look(yaw, pitch, dist, at, fov = 24) {
    const a = (yaw * Math.PI) / 180,
      p = (pitch * Math.PI) / 180,
      back = [-Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)];
    this.eye = at.map((q, i) => q + back[i] * dist);
    this.F = back.map((q) => -q);
    this.R = unit(cross(this.F, [0, 1, 0]));
    this.U = cross(this.R, this.F);
    this.f = this.h / 2 / Math.tan((fov * Math.PI) / 360);
    return this;
  }
  to(p) {
    const d = [p[0] - this.eye[0], p[1] - this.eye[1], p[2] - this.eye[2]],
      z = dot(d, this.F);
    return [this.w / 2 + (dot(d, this.R) / z) * this.f, this.h / 2 - (dot(d, this.U) / z) * this.f, z];
  }
  tri(A, B, C, frag) {
    const [a, b, c] = [this.to(A), this.to(B), this.to(C)];
    if (a[2] < 0.05 || b[2] < 0.05 || c[2] < 0.05) return;
    const s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(s) < 1e-9) return;
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))),
      x1 = Math.min(this.w - 1, Math.ceil(Math.max(a[0], b[0], c[0]))),
      y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))),
      y1 = Math.min(this.h - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5,
          py = y + 0.5,
          u = ((px - a[0]) * (c[1] - a[1]) - (py - a[1]) * (c[0] - a[0])) / s,
          v = ((b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0])) / s;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const z = 1 / ((1 - u - v) / a[2] + u / b[2] + v / c[2]),
          o = y * this.w + x;
        if (z >= this.z[o]) continue;
        const q = frag([((1 - u - v) / a[2]) * z, (u / b[2]) * z, (v / c[2]) * z]);
        if (!q) continue;
        this.z[o] = z;
        this.c.set(q, o * 3);
      }
  }
}
// draws one animal: M a level of the model, X its bones as rows of 12 numbers (or null), coat: four colours
export function draw(V, M, X, coat, { pattern = null, ground = true, blink = 0, relief = null } = {}) {
  const n = M.pos.length / 3,
    P = new Float64Array(n * 3),
    N = new Float64Array(n * 3);
  for (let i = 0; i < n; i++) {
    const p = [M.pos[i * 3], M.pos[i * 3 + 1], M.pos[i * 3 + 2]],
      m = [M.nor[i * 4], M.nor[i * 4 + 1], M.nor[i * 4 + 2]].map((q) => q / 127);
    if (!X) {
      P.set(p, i * 3);
      N.set(m, i * 3);
      continue;
    }
    for (let k = 0; k < 4; k++) {
      const w = M.wei[i * 4 + k] / 255;
      if (!w) continue;
      const o = M.bon[i * 4 + k] * 12;
      for (let r = 0; r < 3; r++) {
        P[i * 3 + r] += w * (X[o + r * 4] * p[0] + X[o + r * 4 + 1] * p[1] + X[o + r * 4 + 2] * p[2] + X[o + r * 4 + 3]);
        N[i * 3 + r] += w * (X[o + r * 4] * m[0] + X[o + r * 4 + 1] * m[1] + X[o + r * 4 + 2] * m[2]);
      }
    }
  }
  const at = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]],
    // the sun's view: a coarse depth map
    S = 420,
    D = new Float32Array(S * S).fill(-1e9),
    e = unit(cross(SUN, [0, 1, 0])),
    g = cross(e, SUN);
  let lo = [1e9, 1e9],
    hi = [-1e9, -1e9];
  for (let i = 0; i < n; i++) {
    const p = at(P, i),
      a = dot(p, e),
      b = dot(p, g);
    lo = [Math.min(lo[0], a), Math.min(lo[1], b)];
    hi = [Math.max(hi[0], a), Math.max(hi[1], b)];
  }
  const size = Math.max(hi[0] - lo[0], hi[1] - lo[1], 1e-6),
    sc = (S - 4) / size,
    sp = (p) => [(dot(p, e) - lo[0]) * sc + 2, (dot(p, g) - lo[1]) * sc + 2, dot(p, SUN)];
  for (let f = 0; f < M.ind.length; f += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => sp(at(P, M.ind[f + k]))),
      s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(s) < 1e-9) continue;
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); y <= Math.min(S - 1, Math.max(a[1], b[1], c[1])); y++)
      for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); x <= Math.min(S - 1, Math.max(a[0], b[0], c[0])); x++) {
        const u = ((x + 0.5 - a[0]) * (c[1] - a[1]) - (y + 0.5 - a[1]) * (c[0] - a[0])) / s,
          v = ((b[0] - a[0]) * (y + 0.5 - a[1]) - (b[1] - a[1]) * (x + 0.5 - a[0])) / s;
        if (u < -0.02 || v < -0.02 || u + v > 1.02) continue;
        const d = a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v;
        if (d > D[y * S + x]) D[y * S + x] = d;
      }
  }
  const TAPS = [
      [0, 0],
      [1.3, 0.4],
      [-1.3, 0.6],
      [0.5, -1.3],
      [-0.6, -1.2],
    ],
    lit = (p, bias) => {
      const q = sp(p);
      let s = 0;
      for (const [a, b] of TAPS) {
        const x = Math.round(q[0] + a),
          y = Math.round(q[1] + b);
        if (x < 0 || y < 0 || x >= S || y >= S || D[y * S + x] < q[2] + bias * size) s += 0.2;
      }
      return s;
    };
  if (ground) {
    const r = size * 2.2,
      G = [
        [-r, 0, -r],
        [r, 0, -r],
        [r, 0, r],
        [-r, 0, r],
      ];
    for (const T of [
      [0, 1, 2],
      [0, 2, 3],
    ])
      V.tri(G[T[0]], G[T[1]], G[T[2]], (k) => {
        const p = [0, 1, 2].map((q) => G[T[0]][q] * k[0] + G[T[1]][q] * k[1] + G[T[2]][q] * k[2]),
          s = lit(p, 0.004),
          t = 0.85 + 0.3 * noise(p[0] * 9, 0, p[2] * 9) + 0.3 * (noise(p[0] * 220, 0, p[2] * 220) - 0.5);
        return [0.42, 0.38, 0.32].map((q) => q * t * (0.35 + 0.65 * s));
      });
  }
  for (let f = 0; f < M.ind.length; f += 3) {
    const I = [M.ind[f], M.ind[f + 1], M.ind[f + 2]],
      m = M.col[I[0] * 4 + 3];
    V.tri(at(P, I[0]), at(P, I[1]), at(P, I[2]), (k) => {
      const mixv = (A, w, j) => A[I[0] * w + j] * k[0] + A[I[1] * w + j] * k[1] + A[I[2] * w + j] * k[2],
        three = (A, w) => [mixv(A, w, 0), mixv(A, w, 1), mixv(A, w, 2)],
        p = three(P, 3),
        b = three(M.pos, 3);
      let nn = unit(three(N, 3));
      const v = unit([V.eye[0] - p[0], V.eye[1] - p[1], V.eye[2] - p[2]]);
      if (dot(nn, v) < -0.2 && m > 3) nn = nn.map((q) => -q);
      const ao = mixv(M.nor, 4, 3) / 127,
        c = three(M.col, 4).map((q) => q / 255),
        aux = [mixv(M.aux, 2, 0), mixv(M.aux, 2, 1)];
      const k0 = three(M.ski, 4).map((q) => (q / 255) ** 2),
        own = mixv(M.ski, 4, 3) / 255;
      let a = coat[0].slice(),
        gloss = 0.03,
        sharp = 12;
      for (let j = 0; j < 3; j++) a = a.map((q, i) => q + (coat[j + 1][i] - q) * c[j]);
      if (pattern) a = pattern(b, a, c, coat, noise);
      if (m === 4) a = a.map((q) => q * (0.86 + 0.2 * aux[0]) * (0.8 + 0.4 * aux[1]));
      else if (m === 0) {
        // streaks: noise drawn out along the way the hair lies
        const f = three(M.flo, 4).map((q) => q / 127),
          hs = mixv(M.flo, 4, 3) / 127,
          w = hs > 0.01 ? 0.0025 : 0;
        let q = 0;
        for (let i = -3; i <= 3; i++) q += noise((b[0] + f[0] * i * w) * 520, (b[1] + f[1] * i * w) * 520, (b[2] + f[2] * i * w) * 520) / 7;
        const soft = noise(b[0] * 45, b[1] * 60, b[2] * 60);
        a = a.map((x) => x * (1 + (q - 0.5) * 1.1 * Math.min(1, hs * 2) + (soft - 0.5) * 0.3));
      }
      else if (m === 6) a = a.map((q) => q * (0.75 + 0.35 * noise(aux[0] * 30, aux[1] * 6, 1)) * (0.8 + 0.3 * aux[1]));
      a = a.map((q, i) => q + (k0[i] - q) * own);
      if (m === 0) gloss += 0.35 * aux[0] * own;
      if (m === 0 && aux[0] > 0.3) sharp = 40;
      if (m === 1) {
        const r = Math.hypot(...aux);
        a = r < 0.42 ? [0.004, 0.004, 0.004] : a.map((q) => (r > 0.92 ? q * 0.3 : q * (0.7 + 0.6 * (r - 0.4))));
        if (blink) a = [0.1, 0.07, 0.05];
        gloss = 1;
        sharp = 220;
      } else if (m === 2) {
        gloss = 0.15;
        sharp = 40;
      }
      if (relief && m === 0) {
        const e = 0.002,
          h0 = relief(b[0], b[1], Math.abs(b[2])),
          g = [relief(b[0] + e, b[1], b[2]) - h0, relief(b[0], b[1] + e, b[2]) - h0, relief(b[0], b[1], b[2] + e) - h0].map((q) => q / e);
        nn = unit(nn.map((q, i) => q - g[i]));
      }
      const nl = Math.max(0, dot(nn, SUN)),
        s = nl > 0 ? lit(p, 0.012) : 0,
        h = unit([SUN[0] + v[0], SUN[1] + v[1], SUN[2] + v[2]]),
        sky = 0.5 + 0.5 * nn[1],
        shine = gloss * Math.pow(Math.max(0, dot(nn, h)), sharp) * (s + 0.05) * 2;
      return [0, 1, 2].map(
        (j) => a[j] * (nl * s * [2.7, 2.5, 2.2][j] + ao * ([0.33, 0.3, 0.25][j] * (1 - sky) + [0.6, 0.7, 0.85][j] * sky)) + shine,
      );
    });
  }
}
// the relief of a kind is written for the graphics card; close enough to javascript to be read as such
export const plain = (K) => {
  if (!K.relief) return null;
  const js = K.relief.replace(/float /g, 'let ').replace(/([^\w])\.(\d)/g, '$10.$2').replace(/(\d)\.(?!\d)/g, '$1.0');
  const f = new Function('b', 'smoothstep', 'abs', 'sin', 'cos', 'max', 'min', 'fract', 'floor', 'length', `let h = 0; ${js}; return h;`),
    ss = (a, b, x) => ((x = Math.min(1, Math.max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x));
  return (x, y, z) => f({ x, y, z }, ss, Math.abs, Math.sin, Math.cos, Math.max, Math.min, (q) => q - Math.floor(q), Math.floor, Math.hypot);
};
export const save = (file, views, across) => {
  const { w, h } = views[0],
    n = Math.min(across, views.length),
    rows = Math.ceil(views.length / n),
    px = new Uint8Array(w * n * h * rows * 3);
  views.forEach((V, i) => {
    const X = (i % n) * w,
      Y = Math.floor(i / n) * h;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w * 3; x++) {
        const c = V.c[y * w * 3 + x] * 0.95,
          t = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
        px[((Y + y) * w * n + X) * 3 + x] = 255 * Math.pow(Math.min(1, Math.max(0, t)), 1 / 2.2);
      }
  });
  fs.writeFileSync(file, png(w * n, h * rows, px));
};
if (process.argv[1].endsWith('look.mjs')) {
  const a = process.argv.slice(2),
    id = a.shift(),
    out = a.shift(),
    o = { lod: 0, w: 520, h: 400, n: 3, set: 0, pose: '' },
    views = [];
  while (a.length) {
    const k = a.shift();
    if (k.startsWith('--')) o[k.slice(2)] = a.shift();
    else views.push(k.split(',').map(Number));
  }
  const K = KINDS[id],
    t = Date.now(),
    A = grow(K, [+o.lod]),
    M = A.levels[+o.lod];
  console.log(id, 'triangles', M.ind.length / 3, 'points', M.pos.length / 3, Date.now() - t, 'ms');
  const coat = COATS[id][+o.set],
    X = o.pose ? stand(K, A, o.pose) : null,
    s = K.size;
  if (!views.length) views.push([20, 12, 3.2 * s], [-50, 10, 3 * s], [120, 15, 3 * s]);
  save(
    out,
    views.map(([yaw, pitch, dist, x = 0, y = K.height * 0.55, z = 0]) => {
      const V = new View(+o.w, +o.h).look(yaw, pitch, dist, [x, y, z]);
      draw(V, M, X, coat, { pattern: K.pattern, ground: !K.afloat, blink: +o.blink || 0, relief: plain(K) });
      return V;
    }),
    +o.n,
  );
}

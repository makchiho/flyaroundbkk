// Portraits without a browser: the page's shading of skin, eyes, hair and cloth, written out once more in plain numbers.
// node lit.mjs out cols detail "[{views}]" outfit...     view: { yaw, pitch, at, size, w, h, sun: [azimuth, height], S: state }
import { make } from '../../../js/play/hero/build.js';
import { Mover } from '../../../js/play/hero/motion.js';
import { Soft } from '../../../js/play/hero/soft.js';
import { Frame, skinned } from '../../../js/play/hero/pose.js';
import * as W from '../../../js/play/hero/wardrobe.js';
import { png, SHOTS } from './ras.mjs';
import { HEAD } from '../../../js/play/hero/face.js';
const { min, max, abs, exp, pow, sin, cos, hypot, sqrt, floor, atan2, PI } = Math;
const ss = (a, b, x) => {
    x = max(0, min(1, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  },
  mix = (a, b, t) => a + (b - a) * t,
  cl = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
// ---- the page's noise ----
const NS = 512,
  noi = (() => {
    const f = new Float32Array(NS * NS);
    let amp = 1;
    for (const p of [8, 16, 32, 64, 128]) {
      let s = p * 31 + 7;
      const g = new Float32Array(p * p).map(() => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296),
        k = NS / p;
      for (let y = 0; y < NS; y++)
        for (let x = 0; x < NS; x++) {
          const Y = y / k,
            X = x / k,
            y0 = Y | 0,
            x0 = X | 0,
            q = (t) => t * t * t * (t * (t * 6 - 15) + 10),
            sy = q(Y - y0),
            sx = q(X - x0),
            a = (y0 % p) * p,
            b = ((y0 + 1) % p) * p,
            x1 = (x0 + 1) % p;
          f[y * NS + x] += amp * mix(mix(g[a + x0], g[a + x1], sx), mix(g[b + x0], g[b + x1], sx), sy);
        }
      amp *= 0.55;
    }
    let m = 0;
    for (const q of f) m += q;
    m /= f.length;
    let d = 0;
    for (const q of f) d += (q - m) ** 2;
    d = sqrt(d / f.length);
    return f.map((q) => ((q - m) / d) * 0.155);
  })();
const mips = [noi];
for (let n = NS / 2; n >= 1; n /= 2) {
  const a = mips.at(-1),
    b = new Float32Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      b[y * n + x] =
        (a[2 * y * 2 * n + 2 * x] +
          a[2 * y * 2 * n + 2 * x + 1] +
          a[(2 * y + 1) * 2 * n + 2 * x] +
          a[(2 * y + 1) * 2 * n + 2 * x + 1]) /
        4;
  mips.push(b);
}
const tap = (l, x, y) => {
  const n = NS >> l,
    m = mips[l];
  x = x * n - 0.5;
  y = y * n - 0.5;
  const i = floor(x),
    j = floor(y),
    u = x - i,
    v = y - j,
    w = (a, b) => m[(((b % n) + n) % n) * n + (((a % n) + n) % n)];
  return mix(mix(w(i, j), w(i + 1, j), u), mix(w(i, j + 1), w(i + 1, j + 1), u), v);
};
const noise = (x, y, px) => {
  const l = min(8, max(0, Math.log2(max(px, 1e-6) * 512))),
    a = floor(l);
  return mix(tap(a, x, y), tap(a + 1, x, y), l - a);
};
const norm = (v) => {
    const l = 1 / (hypot(v[0], v[1], v[2]) || 1);
    return [v[0] * l, v[1] * l, v[2] * l];
  },
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lin = (h) =>
  [16, 8, 0].map((e) => {
    const c = ((h >> e) & 255) / 255;
    return c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
const SKY = [0.62, 0.78, 1.05],
  GND = [0.36, 0.33, 0.29],
  SUN = [3.3, 2.85, 2.35];
const env = (d, r) => {
  const u = ss(-0.25 - r * 0.6, 0.25 + r * 0.6, d[1]);
  return [0, 1, 2].map((i) => mix(GND[i], SKY[i] * (1 + 0.4 * (1 - max(d[1], 0))), u));
};
const CH = 29;
function raster(M, V) {
  const w = V.w,
    h = V.h,
    K = 2,
    WW = w * K,
    HH = h * K,
    D = new Float32Array(WW * HH).fill(1e9),
    G = new Float32Array(WW * HH * CH);
  const cy = cos(V.yaw),
    sy = sin(V.yaw),
    p = V.pitch ?? 0.03,
    cp = cos(p),
    sp = sin(p),
    f = [sy * cp, sp, cy * cp],
    r = [cy, 0, -sy],
    u = [-sy * sp, cp, -cy * sp],
    s = HH / V.size,
    fov = ((V.fov ?? 24) * PI) / 180,
    dist = V.size / 2 / Math.tan(fov / 2),
    cam = [0, 1, 2].map((i) => V.at[i] + f[i] * dist);
  const n = M.P.length / 3,
    X = new Float32Array(n),
    Y = new Float32Array(n),
    Z = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const d = [M.P[i * 3] - cam[0], M.P[i * 3 + 1] - cam[1], M.P[i * 3 + 2] - cam[2]],
      z = -dot(d, f);
    Z[i] = z;
    const q = (dist * s) / z;
    X[i] = WW / 2 + dot(d, r) * q;
    Y[i] = HH / 2 - dot(d, u) * q;
  }
  const A = M.A,
    E = new Float32Array(CH),
    fr = (x) => x - floor(x);
  for (let t = 0; t < M.I.length; t += 3) {
    const a = M.I[t],
      b = M.I[t + 1],
      c = M.I[t + 2],
      ar = (X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a]);
    if (!ar) continue;
    const back = ar > 0,
      stuff = A.info[a * 4],
      slot = A.info[a * 4 + 1];
    if (back && stuff <= 1) continue;
    const x0 = max(0, floor(min(X[a], X[b], X[c]))),
      x1 = min(WW - 1, Math.ceil(max(X[a], X[b], X[c]))),
      y0 = max(0, floor(min(Y[a], Y[b], Y[c]))),
      y1 = min(HH - 1, Math.ceil(max(Y[a], Y[b], Y[c])));
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5,
          py = y + 0.5;
        let wb = ((px - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (py - Y[a])) / ar,
          wc = ((X[b] - X[a]) * (py - Y[a]) - (px - X[a]) * (Y[b] - Y[a])) / ar,
          wa = 1 - wb - wc;
        if (wa < 0 || wb < 0 || wc < 0) continue;
        const z = 1 / (wa / Z[a] + wb / Z[b] + wc / Z[c]),
          q = y * WW + x;
        if (z >= D[q]) continue;
        wa *= z / Z[a];
        wb *= z / Z[b];
        wc *= z / Z[c];
        const I = (B, k, j, d) => (wa * B[a * k + j] + wb * B[b * k + j] + wc * B[c * k + j]) / d;
        E[0] = stuff;
        E[1] = slot;
        E[2] = I(A.uv, 2, 0, 1);
        E[3] = I(A.uv, 2, 1, 1);
        E[4] = I(A.nrm, 4, 3, 127);
        E[5] = I(A.info, 4, 2, 4000);
        E[6] = I(A.info, 4, 3, 1);
        E[7] = back ? 1 : 0;
        for (let k = 0; k < 3; k++) {
          E[8 + k] = I(M.P, 3, k, 1);
          E[11 + k] = I(M.N, 3, k, 1);
          E[14 + k] = I(A.pos, 3, k, 1);
          E[17 + k] = I(A.nrm, 4, k, 127);
          E[20 + k] = I(M.T, 3, k, 1);
        }
        if (stuff === 13) {
          const kind = E[6],
            v = E[3],
            id = kind < 0.5 ? 0 : E[5] * 4000,
            px_ = dist * 0.0008,
            ux = kind < 0.5 ? E[2] : E[2] * 0.0075 + id * 0.0131,
            vv = kind < 0.5 ? v : v * 0.2,
            s1 = noise(ux * 7, vv * 0.35 + id * 0.11, px_ * 7),
            s2 = noise(ux * 27, vv * 0.9 + 0.3, px_ * 27),
            strand = s1 * 1.1 + s2 * 0.9;
          let al;
          if (kind > 1.5)
            ((al = max(ss(0, 0.12, 0.55 - abs(fr(ux * 1400) - 0.5) * 1.15 - v * 0.42), ss(0.2, 0.1, v))),
              (al = mix(al, 0.85 - 0.75 * v, ss(0.0002, 0.0007, px_))));
          else if (kind > 0.5) al = ss(-0.05, 0.25, strand + 0.66 - 0.95 * ss(0.35, 1, v) - 0.85 * ss(0.3, 1, abs(E[2])));
          else al = ss(0, 0.3, strand + 0.25 + (E[5] - 0.006) * 90);
          {
            const hh = fr(sin(x * 12.9898 + y * 78.233) * 43758.5453);
            if (al < 0.04 + 0.92 * hh) continue;
          }
          E[24] = strand;
        }
        D[q] = z;
        G.set(E, q * CH);
      }
  }
  return { WW, HH, D, G, cam, f, dist };
}
function shadowMap(M, sun, at, size) {
  const R = 900,
    D = new Float32Array(R * R).fill(1e9),
    x = norm(cross([0, 1, 0], sun)),
    y = cross(sun, x),
    s = R / size,
    n = M.P.length / 3,
    X = new Float32Array(n),
    Y = new Float32Array(n),
    Z = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const d = [M.P[i * 3] - at[0], M.P[i * 3 + 1] - at[1], M.P[i * 3 + 2] - at[2]];
    X[i] = R / 2 + dot(d, x) * s;
    Y[i] = R / 2 + dot(d, y) * s;
    Z[i] = -dot(d, sun);
  }
  for (let t = 0; t < M.I.length; t += 3) {
    const a = M.I[t],
      b = M.I[t + 1],
      c = M.I[t + 2],
      ar = (X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a]);
    if (!ar) continue;
    for (let j = max(0, floor(min(Y[a], Y[b], Y[c]))); j <= min(R - 1, max(Y[a], Y[b], Y[c])); j++)
      for (let i = max(0, floor(min(X[a], X[b], X[c]))); i <= min(R - 1, max(X[a], X[b], X[c])); i++) {
        const px = i + 0.5,
          py = j + 0.5,
          wb = ((px - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (py - Y[a])) / ar,
          wc = ((X[b] - X[a]) * (py - Y[a]) - (px - X[a]) * (Y[b] - Y[a])) / ar,
          wa = 1 - wb - wc;
        if (wa < 0 || wb < 0 || wc < 0) continue;
        const z = wa * Z[a] + wb * Z[b] + wc * Z[c];
        if (z < D[j * R + i]) D[j * R + i] = z;
      }
  }
  return (P, N, soft) => {
    const d = [0, 1, 2].map((i) => P[i] + N[i] * 0.0035 - at[i]),
      u = R / 2 + dot(d, x) * s,
      v = R / 2 + dot(d, y) * s,
      z = -dot(d, sun) - 0.0015;
    let q = 0;
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + u * 7.1 + v * 3.3,
        r = sqrt((i + 0.5) / 9) * soft * s,
        X_ = floor(u + cos(a) * r),
        Y_ = floor(v + sin(a) * r);
      q += X_ < 0 || Y_ < 0 || X_ >= R || Y_ >= R || D[Y_ * R + X_] > z ? 1 : 0;
    }
    return q / 9;
  };
}
const ggx = (N, V, L, rough) => {
  const H = norm([V[0] + L[0], V[1] + L[1], V[2] + L[2]]),
    a = max(rough * rough, 0.002),
    nh = max(dot(N, H), 0),
    nl = max(dot(N, L), 0),
    nv = max(dot(N, V), 0.02),
    d = nh * nh * (a * a - 1) + 1,
    k = a / 2;
  return min((((a * a) / (PI * d * d)) * nl) / (4 * (nv * (1 - k) + k) * (nl * (1 - k) + k)), 40);
};
const refl = (V, N) => {
  const d = 2 * dot(V, N);
  return [N[0] * d - V[0], N[1] * d - V[1], N[2] * d - V[2]];
};
const lit = (alb, N, V, rough, f0, ao, sun, sh) => {
  const nv = max(dot(N, V), 1e-3),
    t = N[1] * 0.5 + 0.5,
    fe = f0 + (max(1 - rough, f0) - f0) * pow(1 - nv, 5),
    e = env(refl(V, N), rough),
    nl = max(dot(N, sun), 0),
    g = sh ? ggx(N, V, sun, rough) * 0.04 * sh : 0;
  return alb.map(
    (a, i) => a * (SUN[i] * nl * sh + mix(GND[i], SKY[i], t) * ao) + e[i] * fe * ao * (1 - rough * 0.5) + SUN[i] * g,
  );
};
const mul = (a, b) => a.map((q, i) => q * (b.length ? b[i] : b)),
  mx = (a, b, t) => a.map((q, i) => mix(q, b[i], t)),
  add = (a, b) => a.map((q, i) => q + b[i]);
function shade(B, paint, sun, own) {
  const { WW, HH, D, G, cam, dist } = B,
    n = WW * HH,
    H = new Float32Array(n),
    X = new Array(n);
  const F = paint.face,
    F2 = paint.face2,
    brow_ = lin(paint.brow),
    lip_ = lin(paint.lip),
    iris_ = lin(paint.iris),
    col = {};
  for (const k in paint.col) col[k] = lin(paint.col[k]);
  const px = dist * 0.0008,
    g2 = (x, y) => exp(-x * x - y * y);
  for (let q = 0; q < n; q++) {
    if (D[q] > 1e8) continue;
    const g = G.subarray(q * CH, q * CH + CH),
      st = g[0],
      sl = g[1];
    if (st === 0) {
      const hx = g[14] - HEAD[0],
        hz = g[16] - HEAD[2],
        X_ = abs(hx);
      let hy = g[15] - HEAD[1];
      if (hy < 0) hy /= F[2];
      const nb = [abs(g[17]), abs(g[18]), abs(g[19])],
        fl = nb[2] > max(nb[0], nb[1]) ? [g[14], g[15]] : nb[0] > nb[1] ? [g[16], g[15]] : [g[14], g[16]];
      const mott = noise(fl[0] * 2.3, fl[1] * 2.3, px * 2.3) * 0.6 + noise(fl[0] * 9.1 + 0.3, fl[1] * 9.1 + 0.3, px * 9.1) * 0.4;
      let brow = 0,
        lip = 0,
        pink = 0,
        beard = 0;
      const head = sl === 2;
      if (head) {
        const t = (X_ - 0.0115) / 0.038,
          mid = 0.0205 + F2[1] + 0.0068 * sin(cl(t) * 2.35) - 0.0035 * t * t,
          hf = 0.0044 * F2[0] * ss(-0.03, 0.12, t) * ss(1.06, 0.45, t),
          slant = X_ * 1.6 + (hy - mid) * mix(0.35, -1.5, ss(0, 0.5, t)),
          hairs =
            noise(slant * 5.2, (hy - mid) * 0.8 + X_ * 0.4, px * 5) * 0.6 +
            noise(slant * 14, (hy - mid) * 2.1 + X_, px * 14) * 0.75 +
            0.5;
        brow =
          ss(hf * 1.25, hf * 0.35, abs(hy - mid)) *
          (hz > 0.03 ? 1 : 0) *
          ss(0.12, 0.62, hairs + 0.32 * ss(hf, 0, abs(hy - mid))) *
          ss(-0.06, 0.1, t) *
          ss(1.08, 0.85, t);
        const m = min(X_ / F[0], 1),
          k = pow(max(1 - pow(m, 2.4), 0), 0.72),
          y0 = -0.0722 - 0.0011 * g2(X_ / 0.0052, 0) + 0.0005 * g2((X_ - 0.0095) / 0.006, 0) + 0.0011 * ss(0.45, 1, m),
          dy = hy - y0,
          up = 0.0082 * F[1] * k * (1 - 0.17 * g2(X_ / 0.0034, 0) + 0.1 * g2((X_ - 0.0066) / 0.0045, 0)) * (1 - 0.18 * m),
          lo = 0.0101 * F[1] * k * (1 - 0.12 * m);
        lip = hz > 0.055 && X_ < F[0] ? ss(up * 1.12 + 0.0004, up * 0.8, dy) * ss(-lo * 1.1 - 0.0006, -lo * 0.8, dy) : 0;
        pink =
          0.55 * g2((X_ - 0.04) / 0.019, (hy + 0.03) / 0.017) * ss(0.02, 0.05, hz) +
          0.5 * g2(X_ / 0.014, (hy + 0.036) / 0.014) * ss(0.06, 0.085, hz);
        pink = pink * (0.5 + F2[3]) - 0.35 * g2((X_ - 0.03) / 0.017, (hy + 0.014) / 0.006) * ss(0.05, 0.06, hz);
        beard =
          F[3] * ss(-0.048, -0.066, hy - 0.28 * max(0, 0.045 - hz)) * ss(-0.03, 0.02, hz) * (1 - lip) * ss(-0.135, -0.105, hy) +
          F[3] * 0.8 * ss(0.028, 0.02, X_) * ss(-0.05, -0.054, hy) * ss(-0.0665, -0.0625, hy) * (hz > 0.05 ? 1 : 0);
      } else if (sl === 3) pink = 0.5;
      const fine = ss(0.0011, 0.00025, px),
        dots = ss(0.12, 0.3, noise(fl[0] * 38, fl[1] * 38, px * 38) + 0.12);
      H[q] =
        (noise(fl[0] * 21, fl[1] * 21, px * 21) * 0.00016 + noise(fl[0] * 47 + 0.7, fl[1] * 47 + 0.7, px * 47) * 0.00008) * fine +
        lip * noise(hx * 17, hy * 1.7, px * 17) * 0.0003 * fine +
        brow * 0.0003 -
        beard * dots * 0.00004 * fine;
      X[q] = { mott, brow, lip, pink, beard, dots, hx, hy, hz, X_, fl, head };
    } else if (st !== 1 && st !== 13) {
      const u = [g[2], g[3]];
      let h = 0;
      if (st === 2) {
        const sag = ss(1.16, 0.98, g[15]),
          pl = ss(0.16, 0, hypot(abs(g[14]) - 0.165, g[15] - 1.27));
        h =
          noise(u[0] * 2.1 + u[1] * 1.3, u[1] * 4.6, px * 4.6) * (0.001 + 0.003 * sag) +
          noise(abs(g[14]) * 5.5 + g[15] * 6.5, abs(g[14]) * 1.3 - g[15] * 1.1, px * 6) * 0.0042 * pl;
      } else if (st === 3)
        h = noise(u[0] * 5.3, u[1] * 5.3, px * 5.3) * 0.0022 + noise(u[0] * 11 + 0.5, u[1] * 11 + 0.5, px * 11) * 0.0009;
      h += 0.0007 * ss(0.0222, 0.0206, g[5]) * (st <= 4 ? 1 : 0);
      H[q] = h;
    }
  }
  const out = new Float32Array(n * 3);
  for (let y = 0; y < HH; y++)
    for (let x = 0; x < WW; x++) {
      const q = y * WW + x;
      if (D[q] > 1e8) {
        const b = mix(0.62, 0.5, y / HH);
        out[q * 3] = b * 0.62;
        out[q * 3 + 1] = b * 0.7;
        out[q * 3 + 2] = b * 0.8;
        continue;
      }
      const g = G.subarray(q * CH, q * CH + CH),
        st = g[0],
        P = [g[8], g[9], g[10]],
        V = norm([cam[0] - P[0], cam[1] - P[1], cam[2] - P[2]]);
      let N = norm([g[11], g[12], g[13]]);
      if (g[7] && st !== 0 && st !== 1 && st !== 13) N = mul(N, -1);
      const Nf = dot(N, V) < 0 && st === 13 ? mul(N, -1) : N;
      let M = N;
      {
        const qx = x + 1 < WW && abs(D[q + 1] - D[q]) < 0.004 && G[(q + 1) * CH] === st ? q + 1 : 0,
          qy = y + 1 < HH && abs(D[q + WW] - D[q]) < 0.004 && G[(q + WW) * CH] === st ? q + WW : 0;
        if (qx && qy && st !== 1 && st !== 13) {
          const a = [0, 1, 2].map((i) => G[qx * CH + 8 + i] - P[i]),
            b = [0, 1, 2].map((i) => G[qy * CH + 8 + i] - P[i]),
            r = cross(b, N),
            s_ = cross(N, a),
            d = dot(a, r),
            k = d < 0 ? -1 : 1,
            hx = H[qx] - H[q],
            hy = H[qy] - H[q];
          M = norm([0, 1, 2].map((i) => abs(d) * N[i] - k * (hx * r[i] + hy * s_[i])));
        }
      }
      let c;
      if (st === 0) {
        const e = X[q],
          ao = cl(g[4]);
        let alb = (col[g[1]] ?? [0.5, 0.3, 0.2]).slice();
        alb = alb.map((a, i) => a * (1 + e.mott * [0.1, 0.16, 0.18][i]));
        alb = mx(alb, mul(alb, [1.1, 0.8, 0.76]), max(-1, min(1, e.pink)));
        alb = mx(
          alb,
          add(mul(brow_, 1.6), mul(alb, 0.25)),
          min(0.8, max(0, e.beard * mix(0.38, 0.75 * e.dots, ss(0.0009, 0.0003, px)))),
        );
        alb = mx(alb, mul(lip_, mix(1, 0.82 + 0.5 * noise(e.hx * 26, e.hy * 3, px * 26), 0.7)), e.lip * 0.85);
        alb = mx(alb, brow_, e.brow * 0.86);
        if (g[1] === 2) alb = mx(alb, mul(brow_, 0.5), g[6] / 255);
        let rough =
          mix(mix(0.5, 0.4, e.head ? ss(0.03, 0, e.X_) * ss(-0.05, 0, e.hy) : 0), 0.34, e.lip * 0.8) +
          noise(e.fl[0] * 13, e.fl[1] * 13, px * 13) * 0.1;
        const self = own(P, N, 0.0055),
          a3 = [pow(ao, 0.74), pow(ao, 0.96), pow(ao, 1.04)];
        c = mul(lit(alb, M, V, rough, 0.028, 1, sun, 0), a3);
        const n0 = dot(N, sun),
          n1 = dot(M, sun);
        for (let i = 0; i < 3; i++) {
          const w = [0.34, 0.13, 0.075][i],
            k = [0.75, 0.35, 0.2][i];
          let d = cl((mix(n1, n0, k) + w) / (1 + w));
          d *= mix(d, 1, 0.55);
          c[i] += alb[i] * SUN[i] * d * pow(self, [0.76, 0.95, 1][i]);
        }
        const thin = g[1] === 3 ? 1 : e.head ? 0.18 * ss(0.085, 0.092, e.hz) : 0;
        for (let i = 0; i < 3; i++)
          c[i] += sqrt(alb[i]) * [1, 0.16, 0.07][i] * SUN[i] * thin * 0.3 * cl(-n0 * 0.8 + 0.25) * mix(0.4, 1, self);
        const Hh = norm(add(V, sun)),
          f = 0.028 + 0.97 * pow(1 - max(dot(Hh, V), 0), 5),
          sp = self * f * (0.62 * ggx(M, V, sun, rough) + 0.38 * ggx(M, V, sun, rough * 0.62)) * mix(0.4, 1, ao);
        for (let i = 0; i < 3; i++) c[i] += SUN[i] * sp;
      } else if (st === 1) {
        const v = norm([g[20], g[21], g[22]]),
          e = [g[2], g[3]],
          r0 = hypot(...e),
          z = max(v[2], 0.35),
          s = 0.085 * ss(0.62, 0.3, r0),
          qx = e[0] - (v[0] / z) * s,
          qy = e[1] - (v[1] / z) * s,
          r = hypot(qx, qy),
          a = atan2(qy, qx),
          p_ = px * 100,
          ring = ss(0.6 + p_, 0.56 - p_, r),
          pup = ss(0.215 + p_, 0.19 - p_, r),
          ray = noise(a * 0.9, r * 0.16, p_ * 0.5) + 0.5 * noise(a * 2.3 + 0.4, r * 0.3, p_);
        let k = mul(iris_, (1 + 1.5 * ray) * mix(1.35, 0.55, ss(0.24, 0.58, r)));
        k = mx(k, mul(iris_, 0.18), ss(0.47, 0.6, r) * 0.8);
        k = mx(k, [0.004, 0.004, 0.004], pup);
        let wh = mul([0.66, 0.62, 0.58], 1 - 0.1 * ss(0.5, 1, r0));
        wh = mx(wh, [0.55, 0.3, 0.25], 0.3 * ss(0.85, 1.25, abs(e[0])));
        const gz = B.gaze[g[14] > 0 ? 0 : 1],
          yy = e[1] + gz[1] * 1.36,
          lid =
            mix(0.28, 1, ss(0.52, 0.02, yy)) *
            mix(0.55, 1, ss(-0.62, -0.3, yy)) *
            mix(0.55, 1, ss(1.4, 0.9, abs(e[0] + gz[0] * 1.36))),
          alb = mx(wh, k, ring),
          self = own(P, N, 0.0055);
        c = mul(lit(alb, N, V, 0.3, 0.028, 1, sun, 0), lid);
        const n0 = dot(N, sun);
        for (let i = 0; i < 3; i++) {
          let d = cl((n0 + 0.1) / 1.1);
          d *= mix(d, 1, 0.55);
          c[i] += alb[i] * SUN[i] * d * self * lid + SUN[i] * self * 0.03 * ggx(N, V, sun, 0.09) * lid;
        }
        const fr = 0.025 + 0.6 * pow(1 - max(dot(N, V), 0), 5),
          en = env(refl(V, N), 0.12);
        for (let i = 0; i < 3; i++) c[i] += en[i] * fr * lid * 1.6;
      } else if (st === 13) {
        N = Nf;
        const sr = g[24],
          T = norm([g[20] + N[0] * sr * 0.12, g[21] + N[1] * sr * 0.12, g[22] + N[2] * sr * 0.12]),
          v = g[3];
        let alb = mul(col[10], (1 + 0.7 * sr) * mix(0.75, 1.15, ss(0, 1, v)));
        const ao = cl(g[4]) * mix(1, 0.72 + 0.6 * sr, 0.8),
          self = own(P, N, 0.008);
        c = lit(alb, N, V, 0.75, 0.02, ao, sun, 0);
        const Hh = norm(add(V, sun)),
          T1 = norm(add(T, mul(N, -0.1 + 0.22 * sr))),
          T2 = norm(add(T, mul(N, 0.13 + 0.22 * sr))),
          t1 = dot(T1, Hh),
          t2 = dot(T2, Hh),
          nl = dot(N, sun),
          tl = dot(T, sun),
          g1 = pow(max(1 - t1 * t1, 0), 45),
          g3 = pow(max(1 - t2 * t2, 0), 12),
          fr = cl(nl * 1.3 + 0.25);
        const R = norm(refl(V, norm(add(N, mul(T, 0.25 * sr))))),
          en = env(R, 0.55);
        for (let i = 0; i < 3; i++)
          c[i] +=
            SUN[i] *
              self *
              (alb[i] * sqrt(max(1 - tl * tl, 0)) * cl(nl * 0.75 + 0.25) + fr * (g1 * 0.018 + g3 * 0.07 * sqrt(alb[i]))) +
            en[i] * (0.008 + 0.06 * pow(1 - max(dot(N, V), 0), 4)) * ao * (1 + sr);
      } else {
        const alb = col[g[1]] ?? [0.3, 0.3, 0.3],
          self = own(P, N, 0.005);
        let a = alb,
          ao = cl(g[4]);
        if (g[7]) {
          a = mul(a, 0.82);
          ao *= 0.55;
        }
        c = lit(a, M, V, st === 8 ? 0.22 : st === 2 ? 0.86 : 0.8, 0.035, ao, sun, self);
        const nv = max(dot(M, V), 0);
        for (let i = 0; i < 3; i++)
          c[i] += (st < 8 ? 0.5 : 0) * pow(1 - nv, 3.5) * sqrt(a[i]) * (mix(GND[i], SKY[i], N[1] * 0.5 + 0.5) * 0.35 * ao);
      }
      out.set(c, q * 3);
    }
  return out;
}
const tone = (x) => {
  x *= 0.62;
  return cl((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14));
};
const [, , out, cols, detail, views, ...ids] = process.argv,
  V = [];
for (const id of ids) {
  const o = /^\d+$/.test(id)
      ? W.random(+id)
      : id[0] === '{'
        ? W.whole(eval('(' + id + ')'))
        : W.OUTFITS.find((q) => q.id === id).look,
    A = make(W.cut(o), +detail),
    paint = W.paint(o);
  console.log(id, A.index.length / 3);
  for (const v of eval(views)) {
    const m = new Mover(A.rest, { tall: 1.72, fem: A.body.fem }),
      F = new Frame(A.rest),
      so = new Soft(A.soft, A.rest),
      at = { x: 0, y: 0, z: 0, yaw: PI };
    const S = v.S ?? { look: [sin(v.yaw) * 3 + (v.lx ?? 0), 1.6, cos(v.yaw) * 3] };
    for (let i = 0; i < 60; i++) {
      m.step(1 / 30, at, S);
      F.bend(m.pose);
      so.step(1 / 30, F, { x: 0, y: 0, z: 0, yaw: 0, k: 1 });
    }
    const n = A.pos.length / 3,
      sh = new Float32Array(n * 4),
      N = new Float32Array(n * 3),
      P = A.pos.slice(),
      T = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const L = P[i * 3] > 0 ? 0 : 1;
      for (let k = 0; k < 4; k++) sh[i * 4 + k] = A.shares[i * 4 + k] / 255;
      for (let k = 0; k < 3; k++) {
        const hr = A.info[i * 4] === 13;
        N[i * 3 + k] =
          A.nrm[i * 4 + k] / 127 + (hr ? 0 : ((m.fold[L] * A.turnA[i * 4 + k] + m.fold[2 + L] * A.turnB[i * 4 + k]) * 2) / 127);
        P[i * 3 + k] += (m.fold[L] * A.foldA[i * 4 + k] + m.fold[2 + L] * A.foldB[i * 4 + k]) * 1e-5;
        T[i * 3 + k] = hr ? A.turnA[i * 4 + k] / 127 : 0;
      }
    }
    const Q = skinned({ P, N, I: A.index, bones: A.bones, shares: sh }, F.m),
      Tq = skinned({ P, N: T, I: A.index, bones: A.bones, shares: sh }, F.m);
    const M = { P: Q.P, N: Q.N, T: Tq.N, I: A.index, A },
      az = v.sun?.[0] ?? 0.75,
      el = v.sun?.[1] ?? 0.7,
      sun = norm([sin(az) * cos(el), sin(el), cos(az) * cos(el)]),
      dist = v.size / 2 / Math.tan((12 * PI) / 180),
      cam = [v.at[0] + sin(v.yaw) * dist, v.at[1] + 0.03 * dist, v.at[2] + cos(v.yaw) * dist];
    for (let i = 0; i < n; i++)
      if (A.info[i * 4] === 1) {
        const b = A.bones[i * 4] * 12,
          mm = F.m,
          d = norm([cam[0] - Q.P[i * 3], cam[1] - Q.P[i * 3 + 1], cam[2] - Q.P[i * 3 + 2]]);
        for (let k = 0; k < 3; k++) M.T[i * 3 + k] = mm[b + k] * d[0] + mm[b + 4 + k] * d[1] + mm[b + 8 + k] * d[2];
      }
    const B = raster(M, v);
    B.gaze = [
      [0, 0],
      [0, 0],
    ];
    const c = shade(B, paint, sun, shadowMap(M, sun, v.at, max(v.size * 1.6, 0.7)));
    const w = v.w,
      h = v.h,
      px = new Uint8Array(w * h * 3);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        for (let k = 0; k < 3; k++) {
          let s = 0;
          for (let a = 0; a < 4; a++) s += tone(c[((y * 2 + (a >> 1)) * w * 2 + x * 2 + (a & 1)) * 3 + k]);
          px[(y * w + x) * 3 + k] = 255 * pow(s / 4, 1 / 2.2);
        }
    V.push({ w, h, px });
  }
}
const w = V[0].w,
  h = V[0].h,
  R = Math.ceil(V.length / cols),
  oo = new Uint8Array(w * cols * h * R * 3);
V.forEach((v, i) => {
  const X = (i % cols) * w,
    Y = floor(i / cols) * h;
  for (let y = 0; y < h; y++) oo.set(v.px.subarray(y * w * 3, (y + 1) * w * 3), ((Y + y) * w * cols + X) * 3);
});
png(w * cols, h * R, oo, SHOTS + out + '.png');

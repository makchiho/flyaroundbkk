// quick look at shapes without a browser: node draw.mjs out.png W H view...   view = JSON {make:'js code -> Shape', eye:[], at:[], fov}
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const D = new URL('../../../js/th/transit/', import.meta.url).pathname;
const { K, LIVERIES } = await import(D + 'kinds.js');
const { Shape } = await import(D + 'shape.js');
const { CARS } = await import(D + 'cars.js');
const { station } = await import(D + 'places.js');
const { stretch, tie } = await import(D + 'way.js');
const { by, way } = await import('./line.mjs');
const { bus } = await import(D + 'bus.js');
let boats = {},
  planes = {},
  road = {};
try {
  boats = await import(D + 'boats.js');
} catch (e) {
  if (!/Cannot find/.test(e.message)) console.log(e.message);
}
try {
  planes = await import(D + 'planes.js');
} catch (e) {
  if (!/Cannot find/.test(e.message)) console.log(e.message);
}
const text = () => [0, 0, 1, 1, 3];
const [out, W, H, ...views] = process.argv.slice(2);
const w = +W,
  h = +H,
  n = views.length,
  cols = Math.min(2, n),
  rows = Math.ceil(n / cols),
  img = Buffer.alloc(w * cols * h * rows * 3, 200);
const ctx = { Shape, CARS, bus, K, station, stretch, tie, text, boats, planes, by, way };
views.forEach((js, vi) => {
  const v = new Function(...Object.keys(ctx), 'return (' + js + ')')(...Object.values(ctx));
  const S = v.make,
    L = Object.values(LIVERIES)[v.livery || 0];
  const e = v.eye,
    a = v.at,
    F = norm(sub(a, e)),
    R = norm(cross(F, [0, 1, 0])),
    U = cross(R, F),
    f = h / 2 / Math.tan(((v.fov || 50) * Math.PI) / 360);
  const zb = new Float32Array(w * h).fill(1e9),
    ox = (vi % cols) * w,
    oy = Math.floor(vi / cols) * h;
  const sun = norm([0.45, 0.8, 0.5]);
  const T = [];
  for (let i = 0; i < S.at; i++) {
    const p = sub([S.p[i * 3], S.p[i * 3 + 1], S.p[i * 3 + 2]], e);
    T.push([dot(p, R), dot(p, U), dot(p, F)]);
  }
  let back = 0;
  for (let t = 0; t < S.i.length; t += 3) {
    let P = [S.i[t], S.i[t + 1], S.i[t + 2]];
    const kind = S.k[P[0] * 4],
      slot = S.k[P[0] * 4 + 2];
    if (kind === K.mesh && !v.mesh) continue;
    if (kind === K.pane) continue;
    // clip at the near plane
    let poly = P.map((i) => T[i]);
    const near = 0.05,
      c = [];
    for (let i = 0; i < poly.length; i++) {
      const A = poly[i],
        B = poly[(i + 1) % poly.length];
      if (A[2] > near) c.push(A);
      if (A[2] > near !== B[2] > near) {
        const q = (near - A[2]) / (B[2] - A[2]);
        c.push([A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q, near]);
      }
    }
    if (c.length < 3) continue;
    let col = slot
      ? [(L[slot - 1] >> 16) & 255, (L[slot - 1] >> 8) & 255, L[slot - 1] & 255]
      : [S.c[P[0] * 4], S.c[P[0] * 4 + 1], S.c[P[0] * 4 + 2]];
    const p3 = P.map((i) => [S.p[i * 3], S.p[i * 3 + 1], S.p[i * 3 + 2]]),
      G = norm(cross(sub(p3[1], p3[0]), sub(p3[2], p3[0]))),
      N = [0, 1, 2].map((k) => (S.n[P[0] * 4 + k] + S.n[P[1] * 4 + k] + S.n[P[2] * 4 + k]) / 381);
    const facing = dot(G, sub(e, p3[0])) > 0,
      agree = dot(G, N) > 0;
    let l = 0.45 + 0.25 * N[1] + 0.5 * Math.max(0, dot(facing ? N : N.map((x) => -x), sun));
    if (!agree) {
      col = [255, 0, 255];
    } else if (!facing && kind !== K.net && kind !== K.curtain && kind !== K.text && kind !== K.blade && v.back !== false) {
      col = [60 + col[0] * 0.5, 40, 40 + col[2] * 0.5];
    }
    const lit = col.map((x) => Math.min(255, x * l));
    const s = c.map((q) => [w / 2 + (q[0] / q[2]) * f, h / 2 - (q[1] / q[2]) * f, 1 / q[2]]);
    for (let i = 1; i + 1 < s.length; i++) tri(s[0], s[i], s[i + 1], lit);
  }
  function tri(A, B, C, col) {
    const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))),
      x1 = Math.min(w - 1, Math.ceil(Math.max(A[0], B[0], C[0]))),
      y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))),
      y1 = Math.min(h - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
    const d = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
    if (Math.abs(d) < 1e-9) return;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5,
          py = y + 0.5,
          u = ((px - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (py - A[1])) / d,
          q = ((B[0] - A[0]) * (py - A[1]) - (px - A[0]) * (B[1] - A[1])) / d;
        if (u < -1e-6 || q < -1e-6 || u + q > 1.000001) continue;
        const z = 1 / (A[2] + u * (B[2] - A[2]) + q * (C[2] - A[2])),
          k = y * w + x;
        if (z < zb[k]) {
          zb[k] = z;
          const o = ((oy + y) * w * cols + ox + x) * 3;
          img[o] = col[0];
          img[o + 1] = col[1];
          img[o + 2] = col[2];
        }
      }
  }
  console.log(vi, S.tris, 'tris');
});
function sub(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function norm(a) {
  const l = Math.hypot(...a) || 1;
  return a.map((x) => x / l);
}
writeFileSync(out + '.ppm', Buffer.concat([Buffer.from(`P6 ${w * cols} ${h * rows} 255\n`), img]));
execFileSync('python3', [
  '-c',
  `from PIL import Image;import sys,os;Image.open(sys.argv[1]+'.ppm').save(sys.argv[1]);os.remove(sys.argv[1]+'.ppm')`,
  out,
]);

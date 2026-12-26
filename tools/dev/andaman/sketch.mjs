// A quick sketch of a place without a browser, as tools/sketch.mjs, and two things more: the survey's land with the pads of the place under it
// (--land 1, from land/PLACE.json, made by landgrid.py) and the limestone of js/shade/limestone.js worked out dot by dot (--stone 1).
//   node tools/dev/andaman/sketch.mjs PLACE out.png [--level 0|1|2] [--w 900 --h 560 --n 2] [--land 1] [--stone 1] [--only part,part]
//        "eye(x,y,z, tx,ty,tz, field)" "look(x,y,z, distance, turn, tilt, field)" "walkTo(x,z, tx,tz)" ...
// Magenta is colour that each copy brings for itself. Prints the triangles of every part and which take long.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { Shape } from '../../../js/th/kit/mesh.js';
import { TABLE, rgb } from '../../../js/th/kit/mats.js';
import { solids } from '../../../js/th/kit/solids.js';
import * as grounds from '../../../js/th/kit/grounds.js';
const a = process.argv.slice(2),
  [name, out] = a.splice(0, 2),
  o = { level: 1, w: 900, h: 560, n: 2, only: '', solids: 0 },
  views = [];
while (a.length) {
  const k = a.shift();
  if (k.startsWith('--')) o[k.slice(2)] = isNaN(+a[0]) ? a.shift() : +a.shift();
  else views.push(k);
}
// the survey's land with the pads of the place, when work/andaman/land-NAME.json is there and --land 1
let LAND = null;
if (o.land) {
  const { readFileSync } = await import('node:fs');
  const q = JSON.parse(readFileSync(new URL(`land/${name}.json`, import.meta.url)));
  const { gridded } = await import('../../../js/th/kit/paper.js'),
    { within } = await import('../../../js/th/karst-field.js'),
    { place } = await import(`../../../js/th/${name}/place.js`),
    g = gridded(q);
  const ground = (x, z) => {
    let h = g(x, z);
    if (h < 1) h = -4;
    for (const p of place.pads) {
      const d = p.poly ? -within(p.poly, x, z) : Math.hypot(x - p.x, z - p.z) - p.r,
        t = Math.min(1, Math.max(0, 1 - d / p.soft)),
        w = t * t * (3 - 2 * t);
      if (p.cap && h < p.y) continue;
      h += (p.y - h) * w;
    }
    return h;
  };
  const f = { n: Math.floor((q.n * q.step) / 6), m: Math.floor((q.m * q.step) / 6) },
    h = new Float32Array(f.n * f.m);
  for (let j = 0; j < f.m; j++) for (let i = 0; i < f.n; i++) h[j * f.n + i] = ground(q.x + i * 6, q.z + j * 6);
  LAND = { x: q.x, z: q.z, step: 6, ...f, h };
  LAND.at = gridded(LAND);
}
const { build } = await import(`../../../js/th/${name}/index.js`),
  parts = [],
  sets = [],
  nothing = () => {};
// enough of kit/place.js to run a build()
export const P = {
  small: false, flat: true, ground: () => 0,
  part(n, q, f) { if (typeof q === 'function') f = q; parts.push([n, f]); return {}; },
  copies(n, q, f, rows) { if (typeof q === 'function') [rows, f] = [f, q]; sets.push([n, f, [...rows]]); return {}; },
  moves(n, q, f) { sets.push([n, f, [[...(q.at || [0, 0, 0])]]]); return {}; },
  sign: (g, l, w, h, { back = 0xf6f1e4 } = {}) => g.push().ink('plain', back).box(0, 0, 0, w, h, 0.1).pop(),
  lamp: nothing, flood: nothing, tree: (k, x, z, h, o = {}) => trees.push([x, z, h, o.y ?? 0, k]), skin: nothing, crowd: nothing, seat: nothing, walk: nothing, sound: nothing, point: nothing, bump: nothing,
  toScene: (x, z) => [x, z],
}; // prettier-ignore
const trees = [];
for (const k of ['paving', 'path', 'basin', 'steps']) P[k] = (g, ...q) => grounds[k](P, g, ...q);
P.scatter = (...q) => grounds.scatter(P, ...q);
const run = (r) => { if (r?.next) while (!r.next().done); }; // prettier-ignore
if (LAND) ((P.flat = false), (P.ground = LAND.at));
run(build(P));
const G = new Shape(o.level),
  want = o.only ? String(o.only).split(',') : null,
  tally = [];
for (const [n, f] of parts) {
  if (want && !want.some((q) => n.includes(q))) continue;
  const t = performance.now(), i = G.i, d = G.st.length; // prettier-ignore
  run(f(G.push()));
  G.pop();
  if (G.st.length !== d) console.log('!!', n, 'push and pop do not match');
  tally.push([n, (G.i - i) / 3, performance.now() - t]);
}
for (const [n, f, rows] of sets) {
  if (want && !want.some((q) => n.includes(q))) continue;
  const m = new Shape(o.level);
  f(m);
  for (const [x, y, z, turn, size] of rows) G.at(x, y, z, turn, size, (g) => g.add(m));
  tally.push([n + ' x' + rows.length, m.tris, 0]);
}
if (LAND) {
  G.ink('lawn', 0x55703c).solid(false);
  const b = G.n,
    { n, m, h, step } = LAND;
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const d = (a, c) => h[Math.min(m - 1, Math.max(0, c)) * n + Math.min(n - 1, Math.max(0, a))],
        u = d(i - 1, j) - d(i + 1, j),
        v = d(i, j - 1) - d(i, j + 1),
        l = Math.hypot(u, 2 * step, v);
      G.v([LAND.x + i * step, h[j * n + i], LAND.z + j * step], [u / l, (2 * step) / l, v / l], 0, 0, undefined, 1, 0);
    }
  for (let j = 0; j + 1 < m; j++)
    for (let i = 0; i + 1 < n; i++) {
      const q = b + j * n + i;
      if (h[j * n + i] < 0 && h[j * n + i + 1] < 0 && h[j * n + n + i] < 0) continue;
      G.face(q, q + n, q + 1);
      G.face(q + 1, q + n, q + n + 1);
    }
}
G.ink('leaf', 0x4a6a34).solid(false);
if (!want)
  for (const [x, z, h, y, k] of trees)
    k === 'shrub'
      ? G.ball(x, y + h * 0.4, z, h * 0.6, h * 0.5, h * 0.6, 6)
      : G.ball(x, y + h * 0.62, z, h * 0.4, h * 0.38, h * 0.4, 7).box(x, y, z, 0.4, h * 0.4, 0.4);
console.log(tally.map(([n, t, ms]) => `${n}: ${t}${ms > 60 ? ' (' + Math.round(ms) + ' ms)' : ''}`).join(', '), '| all', G.tris);
if (o.solids) {
  const s = solids(G);
  console.log('solids: walls', s.walls.length / 6, 'floors', s.floors.length / 9);
}
let bad = 0;
for (let i = 0; i < G.n * 3; i++) if (!Number.isFinite(G.P[i])) bad++;
if (bad) console.log('!!', bad, 'numbers are not finite');
// ---- the stone of js/shade/limestone.js, counted out here: --stone 1 ----
const NT = (() => {
  const N = 512,
    o = [];
  for (let c = 0; c < 4; c++) {
    const f = new Float32Array(N * N);
    let amp = 1;
    for (const p of c === 3 ? [64, 128] : [8, 16, 32, 64, 128]) {
      let s = c * 977 + p * 31 + 7;
      const rnd = () => {
          s = (s * 1664525 + 1013904223) >>> 0;
          return s / 4294967296;
        },
        g = new Float32Array(p * p).map(rnd),
        k = N / p;
      for (let y = 0; y < N; y++) {
        const Y = y / k,
          y0 = Y | 0,
          fy = Y - y0,
          sy = fy * fy * fy * (fy * (fy * 6 - 15) + 10),
          a = (y0 % p) * p,
          b = ((y0 + 1) % p) * p;
        for (let x = 0; x < N; x++) {
          const Z = x / k,
            x0 = Z | 0,
            fx = Z - x0,
            sx = fx * fx * fx * (fx * (fx * 6 - 15) + 10),
            x1 = (x0 + 1) % p;
          f[y * N + x] +=
            amp * ((g[a + x0] * (1 - sx) + g[a + x1] * sx) * (1 - sy) + (g[b + x0] * (1 - sx) + g[b + x1] * sx) * sy);
        }
      }
      amp *= 0.55;
    }
    let m = 0;
    for (const q of f) m += q;
    m /= f.length;
    let d = 0;
    for (const q of f) d += (q - m) ** 2;
    d = Math.sqrt(d / f.length);
    let l = f.map((q) => Math.max(0, Math.min(1, 0.5 + ((q - m) / d) * 0.155))),
      n = N;
    const L = [[n, l]];
    while (n > 1) {
      const h = n / 2,
        r = new Float32Array(h * h);
      for (let j = 0; j < h; j++)
        for (let i = 0; i < h; i++)
          r[j * h + i] =
            (l[2 * j * n + 2 * i] + l[2 * j * n + 2 * i + 1] + l[(2 * j + 1) * n + 2 * i] + l[(2 * j + 1) * n + 2 * i + 1]) / 4;
      L.push([(n = h), (l = r)]);
    }
    o.push(L);
  }
  return o;
})();
const tap = (u, v, lod = 0) =>
  NT.map((L) => {
    const [n, a] = L[Math.min(9, Math.max(0, Math.round(lod)))],
      x = (u - Math.floor(u)) * n - 0.5,
      y = (v - Math.floor(v)) * n - 0.5,
      i = Math.floor(x),
      j = Math.floor(y),
      s = x - i,
      t = y - j,
      w = (q) => ((q % n) + n) % n;
    return (
      (a[w(j) * n + w(i)] * (1 - s) + a[w(j) * n + w(i + 1)] * s) * (1 - t) +
      (a[w(j + 1) * n + w(i)] * (1 - s) + a[w(j + 1) * n + w(i + 1)] * s) * t
    );
  });
const ST = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  },
  MX = (a, b, t) => a.map((q, i) => q + ((b.length ? b[i] : b) - q) * t);
const { LIME_GLSL } = await import('../../../js/shade/limestone.js');
const { js } = await import('./glsl.mjs');
const lime = js(LIME_GLSL, { tap, ST });
const limeOf = (x, y, z, N, px, dry, green) => {
  // the relief: noise of the same two sizes
  const w = [Math.abs(N[0]) ** 4, Math.abs(N[1]) ** 4, Math.abs(N[2]) ** 4],
    W = w[0] + w[1] + w[2],
    n = (k, o) => {
      const l = Math.max(0, Math.log2((px * 512) / k / 8));
      let r = 0;
      if (w[2] / W > 0.05) r += (tap(x / k / 6, y / k / 9 + o, l)[0] * w[2]) / W;
      if (w[0] / W > 0.05) r += (tap(z / k / 6 + 0.3, y / k / 9 + o, l)[0] * w[0]) / W;
      if (w[1] / W > 0.05) r += (tap(x / k / 6 + 0.6, z / k / 6 + o, l)[0] * w[1]) / W;
      return r;
    };
  const h = Math.min(1, Math.max(0, n(7.3, 0) * 0.55 + n(31, 0.2) * 0.6 - 0.08)),
    out = {},
    c0 = lime([x, y, z], N, px, h, dry, out);
  let c = c0.map((q, i) => q * [0.99, 0.91, 0.75][i]);
  const n2 = tap((y + 0.37 * (x - z)) * 0.27, (x + 0.71 * z) * 0.27, Math.log2(Math.max(1, px * 512 * 0.27))),
    n4 = tap((x + 0.71 * z) * 2.1, (y + 0.37 * (x - z)) * 2.1, Math.log2(Math.max(1, px * 512 * 2.1)));
  let leaf = out.leaf * ST(1.5, 5, y + (n2[0] - 0.5) * 3) * green * 1.6;
  c = MX(
    c,
    MX([0.03, 0.055, 0.012], [0.085, 0.115, 0.028], n2[0]).map((q) => q * (0.45 + 1.1 * n4[1])),
    Math.min(1, Math.max(0, leaf)),
  );
  const t = y + (n2[1] - 0.5) * 0.9;
  c = MX(c, MX([0.3, 0.285, 0.25], [0.16, 0.15, 0.125], n4[0]), ST(2.1, 1.3, t) * 0.75);
  c = MX(
    c,
    [0.03, 0.032, 0.024].map((q) => q + n4[1] * 0.02),
    ST(0.95, 0.45, t),
  );
  return [c, 0.55 + 0.6 * h];
};
// ---- drawing ----
const W = o.w, H = o.h, RAD = Math.PI / 180, inks = Object.keys(TABLE), SUN = [0.45, 0.66, 0.6]; // prettier-ignore
const gold = new Set(['gold', 'petal', 'kanok']);
function picture(ex, ey, ez, tx, ty, tz, field = 45) {
  const c = new Float32Array(W * H * 3), Z = new Float32Array(W * H).fill(1e9), late = new Float32Array(W * H * 8),
    f = [tx - ex, ty - ey, tz - ez], l = Math.hypot(...f), F = f.map((q) => q / l), rl = Math.hypot(F[0], F[2]) || 1e-6, R = [-F[2] / rl, 0, F[0] / rl], U = [-R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1]], k = H / 2 / Math.tan((field * RAD) / 2); // prettier-ignore
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const dy = F[1] + (U[1] * (H / 2 - y)) / k, i = (y * W + x) * 3, d = dy < 0 ? -ey / dy : 1e9; // prettier-ignore
      const s = dy < 0 && d < 4000 ? [0.1, 0.3, 0.3] : [0.62, 0.72, 0.84];
      c[i] = s[0], c[i + 1] = s[1], c[i + 2] = s[2]; // prettier-ignore
    }
  // corners as [across, up, ahead, normal, open sky], cut at the plane of the eye
  const corner = (i) => {
    const x = G.P[i * 3] - ex, y = G.P[i * 3 + 1] - ey, z = G.P[i * 3 + 2] - ez; // prettier-ignore
    return [
      x * R[0] + z * R[2],
      x * U[0] + y * U[1] + z * U[2],
      x * F[0] + y * F[1] + z * F[2],
      G.N[i * 4],
      G.N[i * 4 + 1],
      G.N[i * 4 + 2],
      G.N[i * 4 + 3] / 127,
      G.X[i * 4] / 255,
      G.X[i * 4 + 1] / 255,
    ];
  };
  const near = 0.08;
  for (let i = 0; i < G.i; i += 3) {
    const p = G.I[i], T = [corner(p), corner(G.I[i + 1]), corner(G.I[i + 2])]; // prettier-ignore
    const ahead = T.filter((t) => t[2] > near).length;
    if (!ahead) continue;
    let poly = T;
    if (ahead < 3) {
      poly = [];
      T.forEach((a, k) => {
        const b = T[(k + 1) % 3];
        if (a[2] > near) poly.push(a);
        if (a[2] > near !== b[2] > near) poly.push(a.map((v, e) => v + ((b[e] - v) * (near * 1.001 - a[2])) / (b[2] - a[2])));
      });
    }
    const mat = inks[G.C[p * 4 + 3]], C = rgb((G.C[p * 4] << 16) | (G.C[p * 4 + 1] << 8) | G.C[p * 4 + 2]), isGold = gold.has(mat) && !(mat === 'petal' && G.X[p * 4] > 127); // prettier-ignore
    const K = isGold ? [0.8, 0.5, 0.12] : C;
    for (let k = 2; k < poly.length; k++) fill(poly[0], poly[k - 1], poly[k], K, isGold, o.stone && mat === 'rock');
  }
  // the stone only where it is seen
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const j = y * W + x;
      if (!late[j * 8]) continue;
      const [, nx, ny, nz, dry, green, ao, D] = late.subarray(j * 8, j * 8 + 8),
        d = Z[j],
        sx = x + 0.5 - W / 2,
        sy = H / 2 - y - 0.5,
        g = [0, 1, 2].map((e) => (F[e] + (R[e] * sx + U[e] * sy) / k) * d),
        [q, m] = limeOf(ex + g[0], ey + g[1], ez + g[2], [nx, ny, nz], d / k, dry, green),
        B = (0.5 + 0.2 * ny) * ao * m + 1.5 * D * Math.min(1, 0.3 + ao);
      for (let e = 0; e < 3; e++) c[j * 3 + e] = q[e] * B;
    }
  function fill(a, b, c3, K, isGold, rock) {
    const px = (t) => W / 2 + (t[0] * k) / t[2], py = (t) => H / 2 - (t[1] * k) / t[2], ax = px(a), ay = py(a), bx = px(b), by = py(b), cx = px(c3), cy = py(c3), A = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); // prettier-ignore
    if (Math.abs(A) < 1e-9) return;
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy) - 0.5)); // prettier-ignore
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const u = ((bx - ax) * (y + 0.5 - ay) - (by - ay) * (x + 0.5 - ax)) / A, v = ((x + 0.5 - ax) * (cy - ay) - (y + 0.5 - ay) * (cx - ax)) / A, w = 1 - u - v; // prettier-ignore
        if (u < 0 || v < 0 || w < 0) continue;
        const d = 1 / (w / a[2] + v / b[2] + u / c3[2]), j = y * W + x; // prettier-ignore
        if (d >= Z[j] || (globalThis.SEA !== false && ey > 0 && ey + d * (F[1] + (U[1] * (H / 2 - y - 0.5)) / k) < 0)) continue;
        Z[j] = d;
        const at = (e) => w * a[e] + v * b[e] + u * c3[e];
        let nx = at(3), ny = at(4), nz = at(5); // prettier-ignore
        const n = Math.hypot(nx, ny, nz) || 1, sx = x + 0.5 - W / 2, sy = H / 2 - y - 0.5, vx = F[0] * k + R[0] * sx + U[0] * sy, vy = F[1] * k + U[1] * sy, vz = F[2] * k + R[2] * sx + U[2] * sy; // prettier-ignore
        const back = A > 0 ? -1 : 1;
        let ao = at(6); // prettier-ignore
        ((nx *= back / n), (ny *= back / n), (nz *= back / n));
        const D = Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]), hl = Math.hypot(vx, vy, vz), hx = SUN[0] - vx / hl, hy = SUN[1] - vy / hl, hz = SUN[2] - vz / hl, sp = Math.max(0, (nx * hx + ny * hy + nz * hz) / Math.hypot(hx, hy, hz)) ** 24 * (isGold ? 0.9 : 0.08), L = (0.3 + 0.12 * ny) * ao + 0.95 * D; // prettier-ignore
        if (rock) {
          late.set([1, nx, ny, nz, at(7), at(8), ao, D], j * 8);
          continue;
        }
        late[j * 8] = 0;
        for (let e = 0; e < 3; e++) c[j * 3 + e] = K[e] * L + sp;
      }
  }
  return c;
}
const RUN = {
  look: (x, y, z, d, turn = 0, tilt = 12, field) => { const p = turn * RAD, t = tilt * RAD; return picture(x + Math.sin(p) * Math.cos(t) * d, y + Math.sin(t) * d, z + Math.cos(p) * Math.cos(t) * d, x, y, z, field); },
  eye: picture,
  walkTo: (x, z, tx, tz, up = 1.6, field = 60) => picture(x, up, z, tx, up, tz, field),
}; // prettier-ignore
const pics = views.map((v) => new Function(...Object.keys(RUN), 'return ' + v)(...Object.values(RUN))),
  n = Math.min(o.n, pics.length),
  m = Math.ceil(pics.length / n);
if (pics.length) {
  const w = W * n, h = H * m, raw = Buffer.alloc((w * 3 + 1) * h); // prettier-ignore
  pics.forEach((c, i) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W * 3; x++) raw[(((i / n) | 0) * H + y) * (w * 3 + 1) + 1 + (i % n) * W * 3 + x] = 255 * Math.min(1, Math.max(0, c[y * W * 3 + x])) ** 0.45; // prettier-ignore
  });
  const crc = (b) => { let c = -1; for (const q of b) { c ^= q; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return (c ^ -1) >>> 0; }; // prettier-ignore
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), L = Buffer.alloc(4), C = Buffer.alloc(4); L.writeUInt32BE(d.length); C.writeUInt32BE(crc(b)); return Buffer.concat([L, b, C]); }; // prettier-ignore
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0), head.writeUInt32BE(h, 4), (head[8] = 8), (head[9] = 2); // prettier-ignore
  writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 3 })), chunk('IEND', Buffer.alloc(0))])); // prettier-ignore
}

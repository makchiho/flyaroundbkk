// A quick sketch of a street with everything js/th/roadside puts along it, from real map tiles and without a browser: shapes, colours and a
// simple sun on level ground, no prints, no textures. A few seconds instead of a wait for a picture.
//   node tools/street.mjs out.png [--w 900 --h 520 --n 2 (across) --old (rules of Bangkok)] "E,N,up,turn,tilt,field" ...      country metres; turn 0 looks north, clockwise
//   node tools/street.mjs out.png --kinds "pole trafo lamp" [--gap 3] "x,z,up,turn,tilt,field" ...          models in a row along x, their fronts south
// Also says how many triangles are drawn, and by which kinds.
import { readFile, writeFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
import { mapIndex, has, mapTile } from '../js/land/mapfiles.js';
import { furnish } from '../js/th/roadside/rules.js';
import { KINDS } from '../js/th/roadside/catalog.js';
import { MODELS } from '../js/th/roadside/models/index.js';
import { Form, M } from '../js/th/roadside/form.js';
const a = process.argv.slice(2),
  out = a.shift(),
  o = { w: 900, h: 520, n: 2, gap: 3, kinds: '', old: 0, v: 0 },
  views = [];
while (a.length) {
  const k = a.shift();
  if (k === '--old') o.old = 1;
  else if (k.startsWith('--')) o[k.slice(2)] = isNaN(+a[0]) ? a.shift() : +a.shift();
  else views.push(k.split(',').map(Number));
}
const S = 1250,
  ROOT = new URL('../th/map/', import.meta.url).pathname;
globalThis.fetch = async (url) => new Response(await readFile(url));
// ---- what there is to draw ----
const forms = new Map();
function form(kind, q) {
  const k = kind + q;
  if (forms.has(k)) return forms.get(k);
  const f = new Form(q);
  MODELS[kind](f);
  const r = { P: f.P, N: f.N, C: f.C, K: f.K, n: f.K.length };
  forms.set(k, r);
  return r;
}
const things = [], // [kind, x east, y up, z south, yaw, sx, sy, sz, v, r, g, b]
  quads = [], // [corners x12, r, g, b, ny]
  wires = [];
const flat = (pts, c, up = 1) => quads.push([...pts.flat(), ...c, up]);
if (o.kinds) {
  const L = o.kinds.split(' ');
  L.forEach((k, i) => things.push([k, (i - (L.length - 1) / 2) * o.gap, 0, 0, 0, 1, 1, 1, o.v, 0.7, 0.15, 0.1]));
} else {
  await mapIndex(ROOT);
  const seen = new Set();
  for (const [E, N] of views) {
    for (const [dx, dy] of [[0, 0], [300, 0], [-300, 0], [0, 300], [0, -300]]) await cell(E + dx, N + dy); // prettier-ignore
  }
  async function cell(E, N) {
    const ci = Math.floor((E + 25500) / S),
      cj = Math.floor((N + 30000) / S),
      a = ci >> 2,
      b = cj >> 2;
    if (seen.has(ci + ',' + cj) || !has(a, b)) return;
    seen.add(ci + ',' + cj);
    const T = await mapTile(a, b),
      want = (ci & 3) + (cj & 3) * 4,
      mid = [-25500 + (ci + 0.5) * S, -30000 + (cj + 0.5) * S],
      boxes = [],
      roads = [];
    let i = 0,
      r = 0,
      v = 0;
    for (let k = 0; k <= want; k++) {
      const c = T.c[k];
      for (let n = c[0] + c[1] + c[2]; n--; i++)
        if (k === want)
          boxes.push(
            (T.bx[i] / 65535 - 0.5) * S,
            (T.by[i] / 65535 - 0.5) * S,
            T.bl[i] / 50,
            T.bw[i] / 50,
            (T.ba[i] / 65535) * Math.PI,
            T.bh[i] / 20,
            T.bk[i],
          );
      for (let n = c[5]; n--; r++) {
        const m = T.rn[r],
          x = [],
          y = [];
        for (let j = 0; j < m; j++, v++) (x.push(T.rx[v] / 10), y.push(T.ry[v] / 10));
        if (k === want && m > 1)
          roads.push({
            x,
            y,
            w: T.rw[r] / 10,
            c: T.rc[r],
            f: T.rf[r],
            g: null,
            h: T.rf[r] & 4 ? x.map(() => 6) : null,
            name: T.rq[r] ? T.names[T.rq[r] - 1] : null,
          });
      }
    }
    const t = performance.now(),
      f = furnish({ mid, half: S / 2, old: !!o.old, roads, boxes: Float32Array.from(boxes), cover: null });
    console.log(`cell ${ci}_${cj}: ${f.K.length} things in ${(performance.now() - t).toFixed(0)} ms`);
    for (let k = 0; k < f.K.length; k++) {
      const q = f.rows.subarray(k * 16, k * 16 + 16);
      const y = q[14] ? f.rows[(q[14] - 1) * 16 + 1] + q[1] : q[1];
      things.push([
        KINDS[f.K[k]].name,
        q[0] + mid[0],
        y,
        q[2] - mid[1],
        q[3],
        q[4],
        q[5],
        q[6],
        q[7],
        q[8],
        q[9],
        q[10],
        q[12],
        q[13],
      ]);
    }
    for (const w of f.wires)
      for (let k = 0; k + 7 < w.pts.length; k += 4)
        wires.push([
          w.how,
          w.pts[k] + mid[0],
          w.pts[k + 1] + mid[1],
          w.pts[k + 4] + mid[0],
          w.pts[k + 5] + mid[1],
          w.pts.slice(k + 2, k + 4),
          w.pts.slice(k + 6, k + 8),
        ]);
    for (const l of roads.sort((a, b) => b.c - a.c))
      for (let k = 1; k < l.x.length; k++) {
        const dx = l.x[k] - l.x[k - 1],
          dy = l.y[k] - l.y[k - 1],
          d = Math.hypot(dx, dy) || 1,
          ux = (-dy / d) * (l.w / 2),
          uy = (dx / d) * (l.w / 2),
          p = (j, s, e, y) => [l.x[j] + ux * s + mid[0], y + (l.h ? l.h[j] : 0), -(l.y[j] + uy * s + mid[1])],
          c = l.f & 8 ? [0.36, 0.2, 0.12] : [0.13, 0.13, 0.13];
        const y = 0.02 + (7 - l.c) * 0.004;
        flat([p(k - 1, -1, 0, y), p(k - 1, 1, 0, y), p(k, 1, 0, y), p(k, -1, 0, y)], c);
        if (l.c < 4.5)
          flat(
            [p(k - 1, -0.03, 0, y + 0.01), p(k - 1, 0.03, 0, y + 0.01), p(k, 0.03, 0, y + 0.01), p(k, -0.03, 0, y + 0.01)],
            [0.6, 0.45, 0.1],
          );
      }
    for (let k = 0; k < boxes.length; k += 7) {
      const [x, y, L, W, g, H] = boxes.slice(k, k + 7),
        c = Math.cos(g),
        s = Math.sin(g),
        p = (u, w, h) => [x + (u * L * c) / 2 - (w * W * s) / 2 + mid[0], h, -(y + (u * L * s) / 2 + (w * W * c) / 2 + mid[1])],
        q = Math.abs(Math.sin(x * 12.9 + y * 7.7)),
        col = [0.62 + 0.2 * q, 0.6 + 0.15 * q, 0.55 + 0.1 * q];
      for (const [A, B] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) flat([p(...A, 0), p(...B, 0), p(...B, H), p(...A, H)], col, 0); // prettier-ignore
      flat([p(-1, -1, H), p(1, -1, H), p(1, 1, H), p(-1, 1, H)], [0.4, 0.22, 0.15]);
    }
  }
}
// ---- drawing ----
const W = o.w, H = o.h, RAD = Math.PI / 180, SUN = [0.45, 0.72, 0.53]; // prettier-ignore
const lin = (v) => (v / 255) ** 2.2,
  CLEAR = new Set([M.glass]);
function picture(E, N, up = 1.6, turn = 0, tilt = 0, field = 55) {
  const c = new Float32Array(W * H * 3), Z = new Float32Array(W * H).fill(1e9), ex = E, ey = up, ez = o.kinds ? N : -N, // prettier-ignore
    y0 = turn * RAD, p0 = -tilt * RAD,
    F = [Math.sin(y0) * Math.cos(p0), Math.sin(p0), -Math.cos(y0) * Math.cos(p0)],
    R = [Math.cos(y0), 0, Math.sin(y0)],
    U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]],
    k = H / 2 / Math.tan((field / 2) * RAD); // prettier-ignore
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const dy = F[1] + (U[1] * (H / 2 - y)) / k, i = (y * W + x) * 3, s = dy < 0 ? [0.2, 0.19, 0.12] : [0.35, 0.5, 0.75]; // prettier-ignore
      ((c[i] = s[0]), (c[i + 1] = s[1]), (c[i + 2] = s[2]));
    }
  const tally = {};
  let tris = 0;
  const near = 0.1,
    view = (x, y, z) => (
      (x -= ex),
      (y -= ey),
      (z -= ez),
      [x * R[0] + z * R[2], x * U[0] + y * U[1] + z * U[2], x * F[0] + y * F[1] + z * F[2]]
    );
  function tri(A, B, C, col, nx, ny, nz, glow = 0) {
    let poly = [A, B, C];
    const ahead = poly.filter((t) => t[2] > near).length;
    if (!ahead) return;
    if (ahead < 3) {
      const T = poly;
      poly = [];
      T.forEach((a, i) => {
        const b = T[(i + 1) % 3];
        if (a[2] > near) poly.push(a);
        if (a[2] > near !== b[2] > near) poly.push(a.map((v, e) => v + ((b[e] - v) * (near * 1.001 - a[2])) / (b[2] - a[2])));
      });
    }
    // both sides are lit; the side that looks away from the eye is turned
    const D = Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]),
      L = glow || 0.34 + 0.12 * ny + 1.05 * D;
    for (let i = 2; i < poly.length; i++) fill(poly[0], poly[i - 1], poly[i], col[0] * L, col[1] * L, col[2] * L);
  }
  function fill(a, b, d, r, g, bl) {
    const ax = W / 2 + (a[0] * k) / a[2], ay = H / 2 - (a[1] * k) / a[2], bx = W / 2 + (b[0] * k) / b[2], by = H / 2 - (b[1] * k) / b[2], cx = W / 2 + (d[0] * k) / d[2], cy = H / 2 - (d[1] * k) / d[2]; // prettier-ignore
    const A = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (Math.abs(A) < 1e-9) return;
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy) - 0.5)); // prettier-ignore
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const u = ((bx - ax) * (y + 0.5 - ay) - (by - ay) * (x + 0.5 - ax)) / A, v = ((x + 0.5 - ax) * (cy - ay) - (y + 0.5 - ay) * (cx - ax)) / A, w = 1 - u - v; // prettier-ignore
        if (u < 0 || v < 0 || w < 0) continue;
        const z = 1 / (w / a[2] + v / b[2] + u / d[2]), j = y * W + x; // prettier-ignore
        if (z >= Z[j]) continue;
        Z[j] = z;
        const h = Math.min(0.7, z / 1600);
        ((c[j * 3] = r * (1 - h) + 0.5 * h), (c[j * 3 + 1] = g * (1 - h) + 0.58 * h), (c[j * 3 + 2] = bl * (1 - h) + 0.68 * h));
      }
  }
  for (const q of quads) {
    if (Math.abs(q[0] - ex) + Math.abs(q[2] - ez) > 900) continue;
    const [A, B, C, D] = [0, 3, 6, 9].map((i) => view(q[i], q[i + 1], q[i + 2]));
    let [nx, ny, nz] = q[15] ? [0, 1, 0] : [q[5] - q[2], 0, -(q[3] - q[0])];
    const l = Math.hypot(nx, nz) || 1;
    if (!q[15]) ((nx /= l), (nz /= l));
    if (!q[15] && nx * (q[0] - ex) + nz * (q[2] - ez) > 0) ((nx = -nx), (nz = -nz));
    tri(A, B, C, q.slice(12, 15), nx, ny, nz);
    tri(A, C, D, q.slice(12, 15), nx, ny, nz);
  }
  for (const [kind, x, y, z, yaw, sx, sy, sz, v, cr, cg, cb, gx, gz] of things) {
    const dx = x - ex, dz = z - ez, d = Math.hypot(dx, dz); // prettier-ignore
    if (d > 420 || dx * F[0] + dz * F[2] < -12) continue;
    const f = form(kind, d < 18 ? 0 : d < 60 ? 1 : d < 150 ? 2 : 3), cs = Math.cos(yaw), sn = Math.sin(yaw), h = Math.abs(sy), lean = sy < 0; // prettier-ignore
    tally[kind] = (tally[kind] || 0) + f.n / 3;
    tris += f.n / 3;
    const V = [];
    for (let i = 0; i < f.n; i++) {
      let px = f.P[i * 3] * sx, py = f.P[i * 3 + 1] * h, pz = f.P[i * 3 + 2] * sz; // prettier-ignore
      if (lean) ((px += (gx || 0) * py), (pz += (gz || 0) * py));
      V.push(view(x + px * cs + pz * sn, y + py, z - px * sn + pz * cs));
    }
    for (let i = 0; i < f.n; i += 3) {
      const nx0 = f.N[i * 3] * Math.sign(sx), ny = f.N[i * 3 + 1], nz0 = f.N[i * 3 + 2], nx = nx0 * cs + nz0 * sn, nz = -nx0 * sn + nz0 * cs, m = f.K[i]; // prettier-ignore
      if (CLEAR.has(m) && (i / 3) & 1 && ((f.C[i] >> 8) & 255) > 60) continue; // clear glass: every other face, dark glass is seen as it is
      const C = f.C[i],
        col = m >= 32 ? [0.75, 0.75, 0.62] : C < 0 ? [cr, cg, cb] : [lin((C >> 16) & 255), lin((C >> 8) & 255), lin(C & 255)];
      const away = nx * V[i][0]; // the kit's faces look outwards; thin cloth is seen from both sides
      tri(V[i], V[i + 1], V[i + 2], col, nx, ny, nz, m === M.bulb || m === M.lamp ? 1.1 : 0, away);
    }
  }
  for (const [how, ax, ay, bx, by, la, lb] of wires) {
    if (Math.hypot(ax - ex, ay + ez) > 260) continue;
    const l = Math.hypot(bx - ax, by - ay), nx = (by - ay) / l, ny = -(bx - ax) / l; // prettier-ignore
    const L = how === 'low' ? [[7.2, 0.17], [7.4, 0.17], [7.6, 0.17], [7.8, 0.17], [6.27, 0.22]] : how === 'open' ? [[10.8, -1.05], [10.8, 0.4], [10.8, 1.05], [8.5, 0.17], [8.7, 0.17], [8.9, 0.17], [9.1, 0.17], [6.83, 0.22]] : [[10.8, -1.05], [10.8, -0.4], [10.8, 0.4], [10.8, 1.05], [9.6, -0.35], [9.6, 0.1], [9.6, 0.55], [9.6, 0.9], [8.1, 0.34], [8.2, 0.3], [7.9, 0.3], [7.8, 0.28]]; // prettier-ignore
    for (const [h, w] of L) {
      let last = null;
      for (let i = 0; i <= 8; i++) {
        const t = i / 8, x = ax + (bx - ax) * t + nx * w + (la[0] + (lb[0] - la[0]) * t) * h, y = ay + (by - ay) * t + ny * w + (la[1] + (lb[1] - la[1]) * t) * h, p = [x, h - 4 * t * (1 - t) * (h < 8.3 ? 0.8 : 0.35) * (l / 30) ** 2, -y]; // prettier-ignore
        const a = view(...p), b = view(p[0], p[1] + (h < 8.3 && h > 7.7 && how !== 'low' ? 0.06 : 0.025), p[2]); // prettier-ignore
        if (last) (tri(last[0], a, b, [0.02, 0.02, 0.02], 0, 0, 0, 1), tri(last[0], b, last[1], [0.02, 0.02, 0.02], 0, 0, 0, 1));
        last = [a, b];
      }
    }
  }
  console.log(tris, 'triangles:', Object.entries(tally).sort((p, q) => q[1] - p[1]).slice(0, 9).map(([n, t]) => n + ' ' + Math.round(t)).join(', ')); // prettier-ignore
  return c;
}
const pics = views.map((v) => picture(...v)),
  n = Math.min(o.n, pics.length),
  w = W * n,
  h = H * Math.ceil(pics.length / n),
  raw = Buffer.alloc((w * 3 + 1) * h);
pics.forEach((c, i) => {
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W * 3; x++)
      raw[(((i / n) | 0) * H + y) * (w * 3 + 1) + 1 + (i % n) * W * 3 + x] =
        255 * Math.min(1, Math.max(0, c[y * W * 3 + x])) ** 0.4545;
});
const crc = (b) => { let c = -1; for (const q of b) { c ^= q; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return (c ^ -1) >>> 0; }; // prettier-ignore
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), L = Buffer.alloc(4), C = Buffer.alloc(4); L.writeUInt32BE(d.length); C.writeUInt32BE(crc(b)); return Buffer.concat([L, b, C]); }; // prettier-ignore
const head = Buffer.alloc(13);
(head.writeUInt32BE(w, 0), head.writeUInt32BE(h, 4), (head[8] = 8), (head[9] = 2));
await writeFile(
  out,
  Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(raw, { level: 3 })),
    chunk('IEND', Buffer.alloc(0)),
  ]),
);

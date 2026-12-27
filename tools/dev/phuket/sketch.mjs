// A quick sketch of a place without a browser: shapes, colours and a simple sun, no textures. Two seconds instead of a wait for a picture.
// Like tools/sketch.mjs, but on the real land, with walkTo() views and a walker who tries stairs and doors.
//   node tools/dev/phuket/sketch.mjs NAME out.png [--level 0|1|2] [--w 900 --h 560 --n 2 (across)] [--only part,part] "look(x,y,z,distance,turn,tilt,field)" "eye(x,y,z,tx,ty,tz,field)" ...
//   "walkTo(x,z,tx,tz,up,field,dy)" stands on the ground; --r 300 --step 10: how much land and how fine; --flat 1: none
//   --only part,part --y0 6 --walk "x,z x,z ..." walks from point to point: the height reached at each, and what was in the way
// Also counts triangles by part, and says how long each part took to work out.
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
import { ground as real } from './land.mjs';
const M_ = await import(`../../../js/th/${name}/place.js`);
const GROUND = o.flat ? () => 0 : await real(M_.place, Math.max(400, o.r || 0));
const { build } = await import(`../../../js/th/${name}/index.js`),
  parts = [],
  sets = [],
  nothing = () => {};
// enough of kit/place.js to run a build()
export const P = {
  small: false, flat: true, ground: GROUND,
  part(n, q, f) { if (typeof q === 'function') f = q; parts.push([n, f]); return {}; },
  copies(n, q, f, rows) { if (typeof q === 'function') [rows, f] = [f, q]; sets.push([n, f, [...rows]]); return {}; },
  file() {}, festival() {}, tick() {}, sundays() {}, sunway() {},
  moves(n, q, f) { sets.push([n, f, [[...(q.at || [0, 0, 0])]]]); return {}; },
  skin: () => {}, tick: () => {}, still: () => {}, waters: [], rows: { people: [] },
  sign: (g, l, w, h, { back = 0xf6f1e4 } = {}) => g.push().ink('plain', back).box(0, 0, 0, w, h, 0.1).pop(),
  lamp: nothing, flood: nothing, tree: (k, x, z, h) => trees.push([x, z, h]), crowd: nothing, seat: nothing, walk: nothing, sound: nothing, point: nothing, bump: nothing, smoke: nothing, here: nothing,
  toScene: (x, z) => [x, z],
}; // prettier-ignore
const trees = [];
for (const k of ['paving', 'path', 'basin', 'steps']) P[k] = (g, ...q) => grounds[k](P, g, ...q);
P.scatter = (...q) => grounds.scatter(P, ...q);
const run = (r) => { if (r?.next) while (!r.next().done); }; // prettier-ignore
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
  for (const [x, y, z, turn, size, colour] of rows) {
    const i = G.n;
    G.at(x, y, z, turn, size, (g) => g.add(m));
    for (let k = i; k < G.n; k++)
      if (G.C[k * 4] === 255 && !G.C[k * 4 + 1] && G.C[k * 4 + 2] === 255)
        G.C.set([(colour >> 16) & 255, (colour >> 8) & 255, colour & 255], k * 4); // COPY
  }
  tally.push([n + ' x' + rows.length, m.tris, 0]);
}
let landTris = 0;
if (!o.flat && !want && !o.walk) {
  const R = o.r || 300,
    s = o.step || 10,
    i0 = G.i,
    road = !!o.bare;
  G.solid(false);
  for (let x = -R; x < R; x += s)
    for (let z = -R; z < R; z += s) {
      const Q = [
          [x, z + s],
          [x + s, z + s],
          [x + s, z],
          [x, z],
        ],
        w = GROUND.water?.(x + s / 2, z + s / 2),
        h = Q.map((p) => GROUND(...p)),
        wet = w !== null && w > Math.min(...h);
      G.ink('plain', 0x6f7a4a);
      G.quad(...Q.map((p, i) => [p[0], h[i] - 0.03, p[1]]), { E: false });
      if (wet) G.ink('plain', 0x3f7f98).quad(...Q.map((p) => [p[0], w, p[1]]), { E: false });
    }
  landTris = (G.i - i0) / 3;
}
G.ink('leaf', 0x4a6a34).solid(false);
if (!want)
  for (const [x, z, h] of trees)
    G.push()
      .move(0, GROUND(x, z), 0)
      .ball(x, h * 0.62, z, h * 0.36, h * 0.38, h * 0.36, 8)
      .box(x, 0, z, 0.4, h * 0.4, 0.4)
      .pop();
console.log(
  tally.map(([n, t, ms]) => `${n}: ${t}${ms > 60 ? ' (' + Math.round(ms) + ' ms)' : ''}`).join(', '),
  '| all',
  G.tris - landTris,
);
if (o.solids) {
  const s = solids(G);
  console.log('solids: walls', s.walls.length / 6, 'floors', s.floors.length / 9);
}
if (o.walk) {
  // walk a line of points "x,z x,z ..." from height --y0: where one stands at each, and what is in the way
  const s = solids(G), W = s.walls, F = s.floors, R = 0.3; // prettier-ignore
  const pts = String(o.walk)
    .trim()
    .split(/ +/)
    .map((p) => p.split(',').map(Number));
  const floorAt = (x, z, y) => {
    let b = Math.max(-1e9, GROUND(x, z) <= y + 0.6 ? GROUND(x, z) : -1e9);
    for (let i = 0; i < F.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = F.subarray(i, i + 9), d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); // prettier-ignore
      if (Math.abs(d) < 1e-9) continue;
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; // prettier-ignore
      if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
      const h = u * ay + v * by + (1 - u - v) * cy;
      if (h <= y + 0.6 && h > b) b = h;
    }
    return b;
  };
  let y = floorAt(...pts[0], o.y0 ?? 1e3), out = `(${pts[0]}) ${y.toFixed(2)}`, hits = 0; // prettier-ignore
  for (let k = 1; k < pts.length; k++) {
    const [a, b] = [pts[k - 1], pts[k]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1); // prettier-ignore
    for (let i = 1; i <= n; i++) {
      const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n, h = floorAt(x, z, y); // prettier-ignore
      if (h < y - 1.2) out += ` !fall ${(y - h).toFixed(1)} at ${x.toFixed(1)},${z.toFixed(1)}`;
      y = h;
      for (let j = 0; j < W.length; j += 6) {
        const [ax, az, bx, bz, lo, hi] = W.subarray(j, j + 6);
        if (hi <= y + 0.5 || lo >= y + 1.75) continue;
        const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(ax + dx * t - x, az + dz * t - z); // prettier-ignore
        if (d < R - 0.02 && hits++ < 6)
          out += ` !wall at ${x.toFixed(1)},${z.toFixed(1)} y ${y.toFixed(1)} (${[ax, az, bx, bz].map((q) => q.toFixed(1))} from ${lo.toFixed(1)} to ${hi.toFixed(1)})`;
      }
    }
    out += ` > (${b}) ${y.toFixed(2)}`;
  }
  console.log(out, hits ? hits + ' touches' : 'free');
}
let bad = 0;
for (let i = 0; i < G.n * 3; i++) if (!Number.isFinite(G.P[i])) bad++;
if (bad) console.log('!!', bad, 'numbers are not finite');
// ---- drawing ----
const W = o.w, H = o.h, RAD = Math.PI / 180, inks = Object.keys(TABLE), SUN = [0.45, 0.66, 0.6]; // prettier-ignore
const gold = new Set(['gold', 'petal', 'kanok']);
function picture(ex, ey, ez, tx, ty, tz, field = 45) {
  const c = new Float32Array(W * H * 3), Z = new Float32Array(W * H).fill(1e9),
    f = [tx - ex, ty - ey, tz - ez], l = Math.hypot(...f), F = f.map((q) => q / l), rl = Math.hypot(F[0], F[2]) || 1e-6, R = [-F[2] / rl, 0, F[0] / rl], U = [-R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1]], k = H / 2 / Math.tan((field * RAD) / 2); // prettier-ignore
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const dy = F[1] + (U[1] * (H / 2 - y)) / k, i = (y * W + x) * 3, d = dy < 0 ? -ey / dy : 1e9; // prettier-ignore
      const s = o.flat && dy < 0 && d < 4000 ? [0.36, 0.42, 0.22] : dy < 0 ? [0.4, 0.55, 0.62] : [0.62, 0.72, 0.84];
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
    for (let k = 2; k < poly.length; k++) fill(poly[0], poly[k - 1], poly[k], K, isGold);
  }
  function fill(a, b, c3, K, isGold) {
    const px = (t) => W / 2 + (t[0] * k) / t[2], py = (t) => H / 2 - (t[1] * k) / t[2], ax = px(a), ay = py(a), bx = px(b), by = py(b), cx = px(c3), cy = py(c3), A = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); // prettier-ignore
    if (Math.abs(A) < 1e-9) return;
    const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy) - 0.5)); // prettier-ignore
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const u = ((bx - ax) * (y + 0.5 - ay) - (by - ay) * (x + 0.5 - ax)) / A, v = ((x + 0.5 - ax) * (cy - ay) - (y + 0.5 - ay) * (cx - ax)) / A, w = 1 - u - v; // prettier-ignore
        if (u < 0 || v < 0 || w < 0) continue;
        const d = 1 / (w / a[2] + v / b[2] + u / c3[2]), j = y * W + x; // prettier-ignore
        if (d >= Z[j]) continue;
        Z[j] = d;
        const at = (e) => w * a[e] + v * b[e] + u * c3[e];
        let nx = at(3), ny = at(4), nz = at(5); // prettier-ignore
        const n = Math.hypot(nx, ny, nz) || 1, sx = x + 0.5 - W / 2, sy = H / 2 - y - 0.5, vx = F[0] * k + R[0] * sx + U[0] * sy, vy = F[1] * k + U[1] * sy, vz = F[2] * k + R[2] * sx + U[2] * sy; // prettier-ignore
        const back = nx * vx + ny * vy + nz * vz > 0 ? -1 : 1, ao = at(6); // prettier-ignore
        ((nx *= back / n), (ny *= back / n), (nz *= back / n));
        const D = Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]), hl = Math.hypot(vx, vy, vz), hx = SUN[0] - vx / hl, hy = SUN[1] - vy / hl, hz = SUN[2] - vz / hl, sp = Math.max(0, (nx * hx + ny * hy + nz * hz) / Math.hypot(hx, hy, hz)) ** 24 * (isGold ? 0.9 : 0.08), L = (0.3 + 0.12 * ny) * ao + 0.95 * D; // prettier-ignore
        for (let e = 0; e < 3; e++) c[j * 3 + e] = K[e] * L + sp;
      }
  }
  return c;
}
const RUN = {
  look: (x, y, z, d, turn = 0, tilt = 12, field) => { const p = turn * RAD, t = tilt * RAD; return picture(x + Math.sin(p) * Math.cos(t) * d, y + Math.sin(t) * d, z + Math.cos(p) * Math.cos(t) * d, x, y, z, field); },
  eye: picture,
  walkTo: (x, z, tx, tz, up = 1.6, field = 60, dy = 0) => picture(x, GROUND(x, z) + up, z, tx, GROUND(tx, tz) + up + dy, tz, field),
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

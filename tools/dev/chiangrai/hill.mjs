// A quick sketch of a place without a browser: shapes, colours and a simple sun, no textures. Two seconds instead of a wait for a picture.
//   node tools/dev/chiangrai/hill.mjs NAME out.png --land tools/dev/chiangrai/land-NAME.json [--span 200 --cell 4 (metres of hill drawn)] [--ask "x,z;x,z" (heights)] [--level 0|1|2] [--w 900 --h 560 --n 2 (across)] [--only part,part] "look(x,y,z,distance,turn,tilt,field)" "eye(x,y,z,tx,ty,tz,field)" ...
// Also counts triangles by part, and says how long each part took to work out.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { Shape } from '../../../js/th/kit/mesh.js';
import { TABLE, rgb } from '../../../js/th/kit/mats.js';
import { solids } from '../../../js/th/kit/solids.js';
import { Paper, finish } from '../../../js/th/kit/paper.js';
const a = process.argv.slice(2),
  [name, out] = a.splice(0, 2),
  o = { level: 1, w: 900, h: 560, n: 2, only: '', solids: 0 },
  views = [];
while (a.length) {
  const k = a.shift();
  if (k.startsWith('--')) o[k.slice(2)] = isNaN(+a[0]) ? a.shift() : +a.shift();
  else views.push(k);
}
import { readFileSync } from 'node:fs';
import { use, level } from '../../../js/th/pads.js';
import { site } from '../../../js/th/site.js';
const { place, build } = await import(`../../../js/th/${name}/index.js`),
  plan = JSON.parse(readFileSync(o.land, 'utf8')), rel = plan.relief, here = site({ ...plan, yaw: 0 }), st = site(place);
const raw = (E, N) => { // heights of the plan's relief, by country metres
  const [x, z] = here.toPlace(E, N), H = rel.rows_south_to_north, n = H.length, u = Math.min(n - 1.001, Math.max(0, (x - rel.from) / rel.step)), v = Math.min(n - 1.001, Math.max(0, (-z - rel.from) / rel.step)), i = u | 0, j = v | 0, a = u - i, b = v - j;
  return (H[j][i] * (1 - a) + H[j][i + 1] * a) * (1 - b) + (H[j + 1][i] * (1 - a) + H[j + 1][i + 1] * a) * b;
};
use([place]);
const height = (x, z) => { const [E, N] = st.toCountry(x, z); return level(E, N, raw(E, N), raw, () => true); }, zero = height(0, 0), ground = (x, z) => height(x, z) - zero;
const P = new Paper({ lon: 100, lat: 14, ...place }, { ground });
await finish(build(P));
for (const q of o.ask ? String(o.ask).split(';') : []) { const [x, z] = q.split(',').map(Number); console.log('ground', x, z, ground(x, z).toFixed(1)); }
const G = new Shape(o.level),
  want = o.only ? String(o.only).split(',') : null,
  tally = [];
for (const { name: n, f } of P.parts) {
  if (want && !want.some((q) => n.includes(q))) continue;
  const t = performance.now(), i = G.i, d = G.st.length; // prettier-ignore
  await finish(f(G.push()));
  G.pop();
  if (G.st.length !== d) console.log('!!', n, 'push and pop do not match');
  tally.push([n, (G.i - i) / 3, performance.now() - t]);
}
const things = [...P.sets.map((c) => [c.name, c.model, c.rows]), ...P.movers.map((m) => [m.name, m.model, [m.at]])];
for (const [n, f, rows] of things) {
  if (want && !want.some((q) => n.includes(q))) continue;
  const m = new Shape(o.level);
  await finish(f(m));
  for (const [x, y, z, turn, size, colour] of rows) {
    const i = G.n;
    G.at(x, y, z, turn, size, (g) => g.add(m));
    for (let k = i; k < G.n; k++)
      if (G.C[k * 4] === 255 && !G.C[k * 4 + 1] && G.C[k * 4 + 2] === 255)
        G.C.set([(colour >> 16) & 255, (colour >> 8) & 255, colour & 255], k * 4); // COPY
  }
  tally.push([n + ' x' + rows.length, m.tris, 0]);
}
if (!want || o.hill) { const R = o.span || 200, d = o.cell || 4; G.ink('lawn', 0x5c6e3c); for (let x = -R; x < R; x += d) for (let z = -R; z < R; z += d) G.quad([x, ground(x, z + d), z + d], [x + d, ground(x + d, z + d), z + d], [x + d, ground(x + d, z), z], [x, ground(x, z), z]); }
G.ink('leaf', 0x4a6a34).solid(false);
if (!want) for (const [, x, z, h, { y = ground(x, z) }] of P.trees) G.ball(x, y + h * 0.62, z, h * 0.36, h * 0.38, h * 0.36, 8).box(x, y, z, 0.4, h * 0.4, 0.4);
console.log(tally.map(([n, t, ms]) => `${n}: ${t}${ms > 60 ? ' (' + Math.round(ms) + ' ms)' : ''}`).join(', '), '| all', G.tris);
if (o.solids) {
  const s = solids(G);
  console.log('solids: walls', s.walls.length / 6, 'floors', s.floors.length / 9);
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
      const dy = F[1] + (U[1] * (H / 2 - y)) / k, i = (y * W + x) * 3, d = 1e9; // prettier-ignore
      const s = dy < 0 && d < 4000 ? [0.36, 0.42, 0.22] : [0.62, 0.72, 0.84];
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
  stand: (x, z, tx, tz, up = 1.7, tilt = 0, field = 65) => { const y = ground(x, z) + up; return picture(x, y, z, tx, y + tilt, tz, field); },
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

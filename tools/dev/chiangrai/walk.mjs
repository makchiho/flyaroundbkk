// node walk.mjs PLACE out.png "startx,startz[,y]" [--land plan.json] [--r 90] [--rad 0.28: half the width of a body, js/play/walk.js takes 0.3] "name:x,z,y" ... : where one can walk to, over the solids the game reads off the models
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const C = new URL('../../../js/th/', import.meta.url).href;
const { Shape } = await import(C + 'kit/mesh.js'), { Stands, solids, stands } = await import(C + 'kit/solids.js'), { Paper, finish } = await import(C + 'kit/paper.js'), { use, level } = await import(C + 'pads.js'), { site } = await import(C + 'site.js');
const a = process.argv.slice(2), [name, out, start] = a.splice(0, 3), o = { r: 90 }, T = [];
while (a.length) { const k = a.shift(); if (k.startsWith('--')) o[k.slice(2)] = a.shift(); else T.push(k); }
const { place, build } = await import(C + name + '/index.js'), st = site(place);
let ground = () => 0;
if (o.land) {
  const plan = JSON.parse(readFileSync(o.land, 'utf8')), rel = plan.relief, here = site({ ...plan, yaw: 0 });
  const raw = (E, N) => { const [x, z] = here.toPlace(E, N), H = rel.rows_south_to_north, n = H.length, u = Math.min(n - 1.001, Math.max(0, (x - rel.from) / rel.step)), v = Math.min(n - 1.001, Math.max(0, (-z - rel.from) / rel.step)), i = u | 0, j = v | 0, p = u - i, q = v - j; return (H[j][i] * (1 - p) + H[j][i + 1] * p) * (1 - q) + (H[j + 1][i] * (1 - p) + H[j + 1][i + 1] * p) * q; };
  use([place]);
  const height = (x, z) => { const [E, N] = st.toCountry(x, z); return level(E, N, raw(E, N), raw, () => true); }, zero = place.level ?? raw(st.E, st.N); // pads count from the land itself
  ground = (x, z) => height(x, z) - zero;
}
const P = new Paper({ lon: 100, lat: 14, ...place }, { ground });
P.point = (p) => T.push(`${p.id}:${p.x},${p.z}${p.y !== undefined ? ',' + p.y : ''}`);
let nw = 0, nc = 0;
P.walk = (l) => { nw++; l.forEach((p, i) => T.push(`walk${nw}.${i}:${p[0]},${p[p.length - 1]}${p.length > 2 ? ',' + p[1] : ''}`)); };
P.crowd = (x, z, n, r, q = {}) => T.push(`crowd${++nc}:${x},${z}${q.y !== undefined ? ',' + q.y : ''}`);
await finish(build(P));
const R = +o.r, [sx, sz, sy] = start.split(',').map(Number), S = new Stands(ground), all = [];
for (const p of P.parts) { if (!p.solid) continue; const g = new Shape(1); await finish(p.f(g)); all.push(g); stands(g, S); }
for (const c of P.sets) { if (!c.solid) continue; const m = new Shape(1); await finish(c.model(m)); const g = new Shape(1); for (const [x, y, z, turn, size] of c.rows) g.at(x, y, z, turn, size, (g) => g.add(m)); all.push(g); stands(g, S); }
const W = new Map(), F = new Map(), Q = 1, put = (M, x0, z0, x1, z1, v) => { for (let i = Math.floor(x0 / Q); i <= Math.floor(x1 / Q); i++) for (let j = Math.floor(z0 / Q); j <= Math.floor(z1 / Q); j++) { const k = i * 65536 + j; let l = M.get(k); if (!l) M.set(k, (l = [])); l.push(v); } };
const at = (M, x, z) => M.get(Math.floor(x / Q) * 65536 + Math.floor(z / Q)) || [], { min, max, hypot } = Math, rad = +(o.rad || 0.28);
for (const g of all) {
  const s = solids(g, S), w = s.walls, f = s.floors;
  for (let i = 0; i < w.length; i += 6) put(W, min(w[i], w[i + 2]) - rad, min(w[i + 1], w[i + 3]) - rad, max(w[i], w[i + 2]) + rad, max(w[i + 1], w[i + 3]) + rad, w.subarray(i, i + 6));
  for (let i = 0; i < f.length; i += 9) put(F, min(f[i], f[i + 3], f[i + 6]), min(f[i + 2], f[i + 5], f[i + 8]), max(f[i], f[i + 3], f[i + 6]), max(f[i + 2], f[i + 5], f[i + 8]), f.subarray(i, i + 9));
}
const floor = (x, z, y) => { // the highest floor one can step on from y
  let best = ground(x, z); if (best > y + 0.46) best = best < y + 1.2 && o.land ? best : -1e9; // the land itself is never a wall
  for (const t of at(F, x, z)) {
    const d = (t[5] - t[8]) * (t[0] - t[6]) + (t[6] - t[3]) * (t[2] - t[8]); if (Math.abs(d) < 1e-9) continue;
    const u = ((t[5] - t[8]) * (x - t[6]) + (t[6] - t[3]) * (z - t[8])) / d, v = ((t[8] - t[2]) * (x - t[6]) + (t[0] - t[6]) * (z - t[8])) / d, e = -0.02;
    if (u < e || v < e || 1 - u - v < e) continue;
    const h = t[1] * u + t[4] * v + t[7] * (1 - u - v); if (h <= y + 0.46 && h > best) best = h;
  }
  return best;
};
const blocked = (x, z, y) => { for (const w of at(W, x, z)) { if (w[4] > y + 1.7 || w[5] < y + 0.46) continue; const dx = w[2] - w[0], dz = w[3] - w[1], t = max(0, min(1, ((x - w[0]) * dx + (z - w[1]) * dz) / (dx * dx + dz * dz || 1))); if (hypot(x - w[0] - dx * t, z - w[1] - dz * t) < rad) return true; } return false; };
const q = 0.2, seen = new Map(), key = (i, j, y) => `${i},${j},${Math.round(y / 0.6)}`, list = [];
const add = (i, j, y) => { const k = key(i, j, y); if (!seen.has(k)) { seen.set(k, y); list.push([i, j, y]); } };
add(Math.round(sx / q), Math.round(sz / q), floor(sx, sz, sy ?? ground(sx, sz)));
for (let n = 0; n < list.length && n < 2.2e6; n++) {
  const [i, j, y] = list[n];
  for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = (i + u) * q, z = (j + v) * q; if (Math.abs(x - sx) > R || Math.abs(z - sz) > R) continue;
    const h = floor(x, z, y); if (h < y - 1.2 || blocked(x, z, h)) continue;
    add(i + u, j + v, h);
  }
}
const cells = new Map(); for (const [i, j, y] of list) { const k = i + ',' + j; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(y); }
for (const t of T) {
  const [n, c] = t.split(':'), [x, z, y] = c.split(',').map(Number); let d = 9, h = null;
  for (let u = -8; u <= 8; u++) for (let v = -8; v <= 8; v++) for (const l of cells.get(Math.round(x / q) + u + ',' + (Math.round(z / q) + v)) || []) if (y === undefined || isNaN(y) || Math.abs(l - y) < 0.7) { const e = hypot(u, v) * q; if (e < d) (d = e), (h = l); }
  console.log(d > 1 ? 'NOT REACHED' : d > 0.3 ? 'near ' + d.toFixed(1) : 'ok', n, c, h === null ? '' : 'floor ' + h.toFixed(2));
}
const N = Math.round((2 * R) / q), B = Buffer.alloc(N * N * 3, 255), px = (x, z, c) => { const i = Math.round((x - sx + R) / q), j = Math.round((z - sz + R) / q); if (i >= 0 && j >= 0 && i < N && j < N) c.forEach((v, k) => (B[(j * N + i) * 3 + k] = v)); };
for (const [i, j, y] of list) { const c = Math.max(0, Math.min(1, (y + 1) / 6)); px(i * q, j * q, [90 + 160 * c, 200 - 90 * c, 110]); }
for (const l of new Set(W.values())) for (const w of l) for (let t = 0; t <= 1; t += 0.1) px(w[0] + (w[2] - w[0]) * t, w[1] + (w[3] - w[1]) * t, [30, 30, 40]);
for (const t of T) { const [x, z] = t.split(':')[1].split(',').map(Number); for (const u of [-0.4, 0, 0.4]) for (const v of [-0.4, 0, 0.4]) px(x + u, z + v, [220, 20, 20]); }
writeFileSync(out + '.rgb', B);
execFileSync('python3', ['-c', `from PIL import Image;import sys;Image.frombytes('RGB',(${N},${N}),open(sys.argv[1]+'.rgb','rb').read()).save(sys.argv[1])`, out]);
execFileSync('rm', [out + '.rgb']);
console.log('cells', list.length);

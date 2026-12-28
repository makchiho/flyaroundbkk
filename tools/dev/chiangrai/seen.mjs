// node tools/dev/chiangrai/seen.mjs PLACE [--near 45] [--px 420] [--step 7] [--r 70] [--at 1: only from where one arrives, sharper]
// Which triangles of the finer model (level 1) can be seen at all, and from how far? Looks all round from a grid of spots in the open and from
// every spot the place names (people, ways, points). For every part: triangles in all, never seen, seen only from nearer than 8, 20, 45 m, and from further.
// Small triangles fall between the dots of these pictures, so `never` is no proof: a closed room shows as a whole part never or hardly seen.
// What is seen only from close by can be a part of its own with a smaller `near`; what is never seen need not be drawn. Level ground, no trees.
import { Paper, finish } from '../../../js/th/kit/paper.js';
import { Shape } from '../../../js/th/kit/mesh.js';
const a = process.argv.slice(2), id = a.shift(), o = { px: 420, step: 7, r: 70 };
while (a.length) o[a.shift().slice(2)] = +a.shift();
const { place, build } = await import(`../../../js/th/${id}/index.js`);
const P = new Paper({ lon: 100, lat: 14, ...place }, { ground: () => 0, small: false, flat: true }), E = [];
P.point = (p) => E.push([p.x, (p.y ?? 0) + 1.6, p.z]);
P.walk = (l) => l.forEach((p) => p.length && E.push([p[0], (p.length > 2 ? p[1] : 0) + 1.6, p[p.length - 1]]));
P.crowd = (x, z, n, r, q = {}) => E.push([x, (q.y ?? 0) + 1.6, z]);
await finish(build(P));
if (place.arrive) E.push([place.arrive.x, 1.7, place.arrive.z]);
if (o.at) E.splice(0, E.length - 1), (o.px = 1100), (o.r = -1);
const named = E.length;
for (let x = -o.r; x <= o.r; x += o.step) for (let z = -o.r; z <= o.r; z += o.step) E.push([x, 1.7, z]);
const V = [], I = [], of = [], names = [], mats = []; // everything at level 1
const put = async (name, f, rows) => {
  const g = new Shape(1);
  if (rows) { const m = new Shape(1); await finish(f(m)); for (const [x, y, z, turn = 0, size = 1] of rows.slice(0, 60)) g.at(x, y, z, turn, size, (g) => g.add(m)); } else await finish(f(g)); // prettier-ignore
  const base = V.length / 3, k = names.push(name) - 1, pos = g.P, idx = g.I; // prettier-ignore
  for (let i = 0; i < g.n * 3; i++) V.push(pos[i]);
  for (let i = 0; i < g.tris * 3; i += 3) { I.push(idx[i] + base, idx[i + 1] + base, idx[i + 2] + base); of.push(k); } // prettier-ignore
};
for (const p of P.parts) await put(`${p.name} (${p.near ?? 240})`, p.f);
for (const c of P.sets) await put(`${c.name} x${c.rows.length} (${c.near})`, c.model, c.rows);
const N = of.length, far = new Float32Array(N).fill(-1), X = Float64Array.from(V), n = o.px, Z = new Float32Array(n * n), W = new Int32Array(n * n);
const C = new Float32Array(N * 3); // middles
for (let t = 0; t < N; t++) for (let c = 0; c < 3; c++) C[t * 3 + c] = (X[I[t * 3] * 3 + c] + X[I[t * 3 + 1] * 3 + c] + X[I[t * 3 + 2] * 3 + c]) / 3;
const FACE = [[0, 1, 2], [0, -1, 2], [2, 1, 0], [2, -1, 0], [1, 1, 2], [1, -1, 2]]; // axis looked along: x, x, z, z, y, y
const q = new Float64Array((V.length / 3) * 3);
let used = 0;
for (let e = 0; e < E.length; e++) {
  const [ex, ey, ez] = E[e];
  let inside = false; // in the middle of a thing: no spot for an eye
  if (e >= named) for (let t = 0; t < N && !inside; t++) inside = Math.abs(C[t * 3] - ex) < 0.5 && Math.abs(C[t * 3 + 2] - ez) < 0.5 && Math.abs(C[t * 3 + 1] - ey) < 0.9; // prettier-ignore
  if (inside) continue;
  used++;
  for (const [axis, sign] of FACE) {
    if (axis === 1 && sign < 0) continue;
    const u = axis === 0 ? 2 : 0, v = axis === 1 ? 2 : 1; // prettier-ignore
    for (let i = 0; i < q.length; i += 3) { const d = [X[i] - ex, X[i + 1] - ey, X[i + 2] - ez]; q[i] = d[u]; q[i + 1] = d[v]; q[i + 2] = d[axis] * sign; } // prettier-ignore
    Z.fill(1e9); W.fill(-1); // prettier-ignore
    for (let t = 0; t < N; t++) {
      const A = I[t * 3] * 3, B = I[t * 3 + 1] * 3, D = I[t * 3 + 2] * 3, wa = q[A + 2], wb = q[B + 2], wd = q[D + 2]; // prettier-ignore
      if (wa < 0.05 || wb < 0.05 || wd < 0.05) continue; // what reaches behind the eye is left out here and seen by another side or spot
      const h = n / 2, ax = h + (h * q[A]) / wa, ay = h + (h * q[A + 1]) / wa, bx = h + (h * q[B]) / wb, by = h + (h * q[B + 1]) / wb, dx = h + (h * q[D]) / wd, dy = h + (h * q[D + 1]) / wd; // prettier-ignore
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, dx) - 0.5)), x1 = Math.min(n - 1, Math.floor(Math.max(ax, bx, dx) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, dy) - 0.5)), y1 = Math.min(n - 1, Math.floor(Math.max(ay, by, dy) - 0.5)); // prettier-ignore
      if (x0 > x1 || y0 > y1) continue;
      const s = (bx - ax) * (dy - ay) - (dx - ax) * (by - ay); if (Math.abs(s) < 1e-9) continue; // prettier-ignore
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5 - ax, py = y + 0.5 - ay, k = (px * (dy - ay) - (dx - ax) * py) / s, l = ((bx - ax) * py - px * (by - ay)) / s; // prettier-ignore
        if (k < 0 || l < 0 || k + l > 1) continue;
        const w = 1 / ((1 - k - l) / wa + k / wb + l / wd), i = y * n + x; // prettier-ignore
        if (w < Z[i]) { Z[i] = w; W[i] = t; } // prettier-ignore
      } // prettier-ignore
    }
    for (let i = 0; i < W.length; i++) if (W[i] >= 0) { const t = W[i], d = Math.hypot(C[t * 3] - ex, C[t * 3 + 1] - ey, C[t * 3 + 2] - ez); if (d > far[t]) far[t] = d; } // prettier-ignore
  }
}
const S = names.map((k) => [k, 0, 0, 0, 0, 0, 0]);
for (let t = 0; t < N; t++) { const s = S[of[t]], d = far[t]; s[1]++; s[d < 0 ? 2 : d < 8 ? 3 : d < 20 ? 4 : d < 45 ? 5 : 6]++; } // prettier-ignore
console.log(`${id}: ${N} triangles at level 1, ${used} spots`);
console.log('part'.padEnd(38), '    all   never    <8 m   <20 m   <45 m  further');
for (const s of S.sort((a, b) => b[1] - a[1])) if (s[1] > 300) console.log(s[0].slice(0, 30).padEnd(38), s.slice(1).map((n) => String(n).padStart(7)).join(' ')); // prettier-ignore

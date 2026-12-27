// Every elevated station stands on columns of the viaduct that runs through it: nowhere is there more than 50 m without one (js/piers.js, with the
// viaducts of js/th/transit/city.js). node tools/test/transit-columns.mjs
import { readFile } from 'node:fs/promises';
globalThis.fetch = async (u) => new Response(await readFile(new URL(String(u))));
const root = new URL('../../', import.meta.url).href;
const { table } = await import(root + 'js/data.js');
const C = await import(root + 'js/th/transit/city.js');
const { piers, Field, PART } = await import(root + 'js/piers.js');
await C.known();
const H = C.list();
const S = 1250,
  GX = -25500,
  GY = -30000;
const legs = [];
const F = new Field(),
  tiles = new Map();
for (const o of H) {
  for (const dx of [-150, 150])
    for (const dy of [-150, 150]) {
      const i = Math.floor((o.E + dx - GX) / 5000),
        j = Math.floor((o.N + dy - GY) / 5000);
      tiles.set(i + '_' + j, [i, j]);
    }
}
const V = [];
for (const [key, [i, j]] of tiles) {
  let T;
  try {
    T = await table(root + `data/t${key}.png`);
  } catch {
    continue;
  }
  await C.fold(T, key);
  let r = 0,
    v = 0,
    h = 0;
  for (let k = 0; k < 16; k++) {
    const x0 = GX + (i * 4 + (k % 4) + 0.5) * S,
      y0 = GY + (j * 4 + (k >> 2) + 0.5) * S;
    for (let q = 0; q < T.c[k][5]; q++, r++) {
      const n = T.rn[r],
        up = T.rf[r] & 4;
      const L = { x: [], y: [], h: up ? [] : null, w: T.rw[r] / 10, c: T.rc[r], f: T.rf[r] };
      for (let m = 0; m < n; m++, v++) {
        L.x.push(x0 + T.rx[v] / 10);
        L.y.push(y0 + T.ry[v] / 10);
        if (up) L.h.push(T.rh[h++] / 4);
      }
      F.add(L);
    }
    for (const L of C.viaducts(key, k)) {
      L.x = L.x.map((a) => a + x0);
      L.y = L.y.map((a) => a + y0);
      V.push(L);
      F.add(L);
    }
  }
  for (const L of C.feet(key))
    if (!L.h) F.add({ ...L, x: L.x.map((a) => a + GX + i * 5000), y: L.y.map((a) => a + GY + j * 5000) });
}
for (const L of V) {
  const P = piers(L, F);
  for (let k = 0; k < P.length; k += PART) if (!P[k + 7]) legs.push([P[k], P[k + 1]]);
}
let bad = 0;
for (const o of H) {
  const X = legs
    .map(([x, y]) => [
      (x - o.E) * Math.cos(o.a) + (y - o.N) * Math.sin(o.a),
      -(x - o.E) * Math.sin(o.a) + (y - o.N) * Math.cos(o.a),
    ])
    .filter((a) => Math.abs(a[0]) < o.l + 14 && Math.abs(a[1]) < o.w + 14)
    .map((a) => a[0])
    .sort((a, b) => a - b);
  const E = [-o.l - 14, ...X, o.l + 14];
  let gap = 0;
  for (let i = 1; i < E.length; i++) gap = Math.max(gap, E[i] - E[i - 1]);
  if (gap > 50) {
    bad++;
    console.log(o.line, o.en, 'legs', X.length, 'widest gap', gap.toFixed(0), 'of', (2 * o.l).toFixed(0));
  }
}
console.log(`${H.length} stations`);
console.log(bad ? `${bad} of them hang in the air` : 'all well');
process.exit(bad ? 1 : 0);

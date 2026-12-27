// node tools/dev/ground/causeways.mjs : roads that stand on a heap of earth by the sea, counted over all coasts of the country (six minutes).
// Within 60 m of the sea: how many of them lie more than 6 m, and 3 to 6 m, above the ground 14 m beside them, on both sides; and the worst places,
// 800 m apart: metres, E, N, height of the road, of the ground under it
import '../../test/city.mjs';
import * as H from '../../../js/land/height.js';
import { mapIndex, mapTile, has } from '../../../js/land/mapfiles.js';
import { beds, BRIDGE, TUNNEL } from '../../../js/roadbed.js';
const T = 5000,
  high = [],
  bySea = () => H.S.shore > -60 && H.S.near !== null && Math.abs(H.S.near) < 0.05;
let all = 0,
  over6 = 0,
  over3 = 0,
  coasts = 0;
await mapIndex(new URL('../../../th/map/', import.meta.url).href);
async function roads(a, b, W, So) {
  const M = await mapTile(a, b),
    L = [];
  for (let k = 0, r = 0, v = 0, h = 0; k < 16; k++)
    for (let i = 0; i < M.c[k][5]; i++, r++) {
      const n = M.rn[r],
        f = M.rf[r],
        x = Float32Array.from({ length: n }, (_, j) => M.rx[v + j] / 10),
        y = Float32Array.from({ length: n }, (_, j) => M.ry[v + j] / 10),
        up = f & 4 ? Float32Array.from({ length: n }, (_, j) => M.rh[h + j] / 4) : null;
      v += n;
      if (up) h += n;
      if (n < 2 || f & TUNNEL) continue;
      L.push({ x, y, h: up, w: M.rw[r] / 10, c: M.rc[r], f, ox: W + ((k % 4) + 0.5) * 1250, oy: So + ((k >> 2) + 0.5) * 1250 });
    }
  return beds(L, { at: H.even, raw: H.at, water: H.water, box: [W, So, W + T, So + T] });
}
const tiles = [];
for (let a = -60; a < 220; a++) for (let b = -180; b < 260; b++) if (has(a, b)) tiles.push([a, b]);
// neighbours one after the other: they share a tile of heights
tiles.sort((p, q) => (p[0] >> 2) - (q[0] >> 2) || (p[1] >> 2) - (q[1] >> 2));
for (const [a, b] of tiles) {
  const W = H.WEST + a * T,
    So = H.SOUTH + b * T;
  await H.need(W, So, W + T, So + T);
  let coast = false;
  for (let i = 0; i <= 400 && !coast; i++) {
    H.at(W + (i % 20) * 250, So + Math.floor(i / 20) * 250);
    coast = H.S.shore > -300 && H.S.near !== null && Math.abs(H.S.near) < 0.05;
  }
  if (!coast) continue;
  coasts++;
  for (const l of await roads(a, b, W, So)) {
    if (l.f & (BRIDGE | 4)) continue;
    for (let i = 1; i < l.x.length; i++) {
      const dx = l.x[i] - l.x[i - 1],
        dy = l.y[i] - l.y[i - 1],
        d = Math.hypot(dx, dy),
        e = l.ox + (l.x[i] + l.x[i - 1]) / 2,
        n = l.oy + (l.y[i] + l.y[i - 1]) / 2;
      if (d < 0.5) continue;
      const h = H.at(e, n);
      if (!bySea()) continue;
      const k = (l.w / 2 + 14) / d,
        g = (l.g[i] + l.g[i - 1]) / 2,
        up = g - Math.max(0, H.at(e - dy * k, n + dx * k), H.at(e + dy * k, n - dx * k));
      all += d;
      if (up > 6) (over6 += d), high.push([up, e, n, g, h]);
      else if (up > 3) over3 += d;
    }
  }
}
const km = (m) => (m / 1000).toFixed(2) + ' km',
  worst = [];
for (const p of high.sort((p, q) => q[0] - p[0])) if (!worst.some((q) => Math.hypot(q[1] - p[1], q[2] - p[2]) < 800)) worst.push(p);
console.log(`${coasts} tiles with a coast, ${km(all)} of road by the sea: ${km(over6)} more than 6 m high at ${worst.length} places, ${km(over3)} 3 to 6 m`);
for (const p of worst.slice(0, 25)) console.log(p.map((v, i) => v.toFixed(i % 4 && i < 3 ? 0 : 1)).join(' '));

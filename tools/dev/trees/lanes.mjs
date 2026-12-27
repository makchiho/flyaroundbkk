// node tools/dev/trees/lanes.mjs : which trees of Bangkok stand on a street that belongs to the 5 km tile next door. The page does not read that
// tile for it; so they are listed once, in js/tree/lanes.js, by their place in whole metres. Run again when data/ has been made anew.
import { readdirSync, writeFileSync } from 'node:fs';
import { tile } from '../../test/city.mjs';
import { LANES } from '../../../js/tree/lanes.js';
const S = 5000,
  G = 50,
  ids = readdirSync(new URL('../../../data/', import.meta.url)).flatMap((f) => /^t(\d+_\d+)\.png$/.exec(f)?.[1] ?? []),
  lines = new Map(),
  trees = [];
for (const id of ids) {
  const [a, b] = id.split('_').map(Number);
  for (const [{ cx, cy }, D] of await tile(id)) {
    const ox = (cx + 0.5) * 1250,
      oy = (cy + 0.5) * 1250;
    for (const L of [...(D.cars || []), ...(D.lanes || [])]) {
      if (L.c >= 7) continue;
      const R = L.w / 2 + 0.25;
      for (let i = 1; i < L.x.length; i++) {
        const [x, y, u, v] = [ox + L.x[i - 1], oy + L.y[i - 1], L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1]],
          q = [x, y, u, v, R * R, id];
        // only what comes out of its own tile
        const x0 = Math.min(x, x + u) - R,
          x1 = Math.max(x, x + u) + R,
          y0 = Math.min(y, y + v) - R,
          y1 = Math.max(y, y + v) + R;
        if (x0 > a * S && x1 < (a + 1) * S && y0 > b * S && y1 < (b + 1) * S) continue;
        for (let m = Math.floor(x0 / G); m <= x1 / G; m++)
          for (let n = Math.floor(y0 / G); n <= y1 / G; n++) {
            const k = m + '_' + n;
            lines.get(k)?.push(q) ?? lines.set(k, [q]);
          }
      }
    }
    for (let i = 0; i < (D.t?.length || 0); i += 4)
      trees.push([ox - 625 + (D.t[i] / 65535) * 1250, oy - 625 + (D.t[i + 1] / 65535) * 1250, id]);
  }
}
// what is listed already stays: those trees are gone from the tiles read here. After new data/ empty the list first
const out = structuredClone(LANES);
let n = 0;
for (const [x, y, id] of trees)
  for (const [p, q, u, v, r, of] of lines.get(Math.floor(x / G) + '_' + Math.floor(y / G)) || []) {
    if (of === id) continue;
    const t = Math.max(0, Math.min(1, ((x - p) * u + (y - q) * v) / (u * u + v * v || 1)));
    if ((p + u * t - x) ** 2 + (q + v * t - y) ** 2 >= r) continue;
    const [a, b] = id.split('_').map(Number);
    (out[id] ??= []).push(Math.round(x - a * S) * 10000 + Math.round(y - b * S));
    n++;
    break;
  }
console.log(ids.length, 'tiles', trees.length, 'trees', n, 'on a street of the tile next door');
if (n && process.argv[2] !== '--count')
  writeFileSync(
    new URL('../../../js/tree/lanes.js', import.meta.url),
    `// made by tools/dev/trees/lanes.mjs: trees on a street of the tile next door, x * 10000 + y in metres from the south-west corner\nexport const LANES = ${JSON.stringify(out)};\n`,
  );

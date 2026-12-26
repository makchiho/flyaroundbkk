// node tools/dev/ground/villages.mjs : which trees js/land/woods.js plants in cells of the map that bring none of their own (c[k][7] is 0)
import { readFile } from 'node:fs/promises';
const root = new URL('../../../', import.meta.url);
globalThis.fetch = async (u) => {
  try {
    return new Response(await readFile(new URL(String(u).split('?')[0], root)), { status: 200 });
  } catch {
    return new Response('', { status: 404 });
  }
};
const at = (f) => import(new URL(f, root).href);
const M = await at('js/land/mapfiles.js'),
  { woods } = await at('js/land/woods.js');
await M.mapIndex(new URL('th/map/', root).href);
let tiles = 0,
  found = [],
  cells = 0,
  none = 0;
for (let b = -140; b < 130 && tiles < 60; b++)
  for (let a = -60; a < 60 && tiles < 60; a++) {
    if (!M.has(a, b)) continue;
    let T;
    try {
      T = await M.mapTile(a, b);
    } catch {
      continue;
    }
    if (!T) continue;
    tiles++;
    for (let k = 0; k < 16; k++) {
      const c = T.c[k],
        n = c[0] + c[1] + c[2];
      if (n < 30) continue;
      cells++;
      if (!c[7]) {
        none++;
        if (found.length < 3 && n > 60) found.push([a, b, k, n]);
      }
    }
  }
console.log('tiles', tiles, 'cells with houses', cells, 'without trees of the map', none, JSON.stringify(found));
const names = [
  'rain',
  'rain2',
  'fig',
  'tamarind',
  'mango',
  'angsana',
  'shrub',
  'mast',
  'flame',
  'shower',
  'trumpet',
  'frangipani',
  'bamboo',
  'coconut',
  'royal',
  'banana',
];
for (const [a, b, k, n] of found) {
  const E = -25500 + a * 5000 + (k % 4) * 1250,
    N = -30000 + b * 5000 + (k >> 2) * 1250,
    k2 = {};
  for (const i of [0, 1])
    for (const j of [0, 1]) {
      const w = await woods({ a: (E + 25500) / 625 + i, b: (N + 30000) / 625 + j });
      if (w.n)
        for (let q = 0; q < w.n; q++) {
          const s = names[(w.t[q * 4 + 2] >> 8) & 15];
          k2[s] = (k2[s] || 0) + 1;
        }
    }
  console.log(E, N, 'houses', n, JSON.stringify(k2));
}

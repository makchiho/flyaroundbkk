// Does a boat of js/th/transit/data/water.json run over land? node tools/dev/gulf/lane.mjs ROUTE     prints where the shore comes nearer than 60 m
import { readFile } from 'node:fs/promises';
import { tile, shore, setRoot, TILE, WEST, SOUTH } from '../../../js/land/files.js';
const top = new URL('../../../', import.meta.url),
  R = JSON.parse(await readFile(new URL('js/th/transit/data/water.json', top), 'utf8')).routes.find((r) => r.id === process.argv[2]);
setRoot(new URL('th/land/', top).href);
globalThis.fetch = async (u) => {
  const b = await readFile(new URL(u)).catch(() => null);
  return new Response(b, { status: b ? 200 : 404 });
};
const maps = new Map(),
  n = 2048;
async function water(E, N) {
  const A = Math.floor((E - WEST) / TILE), B = Math.floor((N - SOUTH) / TILE), k = A + '_' + B; // prettier-ignore
  if (!maps.has(k)) maps.set(k, await tile(A, B).then((T) => shore(T, { n }), () => null)); // prettier-ignore
  const d = maps.get(k), at = (v) => Math.floor((v / TILE) * n); // prettier-ignore
  return d && d[at(N - SOUTH - B * TILE) * n + at(E - WEST - A * TILE)] / 10;
}
let x = R.x[0] / 10, y = R.y[0] / 10, s = 0, open = 0, blank = 0; // prettier-ignore
for (let i = 1; i < R.x.length; i++) {
  const u = R.x[i] / 10, v = R.y[i] / 10, l = Math.hypot(u, v), m = Math.max(1, Math.round(l / 10)); // prettier-ignore
  for (let k = 0; k < m; k++) {
    const w = await water(x + (u * k) / m, y + (v * k) / m);
    if (w === null) blank++;
    else if (w < 60) console.log(Math.round(s + (l * k) / m), 'm along, shore', w.toFixed(0));
    else open++;
  }
  (x += u), (y += v), (s += l);
}
console.log(R.id, Math.round(s), 'm:', open, 'points on open water,', blank, 'without fine land');

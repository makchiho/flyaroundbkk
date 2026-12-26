// what the ground of an airport costs
import { readFile } from 'node:fs/promises';
const D = new URL('../../../js/th/transit/', import.meta.url).pathname;
const { readAir } = await import(D + 'air.js'),
  { pieces } = await import(D + 'field.js');
const F = readAir(JSON.parse(await readFile(D + 'data/air.json')));
for (const id of ['bkk', 'dmk', 'cnx', 'hkt', 'hgn', 'pyy']) {
  const f = F.find((q) => q.id === id),
    P = pieces(f),
    t0 = performance.now(),
    by = {};
  let most = 0,
    at = 0;
  for (const q of P) {
    const S = q.make(),
      k = q.key.split(' ')[1];
    by[k] = (by[k] || 0) + S.tris;
    most = Math.max(most, S.tris);
    at += S.at;
    for (const v of S.p) if (!(Math.abs(v) < 1e5)) throw q.key;
  }
  console.log(id, 'pieces', P.length, 'tris', JSON.stringify(by), 'corners', at, 'ms', (performance.now() - t0).toFixed(0));
}

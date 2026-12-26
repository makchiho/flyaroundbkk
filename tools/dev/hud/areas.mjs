import fs from 'node:fs';
globalThis.fetch = async (u) => new Response(fs.readFileSync(String(u).replace('file://', '')));
import { areas } from '../../../js/play/hud/areas.js';
import { geo } from '../../../js/land/frame.js';
import { PROVINCES } from '../../../js/play/hud/thailand.js';
let t = performance.now();
const A = await areas(new URL('../../../th/areas.png', import.meta.url).href);
console.log('read', performance.now() - t);
t = performance.now();
let bad = 0;
for (const p of PROVINCES) {
  const [E, N] = geo(p[3], p[4]);
  const q = A.at(E, N);
  if (q.id !== p[0]) {
    bad++;
    console.log(p[1], q);
  }
}
console.log(bad, 'wrong', (performance.now() - t) / 77, 'ms each');
console.log(
  A.at(...geo(100.5095, 13.7408)),
  A.at(...geo(98.9217, 18.8048)),
  A.provinces.reduce((n, p) => n + p.rings.reduce((m, r) => m + r.length, 0), 0) / 2,
);

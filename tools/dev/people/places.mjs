// What people round a few well-known corners of Bangkok know of and ask the way to: node tools/dev/people/places.mjs
import fs from 'node:fs';
import * as P from '../../../js/th/folk/places.js';
await P.load(() => JSON.parse(fs.readFileSync(new URL('../../../data/places.json', import.meta.url))));
import { geo } from '../../../js/land/frame.js';
for (const [n, a, b] of [
  ['yaowarat', 100.5095, 13.7405],
  ['tha tien', 100.4915, 13.7458],
  ['siam', 100.534, 13.7455],
]) {
  const [E, N] = geo(a, b);
  console.log(
    n,
    P.near(E, N, 900)
      .slice(0, 14)
      .map((p) => p.en + ':' + p.kind + Math.round(p.d))
      .join(', '),
  );
  console.log('  asks', [0.1, 0.3, 0.5, 0.7, 0.9].map((c) => P.toAsk(E, N, c)?.en).join(' / '));
}

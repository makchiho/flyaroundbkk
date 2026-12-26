// triangles by part: node count.mjs 1 day,market
import { make } from '../../../js/play/hero/build.js';
import * as W from '../../../js/play/hero/wardrobe.js';
const N = 'body hand face ear top legs shoe lining sole lace hair hat bag under gear trim'.split(' ');
for (const id of (process.argv[3] || 'day,market').split(',')) {
  const A = make(W.cut(W.OUTFITS.find((q) => q.id === id).look), +process.argv[2] || 1),
    c = {};
  for (let i = 0; i < A.index.length; i += 3) {
    const k = N[A.info[A.index[i] * 4 + 1]] + (A.info[A.index[i] * 4] == 13 ? '~' : '');
    c[k] = (c[k] || 0) + 1;
  }
  console.log(id, A.index.length / 3, A.pos.length / 3, JSON.stringify(c));
}

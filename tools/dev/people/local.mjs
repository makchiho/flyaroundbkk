// Which roles js/th/folk/local.js deals out in towns and villages: node tools/dev/people/local.mjs
import { locals } from '../../../js/th/folk/local.js';
import { geo } from '../../../js/land/frame.js';
for (const [n, lon, lat] of [
  ['Bangkok', 100.51, 13.74],
  ['Chiang Mai', 98.99, 18.79],
  ['Khon Kaen', 102.83, 16.43],
  ['Phuket', 98.39, 7.88],
  ['Mae Salong', 99.62, 20.16],
]) {
  const l = locals(...geo(lon, lat));
  const c = {};
  if (l)
    for (let i = 0; i < 400; i++) {
      const q = l.role(Math.random);
      c[q] = (c[q] || 0) + 1;
    }
  console.log(n, l?.town?.toFixed(2), JSON.stringify(c));
}

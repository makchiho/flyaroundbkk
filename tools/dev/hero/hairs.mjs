// hair styles from three sides: node hairs.mjs m:short f:tail ...  -> shots/hero-hairs.png
import { make } from '../../../js/play/hero/build.js';
import { posed } from './whole.mjs';
import { FALLS } from '../../../js/play/hero/falls.js';
import { view, sheet, SHOTS, WORK } from './ras.mjs';
const V = [];
for (const k of process.argv.slice(2)) {
  const [sex, kind] = k.split(':');
  const t = performance.now();
  const A = make({ sex, hair: { kind }, face: {} }, 1);
  const h = A.groups.find((g) => g.kind === 2);
  console.log(k, ((performance.now() - t) | 0) + 'ms', A.index.length / 3, 'hair', h && h.count / 3, A.soft.length);
  const m = posed(A, FALLS.stand());
  for (const y of [0.3, 1.3, 2.6]) V.push(view([m], { yaw: y, at: [0, 1.55, 0], size: 0.5, w: 380, h: 420 }));
}
sheet(V, 6, SHOTS + 'hero-hairs.png');

// how long a body takes to make: node time.mjs [detail]
import { make } from '../../../js/play/hero/build.js';
import * as W from '../../../js/play/hero/wardrobe.js';
const d = +(process.argv[2] || 1);
for (const id of ['day', 'market']) {
  const c = process.cpuUsage(),
    t = performance.now();
  const A = make(W.cut(W.OUTFITS.find((q) => q.id === id).look), d);
  const u = process.cpuUsage(c);
  console.log(id, 'wall', (performance.now() - t) | 0, 'cpu', (u.user / 1000) | 0, A.index.length / 3);
}

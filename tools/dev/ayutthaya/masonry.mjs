// node tools/dev/ayutthaya/masonry.mjs : what worn masonry costs to work out, in microseconds of the processor for each triangle
import { Shape } from '../../../js/th/kit/mesh.js';
import { bellTower, redentTower, tower } from '../../../js/th/ayutthaya/index.js';
const t0 = process.cpuUsage().user;
let n = 0;
for (let i = 0; i < 12; i++) {
  const g = new Shape(1);
  for (const _ of tower(g, bellTower(g, 18, 5), { seed: i }));
  for (const _ of tower(g, redentTower(g, 18, 8), { seed: i, cut: 9 }));
  n += g.tris;
}
console.log(n, 'triangles,', ((process.cpuUsage().user - t0) / n).toFixed(1), 'us each');

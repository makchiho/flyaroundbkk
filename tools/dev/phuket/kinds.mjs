// table of the kinds of ground round a point (1 forest, 6 built up, 9 water, see js/land/height.js): node tools/dev/phuket/kinds.mjs LON LAT x0 x1 z0 z1 step (metres from the point, x east, z south; ~ water)
import { ground } from './land.mjs';
import { kind } from '../../../js/land/height.js';
import { geo } from '../../../js/land/frame.js';
const [lon, lat, x0, x1, z0, z1, step] = process.argv.slice(2).map(Number);
const f = await ground({ lon, lat, yaw: 0 }, Math.max(...[x0, x1, z0, z1].map(Math.abs)) + 100, true);
const [E, N] = geo(lon, lat);
console.log('origin', f.y0.toFixed(2));
let s = 'z\\x  ';
for (let x = x0; x <= x1; x += step) s += String(x).padStart(5);
console.log(s);
for (let z = z0; z <= z1; z += step) {
  let l = String(z).padStart(5);
  for (let x = x0; x <= x1; x += step) {
    l += String(kind(E + x, N - z)).padStart(5);
  }
  console.log(l);
}

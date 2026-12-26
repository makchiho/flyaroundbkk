// node tools/test/frame.mjs : the projection against known points, and the frames
import assert from 'node:assert/strict';
import { geo, frameOf, O } from '../../js/land/frame.js';
// longitude, latitude, UTM 47N east and north from PROJ
for (const [lon, lat, E, N] of [
  [100.5, 13.75, 662176.290477137, 1520582.4943602537],
  [98.99, 18.79, 498946.18779278506, 2077591.7074053742],
  [98.39, 7.88, 432757.75481866056, 871080.7793565902],
  [105.6, 15.3, 1209911.6124509252, 1702331.7656187094],
  [97.4, 18.6, 331184.2821449946, 2057321.2458448876],
  [101.2, 5.7, 743661.6361863327, 630506.8808722578],
  [104.78, 17.4, 1114784.182411338, 1933101.644871061],
]) {
  const [e, n] = geo(lon, lat);
  assert(Math.hypot(e + 665500 - E, n + 1520000 - N) < 0.05, `${lon}, ${lat}: ${e + 665500 - E}, ${n + 1520000 - N}`);
}
assert.deepEqual(frameOf(1000, 2000).map(Math.abs), [0, 0]);
O.x = 80000;
assert.deepEqual(frameOf(34000, 0, true).map(Math.abs), [80000, 0]);
assert.deepEqual(frameOf(30000, 0, true).map(Math.abs), [0, 0]);
console.log('frame ok');

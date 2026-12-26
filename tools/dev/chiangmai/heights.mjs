// Heights and water along places before anything is built: node tools/dev/chiangmai/heights.mjs LON LAT YAW "x,z x,z ..."
import { H, site } from './land.mjs';
const [lon, lat, yaw, ...pts] = process.argv.slice(2);
const s = site({ lon: +lon, lat: +lat, yaw: +yaw });
await H.need(s.E - 1500, s.N - 1500, s.E + 1500, s.N + 1500);
const h0 = H.even(s.E, s.N);
console.log('origin', h0.toFixed(1));
for (const q of pts.join(' ').split(/\s+/)) {
  const [x, z] = q.split(',').map(Number),
    [e, n] = s.toCountry(x, z);
  console.log(
    q,
    'ground',
    (H.at(e, n) - h0).toFixed(1),
    'even',
    (H.even(e, n) - h0).toFixed(1),
    'water',
    H.water(e, n)?.toFixed?.(1) ?? '-',
    'kind',
    H.kind(e, n),
  );
}

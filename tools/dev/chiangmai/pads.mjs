// Does the land agree with the pads of a place? node tools/dev/chiangmai/pads.mjs ID: for every pad the lowest and highest ground
// inside it before it is levelled, over the zero of the place, and how many samples are water
import { H, site, pads, placeOf } from './land.mjs';
const place = await placeOf(process.argv[2]);
const s = site(place);
pads.use([]);
await H.need(s.E - 1500, s.N - 1500, s.E + 1500, s.N + 1500);
const raw = (e, n) => H.even(e, n),
  y0 = raw(s.E, s.N);
// every pad: heights inside it before and after, water inside it
await H.need(s.E - 2500, s.N - 2500, s.E + 2500, s.N + 2500);
for (const p of place.pads) {
  const L = p.poly || [
      [p.x - p.r, p.z - p.r],
      [p.x + p.r, p.z - p.r],
      [p.x + p.r, p.z + p.r],
      [p.x - p.r, p.z + p.r],
    ],
    X = L.map((q) => q[0]),
    Z = L.map((q) => q[1]);
  let lo = 1e9,
    hi = -1e9,
    wet = 0,
    n = 0,
    at = '';
  const inside = (x, z) => {
    let c = 0;
    L.forEach(([ax, az], i) => {
      const [bx, bz] = L[(i + 1) % L.length];
      if (az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax)) c ^= 1;
    });
    return c;
  };
  const sx = (Math.max(...X) - Math.min(...X)) / 25,
    sz = (Math.max(...Z) - Math.min(...Z)) / 25;
  for (let x = Math.min(...X) + sx / 2; x < Math.max(...X); x += sx)
    for (let z = Math.min(...Z) + sz / 2; z < Math.max(...Z); z += sz) {
      if (!inside(x, z)) continue;
      const [e, k] = s.toCountry(x, z),
        h = H.even(e, k) - y0,
        w = H.water(e, k);
      n++;
      lo = Math.min(lo, h);
      hi = Math.max(hi, h);
      if (H.kind(e, k) === 0 || (w != null && w - y0 > H.at(e, k) - y0)) {
        wet++;
        at = [x, z].map(Math.round) + '';
      }
    }
  console.log('pad y', p.y, 'at', L[0] + '', 'land', lo.toFixed(1), hi.toFixed(1), 'wet', wet + '/' + n, at);
}

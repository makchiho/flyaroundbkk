// node tools/test/swell.mjs : surf on the coasts, none on lakes and in closed bays (js/land/swell.js)
import './city.mjs';
import assert from 'node:assert';
import { geo } from '../../js/land/frame.js';
import { open, strength } from '../../js/land/swell.js';
const H = await import('../../js/land/height.js');
const PLACES = [
  // from the sand or the water by it
  ['Samila', 100.595, 7.217, 1],
  ['Singha Nakhon', 100.553, 7.27, 1],
  ['Patong', 98.2935, 7.8965, 0.6],
  ['Hua Hin', 99.962, 12.565, 1],
  ['Chaweng', 100.065, 9.529, 1],
  ["Songkhla's lake, south", 100.47, 7.2, 0],
  ["Songkhla's lake, north", 100.25, 7.6, 0],
  ['Kwan Phayao', 99.88, 19.17, 0],
  ['Cheow Lan', 98.63, 9.02, 0],
  ['Nong Han', 104.18, 17.2, 0],
];
for (const [name, lon, lat, want] of PLACES) {
  const [E, N] = geo(lon, lat);
  await H.need(E - 2400, N - 2400, E + 2400, N + 2400);
  if (!H.tile(...H.tileOf(E, N))) {
    console.log(name, 'not among the samples');
    continue;
  }
  const ways = Array.from({ length: 12 }, (_, i) =>
      open(
        i,
        (e, n) => H.water(E + e, N + n),
        (e, n) => (H.kind(E + e, N + n) === 9 && H.waterKind(E + e, N + n) > 1 ? 24 : H.kind(E + e, N + n)),
      ),
    ),
    k = strength(ways.map(Number));
  console.log(
    name,
    'open',
    ways.filter(Boolean).length,
    'swell',
    k.toFixed(2),
    'water',
    H.water(E, N),
    'kind',
    H.waterKind(E, N),
  );
  assert(want ? k >= want : k === 0, `${name}: swell ${k}`);
}
console.log('swell ok');

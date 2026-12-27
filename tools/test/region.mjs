// What drives where: Bangkok keeps its own mix; elsewhere songthaews in the colour of the town, few taxis, pick-ups and side-cars.
import assert from 'node:assert/strict';
import { mixOf, local, region, day } from '../../js/traffic/region.js';
import { geo } from '../../js/land/frame.js';
let s = 7;
const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const at = (lon, lat, c = 3, parked = false, n = 20000) => {
  const M = mixOf(...geo(lon, lat)),
    o = { songs: {} };
  for (let i = 0; i < n; i++) {
    const v = local(M, c, false, parked, rnd),
      k = v.k === 'pickup' && v.vr === 2 ? 'song' : v.m || v.k;
    o[k] = (o[k] || 0) + 1 / n;
    if (k === 'song') o.songs[v.col] = 1;
    if (v.cab && v.k === 'sedan') o.cab = (o.cab || 0) + v.cab / n;
  }
  return o;
};
for (const [lon, lat] of [[100.51, 13.74], [100.75, 13.69], [100.4, 13.9]]) assert.equal(mixOf(...geo(lon, lat)), null, 'Bangkok keeps its own'); // prettier-ignore
for (const [lon, lat, want] of [[98.99, 18.79, 'north'], [102.83, 16.43, 'isan'], [98.39, 7.88, 'south'], [100.88, 12.93, 'east'], [99.53, 14.02, 'west'], [100.57, 14.35, 'central']]) // prettier-ignore
  assert.equal(region(...geo(lon, lat)), want);
const cm = at(98.99, 18.79);
assert(cm.song > 0.1 && Object.keys(cm.songs).length === 1 && Object.keys(cm.songs)[0].startsWith('0.45'), 'red songthaews in Chiang Mai');
assert((cm.cab || 0) < 0.02, 'hardly a taxi in Chiang Mai');
const ay = at(100.57, 14.35);
assert(ay.frog > 0.03 && !ay.tuk && !cm.frog, 'the tuk-tuks of Ayutthaya have the nose of a frog, and only those');
const wild = at(103.2, 15.6);
assert(wild.tuk < 0.02 && !wild.cab, 'no taxis and few tuk-tuks between the villages');
assert(wild.pickup > 0.33 && wild.cart > 0.04, 'pick-ups and side-cars in the country');
assert(!at(103.2, 15.6, 0).cart, 'no side-car on a motorway');
const udon = mixOf(...geo(102.79, 17.41));
assert(udon.tuks[0][0][2] > 0.5, 'sky-blue three-wheelers in Isan');
for (const p of [false, true]) for (const c of [0, 1, 2, 3, 4, 5]) for (const [lon, lat] of [[98.99, 18.79], [100.9, 12.93], [104, 16]]) { const o = at(lon, lat, c, p, 3000); assert(Math.abs(Object.entries(o).reduce((a, [k, v]) => (k === 'songs' || k === 'cab' ? a : a + v), 0) - 1) < 1e-6); } // prettier-ignore
console.log('traffic of the regions: ok', JSON.stringify(cm));
assert(wild.etan > 0.01 && !wild.peddler, 'walking tractors between the villages');
assert(wild.farmtruck > 0.015 && wild.farmtruck < 0.07, 'farm trucks early in the day');
assert(!at(103.2, 15.6, 1).farmtruck && !at(102.83, 16.43).farmtruck && !at(100.4, 7.6).farmtruck, 'none on a highway, in a town or in the south');
assert(!at(103.2, 15.6, 3, true).farmtruck, 'none left at the kerb');
day.h = 23;
assert((at(103.2, 15.6).farmtruck || 0) < 0.008, 'hardly one at night');
day.h = 7;
assert(!at(103.2, 15.6, 1).etan && !at(98.99, 18.79).etan, 'none on a highway or in Chiang Mai');
assert(at(102.79, 17.41).peddler > 0.01, 'bicycle taxis in Udon Thani');
assert(at(103.2, 15.6, 5).sedan < 0.1, 'few saloons in a village');
assert(at(98.6, 19.2, 2).van > 0.05, 'minivans on the roads of the north');

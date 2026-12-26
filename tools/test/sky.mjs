// node tools/test/sky.mjs : sun, moon and stars against the almanac, and whether the weather behaves like that of Thailand
import assert from 'node:assert/strict';
import { heavens, dayOf, sunTimes } from '../../js/sky/almanac.js';
import { climate, stormsNear, townLight, lonLat } from '../../js/sky/climate.js';
import { geo } from '../../js/land/frame.js';
const near = (a, b, e, what) => assert(Math.abs(a - b) <= e, `${what}: ${a} instead of ${b}`),
  up = (v) => Math.asin(v[1]) * 57.29578,
  BKK = [13.75, 100.5];
// ---- the almanac ----
let s = sunTimes(...BKK, dayOf(2026, 2, 17));
near(s.set, 18.4, 0.03, 'sunset in Bangkok, 17 February');
s = sunTimes(18.79, 98.98, dayOf(2026, 12, 26));
near(s.rise, 6.93, 0.04, 'sunrise in Chiang Mai, 26 December');
near(up(heavens(...BKK, dayOf(2026, 12, 26), s.noon).sun), 90 - 13.75 - 23.37, 0.6, 'sun at noon');
assert(heavens(...BKK, dayOf(2025, 3, 14), 13.92).full > 0.999, 'full moon of 14 March 2025');
assert(heavens(...BKK, dayOf(2026, 8, 13), 0.62).full < 0.001, 'new moon of 12 August 2026');
// the pole star stands as high as the latitude, in the north
const M = heavens(...BKK, 9000, 3).turn;
near(M[1][2], Math.sin((13.75 * Math.PI) / 180), 1e-9, 'pole');
near(M[2][2], -Math.cos((13.75 * Math.PI) / 180), 1e-9, 'pole in the north');
// ---- places ----
for (const [lon, lat] of [
  [98.4, 7.9],
  [100.5, 13.75],
  [105.4, 15.3],
  [99, 20.2],
]) {
  const [E, N] = geo(lon, lat),
    [a, b] = lonLat(E, N);
  near(a, lon, 0.02, 'longitude');
  near(b, lat, 0.02, 'latitude');
}
// ---- the weather ----
const at = {
    bangkok: [100.5, 13.75],
    chiangmai: [98.98, 18.79],
    khonkaen: [102.83, 16.44],
    phuket: [98.35, 7.9],
    samui: [100.0, 9.53],
    trat: [102.5, 12.2],
  },
  year = {};
let slow = 0;
for (const k in at) {
  const [E, N] = geo(...at[k]);
  year[k] = Array.from({ length: 12 }, (_, m) => {
    let wet = 0,
      deck = 0,
      haze = 0,
      mist = 0,
      n = 0,
      days = 0;
    for (let d = 1; d < 29; d += 2) {
      let any = 0;
      for (let h = 0.5; h < 24; h += 1) {
        const t0 = performance.now(),
          c = climate(E, N, dayOf(2026, m + 1, d), h, (m * 28 + d) * 86400 + h * 3600);
        slow = Math.max(slow, n > 20 ? performance.now() - t0 : 0);
        for (const q in c) if (typeof c[q] === 'number') assert(c[q] >= 0 && c[q] <= 1, `${k} ${q} ${c[q]}`);
        wet += c.rain > 0.1;
        any ||= c.rain > 0.1;
        deck += c.cover;
        haze += c.haze;
        if (h === 6.5) mist += c.mist;
        n++;
      }
      days += any;
    }
    return { days: Math.round((days / 14) * 30), wet: (100 * wet) / n, deck: deck / n, haze: haze / n, mist: mist / 14 };
  });
  if (process.argv.includes('-v'))
    for (const q of ['days', 'wet', 'deck', 'haze', 'mist'])
      console.log(
        k.padEnd(10),
        q.padEnd(5),
        year[k].map((r) => r[q].toFixed(q === 'days' || q === 'wet' ? 0 : 2).padStart(5)).join(''),
      );
}
const Y = (k, q, ...m) => m.reduce((s, i) => s + year[k][i - 1][q], 0) / m.length;
assert(Y('chiangmai', 'wet', 7, 8, 9) > 4 * Y('chiangmai', 'wet', 12, 1, 2), 'the north has a dry winter');
assert(Y('samui', 'wet', 11) > 1.5 * Y('samui', 'wet', 3, 4), 'Samui is wettest in November');
assert(Y('phuket', 'wet', 5, 9) > 2 * Y('phuket', 'wet', 1, 2), 'Phuket is dry in January');
assert(Y('chiangmai', 'haze', 3) > 2 * Y('chiangmai', 'haze', 8), 'smoke in March');
assert(Y('chiangmai', 'mist', 12, 1) > 0.5 && Y('bangkok', 'mist', 5, 6) < 0.1, 'mist in the north in winter');
// storms: the same for everybody, and they move without leaping
const [E, N] = geo(...at.khonkaen),
  d = dayOf(2026, 8, 20),
  a = stormsNear(E, N, d, 17, 5e6);
assert(a.length > 1, 'storms over Isan in August');
assert.deepEqual(stormsNear(E, N, d, 17, 5e6), a);
const b = stormsNear(E, N, d, 17, 5e6 + 10).find((q) => q.id === a[0].id);
assert(b && Math.hypot(b.E - a[0].E, b.N - a[0].N) < 200, 'a storm walks');
// ---- lamps ----
const L = (lon, lat) => townLight(...geo(lon, lat));
if (process.argv.includes('-v'))
  for (const [n, ...p] of [
    ['Siam', 100.53, 13.746],
    ['Rangsit', 100.6, 14.0],
    ['Chiang Mai', 98.99, 18.79],
    ['Doi Inthanon', 98.49, 18.59],
    ['Pai', 98.44, 19.36],
    ['Khao Yai', 101.37, 14.44],
    ['Phuket', 98.39, 7.89],
    ['Koh Lipe', 99.3, 6.49],
    ['Phi Phi', 98.77, 7.74],
  ])
    console.log(n, L(...p).toFixed(3));
assert(L(100.53, 13.746) > 0.95 && L(98.44, 19.36) < 0.06, 'Bangkok shines and Pai is dark');
assert(slow < 25, 'quick enough: ' + slow);
console.log('sky: fine, slowest answer', slow.toFixed(1), 'ms');

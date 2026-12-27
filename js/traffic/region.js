// What drives where. Bangkok has its taxis and tuk-tuks; elsewhere people ride songthaews in the colour of the town, and drive pick-ups and
// motorbikes, many with a side-car. Pure functions of the place, so that they can be tested without a page (tools/test/region.mjs).
import { ANY, ways } from './isles.js';
import { geo } from '../land/frame.js';
const RED = [0.45, 0.02, 0.02],
  WHITE = [0.7, 0.7, 0.68],
  YELLOW = [0.62, 0.4, 0.01],
  GREEN = [0.02, 0.2, 0.09],
  BLUE = [0.02, 0.1, 0.36],
  NAVY = [0.012, 0.04, 0.2],
  SKY = [0.08, 0.36, 0.62],
  ORANGE = [0.7, 0.24, 0.02];
// a three-wheeler: [paint, tone of its second colour]
const PAINTED = [[[0.02, 0.09, 0.42], 1], [[0.02, 0.2, 0.09], 1], [[0.45, 0.02, 0.02], 4]], // prettier-ignore
  // farm trucks: [the boards between, tone of cab and mudguards]
  DOKS = [[[0.02, 0.09, 0.42], 1], [YELLOW, 5], [[0.5, 0.03, 0.02], 4], [WHITE, 6], [YELLOW, 6], [[0.5, 0.03, 0.02], 1]], // prettier-ignore
  SKYLAB = [[SKY, 2], [SKY, 2], [SKY, 5], [[0.04, 0.22, 0.5], 1]]; // prettier-ignore
/* Shares of the vehicles on four wheels or three (cars are what is left), side: motorbikes with a side-car, which keep the lane as cars do;
   song: colours of the songthaews; cab: share of taxis among saloons; bikes: how many times as many motorbikes as js/city.js has for Bangkok;
   dok: farm trucks, on small roads between the fields; farm: walking tractors before a cart, on the roads between the villages; pedal: bicycle taxis, in the towns; van: minivans among the cars */
const LAND = {
  central: { farm: 0.03, van: 0.08, pickup: 0.34, songs: 0.03, song: [BLUE, WHITE], tuk: 0, cab: 0, side: 0.12, truck: 0.09, bus: 0.015, bikes: 1.3 },
  north: { farm: 0.035, dok: 0.026, van: 0.2, pickup: 0.38, songs: 0.04, song: [YELLOW, BLUE, WHITE], tuk: 0, cab: 0, side: 0.1, truck: 0.07, bus: 0.012, bikes: 1.4 },
  isan: { farm: 0.06, dok: 0.03, pedal: 0.02, van: 0.07, pickup: 0.42, songs: 0.03, song: [BLUE, WHITE, ORANGE], tuk: 0.006, tuks: SKYLAB, cab: 0, side: 0.24, truck: 0.1, bus: 0.015, bikes: 1.5 }, // prettier-ignore
  east: { farm: 0.015, van: 0.08, pickup: 0.33, songs: 0.04, song: [BLUE, RED], tuk: 0, cab: 0.01, side: 0.14, truck: 0.1, bus: 0.02, bikes: 1.4 },
  west: { farm: 0.02, van: 0.16, pickup: 0.36, songs: 0.03, song: [YELLOW, BLUE], tuk: 0, cab: 0, side: 0.14, truck: 0.1, bus: 0.015, bikes: 1.3 },
  south: { farm: 0, van: 0.1, pickup: 0.34, songs: 0.04, song: [BLUE, WHITE, GREEN], tuk: 0, cab: 0.01, side: 0.22, truck: 0.07, bus: 0.012, bikes: 1.6 },
};
// towns: longitude, latitude, how far they reach in km, and what is different there
const TOWNS = [
  [98.99, 18.79, 13, { songs: 0.13, song: [RED], tuk: 0.035, cab: 0.03, pickup: 0.24, side: 0.04, truck: 0.03, bikes: 1.8 }], // Chiang Mai
  [99.83, 19.91, 7, { songs: 0.05, song: [BLUE], tuk: 0.02, pickup: 0.3 }], // Chiang Rai
  [99.5, 18.29, 7, { songs: 0.08, song: [YELLOW], pickup: 0.3 }], // Lampang
  [102.1, 14.97, 11, { songs: 0.07, song: [WHITE, BLUE, YELLOW], tuk: 0.03, cab: 0.02, pickup: 0.32, side: 0.12 }], // Korat
  [102.83, 16.43, 10, { songs: 0.08, song: [BLUE, YELLOW, GREEN], tuk: 0.03, cab: 0.02, pickup: 0.32, side: 0.12 }], // Khon Kaen
  [102.79, 17.41, 9, { songs: 0.06, song: [WHITE, YELLOW], tuk: 0.06, pickup: 0.32, side: 0.14 }], // Udon Thani
  [104.85, 15.24, 9, { songs: 0.07, song: [BLUE, RED], tuk: 0.03, pickup: 0.32, side: 0.14 }], // Ubon
  [102.74, 17.88, 6, { songs: 0.03, tuk: 0.08, side: 0.16 }], // Nong Khai
  [100.57, 14.35, 7, { songs: 0.05, song: [BLUE], tuk: 0.07, frogs: 1, tuks: [[GREEN, 5], [[0.02, 0.09, 0.42], 5], [YELLOW, 1], [[0.5, 0.05, 0.03], 5], [[0.03, 0.27, 0.32], 5]], pickup: 0.28 }], // Ayutthaya, whose tuk-tuks have the nose of a frog (frog.js)
  [100.9, 12.93, 13, { songs: 0.15, song: [NAVY], cab: 0.05, pickup: 0.2, side: 0.05, truck: 0.03, bikes: 2 }], // Pattaya
  [99.96, 12.57, 7, { songs: 0.06, song: [GREEN], tuk: 0.03, tuks: [[GREEN, 1]], pickup: 0.28 }], // Hua Hin
  [98.35, 7.92, 24, { songs: 0.05, song: [BLUE, RED], tuk: 0.012, cab: 0.05, pickup: 0.26, side: 0.1, truck: 0.03, bikes: 2.2 }], // Phuket
  [98.87, 8.06, 12, { songs: 0.08, song: [WHITE], cab: 0.02, pickup: 0.28 }], // Krabi
  [100.0, 9.52, 16, { songs: 0.1, song: [RED, ORANGE], cab: 0.05, pickup: 0.26, bikes: 2.2, truck: 0.03 }], // Samui
  [100.47, 7.01, 10, { songs: 0.06, song: [BLUE], tuk: 0.05, pickup: 0.26 }], // Hat Yai
].map(([lon, lat, km, o]) => [...geo(lon, lat), km * 1000, o]);
/** the region of a point in country metres, roughly along the watersheds */
export function region(E, N) {
  if (E > -46000 && E < 62000 && N > -48000 && N < 62000) return 'bangkok';
  if (N < -230000) return 'south';
  if (N > 395000 && E < 65000 + (N - 395000) * 0.1) return 'north';
  if (N > 30000 && E > 95000 - Math.min(0, N - 90000) * 0.4) return 'isan';
  if (E > 25000 && N < 30000) return 'east';
  if (E < -55000 && N < 260000) return 'west';
  return N > 250000 ? (E < 60000 ? 'north' : 'isan') : 'central';
}
const made = new Map();
/** the traffic of a place, or null for Bangkok, whose own mix is in js/city.js and js/traffic/sim.js */
export function mixOf(E, N) {
  const r = region(E, N);
  if (r === 'bangkok') return null;
  const i = TOWNS.findIndex(([e, n, d]) => Math.hypot(E - e, N - n) < d),
    w = ways(E, N),
    // where cars do not get to (isles.js): nothing at all, motorbikes, or those and the songthaews of the island
    only = w === ANY || w.cars ? '' : w.trucks ? 'songs' : w.bikes ? 'bikes' : 'none',
    k = r + i + only;
  if (!made.has(k)) made.set(k, { only, tuks: PAINTED, ...LAND[r], ...(i < 0 ? null : TOWNS[i][3]), town: i >= 0 });
  return made.get(k);
}
/** The hour, for those who drive to the fields in the morning and home before dark; js/traffic.js keeps it */
export const day = { h: 7 };
const fields = (h) => (h > 5 && h < 9 ? 1.3 : h > 15.5 && h < 18.7 ? 1.3 : h > 5 && h < 20 ? 0.45 : 0.05);
/** kind and dress of one vehicle there: { k, col, vr, tone, m } or null for a private car as everywhere. c: class of the road, 0 a motorway */
export function local(M, c, moto, parked, rnd) {
  const pick = (a) => a[Math.min(a.length - 1, (rnd() * a.length) | 0)];
  if (moto || M.only === 'bikes') return null;
  if (M.only === 'songs') return { k: 'pickup', vr: 2, col: pick(M.song), tone: 0 };
  let r = rnd();
  const is = (share) => (r -= share) < 0;
  if (is(c < 1.5 || parked ? 0 : M.side * 0.3)) return { k: 'moto', m: 'cart', vr: 0, tone: 0 };
  // nobody takes a walking tractor to a town or on a highway, nor a bicycle taxi out of one
  if (is(M.town || c < 2.5 ? 0 : M.farm * (c > 3.5 ? 1.6 : 0.7))) return { k: 'moto', m: 'etan', vr: parked ? 0 : (rnd() * 4) | 0, tone: 0 };
  if (is(M.town || parked || c < 2.5 ? 0 : (M.dok || 0) * fields(day.h))) {
    const [col, tone] = pick(DOKS);
    return { k: 'truck', m: 'farmtruck', vr: (rnd() * 4) | 0, col, tone };
  }
  if (is(M.town && c > 1.5 ? M.pedal || 0 : 0)) return { k: 'moto', m: 'peddler', vr: rnd() < 0.6 ? 1 : 0, tone: 0 };
  if (is(M.songs * (parked ? 0.5 : c < 0.5 ? 0.2 : 1))) return { k: 'pickup', vr: 2, col: pick(M.song), tone: 0 };
  if (is(M.tuk * (c < 1.5 ? 0.2 : 1))) {
    const [col, tone] = pick(M.tuks);
    return { k: 'tuk', col, tone, vr: !parked && rnd() < 0.5 ? 1 : 0, ...(M.frogs && { m: 'frog' }) };
  }
  if (is(M.truck * (parked || c > 4.5 ? 0.2 : 1))) return { k: 'truck' };
  if (is(parked || c > 3.5 ? 0 : M.bus)) return { k: 'bus' };
  // people's own pick-ups: open, with a canopy, or high with goods for the market
  if (is(M.pickup * (M.town || c < 2.5 ? 1 : 1.35))) return { k: 'pickup', vr: ((q) => (q < 0.66 ? 0 : q < 0.84 ? 1 : 3))(rnd()) };
  // and what is left are cars: the smaller the road out there, the fewer saloons
  const low = M.town ? 0.34 : c < 2.5 ? 0.3 : 0.18;
  r = rnd() * (1 - M.van);
  return { k: r < low ? 'sedan' : r < low + 0.24 ? 'hatch' : 'suv', cab: M.cab, ...(rnd() < M.van && { k: 'van' }) };
}

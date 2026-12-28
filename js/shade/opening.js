// Which shops are open, by the hour and the trade. One sum for the painted walls (js/shade/low.js), the houses built near the eye (js/th/houses)
// and the goods and the light before the doors (js/mod/signs.js). No three.js: the workers read it too.
// Every shop has a number 0..1; it is open while that lies below the share of its trade. In an ordinary town goldsmiths, tailors and workshops go
// first, half of all shutters are down by nine, and then it is noodles and the store at the corner. Bangkok and the towns that live by night
// keep the older rule, one share for all, which follows how dark it is and how many windows are lit.
import { geo } from '../land/frame.js';
const clamp = (x) => Math.max(0, Math.min(1, x)),
  ss = (a, b, x) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x)),
  mix = (a, b, t) => a + (b - a) * t;
// the sixteen trades of js/th/houses/rooms.js: 0 closes with the offices, 1 when the street grows quiet, 2 late
//                noodles, pharmacy, gold, tailor, tools, phones, grocer, massage, to let, garage, cafe, store, herbs, clothes, karaoke, clinic
export const TURN = [2, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 2, 0, 0, 0, 0];
// hour, share of each of the three; straight lines between
const DAY = [
  [0, 0, 0.02, 0.3],
  [4.5, 0, 0.02, 0.24],
  [6, 0.03, 0.24, 0.62],
  [7.5, 0.16, 0.5, 0.82],
  [9.2, 0.72, 0.78, 0.9],
  [17, 0.74, 0.8, 0.93],
  [18.5, 0.66, 0.8, 0.95],
  [20, 0.44, 0.74, 0.95],
  [21, 0.24, 0.58, 0.9],
  [22, 0.06, 0.3, 0.74],
  [23, 0.01, 0.1, 0.5],
  [24, 0, 0.02, 0.3],
];
// where the evening is long: longitude, latitude, metres
const LIVELY = [
  [100.53, 13.76, 38000], // Bangkok
  [98.99, 18.79, 4000], // Chiang Mai
  [100.88, 12.92, 7000], // Pattaya
  [98.297, 7.896, 3000], // Patong
  [98.298, 7.83, 3500], // Kata and Karon
  [98.388, 7.885, 1500], // the old town of Phuket
  [99.958, 12.571, 2500], // Hua Hin
  [100.062, 9.53, 4500], // Chaweng
  [100.047, 9.466, 2000], // Lamai
  [98.823, 8.032, 2500], // Ao Nang
  [98.777, 7.741, 1500], // Phi Phi
  [99.831, 10.093, 2000], // Ko Tao
  [99.302, 6.488, 1800], // Ko Lipe
  [102.283, 12.1, 3000], // Ko Chang
  [98.44, 19.359, 1000], // Pai
  [100.474, 7.007, 2500], // Hat Yai
  [99.5, 18.292, 700], // Kad Kong Ta in Lampang
  [101.664, 17.897, 900], // Chiang Khan
].map(([lon, lat, r]) => [...geo(lon, lat), r]);
/** 0 where shops keep long hours, 1 in an ordinary town; metres of the country */
export const calm = (E, N) => LIVELY.reduce((q, [x, y, r]) => Math.min(q, ss(r, r * 1.3 + 400, Math.hypot(E - x, N - y))), 1);
/** -> [share of the first, of the second, of the last, how calm] */
export function opening(hour, night, litP, quiet) {
  const h = ((hour % 24) + 24) % 24,
    dark = mix(0.75, 0.22 + 0.6 * litP, night),
    // as many by day as at nightfall, and no dip while the lamps go on: only noodles and the corner store open when it gets dark
    all = h > 12 && h < 19 ? 0.75 : Math.min(0.75, dark),
    i = DAY.findIndex((d) => d[0] > h),
    [a, b] = [DAY[i - 1], DAY[i]],
    t = (h - a[0]) / (b[0] - a[0]);
  return [1, 2, 3].map((k) => mix(k === 3 ? Math.max(all, dark) : all, mix(a[k], b[k], t), quiet)).concat(quiet);
}
/** up to which number the boards over the doors burn: some leave theirs on when they go home */
export const burning = (share, litP, quiet) => mix(0.25 + 0.75 * litP, share + 0.06, quiet);
const is = (n) => TURN.flatMap((t, ty) => (t === n ? [`abs(ty - ${ty}.) < .5`] : [])).join(' || ');
/** uShops: what opening() says; wants uLitP */
export const OPENING = `
uniform vec4 uShops;
float shopShare(float ty) { return ${is(2)} ? uShops.z : ${is(1)} ? uShops.y : uShops.x; }
float boardShare(float ty) { return mix(.25 + uLitP * .75, shopShare(ty) + .06, uShops.w); }
`;

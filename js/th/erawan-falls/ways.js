// Brook, trail and footbridges of the Erawan falls after the open map, in the metres of the place.
import { STEPS, out, outlet } from './steps.js';
const { hypot, max, min } = Math;
// the brook on its way from the outlet of one level to the terrace over the next, and from the lowest on towards the river
// prettier-ignore
const WAY = [
  [[-122, 79.6], [-155, 92], [-188.4, 106.3], [-214.9, 130.3], [-231.4, 160]],
  [[-39.3, 37.5], [-56, 50]],
  [[20, -80], [14, -40]],
  [[72, -480], [56.1, -365.2], [40, -240], [31, -160]],
  [[47.7, -705.8], [70, -650]],
  [],
];
const first = (level) => STEPS.find((q) => q.level === level),
  last = (level) => STEPS.findLast((q) => q.level === level),
  source = (q) => [out(q, 0, outlet(q) + 5.5)],
  end = (q) => [out(q, 0, -19), out(q, 0, -13.5)];
export const BROOK = WAY.map((way, i) => [...source(first(i + 2)), ...way, ...end(last(i + 1))]);
BROOK.push([out(STEPS.at(-1), 8, -74), out(STEPS.at(-1), 1, -60), out(STEPS.at(-1), -4.5, -46), out(STEPS.at(-1), 1.5, -32), ...end(STEPS.at(-1))]); // prettier-ignore
BROOK.push([...source(first(1)), [-274, 267], [-271, 304], [-286, 327], [-319.9, 337.5], [-329, 340.3]]); // prettier-ignore
// prettier-ignore
export const TRAIL = [
  [[-240, 202.5], [-223.8, 199.7], [-181.6, 185.1], [-155.9, 183.7], [-112.1, 193], [-100.6, 182.6], [-99.9, 164.6], [-107.6, 134.1], [-115.7, 122.5], [-106.4, 119.4], [-74, 97], [-60.4, 85.6], [-51, 71.5], [-46.6, 60.5], [-45.5, 55.6]],
  [[-47.3, 30.9], [-42.8, 12.9], [-32, 11], [-23, 9]],
  [[-42.8, 12.9], [-47.2, 2.5], [-58.5, 2.7], [-73.9, 5.9], [-96.6, -10.2], [-103.7, -19.8], [-107.9, -33.5], [-103.7, -48.3], [-95.8, -50], [-74.9, -39.3], [-65, -36.3], [-56.8, -28.3], [-27.8, -34.9], [-21.8, -46.4], [-22.5, -61.8], [-18.9, -77.7], [-6.3, -95], [-3.3, -109.5], [2, -128], [18.5, -167.9], [30.1, -185.6]],
  [[42.9, -192.8], [62.4, -201.5], [64, -217.4], [73, -235.6], [123.7, -279.4], [137.1, -293.7], [150.1, -327.8], [165.3, -359.8], [169.4, -375.7], [168.5, -392.4], [158.3, -409.8], [145.1, -424.5], [132.7, -456.2], [122.8, -468.7], [116, -501.2], [104, -524], [101, -545]],
  [[56, -549], [44, -553], [38, -576], [33, -604.7], [16.5, -635.1], [15, -659.3], [-1.1, -670.6], [-7.8, -691.9], [13.8, -735.5], [15.4, -746.1], [1.2, -787.6], [1.9, -803.3], [16.2, -811], [30.7, -823.4], [51, -806.5], [57, -796], [63.5, -781], [68, -784], [73, -790.5]],
  [[30.7, -823.4], [33.9, -838.2], [48.5, -851.8], [61.3, -843.5], [67.5, -860.5], [84, -857], [90, -842], [87, -826], [95, -815.5], [107, -818.5], [113, -824], [119, -831]],
  // short ways down to the water
  [[-240, 202.5], [-246, 219], [-256, 227]],
  [[-86, 105.5], [-97, 95], [-103, 84]],
  [[-3.3, -109.5], [6, -106.5]],
];
// where the trail crosses the water (bridge.js): both ends, the height of the ground there, to which the land is made level (erawan-place.mjs), metres from
// the first end at which trestles stand, clear of the brook, and where the deck goes up and over the water, high enough for somebody who wades
export const BRIDGES = [
  [[-45.5, 55.6], [-47.3, 30.9], 4.5, [4.6, 9.2, 16.2, 20.6]],
  [[30.1, -185.6], [42.9, -192.8], 26.1, [1.5, 6.8, 11.2], { from: 1.4, to: 6.9, rise: 1.6, run: 1.9 }],
  [[101, -545], [56, -549], 72.6, [5.5, 10, 15, 24, 29.5, 35, 40.5]],
]; // prettier-ignore
/** the last way down, cut into the slope as a steep stair of logs: x, z, height over the zero of the place */
export const DOWN = [[84, -857, 123.5], [90, -842, 118], [87, -826, 112.5], [95, -815.5, 107], [107, -818.5, 102.4], [113, -824, 101.6], [119, -831, 101.4]]; // prettier-ignore
/** outlines in which no trees of the land may stand: round the pools, along the trail and along the brook */
export function clear() {
  const strip = (line, w) => {
    const side = (s) =>
      line.map(([x, z], i) => {
        const [a, b] = [line[max(0, i - 1)], line[min(line.length - 1, i + 1)]], u = b[0] - a[0], v = b[1] - a[1], l = hypot(u, v) || 1; // prettier-ignore
        return [+(x + (s * w * v) / l).toFixed(1), +(z - (s * w * u) / l).toFixed(1)];
      });
    return [...side(1), ...side(-1).reverse()];
  };
  const pool = (q) => { const W = q.w * 0.85, L = outlet(q) + 3; return [[-W, -14], [W, -14], [W, L], [-W, L]].map((p) => out(q, ...p).map((v) => +v.toFixed(1))); }; // prettier-ignore
  return [...STEPS.map(pool), ...TRAIL.map((l) => strip(l, 1.5)), ...BROOK.map((l) => strip(l, 3.2)), [[-184, 190], [-168, 190], [-168, 204], [-184, 204]], [[-170, 172], [-134, 172], [-134, 184], [-170, 184]]]; // prettier-ignore
}

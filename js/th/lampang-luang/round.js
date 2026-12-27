// The horse carriages that go round the village: from the forecourt along the road, through the lanes north of the temple, a halt half way, and home along
// the foot of its east wall. The line is that of the streets of the open map, driven on the left.
import { beside, carriages } from '../lanna/round.js';
const { cos, sin, PI } = Math;
// the middle of the streets [x, z], and how far left of it one keeps
// prettier-ignore
const EAST = [[18, 73.6], [32, 71.2], [45.8, 68.9], [65, 67.4], [82, 66.1]],
  LANES = [[85.5, 60.8], [85.9, 51], [87.2, 42.1], [89.2, 33.3], [91.4, 26.6], [94.2, 20.3], [99.6, 13.2], [105.5, 6.3], [116.7, -6], [123.9, -17.3], [128.8, -27.3], [132.8, -37.7], [140.2, -62.7], [141, -80], [141.8, -96.7], [142, -116], [142.2, -130],
    [136, -133], [116.4, -123.1], [94.4, -122.5], [65, -124.6], [36.9, -126.6], [32, -124.5], [27, -122]],
  WALL = [[24.3, -116], [26, -104.2], [28.5, -90.1], [31.7, -76.2], [37.8, -59.7], [40.9, -51.5], [44.4, -43.5], [51.5, -27.5], [55, -20.5]],
  NARROW = [[61, -14], [66, -7.5], [71, 1], [75, 13], [77.4, 22], [77, 30], [74, 39], [66, 45], [58, 47.4], [54, 53], [49, 62]],
  WEST = [[42, 69.5], [32, 71.2], [18, 73.6], [6, 75.6], [0, 76.6]];
export const HALT = [56, -119.4]; // beside the lane, half way
const START = [3, 70.4]; // on the forecourt, clear of the motorbikes at the edge of the road
const turn = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * PI; return [-2.5 - 4 * sin(a), 74.3 + 3.9 * cos(a)]; }); // prettier-ignore
export const round = (P) =>
  carriages(P, {
    line: [START, [9, 70.7], ...beside(EAST, 1.6), ...beside(LANES, 1.75), ...beside(WALL, 1.7), ...beside(NARROW, 0.8), ...beside(WEST, 1.6), ...turn], // prettier-ignore
    halts: [START, [HALT[0], -123.8]],
    stops: [
      { th: 'วัด', en: 'the temple', door: 0, out: [2.4, -7.5, 68.7], yaw: 0 },
      { th: 'หมู่บ้าน', en: 'the village', door: 0, out: [HALT[0] + 0.6, -7.1, -121.4], yaw: 180 },
    ],
  });

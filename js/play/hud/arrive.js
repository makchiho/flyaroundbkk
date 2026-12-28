// Where one stands first when a province is chosen on the map, on foot: the middle of its main town is often a yard or a lawn. Its point on the
// map stays where it is. Each was chosen by its picture (docs/thailand/arrivals.md).
import { PROVINCES, FAMOUS } from './thailand.js';
import { geo } from '../../land/frame.js';
/** number of the province -> id of a famous place in it, or a point: metres east and north of the country and the bearing one looks along;
 *  without a bearing it is a street with shops (tools/dev/eyes/street.mjs), and js/play/spot.js finds the best few steps of it and the better way to look */
export const FIRST = {
  10: 'yaowarat',
  12: { E: -1903, N: 13531 },
  13: { E: -2042, N: 28696 },
  14: 'wat-mahathat',
  15: { E: -9323, N: 93712 },
  16: 'lopburi',
  17: { E: -14027, N: 127695 },
  19: { E: 39898, N: 87303 },
  20: { E: 50016, N: -44120 },
  21: { E: 82087, N: -117228 },
  22: 'chanthaboon',
  24: { E: 59415, N: -5569 },
  25: { E: 90259, N: 33160 },
  26: { E: 73188, N: 51513 },
  27: { E: 166271, N: 10514 },
  30: 'phimai',
  31: 'phanom-rung',
  32: { E: 317367, N: 130613 },
  33: { E: 406949, N: 157876 },
  34: { E: 465163, N: 172005 },
  35: { E: 386057, N: 232794 },
  36: { E: 159156, N: 230207 },
  37: { E: 437604, N: 241125 },
  38: { E: 326617, N: 517109 },
  40: { E: 243669, N: 301200 },
  41: 'red-lotus',
  42: 'dan-sai',
  43: { E: 232167, N: 461549 },
  44: { E: 293566, N: 274779 },
  45: { E: 331897, N: 261111 },
  46: { E: 316516, N: 303015 },
  47: { E: 380151, N: 384823 },
  48: { E: 450054, N: 412855 },
  49: { E: 444795, N: 317323 },
  50: 'tha-phae',
  51: { E: -164631, N: 533762 },
  53: { E: -49999, N: 430301 },
  55: 'wat-phumin',
  56: 'kwan-phayao',
  57: 'white-temple',
  58: { E: -273948, N: 614186, yaw: 268 },
  60: { E: -43765, N: 216272 },
  61: 'sakae-krang',
  62: 'kamphaeng',
  63: { E: -152250, N: 345734 },
  64: 'sukhothai',
  67: { E: 63732, N: 296692 },
  70: { E: -77214, N: -23234 },
  71: 'kwai',
  73: 'pathom-chedi',
  74: { E: -26633, N: -21527 },
  75: 'maeklong',
  76: { E: -62932, N: -71063 },
  77: { E: -79589, N: -214777 },
  80: 'wat-mahathat-nst',
  81: 'railay',
  82: 'samet-nangshe',
  83: 'phuket-town',
  84: { E: -129989, N: -509704 },
  85: { E: -207896, N: -419516 },
  86: { E: -145688, N: -359571 },
  90: 'samila',
  91: 'ko-lipe',
  94: { E: 83674, N: -760346 },
  95: { E: 87276, N: -797244 },
  96: { E: 146946, N: -808256 },
};
/** id of a famous place -> a point of its own, where the nearest street is the wrong one */
export const SPOTS = {
  yaowarat: { E: -2290, N: -447, yaw: 116 }, // between the tables on the pavement, the signs before one
  'kwan-phayao': { E: -71375, N: 599770, yaw: 250 }, // the shore road, the lake before one; the place itself is in deep water
  'ko-samet': { E: 100829, N: -131206, yaw: 50 }, // the bay of Wong Duean; the middle of the island is a road in a cutting
  'ko-chang': { E: 190933, N: -180140, yaw: 350 }, // White Sand Beach; the middle of the island is forest without a path
  'ko-kut': { E: 221137, N: -231504, yaw: 200 }, // the beach at Khlong Chao
  'ko-larn': { E: 27768, N: -90030, yaw: 240 }, // the road round the bay of Tawaen
  'cha-am': { E: -58490, N: -104930, yaw: 30 }, // on the sand, along the beach
  'phuket-town': { E: -232833, N: -648337, yaw: 183 }, // where the people are
};
const near = (p, E, N) => {
  const [e, n] = geo(p[3], p[4]);
  return Math.hypot(e - E, n - N) < 40;
};
/** The famous place that whoever chooses this province is taken to, or null */
export const firstOf = (number) => (typeof FIRST[number] === 'string' ? FAMOUS.find((f) => f[0] === FIRST[number]) : null);
/** From a point of the map to where one is put down: { E, N, yaw (radians) or undefined }; null when it is no such point */
export function arriveAt(E, N) {
  const p = PROVINCES.find((q) => near(q, E, N));
  let to = p && FIRST[p[0]],
    f = p ? firstOf(p[0]) : FAMOUS.find((q) => near(q, E, N));
  if (f) to = SPOTS[f[0]] ?? null;
  if (to) return { E: to.E, N: to.N, yaw: to.yaw === undefined ? undefined : (to.yaw * Math.PI) / 180 };
  if (!p || !f) return null;
  const [e, n] = geo(f[3], f[4]);
  return { E: e, N: n };
}

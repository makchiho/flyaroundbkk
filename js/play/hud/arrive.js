// Where one stands first when a province is chosen on the map, on foot: the middle of its main town is often a yard or a lawn. Its point on the
// map stays where it is. Each was chosen by its picture (docs/thailand/arrivals.md).
import { PROVINCES, FAMOUS } from './thailand.js';
import { geo } from '../../land/frame.js';
/** number of the province -> id of a famous place in it, or a point: metres east and north of the country, bearing one looks along */
export const FIRST = {
  10: 'yaowarat',
  14: 'wat-mahathat',
  16: 'lopburi',
  21: { E: 82290, N: -116998, yaw: 184 },
  22: 'chanthaboon',
  30: 'phimai',
  31: 'phanom-rung',
  33: { E: 407057, N: 158383, yaw: 78 },
  35: { E: 386202, N: 232746, yaw: 129 },
  38: 'hin-sam-wan',
  41: 'red-lotus',
  42: 'dan-sai',
  43: { E: 231330, N: 461384, yaw: 259 },
  48: { E: 450253, N: 413299, yaw: 150 },
  50: 'tha-phae',
  55: 'wat-phumin',
  56: 'kwan-phayao',
  57: 'white-temple',
  58: { E: -273948, N: 614186, yaw: 268 },
  61: 'sakae-krang',
  62: 'kamphaeng',
  64: 'sukhothai',
  71: 'kwai',
  72: { E: -45050, N: 80502, yaw: 27 },
  73: 'pathom-chedi',
  75: 'maeklong',
  80: 'wat-mahathat-nst',
  81: 'railay',
  82: 'samet-nangshe',
  83: 'phuket-town',
  90: 'samila',
  91: 'ko-lipe',
};
/** id of a famous place -> a point of its own, where the nearest street is the wrong one */
export const SPOTS = {
  yaowarat: { E: -2290, N: -447, yaw: 116 }, // between the tables on the pavement, the signs before one
  'kwan-phayao': { E: -71375, N: 599770, yaw: 250 }, // the shore road, the lake before one; the place itself is in deep water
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
  if (to) return { E: to.E, N: to.N, yaw: (to.yaw * Math.PI) / 180 };
  if (!p || !f) return null;
  const [e, n] = geo(f[3], f[4]);
  return { E: e, N: n };
}

// Where Bangkok ends and the country begins, in country metres. The numbers themselves stand in js/city.js: `grid`, the squares whose houses
// and streets are Bangkok's own files, and `ground`, the photographs under them. Page and workers ask here, so that they always agree.
import { CITY } from './city.js';
// STRIP: the country's map has its tiles for the column in the west, the row in the north and two squares in the south-east, where Bangkok's
// own files are thin or empty (data/t0_*, t*_11, t12_0, t13_0). They are then the country's. Until they are there Bangkok's are shown.
export const STRIP = false;
const { x, y, nx, ny } = CITY.grid,
  cut = STRIP && !!CITY.country,
  a0 = cut ? 1 : 0,
  b1 = cut ? 11 : ny,
  [W, Z, WIDE, DEEP] = CITY.ground?.[0] ?? [x, -y - ny * 5000, nx * 5000, ny * 5000];
/** the squares of Bangkok: flat, at height 0 */
export const GRID = { west: x + a0 * 5000, south: y, east: x + nx * 5000, north: y + b1 * 5000 };
/** the part of them that has Bangkok's own ground. Between the two lies the country's, as flat as the streets that cross it */
export const OLD = {
  west: Math.max(GRID.west, W),
  south: Math.max(y, -Z - DEEP),
  east: Math.min(GRID.east, W + WIDE),
  north: Math.min(GRID.north, -Z),
};
export const old = (E, N) => E > OLD.west && E < OLD.east && N > OLD.south && N < OLD.north;
/** the whole square with that south-west corner lies in Bangkok, where nothing of the country is drawn */
export const within = (E, N, side, edge = 0) =>
  E >= OLD.west + edge && E + side <= OLD.east - edge && N >= OLD.south + edge && N + side <= OLD.north - edge;
/** inside OLD, metres from its edge over which one ground gives way to the other: oldSide() in js/shade/common.js */
export const BLEND = 400;
/** 0 in Bangkok, 1 where the land has its own height: it rises from the flat over 700 m */
export const rise = (E, N) => {
  const a = Math.max(GRID.west - E, E - GRID.east, 0),
    b = Math.max(GRID.south - N, N - GRID.north, 0);
  if (!a && !b) return 0;
  const t = Math.hypot(a, b) / 700;
  return t < 1 ? t * t * (3 - 2 * t) : 1;
};
/** a square of 5 km whose houses and streets are Bangkok's own. The two in the south-east are not, though the ground there is */
export const own = (a, b) => a >= a0 && b >= 0 && a < nx && b < b1 && !(cut && b === 0 && a >= 12);
/** a square of 5 km on Bangkok's own ground */
export const flat = (a, b) => a >= a0 && b >= 0 && a < nx && b < b1;

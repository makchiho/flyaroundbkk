// Where Bangkok ends and the country begins, in country metres. The numbers themselves stand in js/city.js: `grid`, the squares whose houses
// and streets are Bangkok's own files, and `ground`, the photographs under them. Page and workers ask here, so that they always agree.
import { CITY } from './city.js';
const { x, y, nx, ny } = CITY.grid,
  [W, Z, WIDE, DEEP] = CITY.ground?.[0] ?? [x, -y - ny * 5000, nx * 5000, ny * 5000];
/** the squares of Bangkok: flat, at height 0 */
export const GRID = { west: x, south: y, east: x + nx * 5000, north: y + ny * 5000 };
/** the part of them that has Bangkok's own ground. Between the two lies the country's, as flat as the streets that cross it */
export const OLD = {
  west: Math.max(x, W),
  south: Math.max(y, -Z - DEEP),
  east: Math.min(GRID.east, W + WIDE),
  north: Math.min(GRID.north, -Z),
};
export const old = (E, N) => E > OLD.west && E < OLD.east && N > OLD.south && N < OLD.north;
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
/** a file of 5 km that belongs to Bangkok */
export const own = (a, b) => a >= 0 && b >= 0 && a < nx && b < ny;

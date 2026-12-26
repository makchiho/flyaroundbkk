// The country round Bangkok, as far as streaming goes: which squares of 5 km it has a map tile for, beyond Bangkok's own files.
// js/engine.js asks here every frame; the tiles themselves are unpacked by js/worker.js.
import { CITY } from './city.js';
import { EDGE } from './place.js';
import { list } from './horizon.js';
const { x: WEST, y: SOUTH, nx, ny } = CITY.grid, // country metres of the corner of square 0, 0, and how many squares are Bangkok's
  SIDE = 5000;
let map = null;
export const country = { on: false };
/** For tests: a map that answers has(a, b) */
export const pretend = (m) => ((map = m), (country.on = !!m));
/** Looks whether there is any. Without the files the city stands alone, as it always did */
export async function begin() {
  if (!CITY.country) return;
  try {
    const m = await import('./land/mapfiles.js');
    const index = await m.mapIndex(new URL(CITY.country + 'map/', document.baseURI).href);
    map = m;
    list(index.far || []);
    country.on = true;
    Object.assign(EDGE, { west: -380000, east: 580000, north: -780000, south: 930000 });
  } catch (e) {
    console.info('no country round the city:', e.message || e);
  }
}
// Which squares are held for an eye that sees R metres far; d: metres from it to the middle of a square, whose corners are 3.5 km further out.
// One is let go of a good way beyond where it was called for, so that turning round at the edge does not bring it twice
export const HALF = 3200;
export const wanted = (d, R) => d < R + HALF;
export const past = (d, R) => d - HALF > R * 1.12 + 1000;
/** a square of Bangkok's own, whose tiles are the files data/t*.png */
export const own = (a, b) => a >= 0 && b >= 0 && a < nx && b < ny;
export const has = (a, b) => !!map && !own(a, b) && map.has(a, b);
/** a place in country metres where the map has no tile at all, a lake or deep forest: nobody need wait for one there */
export const blank = (E, N) => {
  const a = Math.floor((E - WEST) / SIDE),
    b = Math.floor((N - SOUTH) / SIDE);
  return !!map && !own(a, b) && !map.has(a, b);
};
/** the squares of the country whose middle is within reach of a place in country metres: calls f(key, metres to the middle) */
export function around(E, N, reach, f) {
  if (!map) return;
  const x = (E - WEST) / SIDE - 0.5,
    y = (N - SOUTH) / SIDE - 0.5,
    r = reach / SIDE;
  for (let b = Math.ceil(y - r); b <= y + r; b++)
    for (let a = Math.ceil(x - r); a <= x + r; a++) {
      const d = Math.hypot(a - x, b - y) * SIDE;
      if (d <= reach && has(a, b)) f(a + '_' + b, d);
    }
}

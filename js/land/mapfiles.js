// Stand-in until the map tiles of the country exist (th/map/): serves Bangkok's own tiles under other numbers.
import { table } from '../data.js';
const mod = (v, n) => ((v % n) + n) % n;
let base = null;
export async function mapIndex(url) {
  base = new URL('../../data/t', url).href;
}
export const has = (a, b) => Math.abs(a) < 200 && Math.abs(b) < 200;
export async function mapTile(a, b) {
  if (!base) base = new URL('../../data/t', import.meta.url).href;
  const t = await table(base + mod(a, 14) + '_' + mod(b, 12) + '.png').catch(() => null);
  return t;
}

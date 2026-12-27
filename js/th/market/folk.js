// Who sells at a market. Only for the page.
//   seller(n)                         the clothes of seller n: apron or blue cotton, mostly a wide hat of palm leaf
//   sit(P, x, y, z, turn, n, who)     one of them for this picture on a bench at y, in metres of the place
import * as people from '../../mod/people.js';
import { dress } from '../../traffic/wardrobe.js';
import { number as N } from '../../traffic/figure.js';
import { dice } from '../kit/ruins.js';
const pack = (c) => ((c >> 16) & 255) + 256 * ((c >> 8) & 255) + 65536 * (c & 255);
const COTTON = [0x27406a, 0x2c4a78, 0x1f3354, 0x8a3a4a, 0x3a6a5a, 0xc88a3a, 0x6a4a80]; // indigo first, it is what most of them wear
const had = new Map();
export function seller(n, hat = true) {
  const key = n + (hat ? '' : 'x');
  if (had.has(key)) return had.get(key);
  const r = dice(n * 131 + 17), D = dress(r, 'cart'); // prettier-ignore
  if (hat && r() < 0.86) {
    let hair = Math.floor(D[0] / 16) % 16;
    if ([N.hair.bun, N.hair.tail, N.hair.perm].includes(hair)) hair = N.hair.low;
    D[0] = (D[0] % 16) + 16 * hair + (D[0] % 32768) - (D[0] % 256) + 32768 * N.hat.ngob;
    D[7] = pack([0xd2b478, 0xc8a868, 0xdcc490][Math.floor(r() * 3)]);
  }
  if (r() < 0.7) D[4] = pack(COTTON[Math.floor(r() * r() * COTTON.length)]);
  had.set(key, D);
  return D;
}
export const seedOf = (n) => ((n * 0.6180339) % 1) * 0.999 + 0.0005;
/** y: where the feet stand; whoever sits on a bench (pose 7) has the seat LAP higher */
export const LAP = 0.45;
export function sit(P, x, y, z, turn, n, who, pose = 7) {
  const [X, Z] = P.toScene(x, z), a = (turn * Math.PI) / 180 + P.site.turn; // prettier-ignore
  people.lead(X, y + P.y0, Z, Math.atan2(-Math.cos(a), Math.sin(a)), 0, 0, 0.4, 0, seedOf(n), who, pose);
}
export const guest = (n) => had.get('g' + n) || (had.set('g' + n, people.outfitOf(seedOf(n), 'bench')), had.get('g' + n));

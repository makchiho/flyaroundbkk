// Kata: the ordinary seaside between the sights, all of it from coast.js; the shore and the road are the map's.
export { place } from './place.js';
import { boat } from '../kit/town.js';
import { coast } from './coast.js';
import { school } from './school.js';
const { sin } = Math;
const SHORE = [[-420, -205, -138], [-380, -140, -69], [-340, -83, -11], [-300, -33, 28], [-260, 5, 67], [-220, 33, 101], [-180, 64, 136], [-140, 95, 160], [-100, 123, 175], [-60, 149, 204], [-20, 169, 224], [20, 189, 253], [60, 207, 263], [100, 220, 284], [140, 237, 298], [180, 249, 312], [220, 260, 322], [260, 273, 336], [300, 286, 346], [340, 295, 358], [380, 304, 368], [420, 310, 374]]; // prettier-ignore
const ROAD = [[-420, -113], [-397, -86], [-368, -53], [-345, -25], [-331, -10], [-279, 45], [-259, 65], [-232, 91], [-193, 126], [-135, 165], [-103, 186], [-90, 194], [-32, 232], [16, 260], [59, 278], [107, 297], [170, 319], [225, 336], [294, 357], [358, 376], [391, 384], [415, 389]]; // prettier-ignore
export function build(P) {
  coast(P, { shore: SHORE, road: ROAD, from: -395, to: 400, gaps: [[-300, -285], [-190, -172], [-77, -52], [60, 84], [205, 222], [318, 330]], boats: [[-388, 0x2a7ab0], [-380, 0xc8402c], [-372, 0x3a9a5a], [388, 0xe0a030], [396, 0x2a7ab0]], surf: true, seed: 2, bars: [[-104, ['ลมทะเล · SEA BREEZE']], [142, ['หาดทราย · DRIFTWOOD']]] }); // prettier-ignore
  school(P, 171, -67.3, -115);
  // three long-tails at anchor inside the bay
  [[60, -210, 0.5, 0xc8402c], [150, 30, 0.9, 0x2a7ab0], [205, 170, 0.2, 0xe0a030]].forEach(([x, z, k, colour], i) =>
    P.moves('at anchor ' + (i + 1), { at: [x - 60, 0.02, z], far: 500, cast: false }, (g) => boat(g, 10, { colour }), (o, t) => {
      o.position.y = 0.03 + 0.09 * sin(t * 0.8 + i * 2);
      o.rotation.set(0.025 * sin(t * 0.7 + i), k * 2 + 0.1 * sin(t * 0.09 + i), 0.04 * sin(t * 1.1 + i * 2));
    }),
  ); // prettier-ignore
}

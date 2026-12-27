// The second row of rocks in Phang Nga bay, only as one sees them from the hills and from the air: one coarse net each, walls instead of the smooth
// hills of the survey, no caves, no dripstone, no trees of their own (those of the land stand on them). Whoever wants to land on one of them has
// to give it a place of its own first.
import { karst, stone } from '../karst.js';
import { place } from './place.js';
import { ROCKS } from './survey.js';
export { place };
export function* build(P) {
  stone(P);
  if (P.flat) P.part('sea', { solid: false }, (g) => g.ink('water', 0x4f7f78).flat([[-9000, -9000], [9000, -9000], [9000, 9000], [-9000, 9000]], 0)); // prettier-ignore
  for (const [i, { name, cell, plan, relief, h }] of ROCKS.entries())
    yield* karst(P, name, {
      plan, relief, h, seed: 41 + i * 7, foot: -5, lean: 0.04, notch: 0, rough: 1.5, hollow: 1.4, ledges: 1.6, crags: h > 150 ? 1.5 : 0.8, drip: 0,
      near: 0, close: 0, tile: 4000, cells: [cell, cell, cell], trees: 0, hung: 0, green: 0.72,
    }); // prettier-ignore
}

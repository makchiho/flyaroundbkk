// Richelieu Rock: a horseshoe of limestone towers, open to the south, of which only one tip comes out of the water. The shape is what divers
// tell and draw, not measured; the single towers are placed by hand.
import { pinnacle } from '../animals/pinnacle.js';
export const TOWERS = [
  [0, -24, 15, 9, 0, -1.6],
  [2, -25, 4, 3, 30, 1.6],
  [-24, -15, 11, 9, 20, -3.5],
  [-37, 6, 8, 12, 0, -6],
  [-33, 27, 6, 7, 0, -11],
  [22, -17, 11, 8, -20, -3],
  [37, 2, 9, 12, 0, -5.5],
  [34, 25, 7, 8, 10, -9],
  [19, 40, 4.5, 4.5, 0, -16],
  [2, 7, 4.5, 4, 0, -14],
  [-52, -22, 5, 5, 0, -15],
];
export const { box, height, part, water, shoulder, sand, kind, tint } = pinnacle({
  box: [-230, -230, 230, 230],
  floor: -30,
  seed: 23,
  towers: TOWERS,
});

// Sail Rock from the sea floor up. Its height over the water and its size there are the known ones, the walls below follow what divers tell:
// steep, with a slot on the north-western side that leads up through the rock, the chimney.
import { pinnacle } from '../animals/pinnacle.js';
export const TOWERS = [
  [0, 0, 16, 9.5, 28, 9],
  [2, -1, 8, 4.5, 28, 15.5],
  [-27, 13, 7, 5.5, 0, -6.5],
  [21, 17, 6, 8, 20, -10],
  [-15, -21, 5, 5, 0, -13],
];
export const { box, height, part, water, shoulder, sand, kind, tint } = pinnacle({
  box: [-460, -460, 460, 460],
  floor: -30,
  seed: 71,
  towers: TOWERS,
  slots: [[-15.5, -13.5, -20, -20, 1.15, -18]],
});

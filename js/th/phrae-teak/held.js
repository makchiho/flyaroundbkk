// What the dyers hold: a stick to stir the vat with, and a length of cotton fresh from it. Both are drawn in the axes of a hand that works a
// shovel: DOWN is the way from the right hand through the left into the vat, DROP is straight down from the left hand.
import { Shape } from '../folk/shapes.js';
const WOOD = [150, 118, 78], WET = [64, 118, 44], DEEP = [24, 48, 96]; // prettier-ignore
const DOWN = [0.888, 0.347, -0.301], DROP = [0.804, -0.327, -0.497], WIDE = [0.527, 0.0, 0.85], AHEAD = [0.42, 0.9, 0.1]; // prettier-ignore
const on = (d, l, w = [0, 0, 0], x = 0, y = 0) => [d[0] * l + w[0] * x, d[1] * l + w[1] * x + y, d[2] * l + w[2] * x];
export const HELD = {
  'dye stick': () => new Shape().tube([on(DOWN, -0.16), on(DOWN, 0.74)], 0.016, 7, WOOD).tube([on(DOWN, 0.74), on(DOWN, 1.1)], 0.018, 7, DEEP), // prettier-ignore
  'wet cloth': () => {
    const s = new Shape();
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 0.026, y = 0.016 * Math.sin(i * 2.1), l = 0.46 + 0.05 * Math.sin(i * 1.7); // prettier-ignore
      // from the hand forward over the rim, and down into the dye
      const at = (go, down, wide, dy) => on(DROP, down, WIDE, x * wide, dy).map((v, k) => v + AHEAD[k] * go);
      s.tube([at(-0.03, -0.02, 0.4, y), at(0.1, 0.0, 0.8, y * 1.4), at(0.17, 0.12, 1.3, y * 2), at(0.19, l * 0.6, 1.4, y * 2), at(0.19, l, 1.3, y)], 0.022, 6, i % 4 === 3 ? DEEP : WET); // prettier-ignore
    }
    return s;
  },
};

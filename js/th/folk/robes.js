// Cuts that the player's wardrobe (js/play/hero/garments.js) does not have, for the same tailor: make(look, detail, CUTS) finds them by
// look.top.kind. The robe of a monk is one large cloth, wound round and over the left shoulder; outside the temple it covers both.
import { top } from '../../play/hero/garments.js';

const { abs, sin, max, min, hypot, atan2 } = Math,
  ss = (a, b, x) => ((x = min(1, max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x));

/** both: over both shoulders, as on the alms round; else the right shoulder and arm are bare */
function robe(F, at, { both = false, hem = 0.3 } = {}) {
  const wide = { ease: 0.026, hem, cuff: 0.105, wide: 1.2, cling: 0.02, flare: 0.05, neck: both ? 0.1 : 0.5 },
    left = top(F, at, { ...wide, sleeve: both ? 0.42 : 0.4 }),
    right = both ? left : top(F, at, { ...wide, sleeve: 0 }),
    // the cloth is drawn towards the left shoulder: its folds run out from there
    folds = (x, y) => {
      const u = x - 0.13,
        v = 1.45 - y,
        d = hypot(u, v);
      return ss(0.1, 0.45, d) * 0.0075 * (sin(atan2(u, v) * 23 + 3 * d) + 0.5 * sin(atan2(u, v) * 41 + 1));
    },
    // from the neck on the left down under the right arm
    edge = (x, y, z) => (x + 0.055) * 0.62 + (1.445 - y) * 0.78 - 0.018 * ss(0, 0.1, abs(z));
  const solid = (x, y, z) => (x > 0.02 ? left : right).solid(x, y, z) - 0.004 + folds(x, y),
    hems = [(x, y) => y - hem - 0.02 * sin(x * 9), left.hems[1], (x, y, z) => (x > 0 ? left.hems[2](x, y, z) : both ? left.hems[2](x, y, z) : 1)]; // prettier-ignore
  if (!both) hems.push(edge);
  return { ...left, solid, hems, slips: undefined, thick: 0.0035, pinned: (x, y) => max(ss(1.4, 1.46, y) * 0.8, 0.03) };
}
export const CUTS = { robe };

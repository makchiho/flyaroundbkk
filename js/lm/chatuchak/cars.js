// The car park beside the depot, filled row by row as in the photograph.
import { hooks } from '../../hooks.js';
import { Q } from '../../engine.js';
import { D, ROWS } from './depot.js';
import { dice } from './sheds.js';
export function cars() {
  if (!hooks.park) return;
  const r = dice(2024),
    COAT = [[0.74, 0.74, 0.73], [0.74, 0.74, 0.73], [0.72, 0.72, 0.7], [0.42, 0.43, 0.44], [0.4, 0.41, 0.42], [0.03, 0.03, 0.035], [0.03, 0.03, 0.035], [0.12, 0.12, 0.13], [0.33, 0.012, 0.015], [0.02, 0.05, 0.17], [0.3, 0.27, 0.2]], // prettier-ignore
    full = Q.near < 2000 ? 0.4 : 0.84;
  for (const v of ROWS)
    for (let u = 9; u < 470; u += 2.75) {
      // the car park narrows where the tracks leave the deck
      if ((u > 330 && v < 6 + (u - 330) * 0.34) || v > 62 + Math.max(0, u - 330) * 0.02 || Math.abs((u % 84) - 42) < 2.8)
        continue;
      if (r() < full) hooks.park(...D(u + r() * 0.2, v), 0.06, D.a + (r() < 0.5 ? 1 : -1) * (Math.PI / 2) + (r() - 0.5) * 0.04, COAT[Math.floor(r() * COAT.length)]); // prettier-ignore
    }
}

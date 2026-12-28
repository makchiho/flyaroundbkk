// Moving stairs take along whoever stands on them.
import { len } from '../../play/len.js';
import { RUN, FLIGHTS, LOW, PLAT, O as TERMINAL, world } from '../../lm/aphiwat/plan.js';
import { layout } from './halls.js';
import { at } from './passengers.js';
import { PACE } from './steps.js';
/** those of the elevated stations and of the great terminal within 400 m of E, N, as carrier() wants them */
export function strips(E, N, halls) {
  const out = [];
  if (len(E - TERMINAL[0], N - TERMINAL[1]) < 400)
    for (const [p, q] of FLIGHTS) {
      const m = (p + q) / 2;
      out.push([...world(RUN.foot, m), 0, ...world(RUN.top, m), LOW + PLAT, (q - p) / 2, 1]);
    }
  for (const o of halls ?? []) {
    if (len(o.E - E, o.N - N) > 400) continue;
    const { P, C, ways } = layout(o);
    for (const { k, a, b, lo, hi } of ways)
      out.push([...at({ o }, lo, (a + b) / 2), C, ...at({ o }, hi, (a + b) / 2), P, (b - a) / 2, k]);
  }
  return out;
}
/** list(): those near by, [[E, N of the foot's middle, height, E, N of the head's middle, height, half the width of the pair,
 *  1 where the left one goes up as one looks up them, else -1], ...]. Called every
 *  frame before the picture: moves the body of whoever stands on one */
export function carrier({ play, walk, O, list }) {
  return (dt) => {
    const b = walk.body;
    if (play.mode !== 'foot' || b.mode !== 'foot' || !(dt > 0)) return;
    const E = b.x + O.x,
      N = -b.z - O.z;
    for (const [e0, n0, h0, e1, n1, h1, wide, hand] of list()) {
      const x = e1 - e0,
        y = n1 - n0,
        l = len(x, y),
        s = ((E - e0) * x + (N - n0) * y) / l,
        right = ((E - e0) * y - (N - n0) * x) / l;
      if (s < 0 || s > l || Math.abs(right) > wide || Math.abs(b.y - h0 - ((h1 - h0) * s) / l) > 0.45) continue;
      const go = ((right < 0 ? hand : -hand) * PACE * Math.min(dt, 0.1)) / len(l, h1 - h0);
      b.x += x * go;
      b.z -= y * go;
      return;
    }
  };
}

// The row of bicycles at the gate of a park, as things that stand there and as something to hire. The hiring itself (saddle.js) comes only once somebody is near.
import { bicycle } from './forms.js';
/** rows as for P.copies: [x, y, z, turn, size, colour] */
export function bikes(P, rows, colour = 0xff00ff) {
  const set = P.copies('bicycle', { near: 24, far: 90 }, (g) => bicycle(g, colour), rows),
    n = rows.length,
    x = rows.reduce((s, r) => s + r[0] / n, 0),
    z = rows.reduce((s, r) => s + r[2] / n, 0);
  let asked = false;
  P.tick((dt, eye) => {
    if (asked || Math.hypot(eye.x - x, eye.z - z) > 60) return;
    asked = true;
    import('./saddle.js').then((m) => m.hire(P, set, [...rows]), (e) => console.warn('bicycles', e)); // prettier-ignore
  });
}

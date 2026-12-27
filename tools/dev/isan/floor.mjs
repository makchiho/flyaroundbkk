// What the feet find in the game: heights over the zero of a place on a grid, asked from above.
//   play.js … "js=return (await import('/NAME/tools/dev/isan/floor.mjs')).grid('phu-kradueng', x0, z0, x1, z1, step, from)"
import { standing } from '../../../js/th/index.js';
import * as solid from '../../../js/play/solid.js';
export function grid(id, x0, z0, x1, z1, step = 1, from = 9) {
  const P = standing.get(id),
    rows = [];
  for (let z = z0; z <= z1; z += step) {
    const row = [];
    for (let x = x0; x <= x1; x += step) {
      const [X, Z] = P.toScene(x, z);
      row.push((solid.ground(X, Z, P.y0 + from).y - P.y0).toFixed(1).padStart(6));
    }
    rows.push(String(z).padStart(5) + row.join(''));
  }
  return '\n' + rows.join('\n');
}
/** where the player is, what is under them, and what is under them when asked from high above */
export function now(id) {
  const P = standing.get(id),
    m = window.T.state(),
    [x, y, z] = m.at,
    r = (v) => Math.round(v * 100) / 100;
  return [m.t, m.mode, r(y - P.y0), 'below', r(solid.ground(x, z, y).y - P.y0), 'from above', r(solid.ground(x, z, P.y0 + 9).y - P.y0), P.parts.filter((p) => /slab|rim [789]$/.test(p.name)).map((p) => p.name + p.state.join('')).join()].join(' '); // prettier-ignore
}

// In the page, from tools/play.js, in metres of the country: heights of the ground round a point as a table, and the player set down there.
//   js=return (await import('/NAME/tools/dev/ayutthaya/spot.mjs')).grid(E, N, 16, 1)   north at the top; a letter: c concrete, w water, m metal, g grass, e earth ...
import * as solid from '../../../js/play/solid.js';
import { play } from '../../../js/play/index.js';
import { toScene } from '../../../js/land/frame.js';
export function grid(E, N, r = 12, step = 1, top = 30) {
  const rows = [];
  for (let n = r; n >= -r; n -= step) {
    let l = '';
    for (let e = -r; e <= r; e += step) { const g = solid.ground(...toScene(E + e, N + n), top); l += `${g.y.toFixed(1).padStart(5)}${(g.kind ?? '?')[0]}`; } // prettier-ignore
    rows.push(l);
  }
  return rows.join('\n');
}
export function at(E, N, yaw, y = 30) {
  const [x, z] = toScene(E, N);
  play.enter('foot', { x, z, y: solid.ground(x, z, y).y + 0.05, yaw: (yaw * Math.PI) / 180 });
  return JSON.stringify(solid.ground(x, z, y));
}
/** the same in metres of a place: from x0 to x1 and z0 to z1; what stands over it, seen from `top` metres over its zero */
export async function plan(id, x0, x1, z0, z1, step = 0.5, top = 30) {
  const { place } = await import(`../../../js/th/${id}/place.js`), { site } = await import('../../../js/th/site.js'), S = site(place), rows = []; // prettier-ignore
  for (let z = z0; z <= z1; z += step) {
    let l = z.toFixed(1).padStart(6);
    for (let x = x0; x <= x1; x += step) { const g = solid.ground(...toScene(...S.toCountry(x, z)), place.level + top); l += (g.y - place.level).toFixed(1).padStart(5); } // prettier-ignore
    rows.push(l);
  }
  return rows.join('\n');
}

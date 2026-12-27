// In the page, from tools/play.js: puts the player at a spot of a place, in its metres, looking at another.
//   const S = await import('/ayutthaya/tools/dev/ayutthaya/stand.mjs');  S.at('ratchaburana', x, z, tx, tz, y = 0)
import { site } from '../../../js/th/site.js';
import { toScene } from '../../../js/land/frame.js';
import * as solid from '../../../js/play/solid.js';
import { play } from '../../../js/play/index.js';
export async function at(id, x, z, tx, tz, y = 2) {
  const { place } = await import(`../../../js/th/${id}/place.js`), S = site(place), a = S.toCountry(x, z), b = S.toCountry(tx, tz), [X, Z] = toScene(...a), level = place.level ?? solid.ground(X, Z, 1e3).y; // prettier-ignore
  const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
  play.enter('foot', { x: X, z: Z, y: level + y, yaw });
  return JSON.stringify({ yaw: Math.round((yaw * 180) / Math.PI), ground: +solid.ground(X, Z, level + y).y.toFixed(2), kind: solid.ground(X, Z, level + y).kind });
}
/** heights of the ground along a line of the place */
export async function line(id, x0, z0, x1, z1, n = 20) {
  const { place } = await import(`../../../js/th/${id}/place.js`), S = site(place); // prettier-ignore
  return JSON.stringify(Array.from({ length: n + 1 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n, g = solid.ground(...toScene(...S.toCountry(x, z)), 40); return [Math.round(x), Math.round(z), +g.y.toFixed(2), g.kind]; })); // prettier-ignore
}

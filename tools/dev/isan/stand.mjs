// The player to a spot of any place, for pictures in play.js: js=return (await import('/NAME/tools/dev/isan/stand.mjs')).stand('pha-taem', x, z, tx, tz, y)
// metres of the place; y over its zero (left out: the ground); looks towards tx, tz
import { standing } from '../../../js/th/index.js';
import { body } from '../../../js/play/walk.js';
export function stand(id, x, z, tx, tz, y) {
  const P = standing.get(id), [a, b] = P.toScene(x, z), [u, v] = P.toScene(tx, tz); // prettier-ignore
  Object.assign(body, { x: a, z: b, yaw: Math.atan2(u - a, -(v - b)) });
  body.y = P.y0 + (y ?? P.ground(x, z)) + 0.1;
  return [P.state, body.y - P.y0];
}

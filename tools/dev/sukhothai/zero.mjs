// How high the ground stands in the game at points [x, z] of a place, less the `y` their pad gives them: the zero of a place without a `level`, and so
// what to state as its level if nothing is to move. For play.js, standing near the place:
//   js=return (await import('/NAME/tools/dev/sukhothai/zero.mjs')).ground('ID', [[0, 0]])
import { site } from '../../../js/th/site.js';
import { toScene } from '../../../js/land/frame.js';
export async function ground(id, points = [[0, 0]]) {
  const { place } = await import(`../../../js/th/${id}/place.js`),
    s = site(place);
  return points.map((p) => +window.solid.bare(...toScene(...s.toCountry(...p))).toFixed(3));
}

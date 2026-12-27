// The zero the land gives a place without a `level`, the height of the river before it, and the bank between: for play.js, standing near the place.
//   js=return (await import('/NAME/tools/dev/ayutthaya/heights.mjs')).of('ID', [[x, z], ...])
import { site } from '../../../js/th/site.js';
import { level } from '../../../js/th/transit/afloat.js';
import { toScene } from '../../../js/land/frame.js';
export async function of(id, points) {
  const { place } = await import(`../../../js/th/${id}/place.js`), s = site(place); // prettier-ignore
  const f = (p) => { const c = s.toCountry(...p); return [...p, +window.solid.bare(...toScene(...c)).toFixed(2), +level(...c).toFixed(2)]; }; // prettier-ignore
  return JSON.stringify(points.map(f));
}

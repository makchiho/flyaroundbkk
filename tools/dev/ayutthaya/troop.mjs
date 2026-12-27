// In the page, from tools/play.js: the macaques of a place.   js=return (await import('/ayutthaya/tools/dev/ayutthaya/troop.mjs')).count('sam-yot', -15.4, 18.8)
import { standing } from '../../../js/th/index.js';
import { near } from '../../../js/th/animals/index.js';
import { toScene } from '../../../js/land/frame.js';
import { site } from '../../../js/th/site.js';
/** places and nests the place offers now, and how many animals are within 5, 10, 25 and 60 m of x, z */
export function count(id, x, z) {
  const p = standing.get(id), L = p.rows.points.filter((q) => q.kind === 'perch'), [X, Z] = toScene(...site(p.spec).toCountry(x, z)); // prettier-ignore
  return JSON.stringify({ places: L.length, nests: new Set(L.map((q) => q.nest)).size, near: [5, 10, 25, 60].map((r) => near(X, Z, r).length) });
}
/** each of them, in metres of the place: [x, height, z, what it does]; a phone (and play.js without --full) shows six in ten of a troop */
export function each(id, x, z, r = 60) {
  const p = standing.get(id), S = site(p.spec), [X, Z] = toScene(...S.toCountry(x, z)); // prettier-ignore
  return JSON.stringify(near(X, Z, r).map((b) => { const [a, c] = p.toLocal(b.x, b.z); return [+a.toFixed(1), +(b.y - p.y0).toFixed(2), +c.toFixed(1), b.doing]; })); // prettier-ignore
}

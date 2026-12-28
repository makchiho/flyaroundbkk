// The page's side of the worker that looks things up (desk-worker.js, in the helper). Every question is a promise.
import { lines } from '../../traffic/closed.js';
import { ask as put } from './helper.js';
const ask = (what, q) => new Promise((ok, no) => put({ ...q, what }, (d) => (d.err ? no(new Error(d.err)) : ok(d.a))));
export const desk = {
  /** from, to: [E, N]; how = { by, heading } -> a route as in js/play/route.js, or null */
  route: (from, to, how) => ask('route', { from, to, shut: lines(), ...how }),
  /** The nearest point of a road one can drive on: { E, N, dir, d, c } or null */
  snap: (E, N, by) => ask('snap', { E, N, by }),
  /** { road, district, province } as [English, Thai] or null each */
  where: (E, N) => ask('where', { E, N }),
  /** Places by name, best first: [{ name, th, E, N, kind, size, under }] */
  find: (q, E, N, n = 8) => ask('find', { q, E, N, n }),
  /** What is worth a name between two corners at k metres to a pixel */
  inside: (E0, N0, E1, N1, k, n = 80) => ask('inside', { E0, N0, E1, N1, k, n }),
  /** { provinces: [{ id, en, th, box, rings: [Float32Array of E, N, ...] }], districts: [...] } or null */
  areas: () => ask('areas', {}),
  /** The nearest of some kinds of places, see Finder.sort */
  sort: (E, N, what, n = 8) => ask('sort', { E, N, like: what, n }),
  near: (E, N, r, n = 12) => ask('near', { E, N, r, n }),
};

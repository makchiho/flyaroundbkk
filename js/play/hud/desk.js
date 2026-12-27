// The page's side of the worker that looks things up (desk-worker.js). Every question is a promise; it starts with the first one.
import { lines } from '../../traffic/closed.js';
let worker = null,
  id = 0;
const waiting = new Map();
const ask = (what, q) =>
  new Promise((ok, no) => {
    if (!worker) {
      worker = new Worker(new URL('js/play/hud/desk-worker.js', document.baseURI), { type: 'module', name: 'desk' });
      worker.onerror = (e) => console.error('desk', e.message);
      worker.onmessage = ({ data }) => {
        const w = waiting.get(data.id);
        waiting.delete(data.id);
        data.err ? w[1](new Error(data.err)) : w[0](data.a);
      };
    }
    waiting.set(++id, [ok, no]);
    worker.postMessage({ id, what, ...q });
  });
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
  near: (E, N, r, n = 12) => ask('near', { E, N, r, n }),
};

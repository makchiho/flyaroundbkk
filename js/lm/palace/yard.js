// The shapes of the palace and the pictures of its courts. Runs in a worker (../yard-worker.js): no page, no three.js.
import { Make } from './make.js';
import { ready } from '../ready.js';
import * as T from './temple.js';
import * as H from './halls.js';
import * as O from './outer.js';
import * as G from './ground.js';
import { PARTS } from './parts-list.js';
const make = (n) => (n.startsWith('giant') ? T.giants[+n.slice(5)] : (T[n] ?? H[n] ?? O[n] ?? G[n]));
// starts: first corner of each part and its number, which every corner carries
function pack(m, starts) {
  const n = m.nv,
    N = m.n.slice(0, n * 4);
  for (let i = 0; i < n; i++) {
    let p = starts.length - 1;
    while (starts[p][0] > i) p--;
    N[i * 4 + 3] = starts[p][1];
  }
  return ready({
    p: m.p.slice(0, n * 3),
    n: N,
    c: m.col.slice(0, n * 4),
    u: m.u.slice(0, n * 4),
    e: m.e.slice(0, n * 4),
    i: m.ix.slice(0, m.ni),
  });
}
/** everything in its light version, and the ground's two maps; the larger one is so many dots wide */
export function far(size) {
  const m = new Make(false),
    starts = [],
    map = G.paint(size);
  PARTS.forEach(([f], i) => {
    starts.push([m.nv, i, m.ni]);
    make(f)(m);
  });
  const named = (f) => PARTS.findIndex((p) => p[0] === f);
  const near = G.spread(m, starts, ['slab', 'gardenW', 'gardenE'].map(named), PARTS.map((p) => p[5] ?? 1)); // prettier-ignore
  return { map, near, shape: pack(m, starts), tris: m.tris };
}
/** part number i in full */
export function near(i) {
  const m = new Make(true);
  make(PARTS[i][0])(m);
  return { shape: pack(m, [[0, i]]), tris: m.tris };
}

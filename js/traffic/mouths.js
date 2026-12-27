// The barriers at the mouths of a street that is closed to traffic (closed.js): concrete ones painted black and white, as the city puts them
// out for its walking streets, with room at either side for people. They stand where the graph of the traffic says that a way leads in.
import { edges, at } from './net.js';
import { O } from '../land/frame.js';
import { land } from '../land/index.js';
import * as solid from '../play/solid.js';
const KEY = '@shut',
  LONG = 3, // of one barrier
  IN = 3.5; // so far from the junction
let pile = null,
  stands = false;
/** Puts them where they belong now. The streets about have changed, or some have been closed or opened */
export function place() {
  const spots = [];
  const mouth = (e, n) => {
    const w = e.ways[0],
      p = Math.min(e.len / 2, IN + 2),
      q = at(w, (n === e.a) === w.dir > 0 ? p : e.len - p, 0, [0, 0, 0, 0]),
      many = Math.max(1, Math.round((e.w - 1.6) / LONG)),
      size = (e.w - 1.6) / (many * LONG);
    for (let k = 0; k < many; k++) {
      const o = (k - (many - 1) / 2) * LONG * size,
        x = q[0] - Math.sin(q[3]) * o,
        z = -(q[1] + Math.cos(q[3]) * o);
      spots.push([x, Math.max(q[2], land.at(x, z)), z, q[3] + Math.PI / 2, size]);
    }
  };
  for (const l of edges.values())
    for (const e of l) {
      if (!e.shut) continue;
      for (const n of [e.a, e.b]) {
        const all = new Set([...n.out, ...n.in].map((w) => w.e)),
          own = [...all].filter((f) => f.shut);
        // at the end of the closed street across it, half-way along it across whatever comes in from the side
        if (own.length === 1) all.size > 1 && mouth(e, n);
        else if (own[0] === e) for (const f of all) if (!f.shut && f.len > 6) mouth(f, n);
      }
    }
  if (!spots.length && !stands) return;
  stands = spots.length > 0;
  solid.remove(KEY);
  pile?.drop(KEY);
  if (!stands) return;
  solid.add(KEY, { boxes: spots.flatMap(([x, y, z, a, k]) => [x, z, a, (LONG / 2) * k, 0.3, y - 0.3, y + 0.82]) });
  for (const s of spots) ((s[0] += O.x), (s[2] += O.z)); // the frame may shift before the models are there
  import('../th/roadside/pile.js').then((m) => {
    pile = m;
    pile.drop(KEY);
    if (!stands) return;
    const rows = new Float32Array(spots.length * m.ROW);
    spots.forEach(([x, y, z, a, k], i) => rows.set([x - O.x, y, z - O.z, a, k, 1, 1, 0, 1, 1, 1, 0.5, 0, 0, 0, 0], i * m.ROW));
    pile.set(KEY, { kinds: new Uint16Array(spots.length).fill(m.kind('jersey')), rows });
  });
}

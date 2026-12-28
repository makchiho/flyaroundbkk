import { len } from './len.js';
// Whoever falls off a cliff stands at the top again, after a blink of dark: nobody has to climb back out of a forest a hundred metres down.
// A place says so in its place.js, in its own metres (x to its right, z towards you, heights over its zero), for as many edges as it has:
//   back: [{ poly: [[x, z], ...], below: -12, to: [x, z, bearing] }]
//   poly     where the edge and the foot of the cliff are, seen from above
//   below    who lies lower than this after a fall is taken back; who walks there, or has come up through the forest, is left alone
//   to       where they stand then, and which way they look: degrees clockwise from the place's -z, as with its yaw
// It is for a fall on foot that began above `below` inside the same poly, of FAR metres and more, down to the ground: the fall itself is seen
// and felt. In stages it counts as well, from ledge to ledge.
//   step(dt, body) -> null, or once { x, z, y, yaw }, when it is dark and the ground up there is ready
import * as solid from './solid.js';
import { toCountry, toScene } from '../land/frame.js';
import { list } from '../th/list.js';
import { site } from '../th/site.js';
const FAR = 4,
  LIE = 1.3, // seconds on the ground before it gets dark
  SHUT = 0.35, // and until it is
  RAD = Math.PI / 180;
const within = (L, x, z) => {
  let c = false;
  for (let i = 0, j = L.length - 1; i < L.length; j = i++)
    if (L[i][1] > z !== L[j][1] > z && x < ((L[j][0] - L[i][0]) * (z - L[i][1])) / (L[j][1] - L[i][1]) + L[i][0]) c = !c;
  return c;
};
export const edges = [];
/** the edges of one more place (the ones of js/th/list.js are there already) */
export function add(place) {
  for (const b of place.back || []) {
    const at = site(place),
      R = Math.max(...b.poly.map((p) => Math.hypot(...p)));
    edges.push({ ...b, at, R, zero: place.level ?? null, turn: place.yaw || 0 });
  }
}
list.forEach(add);
let edge = null, // the one the present fall began at
  top = 0, // how high
  t = -1; // seconds since they lie at its foot
const zero = (e) => (e.zero ??= solid.bare(...toScene(e.at.E, e.at.N)));
function find(b) {
  const [E, N] = toCountry(b.x, b.z);
  for (const e of edges) if (len(E - e.at.E, N - e.at.N) < e.R && within(e.poly, ...e.at.toPlace(E, N))) return e;
  return null;
}
export const dark = () => t > LIE;
export const forget = () => void ((edge = null), (t = -1));
export function step(dt, b) {
  if (t < 0) {
    const falls = b.mode === 'air';
    if (falls && !edge) {
      const e = edges.length ? find(b) : null;
      if (e && b.y > zero(e) + e.below) ((edge = e), (top = b.y));
    } else if (falls && edge) top = Math.max(top, b.y);
    else if (edge) {
      if (b.y < zero(edge) + edge.below && top - b.y > FAR && find(b) === edge) t = 0;
      else edge = null;
    }
    return null;
  }
  t += dt;
  if (t < LIE + SHUT) return null;
  const e = edge,
    [x, z] = toScene(...e.at.toCountry(e.to[0], e.to[1]));
  solid.hurry(x, z, 16, 12);
  if (!solid.ready(x, z, 12) && t < LIE + SHUT + 6) return null;
  forget();
  return { x, z, y: solid.ground(x, z, zero(e) + 2.5).y, yaw: (e.turn + (e.to[2] || 0)) * RAD };
}

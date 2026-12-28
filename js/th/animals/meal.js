// Macaques at food that a place built by hand has laid out for them: whoever sits within reach takes a piece, eats it held in both hands, rests,
// and takes the next; now and then one runs off with its piece. A place says where: P.point({ kind: 'feast', id, name: '', local: '', x, y, z, r }),
// r: how far round the point pieces lie; from, to: the hours it is there (all day without them). By the common clock, so that everybody sees the
// same one reach. No three.js.
import { hypot } from './sum.js';
import { dice } from '../../play/online/clock.js';
const { min, max, abs, floor, atan2 } = Math;
export const ARM = 0.6, // so far from where it sits it reaches
  GRAB = 1.9, // seconds until it has a piece
  FAR = 8; // metres it runs with one
const TURN = 36, // seconds from one piece to the next
  SLOTS = 17, // one after the other: a reach fits into a slot, so that arms do not cross over the same tray
  LAST = 21; // so long it eats at one
// mango, papaya, watermelon, dragon fruit, guava, banana: what is left of them in a hand. Linear light
const FRUIT = [[0.78, 0.4, 0.03], [0.8, 0.22, 0.04], [0.68, 0.06, 0.05], [0.62, 0.05, 0.2], [0.42, 0.56, 0.13], [0.8, 0.6, 0.14]]; // prettier-ignore
export const fruit = (s, n) => FRUIT[floor(dice(s, 98, n) * FRUIT.length)];
/** the food a place at x, z, y has within reach: [x, y, z] of the piece, or null. L: the food of the site, scene(E, N): to the scene */
export function dish(L, x, y, z, hour, scene, s = 0) {
  let best = null,
    near = 1e9;
  for (const o of L) {
    if (hour < (o.from ?? 0) || hour > (o.to ?? 24)) continue;
    const [u, v] = scene(o.E, o.N),
      d = hypot(u - x, v - z),
      r = o.r ?? 0.15,
      far = max(d - r, 0);
    if (far > ARM || far > near || abs(o.top - y) > ARM) continue;
    near = far;
    // of what lies there a piece near to hand, not the one under its own feet
    const go = min(d + r, max(0.3, far + 0.08)),
      a = d > 0.05 ? atan2(v - z, u - x) : s;
    best = [x + Math.cos(a) * go, o.top, z + Math.sin(a) * go];
  }
  return best;
}
/** what member m with the seed s does now: n which piece, grab: 0..1 while it reaches, left: seconds it still has something to eat (0: nothing), runs: whether it goes off with it */
export function course(s, m, T, out = {}) {
  const t = T / TURN + (s % 29) + (m % SLOTS) / SLOTS,
    n = floor(t),
    f = (t - n) * TURN,
    last = LAST * (0.75 + 0.45 * dice(s, 96, n));
  out.n = n;
  out.grab = f < GRAB ? f / GRAB : 0;
  out.left = f < GRAB ? 0 : max(0, GRAB + last - f);
  out.runs = dice(s, 97, n) < 0.14;
  return out;
}

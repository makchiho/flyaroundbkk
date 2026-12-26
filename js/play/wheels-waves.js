// The waves that lift a boat: metres above the still water at a place, the same for all players at the same moment (js/play/online/clock.js).
// Low on rivers and canals, higher where the water is wide on all sides, higher still in a storm. No three.js.
import * as solid from './solid.js';
import { O } from '../land/frame.js';
import { clock } from './online/clock.js';
// [metres from crest to crest, direction it runs in, share of the height]: each goes at the speed its length gives it
const SET = [
    [31, 0.6, 0.42],
    [19, 0.25, 0.3],
    [11.5, 1.05, 0.17],
    [6.4, -0.3, 0.08],
    [4.1, 1.5, 0.05],
  ].map(([l, a, h]) => {
    const k = (2 * Math.PI) / l;
    return { x: Math.cos(a) * k, z: -Math.sin(a) * k, w: Math.sqrt(9.81 * k), h, l };
  }),
  SIDE = 120, // the openness of the water is known on a grid
  known = new Map();
export const sky = { wind: 0 }; // 0 calm .. 1 storm, told by js/play/vehicles.js
function open(i, j) {
  const key = i * 65536 + j;
  let v = known.get(key);
  if (v === undefined) {
    const x = i * SIDE - O.x,
      z = j * SIDE - O.z;
    if (!solid.ready(x, z)) return 0;
    v = 0;
    for (let a = 0; a < 8; a++) if (solid.wet(x + Math.cos(a * 0.785) * 150, z + Math.sin(a * 0.785) * 150) !== null) v += 0.125;
    v = Math.max(0, v - 0.5) * 2; // a river is wet on two sides only
    if (known.size > 4000) known.clear();
    known.set(key, v);
  }
  return v;
}
let t = 0,
  read = -1;
/** To be called once a frame */
export const tick = () => ((t = clock.time() % 86400), (read = 0));
export function height(x, z) {
  const X = (x + O.x) / SIDE,
    Z = (z + O.z) / SIDE,
    i = Math.floor(X),
    j = Math.floor(Z),
    u = X - i,
    v = Z - j,
    wide = (open(i, j) * (1 - u) + open(i + 1, j) * u) * (1 - v) + (open(i, j + 1) * (1 - u) + open(i + 1, j + 1) * u) * v;
  return (0.05 + 0.3 * wide) * (1 + 1.6 * sky.wind);
}
export function swell(x, z, high = height(x, z)) {
  if (read < 0) tick();
  const X = x + O.x,
    Z = z + O.z;
  let y = 0;
  // rivers have only the short ones
  for (const s of SET) y += Math.sin(X * s.x + Z * s.z - s.w * t) * s.h * (s.l > 12 && high < 0.12 ? 0.3 : 1);
  return y * high;
}

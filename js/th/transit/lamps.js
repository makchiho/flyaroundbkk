// Which lamps of stations and piers light their surroundings just now: the nearest dozen, handed to skin.js. The models say where they hang
// (shine() of shape.js).
import { len3 } from '../../play/len.js';
import { G } from '../../engine.js';
import { O } from '../../land/frame.js';
import { shared } from './skin.js';
const MOST = 12,
  FAR = 80, // metres; they fade in from there
  FULL = 55,
  STRENGTH = [15, 11],
  places = new Map(); // key -> [E, N, h, kind, ...]
let list = [],
  due = 0;
/** lamps: x, y, z, kind of each, already turned, in a place at E, N, h */
export function add(key, lamps, E, N, h) {
  const L = [];
  for (let i = 0; i < lamps.length; i += 4) L.push(E + lamps[i], N - lamps[i + 2], h + lamps[i + 1], lamps[i + 3]);
  places.set(key, L);
  due = 0;
}
export const remove = (key) => places.delete(key) && (due = 0);
export function update(eye) {
  const night = G.uNight.value,
    U = shared.uLamp.value;
  if (night < 0.03 || !places.size) return void (shared.uLamps.value = 0);
  if (due-- <= 0) {
    due = 12;
    const E0 = eye.x + O.x,
      N0 = -(eye.z + O.z);
    list = [];
    for (const L of places.values())
      for (let i = 0; i < L.length; i += 4) {
        const d = len3(L[i] - E0, L[i + 1] - N0, L[i + 2] - eye.y);
        if (d < FAR) list.push([d, L, i]);
      }
    list.sort((a, b) => a[0] - b[0]);
    // the last of them is always dark: none goes on or off with a jump
    list.edge = Math.min(FAR, list[MOST]?.[0] ?? FAR);
    list.length = Math.min(list.length, MOST);
  }
  const from = Math.min(FULL, list.edge * 0.75);
  list.forEach(([, L, i], k) => {
    const x = L[i] - O.x,
      z = -L[i + 1] - O.z,
      d = len3(x - eye.x, z - eye.z, L[i + 2] - eye.y),
      f = Math.max(0, Math.min(1, (list.edge - d) / (list.edge - from)));
    U[k].set(x, L[i + 2], z, STRENGTH[L[i + 3]] * night * f * (L[i + 3] ? -1 : 1));
  });
  shared.uLamps.value = list.length;
}

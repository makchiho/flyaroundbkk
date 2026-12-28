// The country beyond the streamed tiles: main roads and large buildings, one file for every frame of 80 km (th/map/far, js/distance.js).
// They come and go with the eye. Bangkok's own (data/sky.png and data/major.png, js/static.js) is always there, but on phones: farOwn() in js/engine.js
import { SIDE, toCountry } from './land/frame.js';
import { country } from './country.js';
const SEE = 42000; // metres: from here on nothing of it stands out of the haze
export const KEEP = 1.3; // and it is let go of when it is so much further away
const held = new Map(); // 'X_Z' -> { free() } once it is there, before that { asked }
let files = null;
export const list = (far) => (files = new Set(far)); // js/country.js knows them from the index of the map
export const stat = { held: 0 };
// metres from a place to the nearest point of a frame
export const off = (E, N, X, Z) =>
  Math.hypot(Math.max(0, Math.abs(E - X * SIDE) - SIDE / 2), Math.max(0, Math.abs(N + Z * SIDE) - SIDE / 2));
/** What is out of sight goes: every frame, also where nothing new is asked for (well inside Bangkok on a phone) */
export function leave(eye, reach) {
  if (!held.size) return;
  const [E, N] = toCountry(eye.x, eye.z),
    see = Math.min(SEE, reach);
  for (const [k, h] of held) {
    const [X, Z] = k.split('_').map(Number);
    if (off(E, N, X, Z) < see * KEEP) continue;
    h.free?.();
    h.gone = true;
    held.delete(k);
  }
  stat.held = held.size;
}
/** Every frame. ask(message) -> the worker's answer; put(answer, X, Z) -> a function that takes it out of the picture again */
export function follow(eye, reach, ask, put) {
  if (!country.on || !files?.size) return;
  const [E, N] = toCountry(eye.x, eye.z),
    see = Math.min(SEE, reach),
    x = Math.round(E / SIDE),
    z = Math.round(-N / SIDE);
  leave(eye, reach);
  for (let Z = z - 1; Z <= z + 1; Z++)
    for (let X = x - 1; X <= x + 1; X++) {
      const k = X + '_' + Z;
      if (held.has(k) || !files.has(k) || off(E, N, X, Z) > see) continue;
      const h = { asked: true };
      held.set(k, h);
      ask({ id: 'far ' + k, beyond: [X, Z] }).then((D) => {
        if (D.err) return console.error('far view', k, D.err); // and it is not asked for again until the eye has been away
        if (!h.gone && D.sky) h.free = put(D, X, Z);
      });
    }
  stat.held = held.size;
}

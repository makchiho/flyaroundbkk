// Pockets of damp air: the haze of the open country is too thin to show a shaft of sun over twenty metres, but under a waterfall, in a ravine,
// in a wood in the morning or over the incense of a temple hall it is not. A place says where: P.damp() of js/th/kit/place.js. The four nearest
// go to the pass that finds the shafts (SHAFT_FS in js/shade/sky.js); where none is near it does not even look.
import * as THREE from 'three';
import { O } from '../land/frame.js';
const v = (value) => ({ value }),
  { max, min, hypot } = Math,
  MOST = 4,
  FAR = 130; // metres from its rim at which one begins to show
const ss = (a, b, x) => ((x = max(0, min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));
const four = () => Array.from({ length: MOST }, () => new THREE.Vector4());
export const uniforms = {
  uDampAt: v(four()), // middle in the scene, radius
  uDampHow: v(four()), // half the height, what a metre of it scatters
  uDamps: v(0), // is there any
};
const all = new Map();
/** o: { x, y, z: the middle in the scene, r, h: radius and half the height in metres, k: how thick, 1 = the air at a waterfall, day: as thick all day }; nothing takes it away */
export function dampAt(key, o) {
  if (!o) return void all.delete(key);
  all.set(key, { k: 1, day: false, ...o, E: o.x + O.x, N: o.z + O.z });
}
/** how much of a pocket is there at an hour: it gathers in the night, stands until nine and is a quarter of itself from half past ten to dusk */
export const morning = (hour) => 1 - 0.75 * ss(9, 10.5, hour);
/** once a picture; sy: height of the sun, 0..1 */
export function settle(eye, hour, sy) {
  const u = uniforms,
    sun = ss(0.045, 0.1, sy); // before that the pass has the lamps of the night to do
  u.uDamps.value = 0;
  if (!all.size || !sun) return;
  const near = [];
  for (const o of all.values()) {
    const x = o.E - O.x,
      z = o.N - O.z,
      d = hypot(x - eye.x, o.y - eye.y, z - eye.z) - o.r;
    if (d < FAR) near.push({ o, x, z, d });
  }
  near.sort((a, b) => a.d - b.d);
  // whoever is about to be the fifth has faded by then
  const end = min(FAR, near[MOST]?.d ?? FAR);
  for (let i = 0; i < MOST; i++) {
    const q = near[i];
    if (!q) {
      u.uDampHow.value[i].set(1, 0, 0, 0);
      continue;
    }
    u.uDampAt.value[i].set(q.x, q.o.y, q.z, q.o.r);
    u.uDampHow.value[i].set(q.o.h, 0.035 * q.o.k * (q.o.day ? 1 : morning(hour)) * sun * ss(end, end * 0.6, q.d), 0, 0);
  }
  u.uDamps.value = near.length ? 1 : 0;
}

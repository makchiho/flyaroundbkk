// A veil of cloud before the picture, for the moment in which the scene is swapped for one far away: a long journey is a climb into
// the cloud, a jump inside it and a descent out of it (js/controls.js). Anything else that has to hide a change can use it too.
//
//   veil(k)   how thick it is, 0..1; it stays until it is set again
import { G } from './engine.js';
let box = null,
  was = 0;
/** puts something into the cloud: over it, under everything there is to press */
export const into = (el) => (box || document.getElementById('c')).after(el);
const byte = (v) => Math.round(255 * Math.min(1, Math.max(0, v)) ** (1 / 2.2));
export function veil(k) {
  k = Math.min(1, Math.max(0, k));
  if (k === was) return;
  if (!box) {
    box = document.createElement('div');
    box.setAttribute('aria-hidden', 'true');
    Object.assign(box.style, { position: 'fixed', inset: '0', pointerEvents: 'none' });
    document.getElementById('c').after(box); // over the picture, under everything there is to press
  }
  if (!was) {
    // the inside of a cloud has the colour of the light that falls on it
    const sky = G.uSkyCol.value,
      sun = G.uSunCol.value,
      lit = (i) => 0.05 + 0.42 * (sky.getComponent(i) + sun.getComponent(i) * 0.25),
      a = [0, 1, 2].map((i) => byte(lit(i))),
      b = [0, 1, 2].map((i) => byte(lit(i) * 0.82));
    box.style.background = `radial-gradient(120% 90% at 50% 35%, rgb(${a}), rgb(${b}))`;
  }
  was = k;
  box.style.opacity = k * k * (3 - 2 * k);
  box.style.display = k ? '' : 'none';
}

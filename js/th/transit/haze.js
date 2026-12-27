// From a seat behind glass, a storey above the streets, nobody counts the small houses three kilometres off: aboard, the city far away is drawn
// one step coarser, and comes back when one gets off. It goes over a few seconds; the houses sink and rise by themselves (js/shade/box.js).
const LEAST = 2000; // below this the page takes itself for a phone (Q.near)
export const SEAT = { near: 0.64, mid: 0.45, trees: 0.55 };
/** Q: the measures of the picture (js/engine.js). -> f(dt, aboard) once a frame */
export function haze(Q, secs = 4) {
  let k = 0,
    was = null, // what they are without us
    set = null; // and what we made of them
  return (dt, on) => {
    if (!on && !k) return;
    // somebody has chosen another quality meanwhile: that is the new measure
    if (!was || Object.keys(SEAT).some((n) => Q[n] !== set[n])) was = { near: Q.near, mid: Q.mid, trees: Q.trees };
    k = Math.max(0, Math.min(1, k + (on ? dt : -dt) / secs));
    set = {};
    for (const n in SEAT) set[n] = k ? was[n] * (1 - k * (1 - SEAT[n])) : was[n];
    if (was.near >= LEAST) set.near = Math.max(LEAST, set.near);
    Object.assign(Q, set);
    if (!k) was = set = null;
  };
}

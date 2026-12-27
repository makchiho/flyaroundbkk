// What the boat of the guests does to everything that floats: its wake comes a few seconds after it, lifts boats and rafts and dies away. Where the
// boat was follows from the clock (trip.js), so nothing has to be remembered.
import { WATER } from './lay.js';
const { sin, cos, hypot, max, min, abs } = Math;
const BOATS = 2,
  RUN = 2.4,
  FAR = 38; // the waves run so many metres a second and so far
const q = {};
/** metres the water stands above or below its level at x, z */
export function heave(plan, x, z, time) {
  let y = 0;
  for (let i = 0; i < BOATS; i++) {
    plan.where(time, i, q);
    const now = hypot(q.x - x, q.z - z);
    if (now > FAR * 2.4) continue;
    // where it was when the waves that are here now left it
    plan.where(time - min(now, FAR) / RUN, i, q);
    const d = hypot(q.x - x, q.z - z),
      k = max(0, 1 - d / FAR);
    y += 0.05 * min(1, abs(q.v) / 3) * k * k * sin((time % 1000) * 2.5 - d * 1.1);
  }
  return y;
}
/** rafts: { rows, sets }, boats: rows of the skiffs and their set */
export function floats(P, { rows, sets, boats, skiffs }, plan) {
  const still = rows.map((r) => r.map(() => 0)),
    rafts = rows.map((r) => r.map((o) => [...o])),
    small = boats.map((o) => [...o]);
  P.tick((dt, eye, time) => {
    const t = time % 1000;
    small.forEach((o, i) => {
      if (hypot(o[0] - eye.x, o[2] - eye.z) > 120) return;
      const h = heave(plan, o[0], o[2], time),
        p = t * 0.9 + i * 1.7;
      skiffs.set(i, [
        o[0] + 0.05 * sin(p * 0.31),
        o[1] + 1.5 * h + 0.018 * sin(p),
        o[2] + 0.05 * cos(p * 0.27),
        o[3] + 1.6 * sin(p * 0.37 + i) + 40 * h,
        o[4],
        o[5],
      ]);
    });
    rafts.forEach((r, k) =>
      r.forEach((o, i) => {
        const d = hypot(o[0] - eye.x, o[2] - eye.z);
        if (d > 130) return;
        // the one under the player's own feet lies still, for its floor does
        const h = 0.8 * heave(plan, o[0], o[2], time) * max(0, min(1, (d - 10) / 8));
        if (abs(h - still[k][i]) < 0.0008) return;
        still[k][i] = h;
        sets[k].set(i, [o[0], WATER + h, ...o.slice(2)]);
      }),
    );
  });
}

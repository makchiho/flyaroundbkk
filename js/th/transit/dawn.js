// The balloons of the morning on the page. When and where: balloons.js.
import * as E from '../../engine.js';
import { land } from '../../land/index.js';
import { O } from '../../land/frame.js';
import { emit } from './many.js';
import { FIELDS, DAWN, where, lands } from './balloons.js';
const FAR = 9000,
  at = {},
  grounds = new Map(); // journey -> heights of the ground at both ends
export let count = 0;
export function draw(eye, t, poolFor) {
  count = 0;
  if (E.hour < DAWN[0] || E.hour > DAWN[1]) return;
  const E0 = eye.x + O.x,
    N0 = -(eye.z + O.z);
  for (const [j, f] of FIELDS.entries()) {
    if (Math.hypot(f.E - E0, f.N - N0) > FAR + 2500) continue;
    for (let i = 0; i < f.n; i++) {
      if (!where(f, i, t, at)) continue;
      const d = Math.hypot(at.E - E0, at.N - N0);
      if (d > FAR) continue;
      const key = `${j} ${i} ${at.n}`;
      let g = grounds.get(key);
      if (!g || Math.abs(t - g.t) > 5) {
        const [e, n] = lands(f, i, at.n);
        if (grounds.size > 60) grounds.clear();
        const to = [land.at(f.E - O.x, -f.N - O.z), land.at(e - O.x, -n - O.z)];
        // finer ground may have arrived: slowly, or it would jump
        grounds.set(key, (g = { t, h: g ? g.h.map((h, k) => h + (to[k] - h) * 0.2) : to }));
      }
      const k = Math.max(0, Math.min(1, (at.k - 0.3) / 0.4)),
        x = at.E - O.x,
        z = -at.N - O.z,
        y = Math.max(land.at(x, z), g.h[0] + (g.h[1] - g.h[0]) * k * k * (3 - 2 * k) + at.up),
        pool = poolFor('balloon', d < 90 ? 0 : d < 500 ? 1 : 2);
      // somebody stands in it
      if (pool) (emit(pool, x, y, z, at.a, 0, 0, at.livery, 1 + 64 + (at.burn ? 2 : 0), i * 7 + 3, 0, at.burn), count++);
    }
  }
}

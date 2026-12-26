// The signals beside the line on the page. Where they stand and what they show: lights.js; their shape: gates.js.
import { O } from '../../land/frame.js';
import { emit } from './many.js';
import { posts, aspect } from './lights.js';
let M,
  due = 0,
  near = [];
const P = [0, 0, 0, 0, 0],
  FLAGS = { red: 8, green: 2, yellow: 1 };
export const init = (m) => (M = m);
/** once a frame */
export function draw(eye, t) {
  if (Math.abs(t - due) > 0.5) {
    due = t;
    near = [];
    const E0 = eye.x + O.x,
      N0 = -(eye.z + O.z),
      far = M.small() ? 700 : 1500;
    for (const [l, S] of M.near.lines) {
      if (l.city || !l.plan || !l.course) continue;
      for (const p of posts(l)) {
        let on = false;
        for (let i = 0; i < S.length; i += 2) on ||= p.s > S[i] && p.s < S[i + 1];
        if (!on || !M.owns(l, p.s) || !M.graded(l, p.s - 60, p.s + 60)) continue;
        l.course.at(p.s, P);
        // on the left of the train that heeds it
        const off = -p.way * (l.apart(p.s) + 2.35),
          e = P[0] + P[3] * off,
          n = P[1] - P[2] * off,
          d = Math.hypot(e - E0, n - N0);
        if (d < far) near.push({ e, n, h: M.railTop(l, p.s) - 0.35, a: Math.atan2(P[3], P[2]) + (p.way > 0 ? Math.PI : 0), d, f: FLAGS[aspect(l, p, t)] }); // prettier-ignore
      }
    }
  }
  for (const q of near) {
    const pool = M.poolFor('signal', q.d < 70 ? 0 : q.d < 300 ? 1 : 2);
    if (pool) emit(pool, q.e - O.x, q.h, -q.n - O.z, q.a, 0, 0, 0, q.f, 0, 0, 0);
  }
}
export const list = () => near;

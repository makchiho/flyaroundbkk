// Nobody stays between two walls: who pushes for HOLD seconds and gets nowhere, and really cannot get out (a hollow between roofs, a gap behind a
// kiosk, cars all round), stands after a blink of dark where they last walked freely. Who only leans on a wall is left alone.
//   step(dt, body, push) -> null, or once { x, z, y, yaw }, when it is dark
import { len } from './len.js';
import * as solid from './solid.js';
import { toCountry, toScene } from '../land/frame.js';
const HOLD = 4.5,
  SHUT = 0.35,
  NEAR = 0.7, // so far one may come within the hollow
  OUT = 1.8, // and so far it is no hollow any more
  D = 0.3,
  R = 0.27,
  UP = 0.5,
  TALL = 1.72,
  SHORT = 1.15;
const trail = [], // [E, N, y, yaw] every few metres of free walking, the newest last
  hit = [0, 0, 0],
  g = {};
let ax = 0, // the spot one does not get away from, in the country's metres: the scene's own zero moves
  an = 0,
  ay = 0, // (in a lift one does get somewhere)
  held = 0,
  t = -1;
/** Is there no way out on foot, not even down over an edge? */
export function shut(x, z, y, tall = TALL) {
  const n = Math.ceil(OUT / D) + 1,
    w = 2 * n + 1,
    seen = new Float32Array(w * w).fill(NaN),
    todo = [n * w + n];
  seen[todo[0]] = y;
  while (todo.length) {
    const c = todo.pop(),
      i = (c % w) - n,
      j = ((c / w) | 0) - n,
      h = seen[c];
    if (len(i, j) * D > OUT) return false;
    for (let k = 0; k < 4; k++) {
      const a = i + (k === 0) - (k === 1),
        b = j + (k === 2) - (k === 3),
        q = (b + n) * w + a + n;
      if (seen[q] === seen[q]) continue;
      const X = x + a * D,
        Z = z + b * D;
      solid.push(X, Z, R - 0.03, h + UP, tall - UP, hit);
      if (len(hit[0], hit[1]) > 0.04) continue;
      solid.ground(X, Z, h + UP - 1.2, g);
      if (g.y < h - 0.6 || g.water !== null) return false; // down there one falls, or swims
      seen[q] = g.y;
      todo.push(q);
    }
  }
  return true;
}
export const dark = () => t >= 0;
export const forget = () => void ((held = 0), (t = -1));
export function step(dt, b, push) {
  const E = toCountry(b.x, b.z),
    foot = b.mode === 'foot';
  if (t < 0) {
    if (len(E[0] - ax, E[1] - an) > NEAR || Math.abs(b.y - ay) > 2.5) {
      [ax, an] = E;
      ay = b.y;
      held = 0;
      const l = trail.at(-1);
      if (foot && !b.on && b.water === null && !b.duck && (!l || len(E[0] - l[0], E[1] - l[1]) > 2.5)) {
        trail.push([E[0], E[1], b.y, b.yaw]);
        if (trail.length > 12) trail.shift();
      }
    } else if (push > 0.3 && !b.on && (foot || b.mode === 'air')) held += dt;
    if (held < HOLD) return null;
    held = 0;
    if (!shut(b.x, b.z, b.y, b.duck ? SHORT : TALL)) return null;
    t = 0;
  }
  if ((t += dt) < SHUT) return null;
  forget();
  while (trail.length) {
    const [e, n, y, yaw] = trail.pop(),
      [x, z] = toScene(e, n);
    if (len(e - E[0], n - E[1]) < 1.5 || len(e - E[0], n - E[1]) > 80) continue;
    if (Math.abs(solid.ground(x, z, y + 0.3, g).y - y) < 0.4 && !shut(x, z, y)) return { x, z, y, yaw };
  }
  return { x: b.x, z: b.z }; // the nearest pavement
}

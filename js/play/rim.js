// The rim of a narrow way without a rail: who comes to it at an ordinary pace is led along it as by a low kerb, instead of over it. Who throws
// the handlebars round goes over all the same. For the lanes of the stories (missions/engine.js, lane). Plain numbers, no renderer: Body of wheels-body.js.
import { cl, wrap } from './wheels-body.js';
export const OVER = 3.2; // metres a second straight at the rim: nothing holds that
const FAR = 0.62; // metres from the middle: no further, the edge itself is at 0.78
/** b: the body. way: { x, z, a } the nearest point of the middle and the heading there. half: metres from the middle to where it takes hold */
export function rim(b, way, half, dt) {
  let { a } = way;
  if (Math.abs(wrap(b.heading - a)) > Math.PI / 2) a += Math.PI; // the other way along
  const n = [Math.sin(a), Math.cos(a)], // to the right
    s = (b.p[0] - way.x) * n[0] + (b.p[2] - way.z) * n[1],
    k = cl((Math.abs(s) - half + 0.2) / 0.3, 0, 1);
  if (!k || Math.abs(s) > half + 0.6) return false; // well on it, or over already
  const to = Math.sign(s),
    out = (b.v[0] * n[0] + b.v[2] * n[1]) * to;
  if (out > OVER) return false;
  if (out > 0) {
    const less = out * (1 - Math.exp(-dt * 20 * k)) * to;
    b.v[0] -= n[0] * less;
    b.v[2] -= n[1] * less;
  }
  const back = Math.max(Math.abs(s) - FAR, Math.max(0, Math.abs(s) - half) * Math.min(1, dt * 7)) * to;
  b.p[0] -= n[0] * back;
  b.p[2] -= n[1] * back;
  // the nose along the way, if it points over the rim (a heading grows to the left)
  const off = wrap(a - b.heading) * to;
  if (off > 0) {
    turn(b, off * to * (1 - Math.exp(-dt * 11 * k)));
    if (b.w[1] * to < 0) b.w[1] *= Math.exp(-dt * 12 * k);
  }
  return true;
}
// about the upright, against the clock seen from above
function turn(b, by) {
  const [x, y, z, w] = b.q,
    s = Math.sin(by / 2),
    c = Math.cos(by / 2);
  b.q = [c * x + s * z, c * y + s * w, c * z - s * x, c * w - s * y];
  b.axes();
}

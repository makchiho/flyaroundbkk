// The axes of a carriage, boat or aeroplane in the scene, turned as the shader turns it (skin.js): first the nose up, then the right side
// down, then round. at: { E, N, h, a: nose from east to north, pitch, roll }
import { O } from '../../land/frame.js';
export function world(at, x, y, z, out = [0, 0, 0]) {
  const cr = Math.cos(at.roll),
    sr = Math.sin(at.roll),
    cp = Math.cos(at.pitch),
    sp = Math.sin(at.pitch),
    x1 = x * cp - y * sp,
    y1 = x * sp + y * cp,
    y2 = y1 * cr - z * sr,
    z2 = y1 * sr + z * cr,
    c = Math.cos(at.a),
    s = Math.sin(at.a);
  out[0] = at.E - O.x + x1 * c + z2 * s;
  out[1] = at.h + y2;
  out[2] = -at.N - O.z - x1 * s + z2 * c;
  return out;
}
const q0 = [0, 0, 0],
  q1 = [0, 0, 0];
/** the same as a matrix, sixteen numbers column by column */
export function matrix(at, e) {
  world(at, 0, 0, 0, q0);
  for (let i = 0; i < 3; i++) {
    world(at, i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0, q1);
    for (let k = 0; k < 3; k++) e[i * 4 + k] = q1[k] - q0[k];
    e[i * 4 + 3] = 0;
  }
  for (let k = 0; k < 3; k++) e[12 + k] = q0[k];
  e[15] = 1;
  return e;
}
/** how a camera in there is tilted when it looks `off` to the right of the nose: to three's rotation about its own axis */
export const lean = (at, off) => -at.roll * Math.cos(off) - at.pitch * Math.sin(off);

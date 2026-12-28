// Where a thing is that somebody holds: its three axes and its place in the scene. No three.js, so it runs in Node.
import { BONE } from '../../play/hero/rig.js';
const { cos, sin } = Math,
  clamp = (x, a, b) => (x < a ? a : x > b ? b : x),
  LEVEL = new Set(['wok', 'rice', 'almsbowl', 'noodles', 'tray']),
  X = [0, 0, 0],
  Y = [0, 0, 0],
  Z = [0, 0, 0];
/** where: 'L' or 'R' a hand, 'head', or 'belly': hung from the neck before the body, slanting (a guitar, a long drum) */
export function held(name, poser, where) {
  // at the lips, its pipes up past the ear on the left
  if (name === 'khaen') return fixed(poser, BONE.head, [0, 1.548, 0.155], [[0.966, -0.259, 0], [0.25, 0.933, 0.259], [-0.067, -0.25, 0.966]]); // prettier-ignore
  if (where === 'belly') {
    const guitar = name === 'guitar',
      a = -1.15,
      axes = guitar ? [[cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1]] : [[1, 0, 0], [0, 0.5, 0.866], [0, -0.866, 0.5]]; // prettier-ignore
    return fixed(poser, BONE.spine2, guitar ? [-0.02, 1.08, 0.17] : [0.05, 1.08, 0.2], axes);
  }
  if (where === 'head') return fixed(poser, BONE.head, [0, 1.742, -0.012], [[1, 0, 0], [0, 1, 0], [0, 0, 1]]); // prettier-ignore
  const S = poser.side[where === 'L' ? 0 : 1],
    b = BONE['hand' + where];
  const o = fixed(poser, b, [0, 1, 2].map((i) => poser.rest[b * 3 + i] + S.ha[i] * 0.083 + S.hc[i] * 0.026), [S.ha, S.hb, S.hc]); // prettier-ignore
  if (!LEVEL.has(name)) return o;
  // what is full stays level, however the wrist is turned. The handle of a wok lies slanting through the fist, and the pan tips with the hand
  if (name === 'wok') for (let i = 0; i < 3; i++) X[i] += Y[i];
  const p = name === 'wok' ? clamp(X[1] / (Math.hypot(...X) || 1), -0.5, 0.5) : 0,
    h = Math.hypot(X[0], X[2]) || 1,
    c = Math.sqrt(1 - p * p),
    u = X[0] / h,
    v = X[2] / h;
  X.splice(0, 3, u * c, p, v * c);
  Z.splice(0, 3, u * p, -c, v * p); // what is carried has its top at -z
  Y.splice(0, 3, Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]);
  return o;
}
// axes and place given for the resting body, carried along by bone b
function fixed(poser, b, o, axes) {
  const at = poser.point(b, ...o);
  [X, Y, Z].forEach((v, k) => {
    const d = axes[k];
    poser.point(b, o[0] + d[0], o[1] + d[1], o[2] + d[2], v);
    for (let i = 0; i < 3; i++) v[i] -= at[i];
  });
  return [X, Y, Z, at];
}

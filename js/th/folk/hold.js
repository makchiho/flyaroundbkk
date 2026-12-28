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
    // a long drum hangs before them, the skin up under the hands, the foot of it down and away from them: never through a stout belly
    if (name === 'longdrum') return fixed(poser, BONE.spine2, [0, 1.0, 0.33], [[1, 0, 0], [0, 0.906, -0.423], [0, 0.423, 0.906]]); // prettier-ignore
    return fixed(poser, BONE.spine2, guitar ? [-0.02, 1.08, 0.17] : [0.05, 1.08, 0.2], axes);
  }
  if (where === 'chest') {
    const [o, y, z] = PLAYED[name];
    return chestAt(poser, o, y, z);
  }
  if (where === 'head') return fixed(poser, BONE.head, [0, 1.742, -0.012], [[1, 0, 0], [0, 1, 0], [0, 0, 1]]); // prettier-ignore
  const S = poser.side[where === 'L' ? 0 : 1],
    b = BONE['hand' + where];
  const o = fixed(poser, b, [0, 1, 2].map((i) => poser.rest[b * 3 + i] + S.ha[i] * 0.083 + S.hc[i] * 0.026), [S.ha, S.hb, S.hc]); // prettier-ignore
  if (name === 'shovel') return through(poser, o);
  if (name === 'rod') return through(poser, o, -1);
  if (name === 'bow') {
    // from the hand across the strings, wherever the hand is
    const s = spot(poser, STRINGS);
    return along(o, s.map((v, i) => v - o[3][i])); // prettier-ignore
  }
  if (name === 'bag') {
    // hangs straight down whatever the wrist does, its handles over the fingers: they part the way the thumb points
    Z.splice(0, 3, ...Y);
    if (Math.hypot(Z[0], Z[2]) < 0.2) Z.splice(0, 3, ...X);
    return along(o, [0, 1, 0]);
  }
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
// instruments in the space of the chest (acts.js): where their 0, 0, 0 is, which way their y and their z look
const PLAYED = {
    salo: [[0.06, -0.42, 0.3], [0.06, 1, -0.08], [0, 0.08, 1]],
    sueng: [[-0.02, -0.29, 0.17], [0.91, 0.41, 0.05], [0, 0, 1]],
    taphon: [[0, -0.35, 0.24], [1, 0, 0], [0, 0, 1]],
  }, // prettier-ignore
  STRINGS = [0.06, -0.33, 0.345];
const spot = (poser, v) => poser.toScene([...poser.chestPoint(...v)]);
function chestAt(poser, o, y, z) {
  const at = spot(poser, o);
  for (const [v, d] of [[Y, y], [Z, z]]) spot(poser, d.map((q, i) => o[i] + q)).forEach((q, i) => (v[i] = q - at[i])); // prettier-ignore
  return along([X, Y, Z, at], [...Y]);
}
// y along d, z as near as it can be to what it was, all of length 1
function along(o, d) {
  const l = Math.hypot(...d) || 1;
  for (let i = 0; i < 3; i++) Y[i] = d[i] / l;
  const q = Z[0] * Y[0] + Z[1] * Y[1] + Z[2] * Y[2];
  for (let i = 0; i < 3; i++) Z[i] -= q * Y[i];
  const m = Math.hypot(...Z) || 1;
  for (let i = 0; i < 3; i++) Z[i] /= m;
  X.splice(0, 3, Y[1] * Z[2] - Y[2] * Z[1], Y[2] * Z[0] - Y[0] * Z[2], Y[0] * Z[1] - Y[1] * Z[0]);
  return [X, Y, Z, o[3]];
}
// a long handle runs through both fists, the blade (at -y) beyond the left one; way -1: its tip (at +y) is there
function through(poser, o, way = 1) {
  const at = [...o[3]],
    S = poser.side[0],
    b = BONE.handL,
    far = poser.point(b, ...[0, 1, 2].map((i) => poser.rest[b * 3 + i] + S.ha[i] * 0.083 + S.hc[i] * 0.026)),
    d = at.map((v, i) => v - far[i]),
    l = Math.hypot(...d);
  if (l < 0.12) return ((o[3] = at), o);
  for (let i = 0; i < 3; i++) Y[i] = (d[i] / l) * way;
  // the blade lies flat: its side level, its back up
  const h = Math.hypot(Y[0], Y[2]) || 1;
  X.splice(0, 3, -Y[2] / h, 0, Y[0] / h);
  Z.splice(0, 3, X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]);
  return [X, Y, Z, at];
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

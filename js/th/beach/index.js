// Beaches: lay.js says what stands on the sand, the pile of the roadside draws it (js/th/roadside/pile.js, models/beach.js) without a draw
// call of its own. Square by square round the eye; js/mod/streets.js calls update(eye) once a frame.
import { land } from '../../land/index.js';
import { O } from '../../land/frame.js';
import { WEST, SOUTH } from '../../land/height.js';
import { cover } from '../../land/index.js';
import { old } from '../../border.js';
import { cutLand } from '../../cut.js';
import { alt, hour } from '../../engine.js';
import { kept } from '../pads.js';
import * as solid from '../../play/solid.js';
import * as pile from '../roadside/pile.js';
import { shapes, lift } from '../roadside/solids.js';
import { KINDS } from '../roadside/catalog.js';
import { lay, SIDE } from './lay.js';
const { ROW } = pile,
  REACH = 520,
  names = KINDS.map((k) => k.name),
  done = new Map(); // 'i_j' -> what lay() made of it, or null
export const all = done;
const sc = (E, N) => [E - O.x, -N - O.z];
const w = {
  at: (E, N) => land.at(...sc(E, N)),
  kind: (E, N) => land.kind(...sc(E, N)),
  wet: (E, N) => land.water(...sc(E, N)),
  town: (E, N) => {
    const k = land.kind(...sc(E, N));
    return k === 6 || k >= 25;
  },
  // not in a place made by hand, not on a road, a yard or a wall
  free: (E, N, r) => {
    if (!kept(E, N, 'house') || !kept(E, N, 'tree')) return false;
    for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (land.kind(...sc(E + a, N + b)) >= 25) return false; // prettier-ignore
    const [x, z] = sc(E, N);
    return Math.abs(cutLand(x, z) - land.at(x, z)) < 0.05;
  },
};
// the cover of the ground is known there, and the fine heights
const known = (E, N) => {
  const i = Math.floor((E - WEST) / cover.step),
    j = Math.floor((N - SOUTH) / cover.step);
  return cover.a && i >= cover.i0 && i < cover.i1 && j >= cover.j0 && j < cover.j1;
};
const shut = () => hour > 19.5 || hour < 7;
let was = null; // were the loungers put away when this was last looked at?
function set(key, made) {
  const list = made.list.filter((t) => kept(t.E, t.N, 'house')),
    n = list.length;
  if (!n) return;
  const kinds = new Uint16Array(n),
    rows = new Float32Array(n * ROW),
    H = new Float32Array(n);
  list.forEach((t, i) => {
    const [x, z] = sc(t.E, t.N),
      yaw = Math.PI - t.a, // +z of the model looks along a (0 north, clockwise)
      c = Math.cos(yaw),
      s = Math.sin(yaw),
      afloat = t.y !== undefined,
      reach = { longtail: 3, gulfBoat: 2, tideLine: 2, loungers: 0.7, kayaks: 1.2 }[t.name] || 1,
      h = (a, b) => cutLand(x + a * c + b * s, z - a * s + b * c),
      slope = (d) => Math.max(-0.4, Math.min(0.4, d / (2 * reach)));
    let y = t.y,
      gx = 0,
      gz = 0;
    if (!afloat) {
      const upright = t.name === 'beachBar' || t.name === 'swingPalm' || t.name === 'volley' || t.name === 'beachFlag';
      const L = h(-reach, 0),
        R = h(reach, 0),
        A = h(0, -reach),
        B = h(0, reach);
      y = upright ? h(0, 0) : (L + R + A + B) / 4;
      if (!upright) ((gx = slope(R - L)), (gz = slope(B - A)));
      y -= t.sink || 0;
    }
    kinds[i] = names.indexOf(shut() && t.night ? t.night : t.name);
    H[i] = y;
    rows.set([x, y, z, yaw, t.s, t.s, t.s, 0, ...t.paint, t.seed, gx, gz, 0, 0], i * ROW);
  });
  pile.set('@beach ' + key, { kinds, rows });
  const [x, z] = sc((+key.split('_')[0] + 0.5) * SIDE, (+key.split('_')[1] + 0.5) * SIDE);
  // shapes() counts from the ground, lift() moves by x, z: the rows are where they belong already
  const hard = lift(shapes(names, kinds, rows, ROW), 0, 0, H, 0);
  if (hard.posts.length || hard.boxes.length)
    solid.add('@beach ' + key, { posts: hard.posts, boxes: hard.boxes, box: [x - 250, 0, z - 250, x + 250, 0, z + 250] });
}
const drop = (key) => {
  pile.drop('@beach ' + key);
  solid.remove('@beach ' + key);
};
export function update(eye) {
  if (!cover.a || alt() > 900) return;
  const E = eye.x + O.x,
    N = -(eye.z + O.z),
    away = (i, j) => Math.hypot((i + 0.5) * SIDE - E, (j + 0.5) * SIDE - N);
  if (was !== shut()) {
    was = shut();
    for (const [k, m] of done) if (m?.list.some((t) => t.night)) (drop(k), set(k, m));
  }
  for (const k of done.keys()) {
    const [i, j] = k.split('_').map(Number);
    if (away(i, j) < REACH + 160) continue;
    if (done.get(k)) drop(k);
    done.delete(k);
  }
  const r = Math.ceil(REACH / SIDE),
    I = Math.floor(E / SIDE),
    J = Math.floor(N / SIDE);
  let best = null,
    near = REACH;
  for (let j = J - r; j <= J + r; j++)
    for (let i = I - r; i <= I + r; i++) {
      const d = away(i, j);
      if (d < near && !done.has(i + '_' + j)) [near, best] = [d, [i, j]];
    }
  if (!best) return;
  const [i, j] = best,
    key = i + '_' + j,
    e = i * SIDE,
    n = j * SIDE;
  if (old(e, n) || old(e + SIDE, n + SIDE)) return void done.set(key, null);
  if (!known(e - 20, n - 20) || !known(e + SIDE + 20, n + SIDE + 20) || !land.ready(...sc(e + SIDE / 2, n + SIDE / 2))) return;
  const made = lay(i, j, w);
  done.set(key, made);
  if (made) set(key, made);
}

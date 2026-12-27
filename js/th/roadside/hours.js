// Things that are only there at certain hours (`hours` in catalog.js): the table for the monks, the pickup with ice, mats before a bar. They come and go
// while nobody looks, each some minutes earlier or later than its like, and one runs into them only while they stand there.
//
//   set(key, K, rows), drop(key)     the things of a cell, as pile.js has them
//   update(hour, school)             every half second or so; school: is it a day with lessons
//   there(key, i) -> true            does copy i stand there now
//   watched(x, z) -> true            is somebody looking at that spot
import { camera } from '../../engine.js';
import * as solid from '../../play/solid.js';
import { KINDS, present } from './catalog.js';
import { ROW, hide } from './pile.js';
import { lift, shapes } from './solids.js';

const NAMES = KINDS.map((k) => k.name);
const cells = new Map(); // key -> [{ i, k, seed, on, shape }]
let clock = -9,
  due = 0,
  waiting = false;
export function watched(x, z) {
  const dx = x - camera.position.x,
    dz = z - camera.position.z,
    d = Math.hypot(dx, dz),
    m = camera.matrixWorld.elements,
    f = Math.hypot(m[8], m[10]) || 1;
  return d < 70 && (d < 3 || -(dx * m[8] + dz * m[10]) / d / f > 0.45);
}
export function set(key, K, rows) {
  const list = [];
  for (let i = 0; i < K.length; i++) {
    const k = KINDS[K[i]];
    if (!k.hours) continue;
    const row = rows.subarray(i * ROW, (i + 1) * ROW);
    list.push({ i, k, no: K[i], row, seed: row[11], on: true });
  }
  if (!list.length) return;
  list.fresh = true;
  cells.set(key, list);
  due = 0;
  waiting = true;
}
export function drop(key) {
  if (cells.delete(key)) solid.remove('@hours ' + key);
}
export const there = (key, i) => cells.get(key)?.find((o) => o.i === i)?.on ?? true;
export function update(hour, school) {
  const t = performance.now(),
    jump = Math.abs(hour - clock) > 0.2; // somebody picked another time of day, or a cell has come: at once
  if (!jump && t < due) return;
  due = t + 700;
  if (!jump && !waiting && Math.abs(hour - clock) < 0.01) return;
  clock = hour;
  waiting = false;
  for (const [key, list] of cells) {
    const sudden = jump || list.fresh;
    let changed = list.fresh;
    list.fresh = false;
    for (const o of list) {
      const on = (school || !o.k.lessons) && present(o.k.hours, o.seed, hour);
      if (on === o.on) continue;
      if (!sudden && watched(o.row[0], o.row[2])) {
        waiting = true;
        continue;
      }
      o.on = on;
      hide(key, o.i, !on);
      changed = true;
    }
    if (changed) harden(key, list);
  }
}
function hard(list) {
  const rows = new Float32Array(list.length * ROW);
  list.forEach((o, n) => rows.set(o.row, n * ROW));
  return lift(shapes(NAMES, list.map((o) => o.no), rows, ROW), 0, 0, list.map((o) => o.row[1]), 0); // prettier-ignore
}
/** what is hard about all of them, there or not, for hooks.stuff: nobody parks where the ice will be brought */
export const reserved = (key) => hard((cells.get(key) || []).filter((o) => o.row[1] > -900));
function harden(key, list) {
  const on = list.filter((o) => o.on && o.row[1] > -900);
  const all = hard(on);
  if (!all.posts.length && !all.boxes.length) return solid.remove('@hours ' + key);
  let [x0, x1, z0, z1] = [1e9, -1e9, 1e9, -1e9];
  for (const o of on)
    [x0, x1, z0, z1] = [Math.min(x0, o.row[0]), Math.max(x1, o.row[0]), Math.min(z0, o.row[2]), Math.max(z1, o.row[2])];
  all.box = [x0 - 5, 0, z0 - 5, x1 + 5, 0, z1 + 5];
  solid.add('@hours ' + key, all);
}

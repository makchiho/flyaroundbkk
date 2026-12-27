// Where a place made by hand has laid a floor, a path or a terrace: nothing grows on it, nor within half a metre of it. It asks what one can stand on
// (add() of js/play/solid.js, through hooks.floor), so a place has to say nothing more. Only what lies about on the ground counts:
// under a deck on high posts the undergrowth stays.
// And where undergrowth stands in the old gardens of Bangkok (js/species.js), whose ground is not the country's.
//   lush(E, N, side)  is there such a garden in that square?
//   step(eye)         once a frame: works at most 2 ms on what has come
//   uniforms          tFloor, uFloor: the squares round the eye for js/shade/land-plants.js
//   on(E, N)          is there a floor at that spot of the country?
//   changed(f)        f(west, south, east, north) when floors have come or gone there, once it is quiet
import * as THREE from 'three';
import { O } from './frame.js';
import { hooks } from '../hooks.js';
import { land } from './index.js';
import { old } from '../border.js';
import { list } from '../th/list.js';
import { site } from '../th/site.js';
const STEP = 0.5, // metres to a dot
  T = 64, // dots along a tile
  SIDE = STEP * T,
  W = 8, // tiles along the window
  ROOM = 0.5, // metres kept free round a floor
  LOW = -0.8, // how far a floor may lie under the ground, and over it
  HIGH = 1.3;
const all = new Map(), // id -> { o, at, tiles: Map key -> dots, box }
  todo = [],
  ears = [];
const key = (i, j) => i * 65536 + j;
const data = new Uint8Array((W * T) ** 2),
  tex = new THREE.DataTexture(data, W * T, W * T, THREE.RedFormat, THREE.UnsignedByteType);
export const uniforms = { tFloor: { value: tex }, uFloor: { value: new THREE.Vector3(0, 0, 0) } };
export const changed = (f) => ears.push(f);
const wide = () => [Infinity, Infinity, -Infinity, -Infinity];
let news = null, // what has changed since the trees were told
  since = 0,
  stale = true,
  mid = null;
hooks.floor.push((id, o) => {
  if (!id.startsWith('th:')) return; // rails, stalls and bridges beside the roads keep their own room (hooks.room)
  const was = all.get(id);
  if (was) {
    all.delete(id);
    if (was.tiles.size) tell(was.box);
  }
  if (!o) return;
  const n = (o.floors?.length || 0) / 9 + (o.boxes?.length || 0) / 7;
  if (!n) return;
  const f = { o, n, at: 0, tiles: new Map(), box: wide() };
  all.set(id, f);
  todo.push([id, f]);
});
const gardens = new Map(); // cell -> { a: 2 where something grows, n: dots along it, step, x, y: its corner }
hooks.cell.push((c, D) => {
  if (!D.grow) return;
  gardens.set(c, D.grow);
  if (!all.has('pools')) pools();
  stale = true;
});
hooks.drop.push((c) => gardens.delete(c) && (stale = true));
export const lush = (E, N, side) => {
  for (const { x, y, n, step } of gardens.values())
    if (E + side > x && E < x + n * step && N + side > y && N < y + n * step) return true;
  return false;
};
// the pools that places have in Bangkok: nothing of the undergrowth stands in them
function pools() {
  const f = { o: null, n: 0, at: 0, tiles: new Map(), box: wide() };
  all.set('pools', f);
  for (const spec of list) {
    const { toCountry } = site(spec);
    if (!old(...toCountry(0, 0))) continue;
    for (const p of spec.pads || []) {
      if (p.pool === undefined) continue;
      const ring =
        p.poly ||
        Array.from({ length: 16 }, (_, i) => [
          p.x + (p.r + 0.4) * Math.cos(i * 0.3927),
          p.z + (p.r + 0.4) * Math.sin(i * 0.3927),
        ]);
      paint(
        f,
        ring.flatMap(([x, z]) => toCountry(x, z)),
      );
    }
  }
}
// half as bright as a floor: here grows something. w, s: corner of the window
function sow(w, s) {
  let some = false;
  const M = W * T;
  for (const { a, n, step, x, y } of gardens.values()) {
    const c0 = Math.max(0, Math.ceil((x - w) / STEP)),
      c1 = Math.min(M, Math.floor((x + n * step - w) / STEP)),
      r0 = Math.max(0, Math.ceil((y - s) / STEP)),
      r1 = Math.min(M, Math.floor((y + n * step - s) / STEP));
    let was = -1; // one row of the garden's table is several rows of dots, all alike
    for (let r = r0; r < r1; r++) {
      const row = Math.min(n - 1, Math.floor((s + (r + 0.5) * STEP - y) / step)) * n;
      if (row === was) {
        data.copyWithin(r * M + c0, (r - 1) * M + c0, (r - 1) * M + c1);
        continue;
      }
      was = row;
      for (let c = c0; c < c1; c++)
        if (a[row + Math.min(n - 1, Math.floor((w + (c + 0.5) * STEP - x) / step))] === 2) {
          data[r * M + c] = 128;
          some = true;
        }
    }
  }
  return some;
}
function tell(b) {
  news ??= wide();
  for (const k of [0, 1]) news[k] = Math.min(news[k], b[k]);
  for (const k of [2, 3]) news[k] = Math.max(news[k], b[k]);
  since = performance.now();
  stale = true;
}
// a level outline of three or more corners [E, N, E, N, ...]; metres it is wider all round
function paint(f, p) {
  const n = p.length / 2;
  let [w, s, e, t] = wide();
  for (let i = 0; i < n; i++) {
    w = Math.min(w, p[i * 2]);
    e = Math.max(e, p[i * 2]);
    s = Math.min(s, p[i * 2 + 1]);
    t = Math.max(t, p[i * 2 + 1]);
  }
  if (e - w > 200 || t - s > 200) return; // runways and the like: their pads keep them clear
  const i0 = Math.floor((w - ROOM) / STEP),
    i1 = Math.floor((e + ROOM) / STEP),
    j0 = Math.floor((s - ROOM) / STEP),
    j1 = Math.floor((t + ROOM) / STEP);
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const x = (i + 0.5) * STEP,
        y = (j + 0.5) * STEP;
      let inside = false,
        near = Infinity;
      for (let a = 0; a < n; a++) {
        const b = (a + 1) % n,
          ax = p[a * 2],
          ay = p[a * 2 + 1],
          dx = p[b * 2] - ax,
          dy = p[b * 2 + 1] - ay;
        if (ay > y !== ay + dy > y && x < ax + (dx * (y - ay)) / dy) inside = !inside;
        const q = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
        near = Math.min(near, Math.hypot(x - ax - q * dx, y - ay - q * dy));
      }
      if (!inside && near > ROOM) continue;
      const I = Math.floor(i / T),
        J = Math.floor(j / T),
        k = key(I, J);
      let d = f.tiles.get(k);
      if (!d) f.tiles.set(k, (d = new Uint8Array(T * T)));
      d[(j - J * T) * T + i - I * T] = 255;
    }
  const b = f.box;
  f.box = [Math.min(b[0], w - ROOM), Math.min(b[1], s - ROOM), Math.max(b[2], e + ROOM), Math.max(b[3], t + ROOM)];
}
const country = (o, u, w) => [o.X + u * o.c + w * o.s, -(o.Z - u * o.s + w * o.c)];
const lies = (E, N, y) => {
  const h = y - land.at(E - O.x, -N - O.z);
  return h > LOW && h < HIGH;
};
function one(f, k) {
  const { o } = f,
    n = (o.floors?.length || 0) / 9;
  if (k < n) {
    const a = o.floors,
      q = k * 9;
    if (o.kinds && o.kinds[k] > 2) return; // grass, sand and water that somebody has modelled
    const p = [0, 3, 6].flatMap((i) => country(o, a[q + i], a[q + i + 2])),
      flat = Math.abs((p[2] - p[0]) * (p[5] - p[1]) - (p[4] - p[0]) * (p[3] - p[1])) / 2;
    if (flat < 0.02) return; // upright, or the head of a nail
    if (!lies((p[0] + p[2] + p[4]) / 3, (p[1] + p[3] + p[5]) / 3, o.y + (a[q + 1] + a[q + 4] + a[q + 7]) / 3)) return;
    paint(f, p);
  } else {
    const [x, z, turn, l, w, , top] = Array.from({ length: 7 }, (_, i) => o.boxes[(k - n) * 7 + i]);
    if (l * w < 0.6) return; // a bench stands in the grass
    if (!lies(...country(o, x, z), o.y + top)) return;
    const c = Math.cos(turn),
      s = Math.sin(turn);
    paint(
      f,
      [
        [l, w],
        [-l, w],
        [-l, -w],
        [l, -w],
      ].flatMap(([a, b]) => country(o, x + a * c + b * s, z - a * s + b * c)),
    );
  }
}
const REACH = 700; // metres from the eye: what lies further off waits
function work(E, N) {
  const t = performance.now(),
    list = [];
  for (let i = todo.length; i--;) {
    const [id, f] = todo[i],
      [x0, z0, x1, z1] = f.o.around;
    if (all.get(id) !== f) todo.splice(i, 1);
    else {
      const d = Math.hypot(Math.max(x0 - E, 0, E - x1), Math.max(z0 + N, 0, -N - z1));
      if (d < REACH) list.push([d, f, todo[i]]);
    }
  }
  list.sort((a, b) => a[0] - b[0]);
  for (const [, f, q] of list) {
    // how high it lies above the ground can only be told once the fine heights are there
    const [x0, z0, x1, z1] = f.o.around,
      x = Math.max(x0, Math.min(x1, E)) - O.x,
      z = Math.max(z0, Math.min(z1, -N)) - O.z;
    if (!f.at && !land.ready(x, z)) continue;
    while (f.at < f.n && performance.now() - t < 2) one(f, f.at++);
    if (f.at < f.n) return;
    todo.splice(todo.indexOf(q), 1);
    if (f.tiles.size) tell(f.box);
  }
}
export function on(E, N) {
  const i = Math.floor(E / STEP),
    j = Math.floor(N / STEP),
    I = Math.floor(i / T),
    J = Math.floor(j / T),
    k = key(I, J);
  for (const f of all.values()) if (f.tiles.get(k)?.[(j - J * T) * T + i - I * T]) return true;
  return false;
}
/** is there any floor in that square? */
export const any = (w, s, e, n) => {
  for (const { tiles, box: b } of all.values()) if (tiles.size && b[0] < e && b[2] > w && b[1] < n && b[3] > s) return true;
  return false;
};
export function step(eye) {
  const now = performance.now();
  if (news && now - since > 1500) {
    const b = news;
    news = null;
    for (const f of ears) f(...b);
  }
  const E = eye.x + O.x,
    N = -(eye.z + O.z);
  if (todo.length) work(E, N);
  // the window goes along by whole tiles
  if (!mid || Math.max(Math.abs(E - mid[0]), Math.abs(N - mid[1])) > SIDE || (stale && now - since > 200)) {
    const I = Math.round(E / SIDE) - W / 2,
      J = Math.round(N / SIDE) - W / 2;
    mid = [(I + W / 2) * SIDE, (J + W / 2) * SIDE];
    stale = false;
    data.fill(0);
    let some = sow(I * SIDE, J * SIDE);
    for (const { tiles, box: b } of all.values()) {
      if (!tiles.size || b[0] > (I + W) * SIDE || b[2] < I * SIDE || b[1] > (J + W) * SIDE || b[3] < J * SIDE) continue;
      for (let y = 0; y < W; y++)
        for (let x = 0; x < W; x++) {
          const d = tiles.get(key(I + x, J + y));
          if (!d) continue;
          some = true;
          for (let r = 0; r < T; r++)
            for (let c = 0, q = (y * T + r) * W * T + x * T; c < T; c++, q++) if (d[r * T + c]) data[q] = 255;
        }
    }
    if (some || uniforms.uFloor.value.z) tex.needsUpdate = true;
    uniforms.uFloor.value.z = some ? 1 / (W * SIDE) : 0;
  }
  uniforms.uFloor.value.x = mid[0] - (W / 2) * SIDE - O.x; // west and south edge in the scene
  uniforms.uFloor.value.y = -(mid[1] - (W / 2) * SIDE) - O.z;
}
export const stat = () => ({
  parts: all.size,
  left: todo.length,
  tiles: [...all.values()].reduce((n, f) => n + f.tiles.size, 0),
});

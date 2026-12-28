// The painted houses of one cell of 1250 m, drawn in stretches: they are put in order by tiles of 156 m that lie beside one another, and of
// their one buffer only what lies in view goes to the card. A street shows a tenth of the cell one stands in, on a phone held upright less.
// The sizes stay apart, the tall ones first (n: how many up to each size), for the small ones are not drawn from far away.
import * as THREE from 'three';
import { covers } from './behind.js';
const T = 8, // tiles along a side
  GAP = 300, // houses out of sight that are drawn along rather than ask for another call
  GROUPS = 3,
  box = new THREE.Box3();
// a way through all tiles from neighbour to neighbour (Hilbert): tile -> its turn
const TURN = Uint8Array.from({ length: T * T }, (_, t) => {
  let x = t % T,
    y = (t / T) | 0,
    d = 0;
  for (let s = T / 2; s > 0; s /= 2) {
    const rx = x & s ? 1 : 0,
      ry = y & s ? 1 : 0;
    d += s * s * ((3 * rx) ^ ry);
    if (!ry) {
      if (rx) ((x = T - 1 - x), (y = T - 1 - y));
      [x, y] = [y, x];
    }
  }
  return d;
});
/** The numbers in their new order: a, b as in js/shade/box.js, S: metres along a side */
export function tiles({ a, b, ag }, n, S) {
  const all = n[GROUPS - 1],
    at = new Uint32Array(GROUPS * T * T + 1), // where each tile of each size begins
    turn = new Uint16Array(all),
    // of every tile, metres from the middle of the cell: west, north, east, south
    room = new Float32Array(T * T * 4).map((_, i) => (i % 4 < 2 ? 1e9 : -1e9)),
    tall = new Float32Array(T * T).fill(-1e9); // and how high its houses reach, with their roofs
  for (let i = 0, g = 0; i < all; i++) {
    while (i >= n[g]) g++;
    const x = a[i * 4] / 65535,
      y = a[i * 4 + 1] / 65535,
      t = TURN[Math.min(T - 1, (x * T) | 0) + T * Math.min(T - 1, (y * T) | 0)],
      r = Math.hypot(a[i * 4 + 2], a[i * 4 + 3]) / 100 + 3, // with its eaves
      X = (x - 0.5) * S,
      Z = (0.5 - y) * S;
    turn[i] = g * T * T + t;
    tall[t] = Math.max(tall[t], b[i * 4 + 1] / 20 + (ag ? ag[i * 2] : 0) + Math.min(a[i * 4 + 2], a[i * 4 + 3]) / 50 + 4);
    at[turn[i] + 1]++;
    room[t * 4] = Math.min(room[t * 4], X - r);
    room[t * 4 + 1] = Math.min(room[t * 4 + 1], Z - r);
    room[t * 4 + 2] = Math.max(room[t * 4 + 2], X + r);
    room[t * 4 + 3] = Math.max(room[t * 4 + 3], Z + r);
  }
  for (let k = 1; k < at.length; k++) at[k] += at[k - 1];
  const next = at.slice(),
    d = new Uint16Array(all * 10), // aA, aB, aK
    h = ag && new Float32Array(all * 2);
  for (let i = 0; i < all; i++) {
    const j = next[turn[i]]++;
    for (let e = 0; e < 4; e++) ((d[j * 10 + e] = a[i * 4 + e]), (d[j * 10 + 4 + e] = b[i * 4 + e]));
    d[j * 10 + 9] = 4 * ((turn[i] / (T * T)) | 0);
    if (h) ((h[j * 2] = ag[i * 2]), (h[j * 2 + 1] = ag[i * 2 + 1]));
  }
  return { at, room, tall, d, h };
}
/** Stretches [from, to] of the sizes up to `most` whose tiles sees(tile, size) lets through; no more of them than `calls` */
export function stretches(at, sees, most, out, calls = 8, gap = GAP) {
  out.length = 0;
  for (let g = 0; g <= most; g++)
    for (let t = 0; t < T * T; t++) {
      const k = g * T * T + t;
      if (at[k] === at[k + 1] || !sees(t, g)) continue;
      const l = out.at(-1);
      if (l && at[k] - l[1] <= gap) l[1] = at[k + 1];
      else out.push([at[k], at[k + 1]]);
    }
  while (out.length > calls) {
    // the two with the least between them go together
    let k = 1;
    for (let i = 2; i < out.length; i++) if (out[i][0] - out[i - 1][1] < out[k][0] - out[k - 1][1]) k = i;
    out[k - 1][1] = out[k][1];
    out.splice(k, 1);
  }
  return out;
}
export class Boxes {
  // form(): a shape of the box all houses are made of, without houses. mesh(g, dark): a new one in the scene, or in that of the shadows
  constructor(D, S, form, mesh) {
    this.n = D.n;
    const q = tiles(D, D.n, S);
    this.at = q.at;
    this.room = q.room;
    this.tall = q.tall;
    this.data = new THREE.InstancedInterleavedBuffer(q.d, 10);
    this.lie = q.h && new THREE.InstancedInterleavedBuffer(q.h, 2);
    this.form = form;
    this.mesh = mesh;
    this.shapes = new Map(); // first house -> the same buffers read from there on
    this.whole = this.from(0);
    this.sets = [[], [], []]; // meshes: of the picture, of the small shadow map, of the wide ones
    this.seen = new Uint8Array(T * T);
    this.far = new Float32Array(T * T);
    this.runs = [];
  }
  from(k) {
    let g = this.shapes.get(k);
    if (g) return g;
    g = this.form();
    for (const [name, size, o] of [['aA', 4, 0], ['aB', 4, 4], ['aK', 2, 8]]) g.setAttribute(name, new THREE.InterleavedBufferAttribute(this.data, size, k * 10 + o, false)); // prettier-ignore
    if (this.lie) g.setAttribute('aG', new THREE.InterleavedBufferAttribute(this.lie, 2, k * 2, false));
    this.shapes.set(k, g);
    return g;
  }
  // which tiles are in view. mid: the middle of the cell, y0, y1: its lowest and highest point
  look(cone, mid, y0, y1, eye) {
    const { room, tall, seen, far } = this;
    box.min.y = y0;
    box.max.y = y1;
    for (let t = 0; t < T * T; t++) {
      if (room[t * 4] > 1e8) continue;
      const x0 = (box.min.x = mid.x + room[t * 4]),
        z0 = (box.min.z = mid.z + room[t * 4 + 1]),
        x1 = (box.max.x = mid.x + room[t * 4 + 2]),
        z1 = (box.max.z = mid.z + room[t * 4 + 3]);
      seen[t] = +cone.intersectsBox(box);
      if (eye && seen[t]) {
        box.max.y = Math.min(y1, tall[t]);
        if (covers(box)) seen[t] = 0;
        box.max.y = y1;
      }
      if (eye) far[t] = Math.hypot(Math.max(x0 - eye.x, 0, eye.x - x1), Math.max(z0 - eye.z, 0, eye.z - z1));
    }
  }
  // the picture: sizes up to r. reach(size): metres from the eye beyond which none of it is left
  lay(r, cone, mid, y0, y1, eye, reach) {
    this.look(cone, mid, y0, y1, eye);
    const { seen, far, n } = this;
    this.put(0, stretches(this.at, n[r] < GAP ? () => 1 : (t, g) => seen[t] && far[t] < reach(g), r, this.runs));
  }
  // a shadow map, wide: one of the two large ones, which are drawn in slices over several frames -> meshes, those that count are visible
  cast(r, wide, cone, mid, y0, y1) {
    this.look(cone, mid, y0, y1);
    this.put(
      1 + wide,
      stretches(this.at, (t) => this.seen[t], r, this.runs, 4),
    );
    return this.sets[1 + wide];
  }
  put(k, runs) {
    const set = this.sets[k];
    runs.forEach(([a, b], i) => {
      const o = (set[i] ??= this.mesh(this.from(0), k > 0));
      o.geometry = this.from(a);
      o.geometry.instanceCount = o.houses = b - a;
      o.visible = true;
    });
    for (let i = runs.length; i < set.length; i++) set[i].visible = false;
  }
  hide() {
    for (const o of this.sets[0]) o.visible = false;
  }
  // every house, for who looks at the cell from above (js/cut.js)
  all() {
    this.whole.instanceCount = this.n[GROUPS - 1];
    return this.whole;
  }
  free() {
    for (const s of this.sets) for (const o of s) o.removeFromParent();
    for (const g of this.shapes.values()) g.dispose();
  }
}

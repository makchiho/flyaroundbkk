// Everything of the railway, the piers and the airfields that stands still, in one mesh: pieces come and go with the eye, each in its own
// stretch of one big buffer, so that kilometres of track cost a single draw call.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { material, caster, pane } from './skin.js';
import { K } from './kinds.js';
const KINDS = [['position', Float32Array, 3], ['normal', Int8Array, 4, true], ['aC', Uint8Array, 4, true], ['aK', Uint8Array, 4], ['aS', Float32Array, 2]]; // prettier-ignore
const stills = [];
export class Still {
  // room for so many corners and triangles at most. The buffers begin small, grow with what is put in, and go a while after the last piece has gone
  constructor(corners, tris, { shade = true, name = 'transit still' } = {}) {
    this.most = [corners, tris * 3];
    this.room = [0, 0]; // as much as there is now
    stills.push(this);
    this.anchor = new THREE.Vector3();
    this.pieces = new Map();
    this.free = [[], []]; // of corners and of the index: [from, how many], in order
    const g = (this.geo = new THREE.BufferGeometry());
    this.at = null; // the buffers themselves, see grow()
    this.meshes = [];
    const mesh = (m, scene, order) => {
      const o = new THREE.Mesh(g, m);
      o.frustumCulled = false;
      o.matrixAutoUpdate = false;
      o.name = name;
      o.renderOrder = order;
      o.visible = false;
      scene.add(o);
      this.meshes.push(o);
    };
    mesh(material(false), E.scene, 0);
    if (shade) mesh(caster(false), E.shadowScene, 0);
    // panes have an index of their own and are few: a small mesh for each piece that has any
    this.name = name;
  }
  // room for so many more corners and entries of the index, however the free places lie
  grow(...need) {
    const was = this.room,
      room = was.map((r, i) => (this.find(i, need[i]) >= 0 ? r : Math.min(this.most[i], Math.max(Math.ceil(r * 1.6), r + need[i], this.most[i] >> 4)))); // prettier-ignore
    if (room.every((r, i) => r === was[i])) return;
    const g = this.geo,
      old = this.at,
      list = g.index?.array;
    g.dispose(); // what the card has of them
    this.at = {};
    for (const [k, A, n, norm] of KINDS) {
      const a = new THREE.BufferAttribute(new A(room[0] * n), n, norm).setUsage(THREE.DynamicDrawUsage);
      if (old) a.array.set(old[k].array);
      g.setAttribute(k, (this.at[k] = a));
    }
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(room[1]), 1).setUsage(THREE.DynamicDrawUsage));
    if (list) g.index.array.set(list);
    for (const p of this.pieces.values()) if (p.pane) for (const k in this.at) p.pane.geometry.setAttribute(k, this.at[k]);
    this.room = room;
    room.forEach((r, i) => r > was[i] && this.give(i, was[i], r - was[i]));
  }
  close() {
    const g = this.geo;
    g.dispose();
    for (const k in this.at) g.deleteAttribute(k);
    g.setIndex(null);
    this.at = null;
    this.room = [0, 0];
    this.free = [[], []];
  }
  // is there a piece with writing on it within r metres of x, z?
  says(x, z, r) {
    for (const p of this.pieces.values())
      if (p.words && Math.hypot(p.dx + this.anchor.x - x, p.dz + this.anchor.z - z) < r) return true;
    return false;
  }
  // the smallest free place that will do
  find(which, n) {
    const F = this.free[which];
    let best = -1;
    for (let i = 0; i < F.length; i++) if (F[i][1] >= n && (best < 0 || F[i][1] < F[best][1])) best = i;
    return best;
  }
  take(which, n) {
    const F = this.free[which],
      best = this.find(which, n);
    if (best < 0) return -1;
    const at = F[best][0];
    F[best][0] += n;
    F[best][1] -= n;
    if (!F[best][1]) F.splice(best, 1);
    return at;
  }
  give(which, at, n) {
    const F = this.free[which];
    let i = 0;
    while (i < F.length && F[i][0] < at) i++;
    F.splice(i, 0, [at, n]);
    if (i + 1 < F.length && at + n === F[i + 1][0]) ((F[i][1] += F[i + 1][1]), F.splice(i + 1, 1));
    if (i && F[i - 1][0] + F[i - 1][1] === F[i][0]) ((F[i - 1][1] += F[i][1]), F.splice(i, 1));
  }
  // a: the arrays of a Shape and how many corners it has (at), built around x, y, z of the scene
  add(key, a, x, y, z) {
    this.remove(key);
    const n = a.at,
      solid = [],
      clear = [];
    if (!n) return true;
    for (let i = 0; i < a.index.length; i += 3)
      (a.aK[a.index[i] * 4] >= K.pane && a.aK[a.index[i] * 4] < K.gone ? clear : solid).push(
        a.index[i],
        a.index[i + 1],
        a.index[i + 2],
      );
    this.grow(n, solid.length);
    const v = this.take(0, n),
      i = v < 0 ? -1 : this.take(1, solid.length);
    if (i < 0) {
      if (v >= 0) this.give(0, v, n);
      return false;
    }
    if (!this.pieces.size) this.anchor.set(Math.round(x), 0, Math.round(z));
    const dx = x - this.anchor.x,
      dy = y,
      dz = z - this.anchor.z,
      P = this.at.position.array;
    for (let q = 0; q < n; q++) {
      P[(v + q) * 3] = a.position[q * 3] + dx;
      P[(v + q) * 3 + 1] = a.position[q * 3 + 1] + dy;
      P[(v + q) * 3 + 2] = a.position[q * 3 + 2] + dz;
    }
    for (const k of ['normal', 'aC', 'aK', 'aS']) this.at[k].array.set(a[k], v * this.at[k].itemSize);
    const I = this.geo.index;
    for (let q = 0; q < solid.length; q++) I.array[i + q] = solid[q] + v;
    for (const k in this.at) this.mark(this.at[k], v * this.at[k].itemSize, n * this.at[k].itemSize);
    this.mark(I, i, solid.length);
    const piece = { v, n, i, m: solid.length, dx, dz, words: wordy(a) };
    if (clear.length) {
      const g = new THREE.BufferGeometry();
      for (const k in this.at) g.setAttribute(k, this.at[k]);
      g.setIndex(new THREE.BufferAttribute(new Uint32Array(clear.map((c) => c + v)), 1));
      const o = (piece.pane = new THREE.Mesh(g, pane(false)));
      o.frustumCulled = false;
      o.matrixAutoUpdate = false;
      o.renderOrder = 6;
      o.name = this.name + ' glass';
      E.scene.add(o);
    }
    this.pieces.set(key, piece);
    this.settle();
    return true;
  }
  mark(a, from, n) {
    a.addUpdateRange(from, n);
    a.needsUpdate = true;
    a.onUploadCallback = () => a.clearUpdateRanges();
  }
  has(key) {
    return this.pieces.has(key);
  }
  remove(key) {
    const p = this.pieces.get(key);
    if (!p) return;
    this.pieces.delete(key);
    this.geo.index.array.fill(0, p.i, p.i + p.m);
    this.mark(this.geo.index, p.i, p.m);
    this.give(0, p.v, p.n);
    this.give(1, p.i, p.m);
    if (p.pane) {
      E.scene.remove(p.pane);
      // the corners belong to the whole: only the index goes
      p.pane.geometry.setIndex(null);
      for (const k in this.at) p.pane.geometry.deleteAttribute(k);
      p.pane.geometry.dispose();
    }
    this.settle();
    if (!this.pieces.size) this.since = performance.now();
  }
  clear() {
    for (const k of [...this.pieces.keys()]) this.remove(k);
  }
  shift(dx, dz) {
    this.anchor.x += dx;
    this.anchor.z += dz;
    this.settle();
  }
  settle() {
    let end = 0;
    for (const p of this.pieces.values()) end = Math.max(end, p.i + p.m);
    this.geo.setDrawRange(0, end);
    this.tris = end / 3;
    const put = (o) => {
      o.matrix.makeTranslation(this.anchor.x, this.anchor.y, this.anchor.z);
      o.matrixWorldNeedsUpdate = true;
    };
    for (const o of this.meshes) {
      put(o);
      o.visible = end > 0;
    }
    for (const p of this.pieces.values()) if (p.pane) put(p.pane);
  }
}
/** is there writing on it, from the sheet of text.js? */
export const wordy = (a) => {
  for (let i = 0; i < a.aK.length; i += 4) if (a.aK[i] === K.text) return true;
  return false;
};
/** now and then: whoever has been empty for `ms` gives its memory back */
export function rest(ms) {
  for (const s of stills) if (s.at && !s.pieces.size && performance.now() - s.since > ms) s.close();
}
export const says = (x, z, r) => stills.some((s) => s.says(x, z, r));

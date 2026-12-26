// The modelling kit of the street traffic, for vehicles whose parts move: every vertex also knows which part it belongs to, and the
// vertex shader turns each part by a matrix of its own (skin.js). One draw call for the body, one for what is inside, one for the glass.
import * as THREE from 'three';
import { Mesh } from '../../traffic/mesh.js';
const N = 12;
export const PART = {
  body: 0,
  w0: 1, // wheels in the order of the numbers in vehicles-specs.js
  w1: 2,
  w2: 3,
  w3: 4,
  fork: 5, // handlebar and all that turns with it; an outboard engine or the long shaft of a boat
  rim: 6, // steering wheel
  doorR: 7,
  doorL: 8,
  speed: 9, // needles
  revs: 10,
  crank: 11, // of a bicycle
  pedalL: 12,
  pedalR: 13,
  wipe0: 14,
  wipe1: 15,
};
const OTHER = { [PART.doorR]: PART.doorL, [PART.doorL]: PART.doorR };
export class Parts extends Mesh {
  constructor(room) {
    super(room);
    this.g = new Uint8Array(room || 6000);
    this.grp = 0;
  }
  vert(...a) {
    const i = super.vert(...a);
    if (i >= this.g.length) {
      const g = new Uint8Array(this.g.length * 2);
      g.set(this.g);
      this.g = g;
    }
    this.g[i] = this.grp;
    return i;
  }
  reflect(v0, f0) {
    const n = this.nv;
    super.reflect(v0, f0);
    while (this.nv > this.g.length) {
      const g = new Uint8Array(this.g.length * 2);
      g.set(this.g);
      this.g = g;
    }
    for (let i = v0; i < n; i++) this.g[n + i - v0] = OTHER[this.g[i]] ?? this.g[i];
  }
  // whatever f makes belongs to this part
  of(part, f) {
    const was = this.grp;
    this.grp = part;
    f(this);
    this.grp = was;
    return this;
  }
  pos(i) {
    const o = i * N;
    return [this.v[o], this.v[o + 1], this.v[o + 2]];
  }
  mat_(i) {
    return this.v[i * N + 9] % 32;
  }
  // every triangle: f([a, b, c] vertex numbers, kind) -> keep it or not; what is not kept is handed to `rest`, if there is one
  sift(f, rest) {
    let n = 0;
    const map = new Map();
    for (let k = 0; k < this.ni; k += 3) {
      const t = [this.i[k], this.i[k + 1], this.i[k + 2]];
      if (f(t, this.mat_(t[0]))) {
        this.i[n] = t[0];
        this.i[n + 1] = t[1];
        this.i[n + 2] = t[2];
        n += 3;
      } else if (rest) rest.face(...t.map((i) => map.get(i) ?? (map.set(i, rest.take(this, i)), map.get(i))));
    }
    this.ni = n;
    return this;
  }
  // a vertex of another mesh, copied
  take(from, i, part = from.g[i]) {
    const o = i * N,
      v = from.v,
      j = super.vert(v[o], v[o + 1], v[o + 2], v[o + 3], v[o + 4], v[o + 5], v[o + 10], v[o + 11]);
    if (j >= this.g.length) {
      const g = new Uint8Array(this.g.length * 2);
      g.set(this.g);
      this.g = g;
    }
    const q = j * N;
    for (let k = 6; k < 10; k++) this.v[q + k] = v[o + k];
    this.g[j] = part;
    return j;
  }
  // Cuts triangles along the line where side(p) is 0: only those the filter lets through. The kinds and numbers of a cut edge are mixed.
  cut(side, filter) {
    const n = this.ni,
      out = [];
    const between = (a, b, t) => {
      const i = this.take(this, a),
        o = i * N,
        q = b * N;
      for (const k of [0, 1, 2, 3, 4, 5, 10, 11]) this.v[o + k] += (this.v[q + k] - this.v[o + k]) * t;
      const l = Math.hypot(this.v[o + 3], this.v[o + 4], this.v[o + 5]) || 1;
      for (const k of [3, 4, 5]) this.v[o + k] /= l;
      return i;
    };
    for (let k = 0; k < n; k += 3) {
      const t = [this.i[k], this.i[k + 1], this.i[k + 2]];
      if (!filter(t, this.mat_(t[0]))) {
        out.push(...t);
        continue;
      }
      const d = t.map((i) => side(this.pos(i))),
        up = d.map((x) => x > 0),
        many = up.filter(Boolean).length;
      if (many === 0 || many === 3 || d.some((x) => Math.abs(x) < 1e-5)) {
        out.push(...t);
        continue;
      }
      const j = up.findIndex((x) => x === (many === 1)), // the one on its own
        [a, b, c] = [t[j], t[(j + 1) % 3], t[(j + 2) % 3]],
        [da, db, dc] = [d[j], d[(j + 1) % 3], d[(j + 2) % 3]],
        p = between(a, b, da / (da - db)),
        q = between(a, c, da / (da - dc));
      out.push(a, p, q, p, b, c, p, c, q);
    }
    this.i = new Uint32Array(Math.max(out.length * 2, 600));
    this.i.set(out);
    this.ni = out.length;
    return this;
  }
  // gives the triangles that f picks to a part
  assign(part, f) {
    const map = new Map(),
      n = this.ni;
    for (let k = 0; k < n; k += 3) {
      const t = [this.i[k], this.i[k + 1], this.i[k + 2]];
      if (!f(t, this.mat_(t[0]))) continue;
      for (let e = 0; e < 3; e++) {
        const i = t[e];
        if (!map.has(i)) map.set(i, this.take(this, i, part));
        this.i[k + e] = map.get(i);
      }
    }
    return this;
  }
  mid(t) {
    const p = t.map((i) => this.pos(i));
    return [0, 1, 2].map((k) => (p[0][k] + p[1][k] + p[2][k]) / 3);
  }
  geo() {
    const g = super.geo();
    g.setAttribute('aG', new THREE.BufferAttribute(this.g.slice(0, this.nv), 1));
    return g;
  }
}

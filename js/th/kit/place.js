// One place while it stands: everything build(P) asks for goes through here. Models are worked out in small jobs between the pictures: all
// parts at their simplest at once, in one mesh for the distance, and each part again in full as the eye comes near, given back when it leaves.
import * as THREE from 'three';
import * as E from '../../engine.js';
import { from, later, places as jobsOf } from '../../hooks.js';
import { land } from '../../land/index.js';
import * as solid from '../../play/solid.js';
import { addLamps, dropLamps } from '../../lights.js';
import { plant, uproot } from '../../trees.js';
import * as people from '../../mod/people.js';
import { toScene } from '../../land/frame.js';
import { site } from '../site.js';
import { Shape } from './mesh.js';
import { CHUNKS, materials } from './shade.js';
import { solids } from './solids.js';
import { Signs } from './signs.js';
import * as grounds from './grounds.js';
const RAD = Math.PI / 180,
  { min, max, hypot, abs, floor, ceil } = Math;
const phone = matchMedia('(pointer:coarse)').matches;
const isGen = (o) => o && typeof o.next === 'function';
/** buffers of a shape for the graphics card */
export function geometry(g, box = g.bounds()) {
  const { index, ...A } = g.arrays(),
    q = new THREE.BufferGeometry();
  for (const k in A) q.setAttribute(k, new THREE.BufferAttribute(...A[k]));
  q.setIndex(new THREE.BufferAttribute(index, 1));
  const c = new THREE.Vector3((box[0] + box[3]) / 2, (box[1] + box[4]) / 2, (box[2] + box[5]) / 2);
  q.boundingSphere = new THREE.Sphere(c, hypot(box[3] - box[0], box[4] - box[1], box[5] - box[2]) / 2 + 0.5);
  q.boundingBox = new THREE.Box3(new THREE.Vector3(...box.slice(0, 3)), new THREE.Vector3(...box.slice(3)));
  return E.frugal(q);
}
// a row of copies() as the shader takes it
const copyOf = ([x, y, z, turn = 0, size = 1, colour, age = 0], i) => {
  const s = typeof size === 'number' ? [size, size, size] : size,
    k = colour === undefined ? [1, 1, 1] : [(colour >> 16) & 255, (colour >> 8) & 255, colour & 255].map((q) => q / 255);
  return { p: [x, y, z], big: max(...s), v: [x, y, z, turn * RAD, ...s, ((i * 0.6180339) % 1) * 0.999, ...k, age] };
};
const gap = (b, x, y, z) => hypot(max(b[0] - x, 0, x - b[3]), max(b[1] - y, 0, y - b[4]), max(b[2] - z, 0, z - b[5]));
export class Place {
  constructor(spec, { flat = false } = {}) {
    this.spec = spec;
    this.id = 'th:' + spec.id;
    this.site = site(spec);
    this.flat = flat; // a level lawn instead of the land, for the viewer
    this.small = phone;
    this.parts = [];
    this.sets = [];
    this.movers = [];
    this.ticks = [];
    this.rows = { lamps: [], trees: [], people: [], sounds: [], points: [] };
    this.extra = []; // solids by hand
    this.meshes = new Set();
    this.look = materials();
    this.signs = new Signs();
    this.level = null; // viewer: everything at this level whatever the distance
    this.eye = [0, 1e6, 0];
    this.clock = 0;
    this.state = 'new';
    this.tally = { far: 0, near: 0, parts: 0 };
    this.node = new THREE.Matrix4();
    this.settle();
  }
  // ---- where ----
  settle() {
    const [x, z] = toScene(this.site.E, this.site.N);
    this.at = [x, z];
    this.y0 = this.flat ? 0 : land.at(x, z);
    this.node.makeRotationY(this.site.turn).setPosition(x, this.y0, z);
    jobsOf.set(this.id, [[x, -z]]);
  }
  toScene(x, z) {
    const { c, s } = this.site;
    return [this.at[0] + x * c + z * s, this.at[1] - x * s + z * c];
  }
  toLocal(X, Z) {
    const { c, s } = this.site,
      x = X - this.at[0],
      z = Z - this.at[1];
    return [x * c - z * s, x * s + z * c];
  }
  /** height of the ground there, pads included, over the zero of the place */
  ground = (x, z) => (this.flat ? 0 : land.at(...this.toScene(x, z)) - this.y0);
  // ---- what build() may ask for ----
  /** a piece of the place: f(g) draws it, once for each level. o: near, close: metres at which the finer models come; solid: false = nothing to bump into */
  part(name, o, f) {
    if (typeof o === 'function') [o, f] = [{}, o];
    if (this.parts.length >= CHUNKS)
      throw new Error(`${this.id}: more than ${CHUNKS} parts; put small things together or use copies`);
    const p = {
      name,
      k: this.parts.length,
      near: 240,
      close: 26,
      solid: true,
      reach: 5,
      ...o,
      f,
      s: 0,
      box: null,
      m: [null, null, null],
      state: [2, 0, 0],
    };
    this.parts.push(p);
    return p;
  }
  /** many of the same: model(g) at 0, 0, 0; rows [x, y, z, turn = 0, size = 1 or [x, y, z], colour, age]. o: near, close, far: metres, for a thing of size 1 */
  copies(name, o, model, rows) {
    if (typeof o === 'function') [rows, model, o] = [model, o, {}];
    const c = { name, near: 60, close: 0, far: 900, solid: false, ...o, model, rows: [...rows], lists: [], at: null };
    // changes one of them while the place stands; all that changed is written once, at the next picture
    c.set = (i, row) => {
      c.rows[i] = row;
      if (!c.a) return;
      c.a[i] = copyOf(row, i);
      c.at = null;
    };
    this.sets.push(c);
    return c;
  }
  /** f(dt, eye, time) before every picture while the place stands; eye: { x, y, z } in metres of the place */
  tick(f) {
    this.ticks.push(f);
  }
  /** something that moves by itself: move(o, t, dt) sets o.position and o.rotation (a THREE.Object3D). o: at: [x, y, z], far: metres at which it is left out */
  moves(name, o, model, move) {
    const m = { name, at: [0, 0, 0], far: 400, ...o, model, move, o: new THREE.Object3D(), mesh: null };
    m.o.position.set(...m.at);
    this.movers.push(m);
    return m;
  }
  /** a lamp: a pool of light round it after dark and a point to be seen from afar. strength 1: a street lamp */
  lamp(x, y, z, strength = 0.4, colour = 0xffc27a, o = {}) {
    this.rows.lamps.push({ x, y, z, s: strength, c: colour, r: o.r ?? 5 + 9 * strength, spark: o.spark !== false });
  }
  /** colour of the floodlights that g.lit() is lit with, their strength, and how high they reach in metres */
  flood(colour = 0xffb866, strength = 1, height = 14) {
    const c = new THREE.Color(colour);
    this.look.u.uFlood.value.set(c.r * strength, c.g * strength, c.b * strength, height);
  }
  /** rain rain2 fig tamarind mango angsana shrub mast flame shower trumpet frangipani bamboo coconut royal banana. wide: 0 to 7, 4 is usual */
  tree(kind, x, z, height, { turn = Math.random() * 360, lamp = 6, wide = 4 } = {}) {
    this.rows.trees.push([kind, x, z, height, turn, lamp, wide]);
  }
  /** people who stand about; turn: all look that way (0 is towards +z, 90 towards +x). y: over the zero of the place, else on the ground */
  crowd(x, z, n, radius = 3, { y, turn } = {}) {
    this.rows.people.push({ is: 'crowd', x, z, n, radius, y, turn });
  }
  /** people sitting: rows of [x, y, z, turn] */
  seat(rows) {
    this.rows.people.push({ is: 'seat', rows });
  }
  /** people walking to and fro along points [x, z] or [x, y, z] */
  walk(points, { width = 2.5, perMetre = 0.15 } = {}) {
    this.rows.people.push({
      is: 'walk',
      points: points.map((p) => (p.length > 2 ? p : [p[0], undefined, p[1]])),
      width,
      perMetre,
    });
  }
  /** lettering: draws a board w metres wide, its lower middle at 0, 0, 0 of the frame in use, facing +z. lines: ['ข้าวซอย', 'KHAO SOI'] */
  sign(g, lines, w, h, o = {}) {
    return this.signs.board(g, lines, w, h, o);
  }
  /** something to hear: kind is one of the sounds the game knows ('bell', 'chant', 'market', 'water', 'drum', 'birds'...), r: metres it carries */
  sound(kind, x, y, z, { r = 40, gain = 1, every = 0 } = {}) {
    this.rows.sounds.push({ kind, x, y, z, r, gain, every });
  }
  /** something to find or to do: { id, name, local, x, y, z, r, about, kind: 'view' | 'shrine' | 'food' | 'door' ... } */
  point(o) {
    this.rows.points.push({ r: 3, kind: 'view', y: this.ground(o.x, o.z), ...o });
  }
  /** solids by hand: { boxes: [[x, z, turn, half length, half width, y0, y1]], walls: [[ax, az, bx, bz, y0, y1]], posts: [[x, z, r, y0, y1]], floors: [[[x, y, z], [], []]] } */
  bump(o) {
    this.extra.push(o);
  }
  // on the land as it lies: see grounds.js
  paving = (g, plan, o) => grounds.paving(this, g, plan, o);
  path = (g, line, width, o) => grounds.path(this, g, line, width, o);
  basin = (g, plan, y, o) => grounds.basin(this, g, plan, y, o);
  steps = (g, o) => grounds.steps(this, g, o);
  scatter = (plan, every, f, o) => grounds.scatter(this, plan, every, f, o);
  // ---- life ----
  later(f) {
    from(this.id, () =>
      later(() => {
        if (this.state !== 'gone') f();
      }),
    );
  }
  // runs what may be a generator a step at a time, one job each
  run(o, done) {
    if (!isGen(o)) return done(o);
    const step = () => {
      const t = performance.now();
      let r;
      do r = o.next();
      while (!r.done && performance.now() - t < 2.5);
      r.done ? done(r.value) : this.later(step);
    };
    step();
  }
  begin(build) {
    this.state = 'build';
    this.later(() =>
      this.run(build(this), () => {
        const g = new Shape(0),
          todo = [...this.parts];
        const next = () => {
          const p = todo.shift();
          if (!p) return this.stand(g);
          const n = g.n;
          g.part = p.k;
          g.push();
          this.run(p.f(g), () => {
            while (g.st.length) g.pop();
            p.box = g.bounds(n);
            if (g.n === n) p.box = [0, 0, 0, 0, 0, 0];
            this.later(next);
          });
        };
        next();
      }),
    );
  }
  mesh(q, level, inst, own, key, ro = 0) {
    const a = new THREE.Mesh(q, this.look.mat(level, inst, false, own, key));
    a.name = this.id;
    a.renderOrder = ro;
    E.scene.add(a);
    return this.pose(a);
  }
  // casts shadows; all: for the coarse maps far from the eye, where every part is drawn at its simplest
  caster(q, level, inst, own, key, test) {
    const b = new THREE.Mesh(q, this.look.mat(level, inst, true, own, key));
    b.name = this.id;
    if (test) b.cast = test;
    E.shadowScene.add(b);
    return this.pose(b);
  }
  pose(m) {
    m.matrixAutoUpdate = false;
    m.matrix.copy(this.node);
    m.matrixWorld.copy(this.node);
    m.matrixWorldNeedsUpdate = true;
    this.meshes.add(m);
    return m;
  }
  gone(...list) {
    for (const m of list) {
      if (!m) continue;
      m.removeFromParent();
      this.meshes.delete(m);
    }
  }
  stand(g) {
    const t = this.signs.texture();
    if (t) this.look.u.tSign.value = t;
    if (g.i) {
      const q = geometry(g);
      this.far = [
        this.mesh(q, 0, false),
        this.caster(q, 0, false, undefined, '', (tx) => tx < 0.5),
        this.caster(q, -1, false, undefined, '', (tx) => tx >= 0.5),
      ];
      this.tally.far = g.tris;
    }
    this.tally.parts = this.parts.length;
    this.pools();
    for (const c of this.sets) this.later(() => this.cast(c));
    for (const m of this.movers) this.later(() => this.mover(m));
    this.later(() => this.people());
    this.state = 'on';
    E.shadowsDirty();
  }
  // the lamps of the place as a map seen from above: colour, and in alpha the height of the ground they shine on
  pools() {
    const L = this.rows.lamps;
    if (!L.length) return;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; // prettier-ignore
    for (const l of L) {
      const r = l.r * 1.6;
      x0 = min(x0, l.x - r);
      x1 = max(x1, l.x + r);
      z0 = min(z0, l.z - r);
      z1 = max(z1, l.z + r);
    }
    const step = max(0.75, max(x1 - x0, z1 - z0) / 512), w = ceil((x1 - x0) / step) + 2, h = ceil((z1 - z0) / step) + 2, a = new Float32Array(w * h * 4), t = new Float32Array(w * h).fill(1e-9); // prettier-ignore
    for (const l of L) {
      const c = new THREE.Color(l.c), r = l.r * 1.6, y = this.under(l); // prettier-ignore
      for (let j = max(0, floor((l.z - r - z0) / step)); j < min(h, ceil((l.z + r - z0) / step)); j++)
        for (let i = max(0, floor((l.x - r - x0) / step)); i < min(w, ceil((l.x + r - x0) / step)); i++) {
          const d = hypot(x0 + (i + 0.5) * step - l.x, z0 + (j + 0.5) * step - l.z) / l.r, e = max(0, 1 - d / 1.6), f = ((e * e) / (0.35 + d * d * 2.2)) * (0.5 + l.s), k = j * w + i; // prettier-ignore
          a[k * 4] += c.r * f;
          a[k * 4 + 1] += c.g * f;
          a[k * 4 + 2] += c.b * f;
          a[k * 4 + 3] += y * (f + 1e-6);
          t[k] += f + 1e-6;
        }
    }
    const o = new Uint16Array(a.length), H = THREE.DataUtils.toHalfFloat; // prettier-ignore
    for (let k = 0; k < t.length; k++) {
      for (let e = 0; e < 3; e++) o[k * 4 + e] = H(a[k * 4 + e]);
      o[k * 4 + 3] = H(a[k * 4 + 3] / t[k]);
    }
    const q = new THREE.DataTexture(o, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
    q.minFilter = q.magFilter = THREE.LinearFilter;
    q.needsUpdate = true;
    this.look.u.tPool.value = q;
    this.look.u.uPool.value.set(x0, z0, 1 / (w * step), 1 / (h * step));
  }
  // the floor a lamp hangs over: the ground, or a terrace not far below it
  under(l) {
    const y = this.ground(l.x, l.z);
    return l.y - y > 7 ? l.y - 4 : y;
  }
  // all that is not a mesh of ours stands in scene metres: said again after each move of the frame. Keys stay, so nothing is doubled
  furnish() {
    const { lamps, trees } = this.rows,
      id = this.id;
    dropLamps(id);
    const L = lamps.filter((l) => l.spark);
    if (L.length)
      addLamps(id, L.map((l) => ((p) => [p[0], l.y + this.y0, p[1], l.s])(this.toScene(l.x, l.z)))); // prettier-ignore
    uproot(id);
    if (trees.length) {
      const y0 = this.y0;
      plant(
        id,
        trees.map(([kind, x, z, h, turn, lamp, wide]) => {
          const [X, Z] = this.toScene(x, z);
          return [X, Z, h, kind, this.site.turn + turn * RAD, lamp, wide];
        }),
        { ground: (X, Z) => (this.flat ? y0 : land.at(X, Z)) },
      );
    }
    this.solids();
  }
  people() {
    const id = this.id, T = (turn) => { const a = turn * RAD + this.site.turn; return Math.atan2(-Math.cos(a), Math.sin(a)); },
      Y = (x, y, z) => (y ?? this.ground(x, z)) + this.y0, at = (x, y, z) => { const [X, Z] = this.toScene(x, z); return [X, -Z, Y(x, y, z)]; }; // prettier-ignore
    people.remove(id);
    for (const p of this.rows.people) {
      const few = this.small ? 0.5 : 1;
      if (p.is === 'seat') people.seat(id, p.rows.map(([x, y, z, t = 0]) => [...at(x, y, z), T(t)])); // prettier-ignore
      if (p.is === 'crowd')
        people.crowd(
          id,
          ...at(p.x, p.y, p.z),
          max(1, Math.round(p.n * few)),
          p.radius,
          p.turn === undefined ? undefined : T(p.turn),
        );
      if (p.is === 'walk') people.walkway(id, p.points.map((q) => at(...q)), { width: p.width, perMetre: p.perMetre * few }); // prettier-ignore
    }
  }
  // what you bump into, part by part as their near models come
  solids(p) {
    const put = (name, o) => {
      const { c, s } = this.site;
      (void c, s);
      solid.add(`${this.id}:${name}`, { x: this.at[0], y: this.y0, z: this.at[1], yaw: this.site.turn, ...o });
    };
    if (p) return put(p.name, p.hits);
    const flat = (k, n) => new Float32Array(this.extra.flatMap((o) => (o[k] || []).flat(k === 'floors' ? 2 : 1)));
    if (this.extra.length) {
      const floors = flat('floors');
      put('by hand', {
        walls: flat('walls'),
        posts: flat('posts'),
        boxes: flat('boxes'),
        floors,
        kinds: new Uint8Array(floors.length / 9),
        box: null,
      });
    }
    for (const q of this.parts) if (q.hits) put(q.name, q.hits);
  }
  /** the frame of the scene has moved, or the land has come */
  moved() {
    this.settle();
    for (const m of this.meshes) this.pose(m);
    if (this.state !== 'on') return;
    this.furnish();
    this.people();
  }
  // models of a part for near by (1) and very near (2)
  refine(p, level) {
    p.state[level] = 1;
    this.later(() => {
      const g = new Shape(level);
      g.part = p.k;
      this.run(p.f(g), () => {
        if (p.state[level] !== 1) return;
        const make = () => {
          p.state[level] = 2;
          if (!g.i) return;
          const q = geometry(g);
          p.m[level] = [
            this.mesh(q, level, false),
            ...(level === 1 ? [this.caster(q, 1, false, undefined, '', (tx) => tx < 0.5)] : []),
          ];
          p.tris = g.tris;
          this.tally.near += g.tris;
        };
        if (level === 1 && p.solid && !p.hits)
          this.later(() => {
            const o = solids(g, { reach: 1e9 });
            p.hits = o.walls.length + o.floors.length ? o : null;
            if (p.hits) this.solids(p);
            this.later(make);
          });
        else this.later(make);
      });
    });
  }
  coarsen(p, level) {
    p.state[level] = 0;
    const m = p.m[level];
    if (!m) return;
    m[0].geometry.dispose();
    this.gone(...m);
    p.m[level] = null;
    if (level === 1 && p.hits) {
      solid.remove(`${this.id}:${p.name}`);
      p.hits = null;
    }
  }
  // ---- copies ----
  cast(c) {
    c.a = c.rows.map(copyOf);
    const near = c.near * (this.small ? 0.6 : 1), close = c.close * (this.small ? 0.6 : 1); // prettier-ignore
    c.r = [near, near * 1.12, close, close * 1.12];
    c.own = {
      uReach: { value: new THREE.Vector4(near, near * 1.12, close || -2, (close || -2) + max(0.01, close * 0.12)) },
      uEnd: { value: c.far },
    };
    for (const level of c.close ? [0, 1, 2] : [0, 1]) {
      const g = new Shape(level, c.small?.[level]);
      c.model(g);
      if (!g.i) continue;
      const n = c.a.length, q = geometry(g), t = new THREE.InstancedBufferGeometry(); // prettier-ignore
      for (const k in q.attributes) t.setAttribute(k, q.attributes[k]);
      t.setIndex(q.index);
      const data = ['iA', 'iB', 'iC'].map((k) => {
        const b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
        b.setUsage(THREE.DynamicDrawUsage);
        t.setAttribute(k, b);
        return b;
      });
      t.instanceCount = 0;
      const b = g.bounds(),
        r = hypot(max(-b[0], b[3]), max(-b[2], b[5]));
      t.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
      const m = [
        this.mesh(t, level, true, c.own, c.name),
        ...(level < 2 ? [this.caster(t, level, true, c.own, c.name, (tx) => tx < 0.5 && !!t.instanceCount)] : []),
      ];
      if (level === 0)
        m.push(this.caster(t, -1, true, c.own, c.name, (tx) => tx >= 0.5 && (b[4] - b[1]) * 1 > tx * 1.5 && !!t.instanceCount));
      c.lists[level] = { t, data, m, r, tris: g.tris };
      if (level === 1 && c.solid) c.hits = solids(g);
    }
    if (c.hits) this.stamp(c);
    c.at = null;
  }
  // the solids of all copies in one go
  stamp(c) {
    const W = [], F = [], K = [], { walls, floors, kinds } = c.hits; // prettier-ignore
    for (const {
      v: [x, y, z, a, sx, sy, sz],
    } of c.a) {
      // prettier-ignore
      const q = Math.cos(a), r = Math.sin(a), at = (X, Z) => [x + X * sx * q + Z * sz * r, z + Z * sz * q - X * sx * r]; // prettier-ignore
      for (let i = 0; i < walls.length; i += 6)
        W.push(...at(walls[i], walls[i + 1]), ...at(walls[i + 2], walls[i + 3]), y + walls[i + 4] * sy, y + walls[i + 5] * sy);
      for (let i = 0; i < floors.length; i += 3)
        ((p) => F.push(p[0], y + floors[i + 1] * sy, p[1]))(at(floors[i], floors[i + 2]));
      K.push(...kinds);
    }
    this.extra.push({ walls: [W], floors: [[F]] });
    this.later(() => this.solids());
  }
  fill(c) {
    const [x, y, z] = this.eye, n = [0, 0, 0], L = c.lists; // prettier-ignore
    for (const o of c.a) {
      let d = hypot(o.p[0] - x, o.p[1] - y, o.p[2] - z) / o.big;
      if (this.level !== null) d = [c.far * 0.5, c.r[2] + 1, 0][this.level];
      const put = (k) => {
        const l = L[k];
        if (!l) return;
        const i = n[k]++ * 4;
        for (let e = 0; e < 3; e++) l.data[e].array.set(o.v.slice(e * 4, e * 4 + 4), i);
      };
      const slack = 3 / o.big;
      if (d < c.far + slack && (d > c.r[0] - slack || !L[1])) put(0);
      if (d < c.r[1] + slack && (!c.close || d > c.r[2] - slack)) put(1);
      if (c.close && d < c.r[3] + slack) put(2);
    }
    L.forEach((l, k) => {
      l.t.instanceCount = n[k];
      for (const b of l.data) {
        b.clearUpdateRanges();
        b.addUpdateRange(0, max(1, n[k]) * 4);
        b.needsUpdate = true;
      }
      for (const m of l.m) m.visible = n[k] > 0;
    });
    c.count = n;
  }
  // ---- moving things ----
  mover(m) {
    const g = new Shape(1);
    m.model(g);
    const q = geometry(g),
      own = { uShow: { value: new Float32Array(CHUNKS).fill(1) } };
    m.mesh = [this.mesh(q, 1, false, own, 'moves'), this.caster(q, 1, false, own, 'moves', (tx) => tx < 0.5)];
  }
  // ---- every picture ----
  update(dt, eye, time) {
    if (this.state !== 'on') return;
    const [x, z] = this.toLocal(eye.x, eye.z),
      y = eye.y - this.y0,
      k = this.small ? 0.55 : 1,
      leap = hypot(x - this.eye[0], y - this.eye[1], z - this.eye[2]) > 60;
    this.eye = [x, y, z];
    this.look.u.uEyeL.value.set(x, y, z);
    if (!this.lived) {
      this.lived = true;
      this.later(() => this.furnish());
    }
    const show = this.look.u.uShow.value;
    for (const p of this.parts) {
      const d = gap(p.box, x, y, z);
      let want = d < p.near * k ? (p.close && d < p.close * k ? 2 : 1) : 0;
      if (this.level !== null) want = this.level;
      if (want >= 1 && !p.state[1]) this.refine(p, 1);
      if (want >= 2 && !p.state[2]) this.refine(p, 2);
      const can = p.state[1] === 2 ? (p.state[2] === 2 ? 2 : 1) : 0,
        s = min(want, can),
        was = p.s;
      p.s = leap || this.level !== null ? s : p.s < s ? min(s, p.s + dt * 1.8) : max(s, p.s - dt * 1.8);
      show[p.k] = p.s;
      if (was < 0.5 !== p.s < 0.5) E.shadowsDirty();
      for (const [l, r] of [
        [1, p.near],
        [2, p.close],
      ])
        // prettier-ignore
        if (p.state[l] === 2 && want < l && p.s <= l - 1 && d > r * k * 1.3 + 8) this.coarsen(p, l);
    }
    for (const f of this.ticks) f(dt, { x, y, z }, time);
    for (const c of this.sets) {
      if (!c.a) continue;
      if (c.at && hypot(c.at[0] - x, c.at[1] - y, c.at[2] - z) < 2.5 && c.was === this.level) continue;
      c.at = [x, y, z];
      c.was = this.level;
      if (this.level !== null)
        c.own.uReach.value.set(...[[-2, -1, -2, -1], [1e5, 2e5, -2, -1], [1e5, 2e5, 1e5, 2e5]][this.level]); // prettier-ignore
      else c.own.uReach.value.set(...c.r.map((r, i) => r || [-2, -1, -2, -1][i]));
      this.fill(c);
    }
    for (const m of this.movers) {
      if (!m.mesh) continue;
      const on = hypot(m.at[0] - x, m.at[1] - y, m.at[2] - z) < m.far;
      for (const q of m.mesh) q.visible = on;
      if (!on) continue;
      m.move(m.o, time, dt);
      m.o.updateMatrix();
      for (const q of m.mesh) {
        q.matrix.multiplyMatrices(this.node, m.o.matrix);
        q.matrixWorld.copy(q.matrix);
      }
    }
  }
  /** is everything there that the eye can see from here? */
  get idle() {
    return (
      this.state === 'on' &&
      this.lived &&
      this.sets.every((c) => c.at) &&
      this.parts.every((p) => p.state[1] !== 1 && p.state[2] !== 1)
    );
  }
  end() {
    this.state = 'gone';
    for (const m of [...this.meshes]) {
      m.geometry.dispose();
      this.gone(m);
    }
    this.look.dispose();
    dropLamps(this.id);
    uproot(this.id);
    people.remove(this.id);
    solid.remove(this.id + ':by hand');
    for (const p of this.parts) if (p.hits) solid.remove(`${this.id}:${p.name}`);
    jobsOf.delete(this.id);
    E.shadowsDirty();
  }
}

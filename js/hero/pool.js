// Small parts for the whole district. A Pool is one small model drawn thousands of times; a Site is a wall, a roof or a corner that owns
// copies of several models. Sites make their rows the first time the eye comes near, and only those in reach and facing the eye are drawn.
// All pools together are one draw call: models and rows lie in two textures, each written once, for nothing here ever moves, and what the eye's
// walk changes is a short list of "these twelve triangles, for that row". The plain shapes that throw the shadows (*box, *drum) are a call each.
import * as THREE from 'three';
import { mat, here, scene, shadowScene, shadowsDirty } from '../engine.js';
import { COMMON } from '../glsl.js';
import { SOLID_VS, SOLID_FS } from './solid.js';
import { v } from './util.js';
import { stale, version, waits, within } from '../sector.js';
import { doze, awake } from '../doze.js';
export const lights = { uLP: v([]), uLC: v([]) };
const DEPTH = 'void main(){gl_FragColor=vec4(1.);}';
const RUN = 36, // corners of a model drawn at a time: a box is one run
  WIDE = 1023, // texels across: three for a row, or for a corner
  HIGH = 4,
  EACH = (WIDE / 3) * HIGH; // rows in a layer
// rows of twelve numbers in a texture. What is added goes to the card by itself, a layer at a time
class Table {
  constructor(layers) {
    this.n = 0;
    this.age = 0; // how often it has been emptied: what was put in before that is gone
    this.t = v(null);
    this.open(layers);
  }
  open(layers) {
    const old = this.t.value,
      a = new Float32Array(layers * EACH * 12);
    if (old) a.set(old.image.data.subarray(0, this.n * 12));
    old?.dispose();
    const t = (this.t.value = new THREE.DataArrayTexture(a, WIDE, HIGH, layers));
    t.type = THREE.FloatType;
    for (let l = 0; l * EACH < this.n; l++) t.addLayerUpdate(l);
    t.needsUpdate = true;
    this.layers = layers;
  }
  /** -> the number of its first row, or -1: no room */
  put(a) {
    const n = a.length / 12,
      at = this.n;
    if (at + n > this.layers * EACH) return -1;
    const t = this.t.value;
    t.image.data.set(a, at * 12);
    this.n += n;
    if (n) for (let l = Math.floor(at / EACH); l * EACH < this.n; l++) t.addLayerUpdate(l);
    t.needsUpdate = true;
    return at;
  }
  /** row i at another height: what a car has run into goes under the ground (js/th/roadside/sets.js) */
  raise(i, y) {
    const t = this.t.value;
    t.image.data[i * 12 + 1] = y;
    t.addLayerUpdate(Math.floor(i / EACH));
    t.needsUpdate = true;
  }
  empty() {
    this.n = 0;
    this.age++;
  }
}
const PARTS_VS = SOLID_VS.replace(
  /attribute vec3 aC;[^]*?#ifdef INST\n[^\n]*\n[^\n]*\n/,
  `
uniform highp sampler2DArray tModels, tRows;
attribute vec4 iD; // its row, the first corner, reach, 1: grow out of the wall
`,
)
  .replace(/uniform vec3 uEye;\n#endif/, 'uniform vec3 uEye;')
  .replace(
    'void main() {',
    `
vec4 texel(highp sampler2DArray t, int i, int k) { return texelFetch(t, ivec3(i % ${WIDE / 3} * 3 + k, i / ${WIDE / 3} % ${HIGH}, i / ${EACH}), 0); }
void main() {
  int c_ = int(iD.y) + int(position.x), r_ = int(iD.x);
  vec4 a_ = texel(tModels, c_, 0), b_ = texel(tModels, c_, 1), d_ = texel(tModels, c_, 2),
    iA = texel(tRows, r_, 0), iB = texel(tRows, r_, 1), iC = texel(tRows, r_, 2);
  vec3 own_ = a_.xyz, out_ = vec3(a_.w, b_.xy), aC = vec3(b_.zw, d_.x);
  float aM = d_.y;
  vec2 aW = d_.zw, uRange = iD.zw;`,
  )
  .replace(/position \* iB/, 'own_ * iB')
  .replace(/\bnormal\b/g, 'out_');
// the one list of all of them
class Parts {
  constructor(small) {
    this.models = new Table(24);
    this.rows = new Table(small ? 32 : 96);
    const g = (this.g = new THREE.InstancedBufferGeometry());
    g.setAttribute(
      'position',
      new THREE.BufferAttribute(
        Float32Array.from({ length: RUN * 3 }, (_, i) => (i % 3 ? 0 : i / 3)),
        3,
      ),
    );
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    this.n = 0;
    this.alloc(4096);
    const u = { tModels: this.models.t, tRows: this.rows.t, ...lights };
    this.mesh = new THREE.Mesh(g, mat(PARTS_VS, COMMON + SOLID_FS, u, { side: 2, defines: { INST: 1 } }));
    this.mesh.renderOrder = -1; // not worth drawing again for the river's mirror
    this.mesh.name = 'hero parts';
    this.mesh.matrixAutoUpdate = this.mesh.visible = false;
    scene.add(here(this.mesh));
  }
  alloc(n) {
    const old = this.arr;
    this.cap = n;
    this.arr = new Float32Array(n * 4);
    if (old) this.arr.set(old);
    this.g.dispose();
    this.buf = new THREE.InstancedInterleavedBuffer(this.arr, 4).setUsage(THREE.DynamicDrawUsage);
    this.g.setAttribute('iD', new THREE.InterleavedBufferAttribute(this.buf, 4, 0));
    delete this.g._maxInstanceCount; // three.js remembers the first length and would draw no more than that
  }
  // a model is wanted for the first time
  model(p) {
    const ix = p.g.index?.array,
      { position: P, normal: N, aC, aM, aW } = p.g.attributes,
      count = ix ? ix.length : P.count,
      o = new Float32Array(Math.ceil(count / RUN) * RUN * 12);
    for (let i = 0; i < count; i++) {
      const k = ix ? ix[i] : i;
      o.set([P.getX(k), P.getY(k), P.getZ(k), N.getX(k), N.getY(k), N.getZ(k), aC.getX(k), aC.getY(k), aC.getZ(k), aM.getX(k), aW.getX(k), aW.getY(k)], i * 12); // prettier-ignore
    }
    while ((p.first = this.models.put(o)) < 0) this.models.open(this.models.layers * 2);
    p.runs = o.length / 12 / RUN;
    p.g = null; // nobody else needs it
  }
  // copy: number of a row
  put(p, row) {
    if (this.n + p.runs > this.cap) this.alloc(this.cap * 2);
    const o = this.arr;
    for (let r = 0, k = this.n * 4; r < p.runs; r++) {
      o[k++] = row;
      o[k++] = p.first + r * RUN;
      o[k++] = p.range;
      o[k++] = p.grow;
    }
    this.n += p.runs;
    p.n++;
  }
  flush(eye, reach) {
    this.g.instanceCount = this.n;
    this.g.boundingSphere.center.copy(eye);
    this.g.boundingSphere.radius = reach + 40;
    this.buf.clearUpdateRanges();
    this.buf.addUpdateRange(0, this.n * 4);
    this.buf.needsUpdate = true;
    this.mesh.visible = this.n > 0;
  }
}
export class Pool {
  // grow: 'out' for parts that sit on a wall (their z is away from it), 'up' for things that stand on something
  // far: a simpler model for copies more than `near` metres away; shade: the plain shape that casts its shadow, 'box' or 'drum',
  // from `lift` of its height up and `slim` of its width
  constructor(name, geo, { range = 300, shade = null, lift = 0, slim = 0.94, grow = 'up', far = null, near = 130 } = {}) {
    Object.assign(this, { name, range, near, shape: shade, lift, slim, n: 0, grow: grow === 'out' ? 1 : 0 });
    this.tris = (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
    geo.computeBoundingBox();
    this.box = geo.boundingBox;
    this.g = geo;
    this.runs = 0; // of its model in the table; none yet
    doze(geo); // until somebody comes within reach of it
    if (far) this.far = new Pool(name + ' (far)', far, { range, grow });
  }
  /** Is its model there? It is opened when it is first asked for */
  ready(parts) {
    if (!this.runs && awake(this.g)) parts.model(this);
    return this.runs > 0;
  }
}
// a plain shape that throws shadows for others
class Shade {
  constructor(name, geo, { range, max }) {
    Object.assign(this, { name, range, max, n: 0 });
    const g = (this.g = new THREE.InstancedBufferGeometry());
    g.setIndex(geo.index);
    for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
    this.tris = geo.index.count / 3;
    this.alloc(256);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), range + 40);
    this.mesh = new THREE.Mesh(
      g,
      mat(SOLID_VS, DEPTH, { uRange: v(new THREE.Vector2(range, 0)) }, { side: 2, defines: { INST: 1 } }),
    );
    this.mesh.grain = 4; // small things: only for the finer shadow maps
    this.mesh.name = name;
    this.mesh.matrixAutoUpdate = this.mesh.visible = false;
    shadowScene.add(here(this.mesh));
  }
  alloc(n) {
    this.cap = n;
    const old = this.arr;
    this.arr = new Float32Array(n * 12);
    if (old) this.arr.set(old);
    this.buf = new THREE.InstancedInterleavedBuffer(this.arr, 12).setUsage(THREE.DynamicDrawUsage);
    ['iA', 'iB', 'iC'].forEach((k, i) => this.g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)));
    delete this.g._maxInstanceCount; // three.js remembers the first length and would draw no more than that
  }
  room(n) {
    if (this.n + n > this.cap && this.cap < this.max) this.alloc(Math.min(this.max, Math.max(this.cap * 2, this.n + n)));
    return this.n + n <= this.cap;
  }
  flush(eye) {
    this.g.instanceCount = this.n;
    this.g.boundingSphere.center.copy(eye);
    this.buf.clearUpdateRanges();
    this.buf.addUpdateRange(0, this.n * 12);
    this.buf.needsUpdate = true;
    this.mesh.visible = this.n > 0;
  }
}
const proxy = {
  box: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
  drum: new THREE.CylinderGeometry(0.5, 0.5, 1, 9, 1).translate(0, 0.5, 0),
};
const SHADE = 420; // reach of the small shadows
export class Field {
  constructor(scale = 1) {
    this.scale = scale; // phones: half the reach
    this.pools = new Map();
    this.sites = [];
    this.at = null;
    this.reach = 0;
    this.todo = this.held = 0; // things left over, and for how many frames
    this.due = []; // sites in reach that are still to be made
    this.shut = new Set(); // pools in reach whose model still sleeps
    this.parts = new Parts(scale < 1);
    for (const k in proxy) {
      const g = proxy[k],
        n = g.attributes.position.count;
      g.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      g.setAttribute('aM', new THREE.BufferAttribute(new Float32Array(n), 1));
      g.setAttribute('aW', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      this.pools.set('*' + k, new Shade('*' + k, g, { range: SHADE * 1.2 * scale, max: 5000 }));
    }
  }
  add(name, geo, o = {}) {
    const p = new Pool(name, geo, { ...o, range: (o.range || 300) * this.scale, near: (o.near || 130) * this.scale });
    this.pools.set(name, p);
    this.reach = Math.max(this.reach, p.range);
    return p;
  }
  get drawn() {
    return [...this.pools.values()].flatMap((p) => (p.far ? [p, p.far] : [p]));
  }
  // make(put): put(name, x, y, height, yaw, sx, sy, sz, color, seed, kind) in plan metres. yaw is the direction of the model's x axis, in radians
  // counter-clockwise from east; its z axis then points to the right of that, which is out of a wall drawn counter-clockwise.
  // n: [east, north] of a wall's face, so walls that look away are skipped; slack: how far the eye may be behind that face
  site({ x, y, h, r, n = null, slack = 1, make, range = 0 }) {
    const s = { x, y: h, z: -y, r, n, slack, make, rows: null, range };
    this.sites.push(s);
    this.at = null;
    return s;
  }
  // those in the set go
  clear(set) {
    this.sites = this.sites.filter((s) => !set.has(s));
    this.at = null;
  }
  fill(s) {
    const L = new Map(),
      put = (name, x, y, h, yaw, sx = 1, sy = 1, sz = 1, c = [0.6, 0.6, 0.6], seed = 0.5, kind = 0) => {
        let a = L.get(name);
        if (!a) L.set(name, (a = []));
        a.push(x, h, -y, yaw, sx, sy, sz, kind, c[0], c[1], c[2], seed);
      };
    s.make(put);
    s.make = null;
    const cast = new Map(); // whose shadows start where
    // shadows of the bigger parts are cast by plain boxes and drums of the same size
    for (const [k, a] of [...L]) {
      const p = this.pools.get(k);
      if (!p) throw new Error('no part called ' + k);
      if (!p.shape) continue;
      const { min, max } = p.box;
      let o = L.get('*' + p.shape);
      if (!o) L.set('*' + p.shape, (o = []));
      cast.set(k, ['*' + p.shape, o.length]);
      for (let i = 0; i < a.length; i += 12) {
        const c = Math.cos(a[i + 3]),
          q = Math.sin(a[i + 3]),
          x = ((min.x + max.x) / 2) * a[i + 4],
          z = ((min.z + max.z) / 2) * a[i + 6];
        o.push(
          a[i] + x * c + z * q,
          a[i + 1] + (min.y + p.lift * (max.y - min.y)) * a[i + 5],
          a[i + 2] - x * q + z * c,
          a[i + 3],
        );
        o.push(
          (max.x - min.x) * a[i + 4] * p.slim,
          (max.y - min.y) * a[i + 5] * (0.97 - p.lift),
          (max.z - min.z) * a[i + 6] * p.slim,
          0,
          0,
          0,
          0,
          0,
        );
      }
    }
    s.rows = [...L].map(([k, a]) => ({ p: this.pools.get(k), a: new Float32Array(a), at: 0, age: -1 })); // at: where in the table, while age is the table's
    for (const own of s.rows) {
      const c = [...cast].find(([k]) => this.pools.get(k) === own.p)?.[1];
      if (c) own.cast = [s.rows.find((q) => q.p === this.pools.get(c[0])).a, c[1]];
    }
  }
  // refill after the eye has moved; ms limits how long new sites may take to make
  update(eye, ms = 2) {
    if (this.at && waits(2)) return;
    const moved = !this.at || stale(this.ver, 2) || this.at.distanceTo(eye) >= Math.max(6, eye.y * 0.04);
    if (!moved && (!this.todo || !this.rest(eye, ms))) return;
    this.ver = version();
    this.at = (this.at || new THREE.Vector3()).copy(eye);
    this.due.length = this.held = 0;
    this.shut.clear();
    const t0 = performance.now(),
      R = this.reach * 1.06;
    const { parts } = this,
      { rows } = parts;
    for (const p of this.drawn) p.n = 0;
    parts.n = 0;
    for (const s of this.sites) {
      const dx = s.x - eye.x,
        dy = s.y - eye.y,
        dz = s.z - eye.z,
        d = Math.sqrt(dx * dx + dy * dy + dz * dz) - s.r;
      if (d > R || (s.range && d > s.range * this.scale * 1.06)) continue;
      if (s.n && -dx * s.n[0] + dz * s.n[1] < -s.slack) continue;
      if (!s.rows) {
        if (performance.now() - t0 > ms) {
          s.d = d;
          this.due.push(s);
          continue;
        }
        this.fill(s);
      }
      const seen = within(dx, dz, s.r + Math.max(6, eye.y * 0.04) + 2);
      for (const own of s.rows) {
        const { p, a } = own;
        if (p instanceof Shade) {
          this.shade(p, a, d, s.r, eye);
          continue;
        }
        const q = p.range * 1.06;
        if (d > q || !seen || p.off) continue;
        if (own.age !== rows.age) {
          // on to the card with it. No room: all that is there goes, and what is in reach now comes again
          const at = rows.put(a);
          if (at < 0) {
            if (rows.n < rows.layers * EACH * 0.5 || this.again) rows.open(Math.ceil(rows.layers * 1.5));
            rows.empty();
            this.again = true;
            this.at = null;
            this.update(eye, ms);
            this.again = false;
            return;
          }
          own.at = at;
          own.age = rows.age;
        }
        // whole sites are in or out, as a rule; at the edge of the reach, or of the finer model, each copy is looked at
        const whole = d + 2 * s.r < q,
          one = !p.far || d > p.near || d + 2 * s.r < p.near;
        for (let i = 0, k = own.at; i < a.length; i += 12, k++) {
          let t = p.far && d > p.near ? p.far : p;
          if (!whole || !one) {
            const x = a[i] - eye.x,
              y = a[i + 1] - eye.y,
              z = a[i + 2] - eye.z,
              e = x * x + y * y + z * z;
            if (e > q * q) continue;
            t = p.far && e > p.near * p.near ? p.far : p;
          }
          if (t.runs || t.ready(parts)) parts.put(t, k);
          else this.shut.add(t);
        }
      }
    }
    this.due.sort((a, b) => b.d - a.d); // the nearest is taken first, from the end
    for (const p of this.pools.values()) if (p instanceof Shade) p.flush(eye);
    parts.flush(eye, this.reach);
    this.settled();
  }
  // these throw the shadows, so they are needed behind the eye too
  shade(p, a, d, r, eye) {
    const q = SHADE * this.scale;
    if (d > q) return;
    if (d + 2 * r < q) {
      const n = a.length / 12;
      if (!p.room(n)) return;
      p.arr.set(a, p.n * 12);
      p.n += n;
      return;
    }
    for (let i = 0; i < a.length; i += 12) {
      const x = a[i] - eye.x,
        y = a[i + 1] - eye.y,
        z = a[i + 2] - eye.z;
      if (x * x + y * y + z * z > q * q || !p.room(1)) continue;
      for (let j = 0, k = p.n++ * 12; j < 12; j++) p.arr[k + j] = a[i + j];
    }
  }
  /** f(name, own, i) for every copy of the kinds in `names` within r metres; own.a holds their rows from i on, in Bangkok's metres */
  each(x, z, r, names, f) {
    for (const s of this.sites) {
      if (!s.rows || Math.abs(s.x - x) > r + s.r || Math.abs(s.z - z) > r + s.r) continue;
      for (const own of s.rows)
        if (names.has(own.p.name))
          for (let i = 0; i < own.a.length; i += 12)
            if (Math.abs(own.a[i] - x) < r && Math.abs(own.a[i + 2] - z) < r) f(own.p.name, own, i);
    }
  }
  /** one copy by dy metres up or down, with its shadow, at once and for all that is filled later */
  shift(own, i, dy) {
    const { a, cast } = own;
    a[i + 1] += dy;
    if (own.age === this.parts.rows.age) this.parts.rows.raise(own.at + i / 12, a[i + 1]);
    if (!cast) return;
    const [b, from] = cast,
      k = from + i;
    b[k + 1] += dy;
    for (const p of this.pools.values()) {
      if (!(p instanceof Shade)) continue;
      for (let j = 0; j < p.n * 12; j += 12)
        if (p.arr[j] === b[k] && p.arr[j + 2] === b[k + 2] && p.arr[j + 4] === b[k + 4] && p.arr[j + 5] === b[k + 5]) {
          p.arr[j + 1] = b[k + 1];
          p.buf.addUpdateRange(j, 12);
          p.buf.needsUpdate = true;
        }
    }
  }
  /** a kind that is put away for a while, umbrellas in the dry */
  hide(p, off) {
    if (p.off === off) return;
    p.off = off;
    this.at = null;
  }
  settled() {
    const was = this.todo;
    this.todo = this.due.length + this.shut.size;
    if (was && !this.todo) shadowsDirty();
  }
  // What the last filling left over, while the eye stays where it is: sites to be made and sleeping models that are being opened.
  // True when everything is to be filled again. Not in every frame: it takes as long as making the sites does
  rest(eye, ms) {
    const t0 = performance.now(),
      had = this.due.length;
    while (this.due.length && performance.now() - t0 < ms) {
      const s = this.due.pop();
      if (s.make) this.fill(s);
    }
    const slept = this.shut.size;
    for (const p of this.shut) if (p.ready(this.parts)) this.shut.delete(p);
    if (slept && !this.shut.size) return true;
    if (had && (!this.due.length || ++this.held >= 10)) return true;
    this.settled();
    return false;
  }
  get stat() {
    let n = 0,
      t = 0,
      c = 0;
    for (const p of this.drawn) {
      n += p.n;
      t += p.n * p.tris;
      c += p.n ? 1 : 0;
    }
    return { copies: n, tris: Math.round(t), pools: c, sites: this.sites.length };
  }
}

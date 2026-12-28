// Wat Pho: the four great chedis in their court, the ordination hall in its double cloister, the hall of the Reclining Buddha, and the
// riverside at Tha Tien. One light model of everything is always there (one draw call); each part changes to its fine model as the eye comes near.
import * as THREE from 'three';
import { stay as add, Q as QUALITY, shadowsDirty } from '../../engine.js';
import { hooks, later } from '../../hooks.js';
import { plant } from '../../trees.js';
import { addLamps } from '../../lights.js';
import { walkway, crowd } from '../../mod/people.js';
import { geo } from '../shape.js';
import { ask, shop } from '../yard.js';
import { material, uShow } from './shade.js';
import * as K from './court.js';
import * as P from './plan.js';
export { default } from './tatien.js';
export const at = [-4150, 160];
export const range = 1900;
export const replaces = ['Wat Pho'];
export const landmarks = [];
// ---- copies: a fine model near the eye, a simpler one further out ----
const KINDS = {
  // metres over which the simple one takes over, metres at which that ends
  small: [21, 27, 1e4],
  gate: [48, 58, 1e4],
  guard: [27, 34, 260],
  sage: [27, 34, 260],
  pagoda: [30, 38, 260],
  image: [6, 8.5, 48],
  topiary: [34, 42, 300],
  pot: [48, 58, 0],
  lamp: [32, 40, 320],
};
class Copies {
  // models: from the yard, fine and simple
  constructor(name, rows, models) {
    const reach = KINDS[name];
    this.rows = rows.map(([a, b, h, turn, s, c], i) => [
      [a, h, -b, turn],
      [s, s, s, (i * 0.618) % 1],
      [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255, 0],
    ]);
    this.reach = reach;
    this.now = new THREE.Vector3(...reach); // shared with both materials
    this.kinds = [this.make(models[0], true)];
    if (name !== 'pot') for (const g of hooks.copies) g(this.kinds[0].g, Float32Array.from(this.rows.flat(2)));
    if (reach[2]) this.kinds.push(this.make(models[1], false));
  }
  make(raw, fine) {
    const g = geo(raw, THREE.InstancedBufferGeometry),
      n = this.rows.length;
    for (const k of ['iA', 'iB', 'iC']) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4));
    g.instanceCount = 0;
    const o = add(g, ...material(fine ? 'near' : 'far', this.now));
    o.a.frustumCulled = o.b.frustumCulled = false;
    return { ...o, fine };
  }
  // hand the copies in reach to the graphics card; scale: phones see them change sooner
  fill(eye, on, scale) {
    const [x, y, z] = this.reach.map((r) => r * scale);
    this.now.set(x, y, z);
    for (const k of this.kinds) {
      const lo = k.fine ? 0 : x - 3,
        hi = (k.fine ? y : z) + 3;
      let n = 0;
      if (on)
        for (const r of this.rows) {
          const d = Math.hypot(r[0][0] - eye.x, r[0][1] - eye.y, r[0][2] - eye.z);
          if (d < lo || d > hi) continue;
          ['iA', 'iB', 'iC'].forEach((q, i) => k.g.attributes[q].array.set(r[i], n * 4));
          n++;
        }
      k.g.instanceCount = n;
      k.a.visible = k.b.visible = n > 0;
      if (n) for (const q of ['iA', 'iB', 'iC']) k.g.attributes[q].needsUpdate = true;
    }
  }
}
// ---- life ----
let parts = [],
  far,
  copies = [],
  yard = null, // ?still: everything is made in the page, at once
  started = false,
  last = null,
  filled = null;
const LAST = 24; // number of the group of copies in uShow; 25 never changes
const mine = (what, a, f) => (yard ? f(yard[what](...a)) : ask('pho', what, a, at, f));
export async function init(ctx) {
  if (ctx.still) yard = await shop('pho');
  mine('plain', [LAST], (o) => {
    parts = o.parts.map((p) => ({ ...p, state: 0, want: 0, mesh: null }));
    crowdOf = o.crowdOf;
    lists = o.lists;
    const all = geo(o.all);
    all.index.setUsage(THREE.DynamicDrawUsage); // trim() writes it anew, so it stays here
    far = add(all, ...material('far'), 0, 'pho far');
    far.all = far.g.index.array.slice();
    far.tris = o.all.tris;
    addLamps(
      'pho',
      lists.lamp.map(([x, y]) => [x, 3.3, -y, 0.28]),
    );
  });
  K.PATHS.forEach(([p, width, perMetre], i) => walkway('pho' + i, p.map(([x, y]) => [x, y, 0.14]), { width, perMetre })); // prettier-ignore
  K.CROWDS.forEach(([[x, y], n, r]) => crowd('pho', x, y, 0.14, n, r));
  plant(
    'pho',
    P.TREES.map(([x, y, h, kind], i) => [x, -y, h, kind, i * 1.7]),
  );
}
let lists = null, // where the copies stand
  crowdOf = null; // the distant copies in the far model
// leave out of the distant model what now stands there in full
function trim() {
  const out = [...parts.filter((p) => p.state === 1), ...(uShow.value[LAST] === 1 ? [crowdOf] : [])],
    I = far.g.index.array;
  let n = 0,
    at = 0;
  for (const p of [...out, { from: far.all.length, to: 0 }]) {
    I.set(far.all.subarray(at, p.from), n);
    n += p.from - at;
    at = p.to;
  }
  far.g.index.needsUpdate = true;
  far.g.setDrawRange(0, n);
}
const gap = (b, e) =>
  Math.hypot(Math.max(b[0] - e.x, 0, e.x - b[3]), Math.max(b[1] - e.y, 0, e.y - b[4]), Math.max(b[2] - e.z, 0, e.z - b[5]));
// fine models are put together while the eye is still on its way
function begin() {
  started = true;
  const go = yard ? (f) => f() : later,
    images = []; // seated figures in the galleries
  parts.forEach((p, i) =>
    mine('part', [i], (o) => {
      images.push(...o.images);
      p.mesh = add(geo(o.shape), ...material('near'));
      p.mesh.a.visible = p.mesh.b.visible = false;
      p.tris = o.shape.tris;
    }),
  );
  mine('models', [], (o) => {
    lists.image = images;
    const made = [];
    for (const k in KINDS) go(() => made.push(new Copies(k, lists[k], o[k])));
    go(() => {
      copies = made;
      filled = null;
    });
  });
}
export function update(dt, eye) {
  if (!far) return;
  const all = parts.map((p) => gap(p.box, eye)),
    d = Math.min(...all),
    f = QUALITY.near < 2000 ? 0.55 : 1, // phones change later
    leap = !last || last.distanceTo(eye) > 60;
  if (!started && d < 1100) begin();
  let turned = false,
    whole = false;
  parts.forEach((p, i) => {
    if (!p.mesh) return;
    p.want = all[i] < p.near * f * (p.want ? 1.06 : 1) ? 1 : 0;
    if (p.state === p.want) return;
    const before = p.state;
    p.state = leap ? p.want : Math.max(0, Math.min(1, p.state + (p.want ? 1 : -1) * dt * 1.8));
    uShow.value[i] = p.state;
    p.mesh.a.visible = p.mesh.b.visible = p.state > 0;
    turned ||= before < 0.5 !== p.state < 0.5;
    whole ||= (before === 1) !== (p.state === 1);
  });
  // copies: all of them on the way out, chosen again after every few metres
  if (copies.length) {
    const on = d < 420 * f,
      v = uShow.value[LAST],
      w = leap ? +on : Math.max(0, Math.min(1, v + (on ? 1 : -1) * dt * 1.8));
    whole ||= (v === 1) !== (w === 1);
    uShow.value[LAST] = w;
    if (!filled || filled.p.distanceTo(eye) > 2.5 || filled.on !== w > 0) {
      for (const c of copies) c.fill(eye, w > 0, f);
      if (!filled || filled.p.distanceTo(eye) > 20 || filled.on !== w > 0) turned = true;
      filled = { p: eye.clone(), on: w > 0 };
    }
  }
  if (whole) trim();
  (last ??= eye.clone()).copy(eye);
  if (turned) shadowsDirty();
}
// numbers for the console
export const stats = () => ({ far: far?.tris, near: parts.map((p) => [Math.round(p.state * 100), p.tris]), copies: copies.map((c) => c.kinds.map((k) => k.g.instanceCount + ' x ' + k.g.index.count / 3)) }); // prettier-ignore

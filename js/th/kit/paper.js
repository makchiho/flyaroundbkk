// The place as build(P) writes it down, without a page round it: what the worker (smith.js), Node and tools/sketch.mjs give to build().
// It has every call of the real P (place.js). What needs the page is noted, and the page plays the notes back; only what carries functions
// (ticks, moving things, skins with uniforms) it has to fetch from a build() of its own: `live` counts that.
import * as grounds from './grounds.js';
import { CHUNKS } from './chunks.js';
import { Sheet } from './signs.js';
import { site } from '../site.js';
/** calls that only the page can carry out */
export const NOTED = [
  'tree',
  'lamp',
  'flood',
  'crowd',
  'seat',
  'chairs',
  'walk',
  'file',
  'festival',
  'sound',
  'point',
  'bump',
  'sunway',
  'damp',
  'sundays',
  'skin',
  'smoke',
  'roof',
];
/** is there a function in what a call was given? or something that the page's own code may change later (uniforms)? Then it cannot be sent */
export const alive = (name, a) => (name === 'skin' ? !!a[0].uniforms || lively(a) : lively(a));
const lively = (v) =>
  typeof v === 'function' ||
  (!!v && typeof v === 'object' && !ArrayBuffer.isView(v) && (Array.isArray(v) ? v : Object.values(v)).some(lively));
export class Paper {
  /** ground(x, z): height of the land over the zero of the place; small: a phone */
  constructor(spec, { ground = () => 0, small = false, flat = false, files = '' } = {}) {
    Object.assign(this, { spec, id: 'th:' + spec.id, site: site(spec), ground, small, flat, files });
    this.parts = [];
    this.sets = [];
    this.movers = [];
    this.trees = [];
    this.lamps = [];
    this.pools = []; // still water: [x0, z0, x1, z1, y, outline]
    this.signs = new Sheet();
    this.notes = []; // [call, arguments]
    this.live = 0; // calls that carry functions
    this.skins = 0; // which of those was the last skin
    this.own = new Set([...Object.keys(this), 'own']);
  }
  // places ask for this to find out whether they are in a page: so there is something in build() that only the page sees
  get look() {
    this.live = Infinity;
    return undefined;
  }
  /** f(P) is for the page alone, and all of build() runs there then */
  here() {
    this.live = Infinity;
  }
  note(name, a) {
    if (!alive(name, a)) return void this.notes.push([name, a]);
    this.live++;
    if (name === 'skin') this.skins = this.live;
  }
  /** all that the page has to know of the place, as plain data */
  told() {
    const plain = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v !== 'function'));
    const { notes, skins } = this;
    // what build() has written onto P (P.rides) may hold functions and may come after the last call that does: the page runs all of it
    const live = Object.keys(this).some((k) => !this.own.has(k)) ? Infinity : this.live;
    return { parts: this.parts.map(plain), sets: this.sets.map(plain), notes, live, skins };
  }
  part(name, o, f) {
    if (typeof o === 'function') [o, f] = [{}, o];
    if (this.parts.length >= CHUNKS)
      throw new Error(`${this.id}: more than ${CHUNKS} parts; put small things together or use copies`);
    const p = { name, k: this.parts.length, near: 240, close: 26, solid: true, ...o, f };
    this.parts.push(p);
    return p;
  }
  copies(name, o, model, rows) {
    if (typeof o === 'function') [rows, model, o] = [model, o, {}];
    const c = { name, near: 60, close: 0, far: 900, solid: false, ...o, model, rows: [...rows] };
    c.set = (i, row) => void (c.rows[i] = row);
    this.sets.push(c);
    return c;
  }
  moves(name, o, model, move) {
    const m = { name, at: [0, 0, 0], ...o, model, move };
    this.movers.push(m);
    this.live++;
    return m;
  }
  tree(kind, x, z, height, o = {}) {
    this.trees.push([kind, x, z, height, o]);
    this.note('tree', [kind, x, z, height, o]);
  }
  lamp(x, y, z, strength = 0.4, ...o) {
    this.lamps.push([x, y, z, strength]);
    this.note('lamp', [x, y, z, strength, ...o]);
  }
  sign(g, lines, w, h, o = {}) {
    return this.signs.board(g, lines, w, h, o);
  }
  toScene(x, z) {
    return [x, z];
  }
  paving = (g, plan, o) => grounds.paving(this, g, plan, o);
  path = (g, line, width, o) => grounds.path(this, g, line, width, o);
  basin = (g, plan, y, o) => {
    const c = plan.map(([x, z]) => g.to(x, y, z)),
      [x, z] = [0, 2].map((k) => c.map((p) => p[k]));
    this.still(
      Math.min(...x),
      Math.min(...z),
      Math.max(...x),
      Math.max(...z),
      c[0][1],
      c.map((p) => [p[0], p[2]]),
    );
    return grounds.basin(this, g, plan, y, o);
  };
  still(...pool) {
    if (!this.pools.some((p) => p.join() === pool.join())) this.pools.push(pool);
  }
  steps = (g, o) => grounds.steps(this, g, o);
  scatter = (plan, every, f, o) => grounds.scatter(this, plan, every, f, o);
  tick() {
    this.live++;
  }
}
for (const k of NOTED)
  Paper.prototype[k] ??= function (...a) {
    this.note(k, a);
  };
/** runs what build() or a model gave back to its end: a generator may yield to take a breath, or a promise to wait for */
export async function finish(o) {
  if (o?.then) return finish(await o);
  if (!o || typeof o.next !== 'function') return o;
  for (;;) {
    const r = o.next();
    if (r.done) return r.value;
    if (r.value?.then) await r.value;
  }
}
/** a height of the land from a grid of them: { x, z, step, n, m, h: Float32Array } */
export function gridded(q) {
  if (!q) return () => 0;
  const asked = [1e9, 1e9, -1e9, -1e9]; // how far out it was asked for
  const f = (x, z) => {
    if (x < asked[0]) asked[0] = x;
    if (z < asked[1]) asked[1] = z;
    if (x > asked[2]) asked[2] = x;
    if (z > asked[3]) asked[3] = z;
    const u = Math.min(q.n - 1.001, Math.max(0, (x - q.x) / q.step)), v = Math.min(q.m - 1.001, Math.max(0, (z - q.z) / q.step)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * q.n + i; // prettier-ignore
    return (q.h[k] * (1 - a) + q.h[k + 1] * a) * (1 - b) + (q.h[k + q.n] * (1 - a) + q.h[k + q.n + 1] * a) * b;
  };
  f.asked = asked;
  return f;
}

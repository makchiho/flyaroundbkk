// The place as build(P) writes it down, without a page round it: what the worker (smith.js), Node and tools/sketch.mjs give to build().
// It has every call of the real P (place.js); what needs the page is only noted.
import * as grounds from './grounds.js';
import { Sheet } from './signs.js';
import { site } from '../site.js';
export class Paper {
  /** ground(x, z): height of the land over the zero of the place; small: a phone */
  constructor(spec, { ground = () => 0, small = false, flat = false } = {}) {
    Object.assign(this, { spec, id: 'th:' + spec.id, site: site(spec), ground, small, flat });
    this.parts = [];
    this.sets = [];
    this.movers = [];
    this.trees = [];
    this.lamps = [];
    this.pools = []; // still water: [x0, z0, x1, z1, y]
    this.signs = new Sheet();
  }
  part(name, o, f) {
    if (typeof o === 'function') [o, f] = [{}, o];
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
    return m;
  }
  tree(kind, x, z, height, o = {}) {
    this.trees.push([kind, x, z, height, o]);
  }
  lamp(x, y, z, strength = 0.4) {
    this.lamps.push([x, y, z, strength]);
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
    this.still(Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z), c[0][1]);
    return grounds.basin(this, g, plan, y, o);
  };
  still(...pool) {
    if (!this.pools.some((p) => p.join() === pool.join())) this.pools.push(pool);
  }
  steps = (g, o) => grounds.steps(this, g, o);
  scatter = (plan, every, f, o) => grounds.scatter(this, plan, every, f, o);
  flood() {}
  crowd() {}
  seat() {}
  walk() {}
  file() {}
  festival() {}
  sound() {}
  point() {}
  bump() {}
  skin() {}
  tick() {}
  sunway() {}
  sundays() {}
}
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

// Makes the models of one place from its build(P): all of it at its simplest, single parts in full, copies, moving things; and what is solid.
// Knows nothing of the page. It works in a worker (smith-worker.js); where that fails, in the page itself.
import { Shape } from './mesh.js';
import { Stands, solids, stands, lids } from './solids.js';
import { coverOf, roofed } from './cover.js';
import { glowOf } from './glow.js';
import { Paper, finish, gridded } from './paper.js';
import { note, roofsOf } from './rain.js';
import { CHUNKS } from './chunks.js';
/** what is hard of a part or a copy. solid: all of it, 'floor': it carries but stops nobody, false: only its paving carries */
export function hitsOf(g, solid, stands) {
  if (solid === 'floor') g.tread = [[0, g.i]];
  return (solid && solid !== 'floor') || g.tread.length || g.bars.length ? solids(g, stands, !solid || solid === 'floor') : null;
}
/** the same with the roofs that only the camera minds, see lids(). A set of copies that is not solid has none: its rows may come and go */
export function allOf(g, solid, stands = new Stands(), copies = false) {
  const h = hitsOf(g, solid, stands), v = copies && !solid ? [] : lids(g, stands); // prettier-ignore
  if (!v.length) return h;
  // the box is found here: the page would go through every number for it, 50 ms and more at a large hall
  const box = h?.walls.length || h?.floors.length ? [...h.box] : [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (let i = 0; i < v.length; i++) {
    const k = i % 3;
    if (v[i] < box[k]) box[k] = v[i];
    if (v[i] > box[k + 3]) box[k + 3] = v[i];
  }
  return { walls: new Float32Array(0), floors: new Float32Array(0), kinds: new Uint8Array(0), ...h, lids: v, box };
}
/** copies with `ground: y` tell the shader the height in the place that floodlight and damp count from; the others count from their own zero */
function grounded(g, y) {
  if (y !== undefined) for (let i = 0; i < g.n; i++) g.G[i * 2] = Math.round(20 * (y - 1400));
}
export class Smith {
  constructor(spec, { grid = null, small = false, flat = false, files } = {}) {
    this.P = new Paper(spec, { ground: gridded(grid), small, flat, files });
    this.told = 0; // boards the page has heard of
  }
  async open(build) {
    await finish(build(this.P));
    const { asked } = this.P.ground;
    return { ...this.P.told(), asked: asked && [...asked] };
  }
  // buffers, extent, and the boards that have come up since the last time
  out(g, more = {}) {
    const all = [...this.P.signs.list.values()],
      boards = all.slice(this.told);
    this.told = all.length;
    // the level goes along in two bits that nothing else needs: see the top of the shader
    if (g.level === 1) for (let i = 0; i < g.n; i++) g.C[i * 4 + 3] |= 128;
    if (g.level === 2) for (let i = 0; i < g.n; i++) g.G[i * 2 + 1] |= 0x8000;
    return { ...(g.i && g.arrays()), box: g.bounds(), tris: g.tris, any: g.i > 0, boards, ...more };
  }
  // the same, and the model's own buffers go to the next one
  last(g, more) {
    const o = this.out(g, more);
    g.done();
    return o;
  }
  /** every part at level 0 in one mesh; boxes: the extent of each */
  async far() {
    const g = new Shape(0), boxes = [], starts = []; // prettier-ignore
    g.flames = [];
    for (const p of this.P.parts) {
      const n = g.n;
      starts.push(g.i);
      g.part = p.k;
      g.push();
      await finish(p.f(g));
      while (g.st.length) g.pop();
      boxes.push(g.n === n ? await this.extent(p) : g.bounds(n));
    }
    const lamps = this.P.notes.filter(([k]) => k === 'lamp').map(([, a]) => a), glow = glowOf(lamps, this.P.ground, g.flames, this.P.small); // prettier-ignore
    const asked = this.P.ground.asked && [...this.P.ground.asked];
    this.stands = stands(g, new Stands(this.P.ground));
    const cover = g.i
      ? coverOf(g.P.subarray(0, g.n * 3), g.I.subarray(0, g.i), this.P.ground, {
          bare: g.bare,
          ...(this.P.small && { most: 192, fine: 1 }),
        })
      : null;
    // glow.js and lamplight.js: in a hall lamps hang on every side of whoever stands there
    if (glow) for (const l of glow.spots) l.in = roofed(cover, l.x, l.lamp, l.z);
    const roofs = await this.roofs(g);
    // sky and light stand beside their maps so that buffers() finds them
    return this.out(g, { boxes, starts, asked, pools: this.P.pools, cover, sky: cover?.sky, glow, light: glow?.a, roofs });
  }
  /** what rain is heard on: see rain.js */
  async roofs(g) {
    const net = note(new Map(), g, this.P.ground);
    for (const c of this.P.sets) {
      if (!c.solid || !c.rows.length) continue; // stalls and small things
      const m = new Shape(0, c.small?.[0]);
      await finish(c.model(m));
      for (const [x, y, z, turn = 0, size = 1] of c.rows) {
        const a = (turn * Math.PI) / 180, [e, f, h] = typeof size === 'number' ? [size, size, size] : size, q = Math.cos(a), r = Math.sin(a); // prettier-ignore
        note(net, m, this.P.ground, ([u, v, w]) => [x + u * e * q + w * h * r, y + v * f, z + w * h * q - u * e * r]);
      }
    }
    return roofsOf(
      net,
      this.P.notes.filter(([k]) => k === 'roof').map(([, a]) => a),
    );
  }
  // where a part is that has nothing to show from afar: else it would count as standing in the middle of the place, and come and go there
  async extent(p) {
    for (const level of [1, 2]) {
      const g = new Shape(level);
      g.thrift = this.P.small;
      await finish(p.f(g));
      if (g.n) return g.bounds();
    }
    return [0, 0, 0, 0, 0, 0];
  }
  /** an order has come in and waits for its turn: what it needs from files is fetched meanwhile */
  ahead(what, k, level) {
    if (what === 'far') for (const p of this.P.parts) p.ahead?.(0);
    if (what === 'part') this.P.parts[k]?.ahead?.(level);
  }
  async part(k, level) {
    const p = this.P.parts[k],
      g = new Shape(level);
    g.thrift = this.P.small;
    g.part = k;
    // the finest model leaves out what is to be a part of its own: see Shape.nook()
    if (level === 2) {
      g.nooks = [];
      g.nooks.room = p.nooks ? p.nooks.length : CHUNKS - this.P.parts.length;
    }
    await finish(p.f(g));
    while (g.st.length) g.pop();
    let hits = null;
    if (level === 1 && g.i && !p.of) hits = allOf(g, p.solid, this.stands);
    if (hits && !hits.walls.length && !hits.floors.length && !hits.lids) hits = null;
    return this.last(g, { hits, nooks: g.nooks?.length ? this.split(p, g.nooks) : null });
  }
  // new parts from what a model has set apart; the same ones when it is made again
  split(p, nooks) {
    p.nooks ??= nooks.map(({ f, reach }, i) => {
      const g = new Shape(1), q = { name: `${p.name}, ${i + 1}`, k: this.P.parts.length, of: p.k, near: p.near, close: reach, solid: false, cast: p.cast, f }; // prettier-ignore
      f(g);
      this.P.parts.push(q);
      return { ...q, f: null, box: g.n ? g.bounds() : p.box };
    });
    return p.nooks;
  }
  async copy(k, level) {
    const c = this.P.sets[k],
      g = new Shape(level, c.small?.[level]);
    g.thrift = this.P.small;
    g.part = CHUNKS + k;
    await finish(c.model(g));
    grounded(g, c.ground);
    return this.last(g, { hits: level === 1 ? allOf(g, c.solid, undefined, true) : null });
  }
  async mover(k) {
    const g = new Shape(1);
    await finish(this.P.movers[k].model(g));
    return this.last(g);
  }
}
/** the buffers of an answer, to be handed over instead of copied */
export const buffers = (o) => {
  const l = new Set();
  for (const v of [...Object.values(o), ...Object.values(o.hits || {})]) {
    const a = Array.isArray(v) ? v[0] : v;
    if (ArrayBuffer.isView(a)) l.add(a.buffer);
  }
  return [...l];
};

// What one bumps into and stands on in a 1250 m cell of the generated city, made from what the tile worker delivers (see js/worker.js):
// houses, streets, elevated roads with ramps and piers, trees. A cell is cut into 8 x 8 blocks and each is made when the player comes near.
import { GIRTH, FOOT, kindOf, heightOf } from '../species.js';
import { CITY } from '../city.js';
import { land } from '../land/index.js';
import { O } from '../land/frame.js';
import { girth, crown } from '../land/boulders.js';
import { Box, Outline, Wall, Post, Deck, Street } from './shapes.js';
import { PART } from '../piers.js';
import { form, read } from '../th/houses/rules.js';
const S = 1250,
  SIDE = S / 8,
  { x: GX, y: GY } = CITY.grid,
  PAVE = [0, 3.4, 3.2, 2.8, 1.9, 1.1]; // width of the pavement by class of road, as in js/mod/citystreets.js
// a trunk, and round its foot the roots: nobody walks into a buttress
const stem = (put, x, z, y, h, r, foot) => {
  put(new Post(x, z, r, y - 1, y + h * 0.75, 'wood'));
  if (foot > 1.15) put(new Post(x, z, r * foot, y - 1, y + 0.07 * h, 'wood'));
};
// The trees of a square of forest, plantation or field (hooks.wild): their trunks
export class WildSource {
  constructor({ x, z, side, t, y }) {
    this.n = 5;
    this.side = side / this.n;
    this.x0 = x;
    this.z0 = z - side;
    this.place = (i) => [x + (t[i] / 65535) * side, z - (t[i + 1] / 65535) * side];
    this.t = t;
    this.y = y;
    this.bins = new Map();
  }
  get ready() {
    return true;
  }
  sort() {
    const { t, n, side, x0, z0, bins } = this,
      no = (v) => Math.max(0, Math.min(n - 1, Math.floor(v / side)));
    for (let i = 0; i < t.length; i += 4) {
      const [x, z] = this.place(i),
        k = no(z - z0) * n + no(x - x0);
      bins.get(k)?.push(i) || bins.set(k, [i]);
    }
    return true;
  }
  make(i, j, put) {
    for (const k of this.bins.get(j * this.n + i) || []) {
      const h = heightOf(this.t[k + 2]),
        r = GIRTH[kindOf(this.t[k + 2])] * h,
        y = this.y[k / 4];
      if (r >= 0.03) stem(put, ...this.place(k), y, h, r, FOOT[kindOf(this.t[k + 2])]);
    }
  }
}
// The boulders of a square (js/land/boulders.js)
export class StoneSource {
  constructor({ x, z, side, stones }) {
    Object.assign(this, { n: 1, side, x0: x, z0: z - side, stones, ready: true, bins: new Map([[0, stones]]) });
  }
  sort() {
    return true;
  }
  make(i, j, put) {
    for (const s of this.stones) put(new Post(s.E, -s.N, girth(s), s.y - 1, s.y + crown(s), 'rock'));
  }
}
export class CellSource {
  // x0, z0: north-west corner of the blocks in country metres, z minus north; west, north: of the cell itself
  constructor(cell, D) {
    this.cell = cell;
    this.D = D;
    this.west = cell.x0 ?? GX + cell.cx * S;
    this.north = cell.z0 ?? -(GY + (cell.cy + 1) * S);
    // roads run on beyond the cell: some more blocks round it
    const [w, e, , n, s] = D.space || [-S / 2, S / 2, 0, -S / 2, S / 2],
      rim = Math.ceil((Math.max(-w, e, -n, s) - S / 2) / SIDE);
    this.x0 = this.west - rim * SIDE;
    this.z0 = this.north - rim * SIDE;
    this.side = SIDE;
    this.n = 8 + 2 * rim;
    this.middle = [this.west + S / 2, this.north + S / 2];
    this.bins = new Map(); // block -> what is in it
    this.homes = new Map(); // number of such a house -> its block
    this.gone = new Set(); // houses that stand there with their rooms, see homes() in solid.js: number in D.a, or -1 - first corner in D.poly
  }
  // the outlines of the houses are only there while the eye is near, see plans() in js/engine.js
  get ready() {
    return this.cell.full !== false;
  }
  // does this place, in country metres with z minus north, lie in the cell itself and not only in the blocks round it?
  own(x, z) {
    return x >= this.west && x <= this.west + S && z >= this.north && z <= this.north + S;
  }
  key(i, j) {
    return Math.max(0, Math.min(this.n - 1, j)) * this.n + Math.max(0, Math.min(this.n - 1, i));
  }
  bin(i, j) {
    const k = this.key(i, j);
    let b = this.bins.get(k);
    if (!b) this.bins.set(k, (b = { box: [], ring: [], line: [], tree: [], pier: [] }));
    return b;
  }
  at(x, z) {
    return this.bin(Math.floor((x - this.x0) / SIDE), Math.floor((z - this.z0) / SIDE));
  }
  // sorts everything into the blocks; one step a call, true when done
  sort() {
    this.step = (this.step || 0) + 1;
    const { D, west: x0, north: z0 } = this;
    if (this.step === 1 && D.a)
      for (let i = 0; i < D.a.length; i += 4) this.at(x0 + (D.a[i] / 65535) * S, z0 + S - (D.a[i + 1] / 65535) * S).box.push(i);
    if (this.step === 2 && D.poly) this.rings(D.poly);
    if (this.step === 3)
      for (const L of [...(D.cars || []), ...(D.lanes || []), ...(D.decks || [])]) {
        for (let i = 0; i + 1 < L.x.length; i++) this.along(L, i);
        for (let k = 0; k < (L.piers?.length || 0); k += PART) if (L.piers[k + 7] % 2 === 0) this.stands(L.piers, k);
      }
    if (this.step === 3)
      for (const { piers: P } of D.halls || [])
        for (let k = 0; k < (P?.length || 0); k += PART) if (P[k + 7] % 2 === 0) this.stands(P, k);
    if (this.step === 4 && D.t)
      for (let i = 0; i < D.t.length; i += 4) this.at(x0 + (D.t[i] / 65535) * S, z0 + S - (D.t[i + 1] / 65535) * S).tree.push(i);
    return this.step >= 4;
  }
  stands(P, k) {
    const x = this.west + S / 2 - this.x0 + P[k],
      z = this.north + S / 2 - this.z0 - P[k + 1],
      r = Math.hypot(P[k + 3], P[k + 4]),
      block = (v) => Math.max(0, Math.min(this.n - 1, Math.floor(v / SIDE)));
    for (let p = block(x - r); p <= block(x + r); p++)
      for (let q = block(z - r); q <= block(z + r); q++) this.bin(p, q).pier.push([P, k]);
  }
  // a stretch of road is noted in every block it comes through, and each makes its own share
  along(L, i) {
    const x0 = this.west + S / 2 - this.x0,
      z0 = this.north + S / 2 - this.z0,
      w = L.w / 2 + 4,
      [ax, bx, ay, by] = [L.x[i], L.x[i + 1], L.y[i], L.y[i + 1]],
      block = (v) => Math.max(0, Math.min(this.n - 1, Math.floor(v / SIDE)));
    for (let p = block(x0 + Math.min(ax, bx) - w); p <= block(x0 + Math.max(ax, bx) + w); p++)
      for (let q = block(z0 - Math.max(ay, by) - w); q <= block(z0 - Math.min(ay, by) + w); q++) this.bin(p, q).line.push([L, i]);
  }
  // The outlines come as walls of four corners each, ring after ring, and then the corners of the roof. Only where each begins is kept.
  rings({ n, p }) {
    const count = n.length / 3;
    for (let v = 0; v < count;) {
      const from = v;
      while (v < count && n[v * 3 + 1] < 0.5) v += 4;
      if (v > from) this.at(this.west + S / 2 + p[from * 3], this.north + S / 2 + p[from * 3 + 2]).ring.push(from, v);
      while (v < count && n[v * 3 + 1] > 0.5) v++;
    }
  }
  // everything of block i, j; put(shape, true): only as far as the block reaches
  make(i, j, put) {
    const b = this.bins.get(j * this.n + i);
    if (!b) return;
    for (const k of b.box) this.plain(k, put);
    for (let k = 0; k < b.ring.length; k += 2) this.plain(-1 - b.ring[k], put, b.ring[k + 1]);
    for (const [L, k] of b.line) this.stretch(L, k, (shape) => put(shape, true));
    for (const [P, k] of b.pier) this.pier(P, k, put);
    for (const k of b.tree) this.tree(k, put);
  }
  // one house as a box or by its outline; of one that is there with its rooms only the roof: it has walls and floors, but nothing on top
  plain(id, put, to) {
    const open = this.gone.has(id);
    const mine = (shape) => {
      shape.house = id;
      if (open) ((shape.low = shape.y0), (shape.y0 = Math.max(shape.low, shape.y1 - 0.15)));
      put(shape);
    };
    if (id >= 0) this.house(id, mine);
    else this.outline(-1 - id, to, mine);
  }
  // the block a house is sorted into, undefined while nobody knows
  home(id) {
    const was = this.homes.get(id); // (when they are to be plain again the outlines may be gone)
    if (was !== undefined) return was;
    const { a, poly } = this.D || {};
    if (!(id >= 0 ? a : poly?.p)) return undefined; // after a jump far away neither is there
    const [x, z] =
      id >= 0
        ? [this.west + (a[id] / 65535) * S, this.north + S - (a[id + 1] / 65535) * S]
        : [this.west + S / 2 + poly.p[(-1 - id) * 3], this.north + S / 2 + poly.p[(-1 - id) * 3 + 2]];
    const k = this.key(Math.floor((x - this.x0) / SIDE), Math.floor((z - this.z0) / SIDE));
    this.homes.set(id, k);
    return k;
  }
  // the same sums as in js/shade/box.js
  house(i, put) {
    const { a, b } = this.D,
      x = this.west + (a[i] / 65535) * S,
      z = this.north + S - (a[i + 1] / 65535) * S,
      L = a[i + 2] / 50,
      W = a[i + 3] / 50,
      yaw = (b[i] / 65535) * 3.14159265,
      H = b[i + 1] / 20,
      low = b[i + 3] & 255,
      { k, st, base: up } = read(b[i + 3]),
      own = a[i] * 0.01371 + a[i + 1] * 0.02713 + b[i] * 0.0077,
      seed = own - Math.floor(own),
      half = W / 2 || 0.1;
    let base = up,
      top = H,
      rise = 0,
      rail = 0,
      lean = 0,
      kind = k === 5 || k === 8 ? 'metal' : 'concrete';
    if (k === 3 || k === 4) {
      if (low > 127) lean = Math.min(L * 0.3, 13);
      else rail = 1.3;
    } else if (k === 9) base = Math.max(H - base * 4 - 0.3, 0);
    else if (k === 10) base = Math.max(H - base - 0.3, 0);
    else {
      // low houses: the shape of their type
      const f = form(k, st, seed, L, W, H);
      top = f.wt;
      rise = f.hr;
      rail = f.par;
      if (f.foot > 1.2) base = k === 8 ? f.foot : f.foot - 0.2; // on posts: one walks in below
    }
    // outside Bangkok the worker has found the floor, and how far the ground falls away below it
    const { ag } = this.D,
      y = ag ? ag[i / 2] : 0,
      down = ag ? ag[i / 2 + 1] + 1 : 2;
    put(new Box(x, z, yaw, L / 2 || 0.1, half, y + (base ? base : -down), y + top, kind, rise, rail, lean));
  }
  // height of the ground a thing stands on
  foot(x, z) {
    return land.at(x - O.x, z - O.z);
  }
  outline(from, to, put) {
    const { p, a } = this.D.poly || {},
      cx = this.west + S / 2,
      cz = this.north + S / 2;
    if (!p) return;
    const E = [];
    let first = 0; // where the ring in hand begins in E
    const close = () => {
      const n = E.length;
      // walls shorter than 5 cm were left out: draw their neighbours together
      if (n > first && Math.hypot(E[n - 2] - E[first], E[n - 1] - E[first + 1]) < 0.12) {
        E[n - 2] = E[first];
        E[n - 1] = E[first + 1];
      }
    };
    for (let v = from; v < to; v += 4) {
      let ax = cx + p[v * 3],
        az = cz + p[v * 3 + 2];
      const n = E.length;
      if (n > first) {
        if (Math.hypot(E[n - 2] - ax, E[n - 1] - az) < 0.12 && !(E[n - 2] === E[first] && E[n - 1] === E[first + 1])) {
          ax = E[n - 2];
          az = E[n - 1];
        } else {
          close();
          first = n;
        }
      }
      E.push(ax, az, cx + p[(v + 2) * 3], cz + p[(v + 2) * 3 + 2]);
    }
    close();
    const H = a[from * 5 + 4],
      { ag } = this.D.poly,
      y = ag ? ag[from * 2] : 0,
      down = ag ? (ag[from * 2 + 1] % 64) + 1 : 2; // above 64: the square it stands in (js/th/houses/rules.js)
    // (one over a street begins there: js/aside.js)
    put(new Outline(Float64Array.from(E), p[from * 3 + 1] > 1 ? y + p[from * 3 + 1] : y - down, y + H));
  }
  // the edge of a road at point i: how far to go sideways for one metre of width, as ribbon() in js/worker.js does it
  edge(L, i) {
    const n = L.x.length,
      a = Math.max(0, i - 1),
      b = Math.min(n - 1, i + 1);
    let ax = L.x[i] - L.x[a],
      ay = L.y[i] - L.y[a],
      bx = L.x[b] - L.x[i],
      by = L.y[b] - L.y[i];
    const la = Math.hypot(ax, ay),
      lb = Math.hypot(bx, by);
    if (la > 1e-4) {
      ax /= la;
      ay /= la;
    }
    if (lb > 1e-4) {
      bx /= lb;
      by /= lb;
    } else {
      bx = ax;
      by = ay;
    }
    if (la <= 1e-4) {
      ax = bx;
      ay = by;
    }
    let tx = ax + bx,
      ty = ay + by,
      t = Math.hypot(tx, ty);
    if (t < 0.2) {
      tx = bx;
      ty = by;
      t = 1;
    }
    tx /= t;
    ty /= t;
    const m = 1 / Math.max(0.5, tx * bx + ty * by);
    return [-ty * m, tx * m];
  }
  // one stretch of a road or railway
  stretch(L, i, put) {
    const cx = this.west + S / 2,
      cz = this.north + S / 2,
      ax = cx + L.x[i],
      az = cz - L.y[i],
      bx = cx + L.x[i + 1],
      bz = cz - L.y[i + 1],
      rail = L.c >= 8,
      ha = L.h ? L.h[i] : 0,
      hb = L.h ? L.h[i + 1] : 0,
      // L.g: height of the bed above the sea, where the ground is not level (js/roadbed.js)
      ya = L.g ? L.g[i] : 0,
      yb = L.g ? L.g[i + 1] : 0,
      kind = rail
        ? L.h
          ? 'concrete'
          : 'gravel'
        : L.f & (8 | 64)
          ? L.f & 256
            ? 'sand'
            : 'earth'
          : L.f & 256
            ? 'concrete'
            : L.c < 5
              ? 'asphalt'
              : 'concrete';
    if (Math.max(ha, hb) < 0.05) {
      if (L.w > 0) {
        const s = new Street(ax, az, bx, bz, L.w / 2, L.g ? Math.max(PAVE[L.c] || 0, 2.5) : PAVE[L.c] || 0, kind, L.c);
        if (L.g) ((s.ya = ya), (s.yb = yb));
        put(s);
      }
      return;
    }
    const deep = rail ? 1.7 : 1.5,
      high = rail ? 1.1 : 0.95,
      w = rail ? Math.max(L.w / 2, 2.35) : L.w / 2,
      [ux, uy] = this.edge(L, i),
      [vx, vy] = this.edge(L, i + 1),
      q = [ax - ux * w, az + uy * w, bx - vx * w, bz + vy * w, bx + vx * w, bz - vy * w, ax + ux * w, az - uy * w],
      deck = new Deck(L, ax, ya + ha, az, bx, yb + hb, bz, q, Math.min(ha, hb) > 0.3 ? deep : 0, kind);
    put(deck);
    if (Math.min(ha, hb) <= 0.3) return;
    // parapets, a hand's breadth thick, inside the edge
    const k = w - 0.125,
      under = (y, h) => (h < deep * 0.6 + 0.4 ? y - h - 1 : y - deep * 0.6);
    for (const s of [-1, 1]) {
      const edge = new Wall(ax + ux * k * s, az - uy * k * s, bx + vx * k * s, bz - vy * k * s,
        under(ya + ha, ha), ya + ha + high, under(yb + hb, hb), yb + hb + high, 0.125); // prettier-ignore
      edge.of = deck;
      put(edge);
    }
  }
  // the parts of a pier lie as js/piers.js has put them, for the picture too
  pier(P, k, put) {
    const [x, y, a, hx, hz, y0, y1] = P.subarray(k, k + PART);
    put(new Box(this.west + S / 2 + x, this.north + S / 2 - y, -a, hx, hz, y0 - (y0 ? 0 : 2), y1));
  }
  tree(i, put) {
    const { t } = this.D,
      h = heightOf(t[i + 2]),
      r = GIRTH[kindOf(t[i + 2])] * h;
    if (r < 0.03) return;
    const x = this.west + (t[i] / 65535) * S,
      z = this.north + S - (t[i + 1] / 65535) * S,
      y = this.foot(x, z);
    stem(put, x, z, y, h, r, FOOT[kindOf(t[i + 2])]);
  }
}

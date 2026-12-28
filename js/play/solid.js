import { len, len3 } from './len.js';
// What you stand on and what you bump into: see the contract below. Everything near the player lies in a grid of small squares; it is
// made block by block, in jobs, from sources that know a piece of the country each: the cells of the generated city (cells.js), the water
// of Bangkok, and places modelled by hand (add). Kept in country metres, z minus north, so that nothing has to move when the frame of the
// scene shifts. No three.js: tools/test/solid.mjs walks through real tiles in Node.
//
//   ground(x, z, y)               { y, kind, nx, ny, nz, water, on }: the highest surface not more than 1.2 m above y, always something.
//                                 kind: asphalt concrete earth grass sand water wood metal rock gravel. water: height of the surface when
//                                 the place is under water, else null (y is then the bed). on: what moves under you, or null
//   push(x, z, r, y, h, out, me)  moves an upright cylinder of radius r from y to y + h out of everything solid: out = [dx, dz, how many].
//                                 What ends at or below y is not in the way: lift y by the height you can step up. Move by less than r + 0.3
//                                 at a time, or thin walls are jumped. me: the moving thing that must not bump into itself, false: nothing that moves counts
//   ray(ax, ay, az, bx, by, bz)   free share of the way from a to b, 1 when nothing is met. Things thinner than 0.35 m do not count;
//                                 give another width as the last number
//   add(id, {...}), remove(id)    a modelled place, see below
//   gone(key, [[x, z], ...])      the posts and boxes whose middles are there, in scene metres, have been knocked away; gone(key, null): back again
//   homes(cell, name, {...})      houses with rooms in place of their plain boxes, see below
//   near(x, z), ready(x, z)       keeps the squares round a place, and tells whether they are there. index.js calls near() every frame
//   moving(list)                  boxes that move, given anew each frame: [{ x, z, y0, y1, yaw, hl, hw, id, kind }]
import { land, KIND } from '../land/index.js';
import { O } from '../land/frame.js';
import { old } from '../land/height.js';
import { pool as pond } from '../th/pads.js'; // ponds and canals the places draw themselves
import { hooks, later, awaited } from '../hooks.js';
import { NONE, Bar, Box, Wall, Post, Tri, Lid, Water } from './shapes.js';
import { CellSource, WildSource, StoneSource } from './cells.js';
const SIDE = 8, // of a square
  STEP_UP = 1.2,
  RANGE = 300, // metres round the player where everything is there: so far off the animals of the old city look for a place (js/th/animals/index.js)
  KEEP = 345, // and beyond which it goes
  ALOFT = 150, // the same for who flies over it
  WL = -1.6, // the water of Bangkok
  BED = -3.6,
  TARMAC = 0.04; // streets are drawn so high above the ground
const squares = new Map(),
  sources = new Map(), // id -> { x0, z0, side, n, ready, sort(), make(i, j, put), blocks }
  keyOf = (i, j) => (i + 262144) * 524288 + (j + 262144);
export const tune = { range: 1 }; // phones: less
export const stat = { blocks: 0, shapes: 0 };
let mark = 0;
/** for tools/dev/walk/weight.js */
export const inner = () => ({ squares, sources, atlas, wide });

// ---- the grid ----
// within: [x0, z0, x1, z1], only the squares there: for shapes so big that several blocks share them
function put(shape, block, within) {
  const [x0, z0, x1, z1] = shape.box(),
    lo = (v, w) => Math.floor((within ? Math.max(v, within[w]) : v) / SIDE),
    hi = (v, w) => Math.floor((within ? Math.min(v, within[w]) : v) / SIDE),
    a = lo(x0, 0),
    b = hi(x1, 2),
    c = lo(z0, 1),
    d = hi(z1, 3);
  for (let i = a; i <= b; i++)
    for (let j = c; j <= d; j++) {
      if ((b > a || d > c) && !shape.near(i * SIDE, j * SIDE, (i + 1) * SIDE, (j + 1) * SIDE)) continue;
      const k = keyOf(i, j);
      let q = squares.get(k);
      if (!q) squares.set(k, (q = { solid: [], flat: [] }));
      (shape.lies ? q.flat : q.solid).push(shape);
      block.keys.add(k);
    }
  shape.block = block;
  block.count++;
  stat.shapes++;
}
// of some houses in a block only the roof stays (they are there with their rooms, which have walls and floors but nothing on top), or, open = false,
// they are plain again. The shapes themselves stay: the outlines they were made of are not kept while the eye is far
function hollow(block, houses, open) {
  for (const k of block.keys)
    for (const s of squares.get(k)?.solid || [])
      if (s.block === block && houses.has(s.house)) {
        s.low ??= s.y0;
        s.y0 = open ? Math.max(s.low, s.y1 - 0.15) : s.low;
      }
}
// ---- what has been knocked away ----
const holes = new Map(); // key -> [[x, z], ...] in the country
const AWAY = -1e5;
function strike(X, Z, off) {
  for (const s of square(X, Z)?.solid || []) {
    if (!(s instanceof Box || s instanceof Post) || Math.abs(s.x - X) > 0.03 || Math.abs(s.z - Z) > 0.03) continue;
    if (off && !s.stood) ((s.stood = [s.y0, s.y1]), (s.y0 = AWAY - 1), (s.y1 = AWAY));
    else if (!off && s.stood) (([s.y0, s.y1] = s.stood), (s.stood = null));
  }
}
export function gone(key, list) {
  const was = holes.get(key);
  if (was) for (const [X, Z] of was) strike(X, Z, false);
  holes.delete(key);
  if (!list?.length) return;
  const at = list.map(([x, z]) => [x + O.x, z + O.z]);
  holes.set(key, at);
  for (const [X, Z] of at) strike(X, Z, true);
}
function clear(block) {
  for (const k of block.keys) {
    const q = squares.get(k);
    if (!q) continue;
    q.solid = q.solid.filter((s) => s.block !== block);
    q.flat = q.flat.filter((s) => s.block !== block);
    if (!q.solid.length && !q.flat.length) squares.delete(k);
  }
  stat.blocks--;
  stat.shapes -= block.count;
}
const square = (x, z) => squares.get(keyOf(Math.floor(x / SIDE), Math.floor(z / SIDE)));
const decks = (x, z) => square(x, z)?.solid.filter((s) => s.deep !== undefined) || [];
function build(source, i, j) {
  const block = { keys: new Set(), count: 0 };
  source.blocks.set(j * source.n + i, block);
  stat.blocks++;
  const x0 = source.x0 + i * source.side,
    z0 = source.z0 + j * source.side,
    within = [x0, z0, x0 + source.side, z0 + source.side];
  source.make(i, j, (shape, shared = source.shared) => {
    if (shape.deep !== undefined) shape.others = decks;
    put(shape, block, shared ? within : null);
  });
  if (holes.size && !source.cell) for (const l of holes.values()) for (const [X, Z] of l) strike(X, Z, true);
}
// how far a block, or a whole source, is from a place
const away = (x0, z0, side, x, z) => {
  const a = x < x0 ? x0 - x : x > x0 + side ? x - x0 - side : 0,
    b = z < z0 ? z0 - z : z > z0 + side ? z - z0 - side : 0;
  return a && b ? Math.sqrt(a * a + b * b) : a + b;
};
// The sources by squares of a kilometre, for there are two thousand of them; those that reach over many squares on a list of their own
const KM = 1000,
  atlas = new Map(),
  wide = new Set();
const over = (s, f) => {
  const w = s.side * s.n,
    [a, b, c, d] = [s.x0, s.x0 + w, s.z0, s.z0 + w].map((v) => Math.floor(v / KM));
  if ((b - a + 1) * (d - c + 1) > 36) return f(wide);
  for (let i = a; i <= b; i++)
    for (let j = c; j <= d; j++) {
      const k = keyOf(i, j);
      let q = atlas.get(k);
      if (!q) atlas.set(k, (q = new Set()));
      f(q);
      if (!q.size) atlas.delete(k);
    }
};
const met = [];
let asked = 0;
/** the sources that reach within r metres, in a list that is used again at the next question */
function by(X, Z, r) {
  const m = ++asked;
  met.length = 0;
  for (const s of wide) if (away(s.x0, s.z0, s.side * s.n, X, Z) <= r) met.push(s);
  const [a, b, c, d] = [Math.floor((X - r) / KM), Math.floor((X + r) / KM), Math.floor((Z - r) / KM), Math.floor((Z + r) / KM)];
  for (let i = a; i <= b; i++)
    for (let j = c; j <= d; j++) {
      const q = atlas.get(keyOf(i, j));
      if (q)
        for (const s of q)
          if (s.asked !== m) {
            s.asked = m;
            if (away(s.x0, s.z0, s.side * s.n, X, Z) <= r) met.push(s);
          }
    }
  return met;
}
// the nearest thing left to do within r metres: [source, i, j]; all: also what still waits for its outlines
function next(X, Z, r, all = false) {
  let best = null,
    far = r;
  for (const s of by(X, Z, r)) {
    const whole = away(s.x0, s.z0, s.side * s.n, X, Z);
    if (whole >= far) continue;
    if (s.sorted && (s.blocks.size >= s.bins.size || !(all || s.ready))) continue; // all of it is there, or cannot come yet
    if (!s.sorted) {
      far = whole;
      best = [s, 0, 0];
      if (!far) return best;
      continue;
    }
    // only the squares that can be nearer than the best so far
    const { side, n } = s,
      last = (v) => Math.min(n - 1, Math.floor((v + far) / side)),
      i0 = Math.max(0, Math.floor((X - s.x0 - far) / side)),
      i1 = last(X - s.x0),
      j1 = last(Z - s.z0);
    for (let j = Math.max(0, Math.floor((Z - s.z0 - far) / side)); j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const k = j * n + i;
        if (!s.bins.has(k) || s.blocks.has(k)) continue;
        const d = away(s.x0 + i * side, s.z0 + j * side, side, X, Z);
        if (d >= far) continue;
        far = d;
        best = [s, i, j];
        if (!d) return best;
      }
  }
  return best;
}
// all that is left to do within r metres, the nearest last: near() works through it without looking again after every block
function left(X, Z, r) {
  const L = [];
  for (const s of by(X, Z, r)) {
    const whole = away(s.x0, s.z0, s.side * s.n, X, Z);
    if (whole >= r) continue;
    if (!s.sorted) {
      L.push([whole, s, 0, 0]);
      continue;
    }
    if (s.blocks.size >= s.bins.size || !s.ready) continue;
    const { side, n } = s,
      cap = (v) => Math.min(n - 1, Math.floor((v + r) / side)),
      i0 = Math.max(0, Math.floor((X - s.x0 - r) / side)),
      i1 = cap(X - s.x0),
      j1 = cap(Z - s.z0);
    for (let j = Math.max(0, Math.floor((Z - s.z0 - r) / side)); j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const k = j * n + i;
        if (!s.bins.has(k) || s.blocks.has(k)) continue;
        const d = away(s.x0 + i * side, s.z0 + j * side, side, X, Z);
        if (d < r) L.push([d, s, i, j]);
      }
  }
  return L.sort((a, b) => b[0] - a[0]);
}
function work(X, Z, r) {
  const n = next(X, Z, r);
  if (!n) return false;
  const [s, i, j] = n;
  if (!s.sorted) s.sorted = s.sort();
  else build(s, i, j);
  return true;
}
let here = null,
  idle = 0, // calls of near() for which nothing was left to do: then it looks only now and then
  busy = false,
  todo = [],
  fresh = true;
let feet = null; // where somebody stands, in the country
let seen = 0,
  share = 2; // milliseconds a turn may take: two of a picture, and of a slow machine's long pictures a sixteenth
// aloft: nobody stands there, only who might step out is asked for, and the walkers below plan their rounds 120 m far (js/mod/rounds.js)
export function near(x, z, aloft = false) {
  const now = performance.now();
  share = Math.min(40, Math.max(2, (now - seen) / 16));
  seen = now;
  const X = x + O.x,
    Z = z + O.z;
  feet = aloft ? null : [X, Z];
  const r = aloft ? ALOFT : RANGE * tune.range,
    keep = aloft ? ALOFT * 1.6 : KEEP * tune.range;
  if (!here || fresh || len(here[0] - X, here[1] - Z) > 15) {
    here = [X, Z];
    idle = 0;
    todo = [];
    fresh = false;
    // (what is being made firm for somebody who is about to come down stays, however far from there the flight still is)
    const at = awaited.at,
      kept = (x0, z0, side) => at && away(x0, z0, side, at.x + O.x, at.z + O.z) < 60;
    for (const s of sources.values())
      for (const [k, b] of s.blocks) {
        const x0 = s.x0 + (k % s.n) * s.side,
          z0 = s.z0 + Math.floor(k / s.n) * s.side;
        if (away(x0, z0, s.side, X, Z) > keep && !kept(x0, z0, s.side)) {
          clear(b);
          s.blocks.delete(k);
        }
      }
  }
  // (what waits for its outlines tells nobody when they come)
  if (busy || (idle && idle++ % 20)) return;
  if (!todo.length) todo = left(...here, r);
  if (!todo.length) return void (idle ||= 1);
  idle = 0;
  busy = true;
  later(() => {
    busy = false;
    const t = performance.now();
    // one after the other, the nearest first
    while (todo.length && performance.now() - t < share) {
      const [, s, i, j] = todo.pop();
      if (!s.alive) continue; // taken away in the meantime
      if (!s.sorted) {
        s.sorted = s.sort();
        todo = left(...here, r); // now it is known what it holds
      } else if (s.ready && s.bins.has(j * s.n + i) && !s.blocks.has(j * s.n + i)) build(s, i, j);
    }
  });
}
/** for somebody who waits to be put down there: for so many milliseconds what is within r metres */
export function hurry(x, z, r, ms) {
  for (const t = performance.now(); performance.now() - t < ms && work(x + O.x, z + O.z, r););
}
// everything at once: for tests, and before the first step in a new place
export function load(x, z, r = 60) {
  for (let i = 0; i < 4000 && work(x + O.x, z + O.z, r); i++);
}
// Is all there within r metres? Until a cell of the city has come nobody knows what it holds: then no
export function ready(x, z, r = 12) {
  const X = x + O.x,
    Z = z + O.z;
  if (!land.ready(x, z)) return false;
  // the cell of this very spot: a neighbour's roads run on over the edge and are there first, but the road here is not among them
  let any = false;
  for (const s of by(X, Z, 0)) if (s.cell && s.own(X, Z)) any = true;
  // at sea no cell ever comes
  return (any || !!hooks.bare?.(X, -Z)) && !next(X, Z, r, true);
}

// ---- the sources ----
/** What has come and gone, for those who plan their ways ahead (js/mod/rounds.js): `at` counts up; since(n, x0, z0, x1, z1): has anything
 *  changed there after n? The last few hundred changes are kept, before that the answer is yes. */
export const news = {
  at: 0,
  list: [],
  tell(s) {
    news.list.push([++news.at, s.x0, s.z0, s.x0 + s.side * s.n, s.z0 + s.side * s.n]);
    if (news.list.length > 400) news.list.splice(0, 100);
  },
  since(n, x0, z0, x1, z1) {
    if (n < news.at - news.list.length) return true;
    for (let k = news.list.length - 1; k >= 0 && news.list[k][0] > n; k--) {
      const [, a, b, c, d] = news.list[k];
      if (a < x1 + O.x && c > x0 + O.x && b < z1 + O.z && d > z0 + O.z) return true;
    }
    return false;
  },
};
// A floor made anew (its place came again on finer land) is there again in the same picture where somebody stands: they would fall through it otherwise
function underfoot(s) {
  if (!feet || away(s.x0, s.z0, s.side * s.n, ...feet) > 3) return;
  while (!s.sorted) s.sorted = s.sort();
  for (const k of s.bins.keys()) {
    const i = k % s.n,
      j = Math.floor(k / s.n);
    if (!s.blocks.has(k) && away(s.x0 + i * s.side, s.z0 + j * s.side, s.side, ...feet) < 3) build(s, i, j);
  }
}
const source = (id, s) => {
  drop(id);
  news.tell(s);
  s.blocks = new Map();
  s.alive = true;
  sources.set(id, s);
  over(s, (q) => q.add(s));
  fresh = true;
};
const drop = (id) => {
  const s = sources.get(id);
  if (!s) return;
  for (const b of s.blocks.values()) clear(b);
  s.alive = false;
  sources.delete(id);
  over(s, (q) => q.delete(s));
  news.tell(s);
  for (const f of hooks.floor) f(id, null);
};
export const cell = (c, D) => {
  uncell(c);
  source('cell:' + c.cx + '_' + c.cy, new CellSource(c, D));
};
export const uncell = (c) => {
  for (const s of rooms.get(c.cx + '_' + c.cy)?.values() || []) clear(s.block);
  rooms.delete(c.cx + '_' + c.cy);
  drop('cell:' + c.cx + '_' + c.cy);
};
// Houses with recesses, stairs and rooms, drawn while one is near, in place of their plain boxes.
//   homes(c, name, { boxes, rings, solids })  c: { cx, cy }, name: any, a square of the cell for example
//     boxes: numbers i of the houses in D.a (0, 4, 8, ...), rings: first corners of the outlines in D.poly
//     solids: rows of 8: kind (0 wall, 1 floor of wood, 2 of concrete, 3 a front that is closed to wheels alone), x, z in metres from the middle of the cell, half length, half width,
//             yaw as three.js turns it, bottom, top: heights in the scene. Any of them can be stood on
//   homes(c, name, null)  they are plain again. A cell that is dropped or comes anew takes them with it
const rooms = new Map(); // cell -> Map(name -> { block, ids })
export function homes(c, name, what) {
  const id = c.cx + '_' + c.cy,
    source = sources.get('cell:' + id);
  if (!source) return false;
  if (!rooms.has(id)) rooms.set(id, new Map());
  const mine = rooms.get(id),
    was = mine.get(name);
  if (was) {
    mine.delete(name);
    clear(was.block);
    for (const k of was.ids) source.gone.delete(k);
    // the new ones may be the same houses again: those stay as they are
    const next = new Set(ids(what)),
      shut = was.ids.filter((k) => !next.has(k));
    each(source, shut, false);
  }
  if (!what) return true;
  const list = ids(what),
    block = { keys: new Set(), count: 0 };
  stat.blocks++;
  mine.set(name, { block, ids: list });
  for (const k of list) source.gone.add(k);
  each(source, list, true);
  const { solids } = what,
    [X, Z] = source.middle;
  for (let k = 0; k < solids.length; k += 8) {
    const [kind, x, z, hl, hw, yaw, y0, y1] = solids.subarray ? solids.subarray(k, k + 8) : solids.slice(k, k + 8);
    put(new (kind === 3 ? Bar : Box)(X + x, Z + z, yaw, hl, hw, y0, y1, kind === 1 ? 'wood' : 'concrete'), block);
  }
  return true;
}
function each(source, list, open) {
  if (!source.sorted) return; // js/play/cells.js makes them so from the start
  const at = new Map(); // block of the cell -> the houses of it
  for (const k of list) {
    const b = source.home(k);
    at.get(b)?.add(k) || at.set(b, new Set([k]));
  }
  for (const [b, houses] of at)
    if (b === undefined) for (const q of source.blocks.values()) hollow(q, houses, open);
    else if (source.blocks.has(b)) hollow(source.blocks.get(b), houses, open);
}
const ids = (what) => [...(what?.boxes || []), ...Array.from(what?.rings || [], (v) => -1 - v)];
hooks.cell.push(cell);
hooks.drop.push(uncell);
// trunks of the trees outside the city, and the boulders
export const wild = (id, w) => (w ? source(id, new (w.stones ? StoneSource : WildSource)(w)) : drop(id));
hooks.wild.push(wild);
hooks.water.push((w) => water(w));
// Long arrays of triangles, walls and the like, sorted into blocks. todo: [{ list, each: how many numbers make one,
// mid(list, at): its middle or, when `shared`, its [x0, z0, x1, z1], make(at, put) }]
class Sorted {
  constructor(x0, z0, side, n) {
    Object.assign(this, { x0, z0, side, n, ready: true, todo: [], bins: new Map() });
  }
  sort() {
    // in pieces of 20,000, so that a big place does not hold up a frame
    const t = this.todo[0];
    if (!t) return true;
    const { list, each, mid, make } = t,
      end = Math.min(list.length, (t.at || 0) + each * 20000),
      place = (v, from) => Math.max(0, Math.min(this.n - 1, Math.floor((v - from) / this.side)));
    for (let k = t.at || 0; k < end; k += each) {
      const [x, z, x1 = x, z1 = z] = mid(list, k);
      for (let i = place(x, this.x0); i <= place(x1, this.x0); i++)
        for (let j = place(z, this.z0); j <= place(z1, this.z0); j++) {
          const q = j * this.n + i;
          let b = this.bins.get(q);
          if (!b) this.bins.set(q, (b = new Map()));
          b.get(make)?.push(k) || b.set(make, [k]);
        }
    }
    t.at = end;
    if (end === list.length) this.todo.shift();
    return !this.todo.length;
  }
  make(i, j, put) {
    for (const [make, L] of this.bins.get(j * this.n + i) || []) for (const k of L) make(k, put);
  }
}
// has the water of the flat old area come? It is on its way beside the houses, and may be later than they are
export const watered = () => sources.has('water:0');
// The water of the flat old area: { top: [{ p, i }], bank: [{ p }] } as js/static.js makes it. Its banks go down three metres from the ground.
export function water({ top, bank }) {
  const sheet = (id, p, n, todo) => {
    let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let v = 0; v < p.length; v += 3) {
      x0 = Math.min(x0, p[v]);
      x1 = Math.max(x1, p[v]);
      z0 = Math.min(z0, p[v + 2]);
      z1 = Math.max(z1, p[v + 2]);
    }
    const s = new Sorted(x0, z0, Math.max(x1 - x0, z1 - z0) / n + 0.01, n);
    s.shared = true;
    s.todo.push(todo);
    source(id, s);
  };
  const around = (X, Z) => [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)];
  // Their arrays go to the graphics card and are gone afterwards. What is needed here is far less: of a bank, which has four corners, where it
  // begins and ends
  const ends = (p) => {
    const q = new Float32Array(p.length / 3);
    for (let v = 0, n = 0; v < p.length; v += 12)
      ((q[n++] = p[v]), (q[n++] = p[v + 2]), (q[n++] = p[v + 3]), (q[n++] = p[v + 5]));
    return q;
  };
  top
    .map(({ p, i }) => ({ p: p.slice(), i: i.slice() }))
    .forEach(({ p, i }, k) =>
      sheet('water:' + k, p, 32, {
        list: i,
        each: 3,
        mid: (_, v) => {
          const [a, b, c] = [i[v] * 3, i[v + 1] * 3, i[v + 2] * 3];
          return around([p[a], p[b], p[c]], [p[a + 2], p[b + 2], p[c + 2]]);
        },
        make: (v, put) => {
          const [a, b, c] = [i[v] * 3, i[v + 1] * 3, i[v + 2] * 3];
          put(new Water(p[a], p[a + 2], p[b], p[b + 2], p[c], p[c + 2], WL));
        },
      }),
    );
  bank.forEach(({ p: all }, k) => {
    const p = ends(all);
    sheet('bank:' + k, all, 16, {
      list: p,
      each: 4,
      mid: (_, v) => around([p[v], p[v + 2]], [p[v + 1], p[v + 3]]),
      make: (v, put) => put(new Wall(p[v], p[v + 1], p[v + 2], p[v + 3], BED - 1, -0.05, BED - 1, -0.05, 0.02)),
    });
  });
}
// into how many blocks a side of `size` metres is cut: as many as it takes, for a thing whose copies stand all over the city must not be made all at once
const cut = (size, side) => Math.max(1, Math.min(4096, Math.round(size / side)));
const KINDS = ['concrete', 'wood', 'metal', 'grass', 'sand', 'water'];
// A place modelled by hand: { x, y, z, yaw: where its 0, 0, 0 lies in the scene, turned like three.js' rotation.y; box: [x0, y0, z0, x1, y1, z1];
//   walls: [ax, az, bx, bz, y0, y1, ...]                 upright faces, solid from both sides
//   posts: [x, z, r, y0, y1, ...]                        round things
//   boxes: [x, z, yaw, halfLength, halfWidth, y0, y1, ...]  solid blocks one can stand on
//   floors: [x0, y0, z0, x1, y1, z1, x2, y2, z2, ...]    triangles to stand on; steeper than 50 degrees they are walls
//   lids: triangles as in floors, roofs of thatch and bare ceilings: they stop the camera and whatever else asks ray(), not feet and shoulders
//   kinds: one a floor triangle, a place in KINDS        all in metres of the place itself. The arrays are kept, not copied
//   step, from: walls and floors are counted in steps of so many metres from there [x, y, z], see pack() in soup.js }
// It stays where it is in the country when the frame of the scene shifts. add() with the same id replaces it.
export function add(
  id,
  { x = 0, y = 0, z = 0, yaw = 0, walls, posts, boxes, floors, kinds, lids, box, step = 1, from = [0, 0, 0] },
) {
  const X = x + O.x,
    Z = z + O.z,
    c = Math.cos(yaw),
    s = Math.sin(yaw),
    px = (u, w) => X + u * c + w * s,
    pz = (u, w) => Z - u * s + w * c,
    ux = (v) => v * step + from[0],
    uy = (v) => v * step + from[1],
    uz = (v) => v * step + from[2];
  let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
  const wide = (u, w) => {
    x0 = Math.min(x0, px(u, w));
    x1 = Math.max(x1, px(u, w));
    z0 = Math.min(z0, pz(u, w));
    z1 = Math.max(z1, pz(u, w));
  };
  if (box) for (const u of [box[0], box[3]]) for (const w of [box[2], box[5]]) wide(u, w);
  else {
    for (let k = 0; k < (walls?.length || 0); k += 6)
      (wide(ux(walls[k]), uz(walls[k + 1])), wide(ux(walls[k + 2]), uz(walls[k + 3])));
    for (let k = 0; k < (posts?.length || 0); k += 5) wide(posts[k], posts[k + 1]);
    for (let k = 0; k < (boxes?.length || 0); k += 7) wide(boxes[k], boxes[k + 1]);
    for (let k = 0; k < (floors?.length || 0); k += 3) wide(ux(floors[k]), uz(floors[k + 2]));
    for (let k = 0; k < (lids?.length || 0); k += 3) wide(ux(lids[k]), uz(lids[k + 2]));
  }
  if (x0 > x1) return drop(id);
  const size = Math.max(x1 - x0, z1 - z0) + 0.01,
    n = cut(size, 60),
    q = new Sorted(x0, z0, size / n, n);
  if (walls?.length)
    q.todo.push({
      list: walls,
      each: 6,
      mid: (a, k) => {
        const u = ux((a[k] + a[k + 2]) / 2),
          w = uz((a[k + 1] + a[k + 3]) / 2);
        return [px(u, w), pz(u, w)];
      },
      make: (k, put) => {
        const [a, b, d, e] = [ux(walls[k]), uz(walls[k + 1]), ux(walls[k + 2]), uz(walls[k + 3])],
          [lo, hi] = [uy(walls[k + 4]), uy(walls[k + 5])];
        put(new Wall(px(a, b), pz(a, b), px(d, e), pz(d, e), y + lo, y + hi));
      },
    });
  if (posts?.length)
    q.todo.push({
      list: posts,
      each: 5,
      mid: (a, k) => [px(a[k], a[k + 1]), pz(a[k], a[k + 1])],
      make: (k, put) =>
        put(new Post(px(posts[k], posts[k + 1]), pz(posts[k], posts[k + 1]), posts[k + 2], y + posts[k + 3], y + posts[k + 4])),
    });
  if (boxes?.length)
    q.todo.push({
      list: boxes,
      each: 7,
      mid: (a, k) => [px(a[k], a[k + 1]), pz(a[k], a[k + 1])],
      make: (k, put) => {
        const [a, b, turn, hl, hw, lo, hi] = Array.from({ length: 7 }, (_, i) => boxes[k + i]);
        put(new Box(px(a, b), pz(a, b), yaw + turn, hl, hw, y + lo, y + hi));
      },
    });
  for (const f of [floors, lids])
    if (f?.length)
      q.todo.push({
        list: f,
        each: 9,
        mid: (a, k) => {
          const u = ux((a[k] + a[k + 3] + a[k + 6]) / 3),
            w = uz((a[k + 2] + a[k + 5] + a[k + 8]) / 3);
          return [px(u, w), pz(u, w)];
        },
        make: (k, put) => {
          const v = (i) => {
            const [a, h, b] = [ux(f[k + i]), uy(f[k + i + 1]), uz(f[k + i + 2])];
            return [px(a, b), y + h, pz(a, b)];
          };
          put(f === lids ? new Lid(...v(0), ...v(3), ...v(6)) : new Tri(...v(0), ...v(3), ...v(6), KINDS[kinds?.[k / 9] || 0]));
        },
      });
  source(id, q);
  underfoot(q);
  if (floors?.length || boxes?.length)
    for (const f of hooks.floor) f(id, { X, Z, y, c, s, floors, boxes, kinds, around: [x0, z0, x1, z1] });
}
export const remove = drop;
// The same small thing in many places. rows of 12 as in js/props.js: x, y, z, yaw, size in x, y, z, ...; blocks: see soup.js
// frame: [x, z] of js/land/frame.js' O that the rows are measured from
export function many(id, rows, blocks, frame = [O.x, O.z], kind = 'metal') {
  let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let k = 0; k < rows.length; k += 12) {
    x0 = Math.min(x0, rows[k]);
    x1 = Math.max(x1, rows[k]);
    z0 = Math.min(z0, rows[k + 2]);
    z1 = Math.max(z1, rows[k + 2]);
  }
  if (x0 > x1 || !blocks.length) return drop(id);
  const [X, Z] = frame,
    size = Math.max(x1 - x0, z1 - z0) + 0.01,
    n = cut(size, 80),
    q = new Sorted(x0 + X, z0 + Z, size / n, n);
  q.todo.push({
    list: rows,
    each: 12,
    mid: (a, k) => [a[k] + X, a[k + 2] + Z],
    make: (k, put) => {
      const [x, y, z, yaw, sx, sy, sz] = Array.from({ length: 7 }, (_, i) => rows[k + i]),
        c = Math.cos(yaw),
        s = Math.sin(yaw);
      for (const [u, w, hl, hw, lo, hi] of blocks)
        if ((hi - lo) * sy > 0.2)
          put(
            new Box(
              x + X + u * sx * c + w * sz * s,
              z + Z - u * sx * s + w * sz * c,
              yaw,
              hl * sx,
              hw * sz,
              y + lo * sy,
              y + hi * sy,
              kind,
            ),
          );
    },
  });
  source(id, q);
}

// ---- what moves ----
const movers = [];
const pool = [];
const sound = (m) => {
  if (Number.isFinite(m.x + m.z + m.y0 + m.y1 + m.yaw + m.hl + m.hw)) return true;
  if (!stat.lost)
    console.warn(
      'solid: something that moves is nowhere',
      (stat.lost = JSON.stringify({ ...m, id: m.id?.id ?? m.id?.k ?? String(m.id) })),
    );
  return false; // else whoever touches it is nowhere too
};
export function moving(list) {
  movers.length = 0;
  for (const m of list) {
    if (!sound(m)) continue;
    const b = (pool[movers.length] ??= new Box(0, 0, 0, 1, 1, 0, 1));
    b.x = m.x + O.x;
    b.z = m.z + O.z;
    b.c = Math.cos(m.yaw);
    b.s = Math.sin(m.yaw);
    b.hl = m.hl;
    b.hw = m.hw;
    b.y0 = m.y0;
    b.y1 = m.y1;
    b.kind = m.kind || 'metal';
    b.who = m.id ?? m;
    movers.push(b);
  }
}

// ---- the questions ----
// other surfaces: f(x, z, y) -> { y, kind } or null, in scene metres; for ground that is worked out and not modelled (js/hero/ground.js)
export const layers = [];
// (under trees and bushes leaves and green cover the earth: no dust rises there)
const OF = [];
for (const [k, name] of Object.entries({
  none: 'earth',
  forest: 'grass',
  shrub: 'grass',
  grass: 'grass',
  crop: 'earth',
  paddy: 'earth',
  town: 'concrete',
  bare: 'earth',
  sand: 'sand',
  water: 'earth',
  marsh: 'grass',
  mangrove: 'earth',
  orchard: 'grass',
  rubber: 'grass',
  oilpalm: 'grass',
  coconut: 'grass',
  rock: 'rock',
  slab: 'rock',
}))
  // prettier-ignore
  OF[KIND[k]] = name;
const n3 = [0, 1, 0];
/** the ground as it is seen: with the banks and cuttings of the roads, which run on far beyond their pavements */
export const bare = (x, z) => hooks.dug?.(x, z) ?? land.at(x, z);
// how it leans there
function lean(x, z, n) {
  const h = bare(x, z),
    a = (h - bare(x + 0.7, z)) / 0.7,
    b = (h - bare(x, z + 0.7)) / 0.7,
    l = 1 / len3(a, 1, b);
  ((n[0] = a * l), (n[1] = l), (n[2] = b * l));
}
export function ground(x, z, y = 0, out = {}) {
  const X = x + O.x,
    Z = z + O.z,
    lim = y + STEP_UP,
    q = square(X, Z);
  let best = bare(x, z),
    kind = null,
    shape = null,
    bent = null, // the road on a slope that lies here
    wet = land.water(x, z) ?? pond(X, -Z);
  const dry = best,
    banked = hooks.dug && Math.abs(best - land.at(x, z)) > 0.02;
  if (wet !== null && wet <= best) wet = null;
  if (q) {
    let street = null,
      far = 0;
    for (const s of q.flat) {
      if (s.wet) {
        if (wet === null && s.holds(X, Z)) {
          wet = s.y0;
          best = Math.min(best, BED);
        }
      } else {
        const d = s.off(X, Z);
        if (d < s.half + s.verge && (!street || d - s.half < far)) {
          street = s;
          far = d - s.half;
        }
      }
    }
    let bed = dry;
    if (street && street.ya !== null) {
      // cut into the slope or banked up, and beyond its edge the ground comes back to where it was
      const t = Math.max(0, Math.min(1, (far / street.verge - 0.4) / 0.6));
      bed = street.level(X, Z);
      bed += (dry - bed) * t * t * (3 - 2 * t);
      bent = street;
    }
    if (street && bed + TARMAC <= lim) {
      // on dry land, or a small bridge over a canal
      best = bed + TARMAC;
      kind = far < 0 ? street.kind : 'concrete';
      wet = null;
    }
    for (const s of q.solid) {
      const h = s.top(X, Z, lim);
      if (h > best) {
        best = h;
        shape = s;
      }
    }
  }
  for (const f of layers) {
    const h = f(x, z, y);
    if (h?.cut && !shape && h.y <= lim) best = Math.min(best, h.y); // the ground itself has given way there
    if (h && h.y > best - (shape ? 0 : 0.2) && h.y <= lim) {
      best = h.y;
      kind = h.kind;
      shape = null;
      wet = h.water ?? null;
    }
  }
  out.on = null;
  // out.fixed: only what does not move
  if (!out.fixed)
    for (const s of movers) {
      const h = s.top(X, Z, lim);
      if (h > best) {
        best = h;
        shape = s;
        out.on = s.who;
      }
    }
  if (shape) {
    kind = shape.kind;
    shape.up(X, Z, n3);
    if (wet !== null && best > wet - 0.02) wet = null;
  } else if (bent && best !== dry) {
    // level across, as steep as the road along it
    const dx = bent.bx - bent.ax,
      dz = bent.bz - bent.az,
      k = -(bent.yb - bent.ya) / (dx * dx + dz * dz || 1),
      m = 1 / len3(dx * k, 1, dz * k);
    n3[0] = dx * k * m;
    n3[1] = m;
    n3[2] = dz * k * m;
  } else if (banked) lean(x, z, n3);
  else if (!old(X, -Z)) land.normal(x, z, n3);
  else ((n3[0] = 0), (n3[1] = 1), (n3[2] = 0));
  out.y = best;
  out.water = wet;
  out.kind = wet !== null ? 'water' : kind || OF[land.kind(x, z)] || 'earth';
  out.nx = n3[0];
  out.ny = n3[1];
  out.nz = n3[2];
  return out;
}
const P = { x: 0, z: 0 };
export function push(x, z, r, y, h, out = [0, 0, 0], me = null) {
  P.x = x + O.x;
  P.z = z + O.z;
  let hits = 0;
  Bar.on = me === false;
  // the first round finds everything within reach, the next ones look whether one wall has pushed it into another
  for (let round = 0; round < 5; round++) {
    const m = ++mark;
    let any = false;
    const a = Math.floor((P.x - r) / SIDE),
      b = Math.floor((P.x + r) / SIDE),
      c = Math.floor((P.z - r) / SIDE),
      d = Math.floor((P.z + r) / SIDE);
    for (let i = a; i <= b; i++)
      for (let j = c; j <= d; j++) {
        const q = squares.get(keyOf(i, j));
        if (!q) continue;
        for (const s of q.solid) {
          if (s.mark === m) continue;
          s.mark = m;
          if (s.out(P, r, y, h)) {
            any = true;
            hits++;
          }
        }
      }
    if (me !== false)
      for (const s of movers)
        if (s.who !== me && s.out(P, r, y, h)) {
          any = true;
          hits++;
        }
    if (!any) break;
  }
  Bar.on = false;
  out[0] = P.x - x - O.x;
  out[1] = P.z - z - O.z;
  out[2] = hits;
  return out;
}
const R = { ax: 0, ay: 0, az: 0, dx: 0, dy: 0, dz: 0, thin: 0 };
// what stands in the way of a cylinder, the shapes themselves: for tests and for finding faults
export function inside(x, z, r, y, h) {
  const at = { x: x + O.x, z: z + O.z },
    P = { ...at },
    seen = new Set();
  for (let i = Math.floor((P.x - r) / SIDE); i <= Math.floor((P.x + r) / SIDE); i++)
    for (let j = Math.floor((P.z - r) / SIDE); j <= Math.floor((P.z + r) / SIDE); j++)
      for (const s of squares.get(keyOf(i, j))?.solid ?? []) {
        Object.assign(P, at);
        if (s.out?.(P, r, y, h)) seen.add(s);
      }
  return [...seen];
}
// still: only what stands for good; a passing car or train is no wall to the ear
export function ray(ax, ay, az, bx, by, bz, thin = 0.35, still = false) {
  R.ax = ax + O.x;
  R.ay = ay;
  R.az = az + O.z;
  R.dx = bx - ax;
  R.dy = by - ay;
  R.dz = bz - az;
  R.thin = thin / 2;
  let best = 1;
  const m = ++mark,
    sx = R.dx > 0 ? 1 : -1,
    sz = R.dz > 0 ? 1 : -1,
    tx = Math.abs(SIDE / (R.dx || 1e-12)),
    tz = Math.abs(SIDE / (R.dz || 1e-12));
  let i = Math.floor(R.ax / SIDE),
    j = Math.floor(R.az / SIDE),
    nx = (sx > 0 ? (i + 1) * SIDE - R.ax : R.ax - i * SIDE) / Math.abs(R.dx || 1e-12),
    nz = (sz > 0 ? (j + 1) * SIDE - R.az : R.az - j * SIDE) / Math.abs(R.dz || 1e-12);
  // from square to square along the way
  for (let from = 0; from < best;) {
    const q = squares.get(keyOf(i, j));
    if (q)
      for (const s of q.solid) {
        if (s.mark === m) continue;
        s.mark = m;
        const t = s.cut(R);
        if (t < best) best = t;
      }
    if (nx < nz) {
      from = nx;
      nx += tx;
      i += sx;
    } else {
      from = nz;
      nz += tz;
      j += sz;
    }
  }
  if (!still) for (const s of movers) best = Math.min(best, s.cut(R));
  // and the land itself: looked at every two metres
  const l = len(R.dx, R.dz),
    n = land.on ? Math.min(60, Math.ceil(l / 2)) || 1 : 1;
  let was = ay - bare(ax, az);
  for (let k = 1; k <= n; k++) {
    const t = k / n;
    if ((k - 1) / n >= best) break;
    const h = ay + R.dy * t - bare(ax + R.dx * t, az + R.dz * t);
    if (h < 0 && was >= 0) best = Math.min(best, (k - 1 + was / (was - h)) / n);
    was = h;
  }
  return best;
}
// Cloth and the like: nobody bumps into it, but the camera should not stand in it. id -> rows [x, z, yaw as three.js turns it, half length,
// half depth, bottom, top] in scene metres, which whoever sets them keeps up to date (js/th/maeklong). veiled(): the free share of the way, as ray()
export const veils = new Map();
export function veiled(ax, ay, az, bx, by, bz) {
  let best = 1;
  for (const rows of veils.values())
    for (const [x, z, yaw, l, w, y0, y1] of rows) {
      if (Math.abs(ax - x) > 12 || Math.abs(az - z) > 12) continue;
      const c = Math.cos(yaw),
        s = Math.sin(yaw),
        at = (X, Z) => [(X - x) * c - (Z - z) * s, (X - x) * s + (Z - z) * c],
        [p, q] = at(ax, az),
        [u, v] = at(bx, bz);
      let t0 = 0,
        t1 = 1;
      for (const [a, b, lo, hi] of [
        [p, u, -l, l],
        [q, v, -w, w],
        [ay, by, y0, y1],
      ]) {
        const d = b - a;
        if (Math.abs(d) < 1e-6) {
          if (a < lo || a > hi) t0 = 2;
          continue;
        }
        t0 = Math.max(t0, Math.min((lo - a) / d, (hi - a) / d));
        t1 = Math.min(t1, Math.max((lo - a) / d, (hi - a) / d));
      }
      if (t0 > 0 && t0 < t1) best = Math.min(best, t0); // whoever stands in it already may look out
    }
  return best;
}
// the surface of the water at a place, or null on dry land
export const wet = (x, z) => {
  const w = land.water(x, z) ?? pond(x + O.x, -(z + O.z));
  if (w !== null) return w;
  for (const s of square(x + O.x, z + O.z)?.flat || []) if (s.wet && s.holds(x + O.x, z + O.z)) return s.y0;
  return null;
};
// the street one is on or next to: { x, z: the nearest point of its middle, dx, dz: its direction, half, verge, kind, class, off }; r: how far to look
// The grounds of temples: one walks through them and sits on their steps, but nobody climbs about on anything there. [x0, z0, x1, z1] in country
// metres (x east, z minus north); whoever builds a temple adds its own
export const holy = [];
export const isHoly = (x, z) => {
  const X = x + O.x,
    Z = z + O.z;
  for (let i = 0; i < holy.length; i++) {
    const h = holy[i];
    if (X > h[0] && X < h[2] && Z > h[1] && Z < h[3]) return true;
  }
  return false;
};
export function street(x, z, r = 40) {
  const X = x + O.x,
    Z = z + O.z,
    m = ++mark,
    n = Math.ceil(r / SIDE);
  let best = null,
    far = r;
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++)
      for (const s of square(X + i * SIDE, Z + j * SIDE)?.flat || []) {
        if (s.wet || s.mark === m) continue;
        s.mark = m;
        const d = s.off(X, Z);
        if (d - s.half < far) {
          far = d - s.half;
          best = s;
        }
      }
  if (!best) return null;
  const dx = best.bx - best.ax,
    dz = best.bz - best.az,
    l = len(dx, dz) || 1,
    t = Math.max(0, Math.min(1, ((X - best.ax) * dx + (Z - best.az) * dz) / (l * l)));
  return {
    x: best.ax + dx * t - O.x,
    y: best.ya === null ? bare(x, z) : best.level(X, Z),
    z: best.az + dz * t - O.z,
    dx: dx / l,
    dz: dz / l,
    half: best.half,
    verge: best.verge,
    kind: best.kind,
    class: best.class,
    off: best.off(X, Z),
  };
}

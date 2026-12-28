// People: walkers on the pavements, crowds at crossings and bus stops, stallholders and their customers, umbrellas when it rains.
// Everyone is placed once when a cell arrives; the vertex shader then walks them to and fro, so a crowd of thousands costs nothing here.
//
// What they look like is in ../traffic: figure.js (shapes), wardrobe.js (who wears what), gait.js (how they move and are lit).
//
//   walkway(key, [[x, y, h], ...], { width, perMetre, who })   adds a stream of walkers along any line, plan metres and height
//   crowd(key, x, y, h, n, radius, facing, { hall, who }) adds a standing group;   remove(key) takes either away again. hall: they kneel in a temple, barefoot. who: rowsFor()
//   seat(key, [[x, y, h, facing], ...])                   people on stools
//   file(key, [x, y, h], [x, y, h], n, { who, gap, pace })  monks and the like, one behind the other
//   skirt(key, [{ x, z, r, hours }])                       spots the crowd walks round, scene metres: monks at their alms; [] takes them away
//   lead(...)                                             someone who is moved by another module, told anew every frame (stations)
//
// Who stands where follows from the place and the world's clock alone (js/play/online/clock.js), so that all players see the same people.
// Those close to the player wake up: js/th/folk takes them over (`mind`) and hands them back to their round afterwards.
import { LOW, SEATS, STOOL } from '../th/folk/seats.js';
import * as THREE from 'three';
import * as engine from '../engine.js';
import { mat, scene, camera, cells, hour, Q, S, GX, GY } from '../engine.js';
import { COMMON } from '../glsl.js';
import { hooks, later, unseen } from '../hooks.js';
import { CITY } from '../city.js';
import { giveWay, lane } from '../traffic/lane.js';
import { cleared, inHero } from '../extras/ground.js';
import { O, frameFor, home } from '../land/frame.js';
import { cutLand } from '../cut.js';
import { exact, exact3 } from '../play/len.js';
import { hero, heroReady, plots, plotsReady, zebras, banks } from '../traffic/hero.js';
import { minor, junctions, edges, on as alongside } from '../traffic/net.js';
import { figures } from '../traffic/figure.js';
import { VS, FS, SHADE_VS, SHADE_FS } from '../traffic/gait.js';
import { dress, under, ACT } from '../traffic/wardrobe.js';
import { moving, ashore } from '../traffic/moving.js';
import * as sim from '../traffic/sim.js';
import { land } from '../land/index.js';
import { tidy, traffic, spotNear } from './rounds.js';
export { skirt } from './rounds.js';
traffic({ edges, on: alongside });
import { locals } from '../th/folk/local.js';
import { dressFor, robed } from '../th/folk/cast.js';
import { apart as decent, KNEELS, places, visitor } from '../th/folk/temple.js';

// ---- the crowd ----
// 24 numbers each, as gait.js reads them: a start x y z and place in the round; b end x y z and speed or facing; c seed, light, mode, extra;
// then twelve from the wardrobe
const W = 24,
  store = new Map(), // key -> { a: numbers, room: the array they live in, x0, x1, z0, z1 }
  few = () => Q.near < 2000,
  PI = Math.PI;
let RANGE = 330;
const uni = {
    uClock: { value: 0 }, // the traffic's own clock, so that walkers and signals agree
    uCrowd: { value: 1 },
    uSunny: { value: 0 }, // time for a parasol
    uHour: { value: 0 },
    tFolk: { value: null },
    uLane: { value: new THREE.Vector4() },
    uLaneBy: { value: new THREE.Vector2() },
  },
  v = (x) => ({ value: x });
// Levels of detail: how far each reaches, and how many of them there may be. In a dense crowd the radii shrink until the numbers fit.
let LEVELS = [
  [9, 5],
  [22, 22],
  [46, 80],
  [115, 270],
  [330, 700],
];
const CLOSE = 3; // the first three are chosen anew every frame, the others now and then
let sets = null, // the five layers
  shade = null,
  ready3 = false;
const layer = (geo, max, u, vs, fs, order, o) => {
  const g = new THREE.InstancedBufferGeometry(),
    b = new THREE.InstancedInterleavedBuffer(new Float32Array(max * W), W).setUsage(THREE.DynamicDrawUsage);
  if (geo.index) g.index = geo.index;
  for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]);
  ['iA', 'iB', 'iC', 'iD', 'iE', 'iF'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4)));
  g.instanceCount = 0;
  const k = mat(vs, COMMON + fs, { ...uni, ...u }, { side: 2, ...o }),
    m = new THREE.Mesh(g, o ? k : moving(k));
  m.frustumCulled = false;
  m.matrixAutoUpdate = false;
  m.renderOrder = order;
  scene.add(ashore(m));
  return { g, b, m, max, u: k.uniforms, tris: (geo.index || geo.attributes.position).count / 3, still: 0 };
};
// a fast repeatable generator per cell
const dice = (s) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
// ... and per group: from its name and place, whatever was built before it
const seedOf = (key, x, y) => {
  let h = 2166136261;
  for (const c of `${key} ${Math.round(x + O.x)} ${Math.round(y - O.z)}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};
// the shaders' own random numbers, for the few things that have to be known on both sides
const F = Math.fround,
  fr = (x) => F(x - Math.floor(x));
const h1 = (p) => {
  p = fr(F(p * 0.1031));
  p = F(p * F(p + 33.33));
  p = F(p * F(p + p));
  return fr(p);
};
const TURN = 0.28; // walkers go round in a narrow loop at either end; as in gait.js
const rank = (seed) => h1(F(F(seed) * 1931)); // who is out at quiet hours
// a seed for someone who comes and goes together with another
const mate = (r, seed) => {
  const k = rank(seed);
  let best = r(),
    d = 1;
  for (let i = 0; i < 40 && d > 0.012; i++) {
    const s = r(),
      e = Math.abs(rank(s) - k);
    if (e < d) [d, best] = [e, s];
  }
  return best;
};
// Outfits are drawn as they are needed, a thousand to a kind; nobody meets their double
const racks = {};
const POOL = 1024;
const outfit = (r, kind, o = null) => {
  // outside Bangkok the place says who somebody is (o.who); the role is kept beside the row that is about to be pushed
  const role = o?.who?.(r);
  if (role) (o.roles ??= [])[o.length / W] = role;
  const k = (racks[role ? kind + ' ' + role : kind] ??= []),
    i = (r() * POOL) | 0,
    q = dice(i * 6151 + kind.length * 97 + kind.charCodeAt(0) * 7);
  if (k[i]) return k[i];
  let row = role ? dressFor(q, role, kind) : dress(q, kind);
  // where the place says who somebody is, only a monk wears the robe
  for (let n = 0; role && role !== 'monk' && robed(row) && n < 9; n++) row = dressFor(q, role, kind);
  return (k[i] = row);
};
// an empty list of rows for the people round a place, in the numbers of a key
export const lay = new Set(); // keys of crowds without monks: a market beside a temple
// (who: most of them are of this role of js/th/folk/cast.js, the rest are guests as in the street: 'beach' for those on the sand)
const rowsFor = (key, x, y, who) => {
  if (who) return Object.assign([], { who: (r) => (r() < 0.85 ? who : 'tourist') });
  const [fx, fz] = frameFor(key),
    role = locals(x + fx, y - fz)?.role;
  return Object.assign([], { who: role && lay.has(key) ? (r) => ((r = role(r)) === 'monk' ? 'walker' : r) : role });
};
// room: how far to the side of their line there is ground
const walker = (o, r, x0, y0, h0, x1, y1, h1, room = 0.6) => {
  const L = Math.hypot(x1 - x0, y1 - y0),
    q = r(),
    seed = r(),
    at = r(),
    v = q < 0.2 ? 0.7 + r() * 0.25 : q > 0.8 ? 1.4 + r() * 0.3 : 0.98 + r() * 0.42, // strollers, people in a hurry, the rest
    row = (v, s, side, d) => o.push(x0, h0, -y0, at, x1, h1, -y1, v, s, 0, 0, side, ...d),
    kind = room > 0.55 && L > 6 ? r() : 1;
  if (kind < 0.035) {
    // a grown-up with a child by the hand, on the left
    const s = 0.75 + r() * 0.15;
    row(s, seed, 0.33, dress(r, 'parent', ACT.lead));
    row(s, mate(r, seed), -0.33, dress(r, 'child', ACT.led));
  } else if (kind < 0.17) {
    const s = Math.min(v, 1.2);
    row(s, seed, 0.31, outfit(r, 'walk', o));
    row(s, mate(r, seed), -0.31, outfit(r, 'walk', o));
  } else row(v, seed, 0, outfit(r, 'walk', o));
};
const stander = (o, r, x, y, h, facing, kind = 'stand', sit = false) =>
  o.push(x, h, -y, 0, x, h, -y, facing, r(), 0, sit ? 3 : 2, 0, ...outfit(r, sit && kind !== 'child' ? 'sit' : kind, o));
// two or three in a talk
const chat = (o, r, x, y, h, n) => {
  const a0 = r() * 6.28,
    seed = r(),
    R = n > 2 ? 0.52 : 0.42;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i * 2 * PI) / n + (r() - 0.5) * 0.4,
      px = x + Math.cos(a) * R,
      py = y + Math.sin(a) * R;
    o.push(
      px,
      h,
      -py,
      0,
      px,
      h,
      -py,
      a + PI + (r() - 0.5) * 0.5,
      i ? mate(r, seed) : seed,
      0,
      2,
      0,
      ...outfit(r, r() < 0.62 ? 'chat' : 'stand', o),
    );
  }
};
const crosser = (o, r, x0, y0, h0, x1, y1, h1, when, cycle) =>
  o.push(x0, h0, -y0, when, x1, h1, -y1, 1.15 + r() * 0.35, r(), 0, 1, cycle, ...outfit(r, 'cross', o));
// Rounds are counted from the world's clock, which is too large a number for the card: `epoch` is taken off it, and here off each round.
const epoch = Math.floor(sim.clock);
const rebase = (o) => {
  for (let i = 0; i < o.length; i += W) {
    if (o[i + 10] < 0.5) {
      const T = 2 * Math.max(Math.hypot(o[i + 4] - o[i], o[i + 6] - o[i + 2]), 0.01) + 2 * PI * TURN,
        q = o[i + 3] + (epoch * o[i + 7]) / T;
      o[i + 3] = q - Math.floor(q);
    } else if (o[i + 10] < 1.5) {
      // there and back again takes two turns of the lights
      const T = 2 * o[i + 11],
        q = o[i + 3] - epoch;
      o[i + 3] = q - T * Math.floor(q / T);
    }
  }
};
// no woman within reach of a monk: he turns out to be somebody else (js/th/folk/temple.js)
function polite(o) {
  if (!o.roles?.includes('monk')) return;
  decent(o, (i) => {
    const r = dice((o[i + 8] * 1e9) | 0);
    o.roles[i / W] = 'keeper';
    return dressFor(r, 'keeper', o[i + 10] > 2.5 ? 'sit' : o[i + 10] > 1.5 ? 'stand' : 'walk');
  });
}
// adds the rows of o to a key's people; the numbers live in a longer array, so that many small groups on one key cost no copying
function put(key, o) {
  polite(o);
  rebase(o);
  if (!store.has(key)) store.set(key, { a: null, room: new Float32Array(0), x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 });
  const s = store.get(key),
    n = s.a?.length || 0;
  if (n + o.length > s.room.length) {
    const wide = new Float32Array(n ? Math.max(n * 2, n + o.length) : o.length);
    if (n) wide.set(s.a);
    s.room = wide;
  }
  s.room.set(o, n);
  if (o.roles) o.roles.forEach((role, i) => ((s.roles ??= [])[n / W + i] = role));
  if (o.poses) o.poses.forEach((pose, i) => ((s.poses ??= [])[n / W + i] = pose));
  const { up, is, asked } = s.a ?? {};
  s.a = s.room.subarray(0, n + o.length);
  const [fx, fz] = frameFor(key);
  s.a.key = key;
  s.a.roles = s.roles ?? null;
  s.a.poses = s.poses ?? null;
  s.a.up = up ?? null; // the indices of those who are awake
  if (is) ((s.a.is = new Uint8Array(s.a.length / W)).set(is), (s.a.asked = asked));
  for (let i = n; i < s.a.length; i += W)
    for (const k of [0, 4]) {
      s.a[i + k] += fx - O.x;
      s.a[i + k + 2] += fz - O.z;
      s.x0 = Math.min(s.x0, s.a[i + k]);
      s.x1 = Math.max(s.x1, s.a[i + k]);
      s.z0 = Math.min(s.z0, s.a[i + k + 2]);
      s.z1 = Math.max(s.z1, s.a[i + k + 2]);
    }
  dirty();
}
// everybody is told their new place when the scene is measured from another point. Keys that begin with 'th:' are laid afresh by their owner
hooks.shift.push((dx, dz) => {
  remove('@crossings');
  crossSig = '';
  for (const [key, s] of store) {
    if (key.startsWith('th:')) continue;
    s.x0 += dx;
    s.x1 += dx;
    s.z0 += dz;
    s.z1 += dz;
    for (let i = 0; i < s.a.length; i += i % W ? W - 4 : 4) ((s.a[i] += dx), (s.a[i + 2] += dz));
  }
  dirty();
});

export function walkway(key, pts, { width = 3, perMetre = 0.3, who } = {}) {
  const r = dice(seedOf(key, ...pts[0])),
    o = rowsFor(key, pts[0][0], pts[0][1], who);
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay, ah = 0] = pts[i - 1],
      [bx, by, bh = 0] = pts[i],
      l = Math.hypot(bx - ax, by - ay),
      n = Math.round(l * perMetre * (0.7 + r() * 0.6));
    if (l < 2) continue;
    for (let k = 0; k < n; k++) {
      const s = Math.min(l, 18 + r() * 50),
        t0 = r() * (l - s),
        d = (r() - 0.5) * width,
        at = (t, e) => [
          ax + ((bx - ax) * t) / l - ((by - ay) / l) * e,
          ay + ((by - ay) * t) / l + ((bx - ax) / l) * e,
          ah + ((bh - ah) * t) / l,
        ];
      if (r() < 0.12) {
        const p = at(t0, Math.sign(d) * width * 0.48);
        r() < 0.3 && width > 2.2 ? chat(o, r, ...p, 2) : stander(o, r, ...p, r() * 6.28);
      } else {
        const p = at(t0, d),
          q = at(t0 + s, d + (r() - 0.5) * 0.8);
        const room = width / 2 + 0.25 - Math.abs(d);
        r() < 0.5 ? walker(o, r, ...p, ...q, room) : walker(o, r, ...q, ...p, room);
      }
    }
  }
  put(key, o);
}
// snap: { share, hours: [from, to] }: between these hours that share of them now and then holds up a phone for a picture of what they look at
function snapping(o, snap) {
  if (!snap) return;
  const [from, to] = snap.hours ?? [0, 24], // (without hours: whenever they are there)
    code = Math.max(1, Math.round(from * 10)) * 1000 + Math.round(to * 10);
  for (let i = 0; i < o.length; i += W)
    if (o[i + 10] > 1.5 && !o[i + 11] && h1(F(o[i + 8] * 53)) < (snap.share ?? 0.5)) o[i + 11] = code;
}
export const snaps = (a, i) => {
  const c = a[i + 10] > 1.5 && a[i + 10] < 3.5 ? a[i + 11] : 0;
  return c > 999 && hour * 10 >= Math.floor(c / 1000) && hour * 10 < c % 1000;
};
// people on their knees in a hall of a temple: [[x, y, height of the floor, facing], ...]
const kneelers = (o, r, rows) => {
  for (const [x, y, h, facing] of rows) {
    const role = o.who?.(r);
    (o.roles ??= [])[o.length / W] = role === 'tourist' ? role : 'walker';
    o.push(x, h, -y, 0, x, h, -y, facing, r(), 0, 2, KNEELS, ...visitor(r, role));
  }
};
export function crowd(key, x, y, h, n, radius, facing, { snap, hall = false, who } = {}) {
  const r = dice(seedOf(key, x, y)),
    o = rowsFor(key, x, y, who);
  if (hall) {
    kneelers(o, r, places(r, n, radius, facing ?? 0).map(([e, m, f]) => [x + e, y + m, h, f])); // prettier-ignore
    return put(key, o);
  }
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28,
      d = Math.sqrt(r()) * radius,
      m = r() < 0.4 ? 3 : 2;
    if (facing === undefined && i + m <= n && r() < 0.6) {
      const e = Math.min(d, Math.max(0, radius - 0.4));
      chat(o, r, x + Math.cos(a) * e, y + Math.sin(a) * e, h, m);
      i += m - 1;
      continue;
    }
    stander(o, r, x + Math.cos(a) * d, y + Math.sin(a) * d, h, facing === undefined ? r() * 6.28 : facing + (r() - 0.5));
  }
  snapping(o, snap);
  put(key, o);
}
// n people of one kind (js/th/folk/cast.js: 'monk') in single file from one point to the other and back, gap metres apart, all at one pace
export function file(key, a, b, n, { who, gap = 1.8, pace = 0.75, at = 0 } = {}) {
  const r = dice(seedOf(key, ...a)),
    o = Object.assign([], { roles: [] }),
    T = 2 * Math.hypot(b[0] - a[0], b[1] - a[1]) + 2 * PI * TURN;
  for (let i = 0; i < n; i++) {
    let seed = r();
    while (rank(seed) > 0.04) seed = r(); // they are out at any hour
    o.roles[i] = who;
    o.push(
      a[0],
      a[2],
      -a[1],
      (((at - i * gap) / T) % 1) + 1,
      b[0],
      b[2],
      -b[1],
      pace,
      seed,
      0,
      0,
      0,
      ...dressFor(r, who, 'walk'),
    );
  }
  put(key, o);
}
const ALONG = [-1.62, 1.52, -0.28, 0.2]; // where the stools of a pavement table stand along it, m from its middle
// people on stools: rows of [x, y, height of the ground, facing]
/** hall: they kneel in rows before an image; dry: they sit under a roof and open no umbrella when it rains */
// pose: what they do there (SEATS in js/th/folk/seats.js: 'recline', 'salo', ...), who: a kind of people (cast.js); one for all, or one for each row
export function seat(key, rows, { snap, pose, who, hall = false, dry = false } = {}) {
  const r = dice(seedOf(key, ...rows[0])),
    o = rowsFor(key, rows[0][0], rows[0][1]);
  if (hall) return (kneelers(o, r, rows), put(key, o));
  const of = (v, i) => (Array.isArray(v) ? v[i] : v),
    usual = o.who;
  rows.forEach(([x, y, h, facing, kind = 'stand'], i) => {
    // kind: 'child'
    o.who = of(who, i) ? () => of(who, i) : usual;
    if (of(pose, i)) (o.poses ??= [])[i] = of(pose, i);
    const high = SEATS[of(pose, i)] ?? STOOL;
    stander(o, r, x, y, h - (high < LOW ? 0 : STOOL - high), facing, kind, true);
    if (high < LOW) o[o.length - W + 11] = 3.25; // on the ground: a pose of its own (gait.js), not that of a stool set lower
  });
  if (dry) for (let i = 14; i < o.length; i += W) o[i] = under(o[i]);
  snapping(o, snap);
  put(key, o);
}
/** The people of one key walk off, each from where they are now, as others do: under the key `as`, in their own clothes.
 *  to(x, z): where to in the scene and how fast, [x, y, z, m/s]. At the end of the way they would turn round: remove(as) before that */
export function leave(key, as, to) {
  const a = rowsOf(key),
    o = [],
    [fx, fz] = frameFor(as);
  if (!a) return;
  for (let i = 0; i < a.length; i += W) {
    const [x, y, z] = where(a, i, sim.clock - epoch),
      [X, Y, Z, v] = to(x, z),
      L = Math.max(Math.hypot(X - x, Z - z), 0.01),
      sx = (TURN * (Z - z)) / L - fx + O.x, // whoever walks keeps to the side of their line
      sz = (-TURN * (X - x)) / L - fz + O.z,
      T = 2 * L + 2 * PI * TURN;
    o.push(
      x + sx,
      y,
      z + sz,
      1 - (((sim.clock * v) / T) % 1),
      X + sx,
      Y,
      Z + sz,
      v,
      a[i + 8],
      a[i + 9],
      0,
      0,
      ...a.subarray(i + 12, i + W),
    );
  }
  if (a.roles) o.roles = [...a.roles];
  remove(key);
  remove(as);
  put(as, o);
}
export const remove = (k) => {
  if (store.delete(k)) dirty();
};

// ---- where the ground is free: one pixel to the metre, red for buildings, green for roads ----
// Drawn and read in strips, one a job: a canvas puts all its drawing off until it is read, and the whole square at once took 40 ms
const N = 1250,
  STRIP = 125;
let cv = null;
export function* plan(cell, D, roads) {
  cv ??= new OffscreenCanvas(N, STRIP);
  const c = cv.getContext('2d', { willReadFrequently: true }),
    ox = GX + cell.cx * S,
    oy = GY + cell.cy * S,
    is = new Uint8Array(N * N), // 1 building, 2 road
    // which lines of the square each thing touches, so that a strip draws no more than its own
    houses = [],
    roofs = [],
    lots = [],
    ways = [];
  if (D.a)
    for (let i = 0; i < D.a.length; i += 4) {
      const k = D.b[i + 3] % 16;
      if (k === 8 || k === 10 || k === 9 || ((k === 3 || k === 4) && D.b[i + 3] > 2300)) continue;
      const y = (D.a[i + 1] / 65535) * N,
        r = Math.hypot(D.a[i + 2], D.a[i + 3]) / 100 + 2;
      houses.push([y - r, y + r, i]);
    }
  if (D.poly) {
    const { p, n, i: I } = D.poly;
    for (let t = 0; t < I.length; t += 3) {
      if (n[I[t] * 3 + 1] < 0.5) continue;
      const [a, b, d] = [p[I[t] * 3 + 2], p[I[t + 1] * 3 + 2], p[I[t + 2] * 3 + 2]];
      roofs.push([N / 2 - Math.max(a, b, d) - 2, N / 2 - Math.min(a, b, d) + 2, t]);
    }
  }
  const span = (list, y, r) => {
    let [lo, hi] = [1e9, -1e9];
    for (const q of list) ((lo = Math.min(lo, y(q))), (hi = Math.max(hi, y(q))));
    return [lo - r, hi + r];
  };
  if (plots.length && home())
    for (const P of plots) {
      if (P[0][0] < ox - 200 || P[0][0] > ox + S + 200 || P[0][1] < oy - 200 || P[0][1] > oy + S + 200) continue;
      lots.push([...span(P, (q) => q[1] - oy, 2), P]);
    }
  for (const L of roads) if (!(L.f & 4 || L.c > 4.5)) ways.push([...span(L.y, (y) => y + N / 2, L.w + 2), L]);
  yield;
  for (let top = 0; top < N; top += STRIP) {
    const here = ([lo, hi]) => hi > top && lo < top + STRIP;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#000';
    c.fillRect(0, 0, N, STRIP);
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = '#f00';
    for (const h of houses) {
      if (!here(h)) continue;
      const i = h[2],
        a = (D.b[i] / 65535) * PI,
        q = Math.cos(a),
        s = Math.sin(a);
      c.setTransform(q, s, -s, q, (D.a[i] / 65535) * N, (D.a[i + 1] / 65535) * N - top);
      c.fillRect(-D.a[i + 2] / 100, -D.a[i + 3] / 100, D.a[i + 2] / 50, D.a[i + 3] / 50);
    }
    if (D.poly) {
      // roof triangles, x z about the cell centre
      c.setTransform(1, 0, 0, -1, N / 2, N / 2 - top);
      const { p, i: I } = D.poly;
      c.beginPath();
      for (const r of roofs) {
        if (!here(r)) continue;
        for (let j = 0; j < 3; j++) c[j ? 'lineTo' : 'moveTo'](p[I[r[2] + j] * 3], p[I[r[2] + j] * 3 + 2]);
        c.closePath();
      }
      c.fill();
    }
    c.setTransform(1, 0, 0, 1, -ox, -oy - top);
    for (const l of lots) {
      if (!here(l)) continue;
      c.beginPath();
      l[2].forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1]));
      c.fill();
    }
    c.setTransform(1, 0, 0, 1, N / 2, N / 2 - top);
    c.strokeStyle = '#0f0';
    c.lineCap = 'round';
    for (const w of ways) {
      if (!here(w)) continue;
      const L = w[2];
      c.lineWidth = L.w;
      c.beginPath();
      for (let i = 0; i < L.x.length; i++) c[i ? 'lineTo' : 'moveTo'](L.x[i], L.y[i]);
      c.stroke();
    }
    const px = new Uint32Array(c.getImageData(0, 0, N, STRIP).data.buffer);
    // most of it is black (alpha alone): neither house nor road
    for (let i = 0, o = top * N; i < px.length; i++) {
      const v = px[i];
      if (v !== 0xff000000) is[o + i] = ((v & 255) > 90 ? 1 : 0) + (((v >> 8) & 255) > 90 ? 2 : 0);
    }
    yield;
  }
  return (x, y) => {
    if (cleared(x, y)) return 1;
    const i = Math.floor(x - ox),
      j = Math.floor(y - oy);
    return i < 0 || j < 0 || i >= N || j >= N ? 0 : is[j * N + i];
  };
}
// The street that is busiest after dark (Yaowarat Road in Bangkok): 2 on the street itself, 1 in the lanes around it
const BUSY = CITY.crowds || CITY.neon || [];
const lively = (x, y) => {
  if (!home()) return 0;
  let near = 1e9;
  for (let i = 1; i < BUSY.length; i++) {
    const [ax, ay] = BUSY[i - 1],
      dx = BUSY[i][0] - ax,
      dy = BUSY[i][1] - ay,
      t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    near = Math.min(near, Math.hypot(ax + dx * t - x, ay + dy * t - y));
  }
  return near < 16 ? 2 : near < 260 ? 1 : 0;
};
function* along(L, ox, oy, off, step) {
  let next = step * 0.5,
    d = 0;
  for (let i = 1; i < L.x.length; i++) {
    const dx = L.x[i] - L.x[i - 1],
      dy = L.y[i] - L.y[i - 1],
      l = Math.hypot(dx, dy);
    if (l < 1e-3) continue;
    while (next < d + l) {
      const t = next - d;
      yield [
        ox + L.x[i - 1] + (dx / l) * t - (dy / l) * off,
        oy + L.y[i - 1] + (dy / l) * t + (dx / l) * off,
        Math.atan2(dy, dx),
      ];
      next += step;
    }
    d += l;
  }
}
function* settle(cell, roads, used) {
  const r = dice((cell.cx * 7919 + cell.cy * 104729 + 13) >>> 0), // not from O: others may have come from the next frame
    o = [],
    ox = GX + (cell.cx + 0.5) * S,
    oy = GY + (cell.cy + 0.5) * S,
    built = home() && hero?.inArea,
    height = (x, y) => (built && hero.inArea(x, y) ? hero.groundY(x, -y) : 0.04 + (cell.wild ? cutLand(x, -y) : 0));
  const bulge = (A, B, M) => (land.on ? Math.abs(height(M[0], M[1]) - (height(A[0], A[1]) + height(B[0], B[1])) / 2) : 0);
  // one side of a street: runs of clear pavement, then people along them
  const line = (L, lx, ly, off, dens, open) => {
    let run = [];
    const flushRun = () => {
      const m = run.length;
      if (m > 3) {
        const n = Math.floor(m * 3 * dens * (0.6 + r() * 0.8) + r());
        for (let k = 0; k < n; k++) {
          const a = (r() * (m - 3)) | 0;
          let b = Math.min(m - 1, a + 3 + ((r() * 14) | 0));
          // a round is a straight line: on hilly ground a shorter one
          while (b - a > 3 && bulge(run[a], run[b], run[(a + b) >> 1]) > 0.12) b = a + Math.max(3, (b - a) >> 1);
          const A = run[a],
            B = run[b],
            M = run[(a + b) >> 1],
            j = (r() - 0.5) * (L.c > 3.5 ? 0.8 : 1.4);
          // keep to straight stretches
          if (Math.hypot((A[0] + B[0]) / 2 - M[0], (A[1] + B[1]) / 2 - M[1]) > 1.1) continue;
          const nx = -Math.sin(A[2]) * j,
            ny = Math.cos(A[2]) * j;
          if (r() < 0.16)
            stander(o, r, A[0] + nx, A[1] + ny, height(A[0], A[1]), A[2] + (r() < 0.5 ? 0 : PI) + (r() - 0.5) * 2.4);
          else walker(o, r, A[0] + nx, A[1] + ny, height(A[0], A[1]), B[0] + nx, B[1] + ny, height(B[0], B[1]));
        }
      }
      run = [];
    };
    for (const p of along(L, lx, ly, off, 3)) {
      if (open(p[0], p[1])) run.push(p);
      else flushRun();
    }
    flushRun();
  };
  for (const L of roads) {
    const main = L.c < 4.5,
      m = L.x.length >> 1,
      mx = ox + L.x[m],
      my = oy + L.y[m],
      hot = lively(mx, my),
      inn = inHero(mx, my);
    if (built && main && hero.inArea(mx, my)) continue; // laid out from the measured kerbs below
    yield;
    // walkers per metre of pavement, and how far from the kerb they spread
    let dens = main ? (L.c < 3.5 ? 0.055 : 0.04) : L.c < 5.5 ? 0.014 : 0.005,
      lanes = L.c < 3.5 ? [1.0, 2.2] : [0.9];
    if (inn) dens = main ? 0.2 : 0.07;
    if (hot) dens = main ? 0.25 : 0.1;
    if (hot > 1) {
      dens = 2;
      lanes = [0.6, 1.4, 2.3, 3.4, 4.7];
    }
    // out in the country people are where the houses are
    const place = cell.wild ? locals(mx + O.x, my - O.z) : null;
    o.who = place?.role;
    if (place) dens *= 0.06 + 1.3 * place.town;
    for (const s of [1, -1]) {
      if (main) for (const d of lanes) line(L, ox, oy, s * (L.w / 2 + d), dens / lanes.length, (x, y) => !used(x, y));
      else line(L, ox, oy, s * (L.w / 2 + 0.35), dens / 2, (x, y) => !(used(x, y) & 1) && !(used(x, y) & 2));
      // a bus stop half-way along the longer main streets, on the kerb side
      if (main && s > 0 && L.c < 3.5 && L.c > 1.5 && !hot) {
        const P = [...along(L, ox, oy, L.w / 2 + 1.5, 3)];
        if (P.length > 45) {
          const c = P[P.length >> 1];
          for (let k = 0, n = 4 + r() * 8; k < n; k++) {
            const t = (r() - 0.5) * 9,
              e = r() * 1.6,
              x = c[0] + Math.cos(c[2]) * t - Math.sin(c[2]) * e,
              y = c[1] + Math.sin(c[2]) * t + Math.cos(c[2]) * e;
            if (!used(x, y)) stander(o, r, x, y, height(x, y), c[2] - PI / 2 + (r() - 0.5) * 1.6);
          }
        }
      }
    }
  }
  if (built) district(o, r, line, used, cell);
  store.delete('@' + cell.key);
  put('@' + cell.key, o);
}
// the hero district, from its measured kerbs, crossings and street furniture
function district(o, r, line, used, cell) {
  const x0 = GX + cell.cx * S,
    y0 = GY + cell.cy * S,
    mine = (x, y) => x >= x0 && x < x0 + S && y >= y0 && y < y0 + S;
  const up = (x, y) => mine(x, y) && hero.isRaised(x, -y) && !(used(x, y) & 1);
  for (const L of hero.lanes) {
    const X = { x: L.pts.map((p) => p[0]), y: L.pts.map((p) => p[1]) };
    for (const d of [1.0, 2.3, 3.8, 5.4]) line(X, 0, 0, L.w / 2 + d, 0.11, up);
  }
  const D = hero.data,
    h = (x, y) => hero.groundY(x, -y);
  for (const s of D.props?.shelter || [])
    if (mine(s.x, s.y))
      for (let k = 0, n = 7 + r() * 9; k < n; k++) {
        const t = (r() - 0.5) * 9,
          e = (r() - 0.5) * 2.4,
          x = s.x + Math.cos(s.a) * t - Math.sin(s.a) * e,
          y = s.y + Math.sin(s.a) * t + Math.cos(s.a) * e;
        if (up(x, y)) stander(o, r, x, y, h(x, y), s.a + (r() < 0.8 ? PI / 2 : -PI / 2) + (r() - 0.5) * 1.4);
      }
  for (const s of D.props?.cart || [])
    if (mine(s.x, s.y)) {
      const a0 = s.a + PI / 2;
      stander(o, r, s.x - Math.cos(a0) * 0.85, s.y - Math.sin(a0) * 0.85, h(s.x, s.y), a0, 'cart');
      for (let k = 0, n = Math.floor(r() * 3.2); k < n; k++) {
        const t = (r() - 0.5) * 1.8,
          x = s.x + Math.cos(a0) * (0.95 + r() * 0.5) - Math.sin(a0) * t,
          y = s.y + Math.sin(a0) * (0.95 + r() * 0.5) + Math.cos(a0) * t;
        stander(o, r, x, y, h(x, y), a0 + PI + (r() - 0.5) * 0.8);
      }
    }
  for (const s of D.props?.stools || [])
    if (mine(s.x, s.y))
      for (let k = 0, n = 1 + r() * 3; k < n; k++) {
        // on one of the stools at the ends of the tables, looking over it: js/hero/streetmodels.js
        const u = ALONG[(k + (s.v || 0)) % 4],
          c = Math.cos(s.a),
          q = Math.sin(s.a);
        stander(
          o,
          r,
          s.x + u * c + 0.45 * q,
          s.y + u * q - 0.45 * c,
          h(s.x, s.y),
          s.a + (u === -1.62 || u === 0.2 ? 0 : PI),
          'sit',
          true,
        );
      }
  for (const s of D.props?.rank || [])
    if (mine(s.x, s.y))
      for (let k = 0; k < 4; k++) {
        const x = s.x + (r() - 0.5) * 5,
          y = s.y + (r() - 0.5) * 5;
        if (up(x, y)) stander(o, r, x, y, h(x, y), r() * 6.28, 'win', r() < 0.4);
      }
  // walkers up on the skywalk, under its roofs
  for (const w of D.roof || [])
    for (let i = 1; i < w.pts.length; i++) {
      const [ax, ay] = w.pts[i - 1],
        [bx, by] = w.pts[i],
        l = Math.hypot(bx - ax, by - ay),
        W = w.w * 0.36;
      for (let k = 0, n = l * W * 0.09 + r(); k < n - 1; k++) {
        const q = Math.min(l, 12 + r() * 45),
          t = r() * (l - q),
          e = (r() - 0.5) * 2 * W,
          px = ax + ((bx - ax) * t) / l - ((by - ay) / l) * e,
          py = ay + ((by - ay) * t) / l + ((bx - ax) / l) * e;
        if (!mine(px, py)) continue;
        const qx = px + ((bx - ax) * q) / l,
          qy = py + ((by - ay) * q) / l,
          y = hero.DECK_Y + 0.02;
        r() < 0.5 ? walker(o, r, px, py, y, qx, qy, y) : walker(o, r, qx, qy, y, px, py, y);
      }
    }
  // zebra crossings: everyone sets off when the cars on that street are held
  for (const z of zebras()) {
    if (!mine(z.x, z.y)) continue;
    const ends = banks(z);
    for (let i = 0, n = (z.j < 0 ? 6 : 15) + r() * 10; i < n; i++) {
      const t = (r() - 0.5) * (z.half * 2 + 1),
        s = r() < 0.5 ? 1 : -1,
        at = (s) => {
          const q = s * (ends[s > 0 ? 0 : 1] + r() * 1.7);
          return [z.x + Math.cos(z.a) * t - Math.sin(z.a) * q, z.y + Math.sin(z.a) * t + Math.cos(z.a) * q];
        },
        [px, py] = at(s),
        [qx, qy] = at(-s);
      crosser(o, r, px, py, h(px, py), qx, qy, h(qx, qy), z.when, z.cycle);
    }
  }
}
// crossings at the other signalled junctions near the eye
let crossSig = '';
function crossings() {
  const sig = junctions.length + '_' + (junctions[0]?.x | 0) + '_' + (junctions[junctions.length - 1]?.x | 0);
  if (sig === crossSig) return;
  crossSig = sig;
  const o = [];
  for (const J of junctions) {
    if (J.hero >= 0) continue;
    for (const w of J.app) {
      const z = w.zebra[w.zebra.length - 1];
      if (!z) continue;
      const p = sim.point(w, z.s, 0),
        a = p[3],
        hw = w.e.w / 2 + 1.2,
        r = dice(seedOf('crossing', p[0], p[1])),
        n = (inHero(p[0], p[1]) || lively(p[0], p[1]) ? 10 : 3) + r() * 4;
      for (let i = 0; i < n; i++) {
        const t = (r() - 0.5) * 3,
          d = r() < 0.5 ? 1 : -1,
          at = (q) => [p[0] + Math.cos(a) * t - Math.sin(a) * q, p[1] + Math.sin(a) * t + Math.cos(a) * q];
        const A = at(d * (hw + r() * 1.4)),
          B = at(-d * (hw + r() * 1.4));
        crosser(o, r, ...A, 0.04 + cutLand(A[0], -A[1]), ...B, 0.04 + cutLand(B[0], -B[1]), z.when, z.cycle);
      }
    }
  }
  store.delete('@crossings');
  put('@crossings', o);
}

export function init() {
  if (few()) [RANGE, LEVELS] = [180, [[5, 1], [13, 8], [30, 24], [75, 90], [180, 240]]]; // prettier-ignore
  const fig = figures();
  uni.tFolk.value = fig.table;
  sets = fig.levels.map((geo, i) => {
    const s = layer(geo, i < CLOSE ? LEVELS[i][1] * 2 + 24 : Math.round(LEVELS[i][1] * 1.7) + 240, { uNear: v(0), uFar: v(LEVELS[i][0]), uLevel: v(i), uThin: v(0), uFine: v(i < CLOSE ? 1 : 0), uSunAt: engine.G?.uSun ?? v(new THREE.Vector3(0, 1, 0)) }, VS, FS, 1); // prettier-ignore
    s.m.name = 'people ' + i;
    s.R = LEVELS[i][0];
    return s;
  });
  const q = new THREE.BufferGeometry();
  q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  q.setIndex([0, 1, 2, 0, 2, 3]);
  shade = layer(q, sets[0].max + sets[1].max + sets[2].max + sets[3].max, { uNear: v(0), uFar: v(RANGE * 0.38), uSunAt: sets[0].u.uSunAt }, SHADE_VS, SHADE_FS, 0.45, {
    blending: THREE.CustomBlending,
    blendSrc: THREE.ZeroFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    // the picture's own alpha says how a point moves (js/shade/post.js): hands off
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    depthWrite: false,
  }); // prettier-ignore
  shade.m.name = 'people shade';
  for (const s of [...sets, shade]) s.m.visible = false;
  // the shapes are cut in small steps while the city loads, on a phone once the first picture is there: that is from the air, where nobody is seen
  const cut = Q.slim ? unseen : later;
  for (const j of fig.jobs) cut(j);
  cut(() => (ready3 = true));
  hooks.cell.push((cell, D) => {
    pending.set(cell.key, [cell, D]);
    kick();
  });
  hooks.drop.push((c) => {
    pending.delete(c.key);
    remove('@' + c.key);
  });
  hooks.shift.push((dx, dz) => {
    for (const s of store.values()) {
      if (!s.a) continue;
      for (let i = 0; i < s.a.length; i += W) {
        s.a[i] += dx;
        s.a[i + 4] += dx;
        s.a[i + 2] += dz;
        s.a[i + 6] += dz;
      }
      s.x0 += dx;
      s.x1 += dx;
      s.z0 += dz;
      s.z1 += dz;
    }
    dirty();
  });
  heroReady
    .then(() => plotsReady)
    .then(() => {
      ready = true;
      let n = 0;
      const t = setInterval(() => (kick(), (!hero || hero.built !== false || ++n > 200) && clearInterval(t)), 60);
      // those who come near the player get a mind, a face and a voice
      unseen(() => import('../th/folk/index.js').then((m) => m.start()).catch((e) => console.error('folk', e.stack || e)));
    });
}
let pending = new Map(),
  ready = false;
const HOURS = [
  0.3, 0.2, 0.12, 0.06, 0.05, 0.12, 0.4, 0.75, 0.85, 0.75, 0.75, 0.9, 1, 0.95, 0.85, 0.85, 0.95, 1, 1, 1, 0.95, 0.8, 0.6, 0.45,
];
// cells are peopled only once the eye comes near, a few milliseconds each
function kick() {
  const eye = camera?.position;
  if (!ready || !eye || engine.alt() > 700 || (hero && home() && hero.built === false)) return;
  pending.forEach(settleIn);
}
function settleIn(what, k) {
  const cell = what[0],
    eye = camera.position;
  if (!cell.full) return;
  const dx = Math.max(0, Math.abs(cell.mid.x - eye.x) - S / 2),
    dz = Math.max(0, Math.abs(cell.mid.z - eye.z) - S / 2);
  const d = exact(dx, dz);
  if (d > RANGE + 150) return;
  pending.delete(k);
  // beyond where the crowd ends nobody is seen: such squares do not hold up the first picture
  people(k, cell, what[1], d > RANGE ? unseen : later);
}
function people(k, cell, D, queue) {
  queue(() => {
    if (cells.get(k) !== cell) return;
    const roads = [...(cell.cars ?? []).filter((L) => L.c > 0.5 && L.c < 4.5 && !(L.f & 4)), ...minor(D)],
      it = (function* () {
        yield* settle(cell, roads, yield* plan(cell, D, roads));
      })(),
      step = () => {
        const t = performance.now();
        while (cells.get(k) === cell) {
          if (it.next().done) return;
          if (performance.now() - t > 2.5) return later(step);
        }
      };
    later(step);
  });
}

// ---- who is drawn, and how finely ----
const at = [0, 0, 0];
// where someone is now; the same sums as in the shader
function where(a, i, clock) {
  onRound(a, i, clock);
  at.look = giveWay(a, i, at);
  return at;
}
const whereNow = (a, i) => where(a, i, uni.uClock.value);
function onRound(a, i, clock) {
  const m = a[i + 10];
  if (m > 1.5) return ((at[0] = a[i]), (at[1] = a[i + 1]), (at[2] = a[i + 2]), at);
  const dx = a[i + 4] - a[i],
    dy = a[i + 5] - a[i + 1],
    dz = a[i + 6] - a[i + 2],
    L = Math.max(exact(dx, dz), 0.01),
    v = a[i + 7];
  let f = 0;
  if (m < 0.5) {
    const T = 2 * L + 2 * PI * TURN,
      t = PI * TURN,
      s = (clock * v + a[i + 3] * T) % T,
      e = a[i + 11] + TURN,
      out = s < L + t / 2 ? 1 : -1;
    f = s < L ? s / L : s < L + t ? 1 : s < 2 * L + t ? 1 - (s - L - t) / L : 0;
    at[0] = a[i] + dx * f - (dz / L) * e * out;
    at[2] = a[i + 2] + dz * f + (dx / L) * e * out;
  } else {
    const T = a[i + 11],
      u = clock + 4000 * T - a[i + 3],
      n = Math.floor(u / T);
    f = Math.min(1, Math.max(0, ((u - n * T - h1(a[i + 8] * 77) * 3) * v) / L));
    if (n % 2) f = 1 - f;
    at[0] = a[i] + dx * f;
    at[2] = a[i + 2] + dz * f;
  }
  at[1] = a[i + 1] + dy * f;
  return at;
}
// what the camera sees, with a margin: enough for the turns and steps until the next look
const planes = new Float32Array(20),
  side = new Float64Array(4),
  PV = new THREE.Matrix4();
function look(cam) {
  cam.updateMatrixWorld();
  const e = PV.multiplyMatrices(cam.projectionMatrix, PV.copy(cam.matrixWorld).invert()).elements;
  for (let k = 0; k < 4; k++) {
    const s = k & 1 ? -1 : 1,
      r = k >> 1,
      p = side;
    for (let c = 0; c < 4; c++) p[c] = e[c * 4 + 3] + s * e[c * 4 + r];
    const l = exact3(p[0], p[1], p[2]);
    for (let c = 0; c < 4; c++) planes[k * 4 + c] = p[c] / l;
  }
}
const inView = (p, r) => {
  const x = p[0],
    y = p[1] + 0.9, // the middle of a body
    z = p[2];
  for (let k = 0; k < 16; k += 4) if (planes[k] * x + planes[k + 1] * y + planes[k + 2] * z + planes[k + 3] < -r) return false;
  return true;
};
// people led by others, in the same numbers; told anew every frame
const GUESTS = 1000,
  led = { a: new Float32Array(GUESTS * W), n: 0 };
// x, h, z: where; walk: share of a walk, 0 stands; step: how many double steps so far; pace in m/s; li: light of the hall; who: from outfitOf();
// pose: 0 walks or stands, 1 runs, 2 cycles, 3 sits on the ground, 4 aerobics, 5 tai chi, 6 pedals a boat, 7 sits on a bench, 8 bent over stalks, 9 digs (see gait.js)
// gone: 0..1, how much of them somebody else draws already (js/th/folk/close.js); their soft shade on the ground stays
// head, face: where they turn the head and what the face does, see js/traffic/child.js
export function lead(x, h, z, yaw, walk, step, pace, li, seed, who, pose = 0, gone = 0, head = 0, face = 0) {
  if (led.n >= GUESTS) return;
  const i = led.n++ * W,
    a = led.a;
  a[i] = x;
  a[i + 1] = a[i + 5] = h;
  a[i + 2] = z;
  a[i + 6] = gone;
  a[i + 3] = step;
  a[i + 4] = walk;
  a[i + 5] = pace;
  a[i + 7] = yaw;
  a[i + 8] = seed;
  a[i + 9] = face ? face + Math.min(li, 1) : li;
  a[i + 10] = 4 + head;
  a[i + 11] = pose;
  a.set(who, i + 12);
}
// the same out of a kept list of numbers [x, h, z, yaw, walk, step, pace, li, seed, pose], for whoever moves hundreds in every picture: a number handed
// to a function is an object thrown away
export function leadFrom(q, who) {
  if (led.n >= GUESTS) return;
  const i = led.n++ * W,
    a = led.a;
  a[i] = q[0];
  a[i + 1] = q[1];
  a[i + 2] = q[2];
  a[i + 3] = q[5];
  a[i + 4] = q[4];
  a[i + 5] = q[6];
  a[i + 6] = 0;
  a[i + 7] = q[3];
  a[i + 8] = q[8];
  a[i + 9] = q[7];
  a[i + 10] = 4;
  a[i + 11] = q[9];
  a.set(who, i + 12);
}
/** what in strideOf() belongs to the person: strideOf = (0.6 + (0.58 * pace) / root) * size * sway */
export const strideParts = (seed, who) => {
  const size = 0.55 + (0.65 * (who[11] % 256)) / 255;
  return { size, root: Math.sqrt(size), sway: 0.95 + 0.1 * h1(F(F(seed) * 7)) };
};
// the way that person goes in one double step
export const strideOf = (pace, seed, who) => {
  const size = 0.55 + (0.65 * (who[11] % 256)) / 255;
  return (0.6 + (0.58 * pace) / Math.sqrt(size)) * size * (0.95 + 0.1 * h1(F(F(seed) * 7)));
};
export const outfitOf = (seed, kind = 'stand', act = null) => dress(dice((seed * 1e6) | 0), kind, act);

// a list of people that is filled again and again: whose numbers, index, distance. A plain list made anew leaves garbage in every picture
class Found {
  a = [];
  i = new Int32Array(1024);
  d = new Float64Array(1024);
  n = 0;
  put(a, i, d) {
    if (this.n === this.i.length) {
      const { i, d } = this;
      (this.i = new Int32Array(i.length * 2)).set(i);
      (this.d = new Float64Array(d.length * 2)).set(d);
    }
    this.a[this.n] = a;
    this.i[this.n] = i;
    this.d[this.n++] = d;
  }
}
const near = new Found(), // everyone who may be close by
  seen = new Found(), // of them those in the picture
  list = new Found(); // for the farther levels
let nearAt = null,
  midAt = null,
  farAt = null,
  midT = 0,
  farT = 0,
  thin = 0;
const dirty = () => ((nearAt = midAt = farAt = oursAt = null), (seen.a.length = list.a.length = 0)); // and holds on to nobody who has gone
const add = (s, a, i) => {
  if (s.g.instanceCount >= s.max) return false;
  const o = s.g.instanceCount++ * W,
    A = s.b.array;
  for (let k = 0; k < W; k++) A[o + k] = a[i + k];
  return true;
};
const send = (s, from = 0) => {
  const n = s.g.instanceCount;
  s.m.visible = n > 0;
  if (n <= from) return;
  if (from) s.b.addUpdateRange(from * W, (n - from) * W);
  else (s.b.clearUpdateRanges(), s.b.addUpdateRange(0, n * W));
  s.b.needsUpdate = true;
};
// calls f(numbers, index) for all whose way comes within R of the eye
function around(eye, R, f) {
  for (const { a, x0, x1, z0, z1 } of store.values()) {
    if (eye.x < x0 - R || eye.x > x1 + R || eye.z < z0 - R || eye.z > z1 + R) continue;
    for (let i = 0; i < a.length; i += W) {
      const x = (a[i] + a[i + 4]) / 2 - eye.x,
        z = (a[i + 2] + a[i + 6]) / 2 - eye.z,
        h = exact(a[i] - a[i + 4], a[i + 2] - a[i + 6]) / 2 + R + 1;
      if (x * x + z * z < h * h) f(a, i);
    }
  }
}
// js/th/folk sets this: { update(dt, eye) }, called before anybody is drawn. It wakes people up and leads them itself.
export const mind = { update: null };
/** js/th/folk/drawn.js, once it is there: it draws whom it has a figure for, at every distance; the layers here keep their soft shade */
export const painted = { by: null, persons: null };
const spot = { x: 0, y: 0, z: 0, turn: 0, walk: 0, steps: 0, pace: 1 };
/** where somebody of the crowd is, which way they face (0 is south, to the left is more) and how their legs go: the sums of the shader */
function stands(a, i, clock) {
  const p = where(a, i, clock),
    m = a[i + 10],
    q = spot;
  [q.x, q.y, q.z] = p;
  q.walk = 0;
  if (m > 1.5) return ((q.turn = PI / 2 + a[i + 7]), q);
  const dx = a[i + 4] - a[i],
    dz = a[i + 6] - a[i + 2],
    L = Math.max(exact(dx, dz), 0.01),
    ex = dx / L,
    ez = dz / L,
    v = (q.pace = a[i + 7]),
    S = strideOf(v, a[i + 8], a.subarray(i + 12, i + 24));
  let hx = ex,
    hz = ez;
  if (m < 0.5) {
    const T = 2 * L + 2 * PI * TURN,
      t = PI * TURN,
      s = (clock * v + a[i + 3] * T) % T;
    let g = 0; // how far round the bend
    if (s >= L && s < L + t) g = (s - L) / TURN;
    else if (s >= 2 * L + t) g = PI + (s - 2 * L - t) / TURN;
    else if (s >= L + t) g = PI;
    hx = ex * Math.cos(g) + ez * Math.sin(g);
    hz = ez * Math.cos(g) - ex * Math.sin(g);
    // in the bend where() only knows the two sides of it
    if (g > 0 && g !== PI) {
      const end = g < PI ? 4 : 0,
        way = g < PI ? 1 : -1;
      const past = way * Math.sin(g % PI) * TURN;
      q.x = a[i + end] - hz * a[i + 11] - ez * Math.cos(g) * TURN + ex * past;
      q.z = a[i + end + 2] + hx * a[i + 11] + ex * Math.cos(g) * TURN + ez * past;
    }
    q.walk = 1;
    q.steps = s / S;
  } else {
    const T = a[i + 11],
      u = clock + 4000 * T - a[i + 3],
      n = Math.floor(u / T),
      t = u - n * T,
      s = Math.min(L, Math.max(0, (t - h1(a[i + 8] * 77) * 3) * v)),
      ease = (x) => ((x = Math.min(1, Math.max(0, x / 0.45))), x * x * (3 - 2 * x)),
      back = n % 2 ? -1 : 1,
      // they have arrived looking the way they went, and turn round before the next light
      late = PI * (1 - Math.min(1, t / 1.2)) * (s < L ? 1 : 0);
    hx = (ex * Math.cos(late) + ez * Math.sin(late)) * back;
    hz = (ez * Math.cos(late) - ex * Math.sin(late)) * back;
    q.walk = ease(s) * ease(L - s);
    q.steps = s / S;
  }
  q.turn = Math.atan2(hx, hz);
  return q;
}
let ours = [], // whom drawn.js draws, and those it cannot yet: numbers, index, ...
  oursAt = null,
  oursT = 0;

/** f(numbers, index, place now, distance) for all who are out within R (up to some 45 m) of the eye; numbers.key and index name somebody */
export function nearby(eye, R, f) {
  const clock = sim.clock - epoch;
  for (let k = 0; k < near.n; k++) {
    const a = near.a[k],
      i = near.i[k];
    if (!out(a, i)) continue;
    const p = where(a, i, clock),
      d = dist(p, eye);
    if (d < R) f(a, i, p, d);
  }
}
/** does anybody of the crowd stand or sit within R of a place in the scene? */
export function standing(x, z, R) {
  for (const { a, x0, x1, z0, z1 } of store.values()) {
    if (x < x0 - R || x > x1 + R || z < z0 - R || z > z1 + R) continue;
    for (let i = 0; i < a.length; i += W) if (a[i + 10] > 1.5 && Math.hypot(a[i] - x, a[i + 2] - z) < R) return true;
  }
  return false;
}
/** the numbers of a group as they are now, or nothing when it has gone */
export const rowsOf = (key) => store.get(key)?.a;
/** where somebody would be, `later` seconds from now if they kept to their round: [x, y, z], used again by the next call;
 *  .look: which way they turn, x and z, if a lane makes them step aside */
export const roundOf = (a, i, later = 0) => where(a, i, sim.clock - epoch + later);
/** how many double steps somebody on a round has made: the same sums as in the shader */
export function stepsOf(a, i) {
  if (a[i + 10] > 0.5) return 0;
  const L = Math.max(Math.hypot(a[i + 4] - a[i], a[i + 6] - a[i + 2]), 0.01),
    T = 2 * L + 2 * PI * TURN,
    s = ((sim.clock - epoch) * a[i + 7] + a[i + 3] * T) % T;
  return s / strideOf(a[i + 7], a[i + 8], a.subarray(i + 12, i + 24));
}
/** Something comes along the line a-b (scene metres): everybody of the crowd within `wide` metres of it steps out to its edge by the share
 *  k, and those who stand turn to look. One lane in the world at a time, told every picture; without a word for a second it is open again. */
export function makeWay(ax, az, bx, bz, wide, k) {
  Object.assign(lane, { a: [ax, az], b: [bx, bz], wide, k });
  laneFor = 1;
}
let laneFor = 0;
/** awake: no longer drawn with the crowd; whoever woke them has to lead them */
export function wake(a, i, up) {
  if (up) (a.up ??= new Set()).add(i);
  else a.up?.delete(i);
  midAt = null;
}
/** Extras sent home while a story takes its picture: nobody whose round comes near one of these lines is out.
 *  lines: [ax, az, bx, bz, metres] in the scene, or [] when everybody may come back; best at a cut, for they go and come at once */
let spared = [];
export function spare(lines) {
  if (!lines.length && !spared.length) return;
  spared = lines;
  dirty();
}
/** whether a scene wants the ground at x, z for itself: whoever else is put by hand (js/th/folk) keeps off it as well */
export const spares = (x, z) => spared.length > 0 && near_(x, z, x, z);
/** a spot the crowd walks round (skirt) that somebody awake comes near: [x, z, r] or null; monks go there */
export const skirted = (a, i, x, z) => (a.roles?.[i / W] === 'monk' ? null : spotNear(x, z, 3));
/** whether somebody is sent home just now */
export function away(a, i) {
  if (!spared.length) return false;
  // a round and the lines stay the same from cut to cut: each is measured once, not in every picture
  if (a.sent?.by !== spared || a.sent.length * W < a.length)
    a.sent = Object.assign(new Uint8Array(Math.ceil(a.length / W)), { by: spared });
  const k = i / W;
  return (a.sent[k] ||= near_(a[i], a[i + 2], a[i + 4], a[i + 6]) ? 2 : 1) === 2;
}
const near_ = (x, z, X, Z) =>
  spared.some(
    ([ax, az, bx, bz, r]) =>
      Math.min(x, X) - r < Math.max(ax, bx) &&
      Math.max(x, X) + r > Math.min(ax, bx) &&
      Math.min(z, Z) - r < Math.max(az, bz) &&
      Math.max(z, Z) + r > Math.min(az, bz) &&
      apart(ax, az, bx, bz, x, z, X, Z) < r,
  );
// how near two stretches of way come to each other on the ground
const off = (x, z, ax, az, bx, bz) => {
  const dx = bx - ax,
    dz = bz - az,
    t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
};
function apart(ax, az, bx, bz, cx, cz, dx, dz) {
  const w = (px, pz, qx, qz, x, z) => (qx - px) * (z - pz) - (qz - pz) * (x - px);
  if (w(ax, az, bx, bz, cx, cz) * w(ax, az, bx, bz, dx, dz) < 0 && w(cx, cz, dx, dz, ax, az) * w(cx, cz, dx, dz, bx, bz) < 0)
    return 0;
  return Math.min(
    off(ax, az, cx, cz, dx, dz),
    off(bx, bz, cx, cz, dx, dz),
    off(cx, cz, ax, az, bx, bz),
    off(dx, dz, ax, az, bx, bz),
  );
}
// is somebody out at this hour and in this weather? Whoever is in the picture and nearer than SURE stays as they are until one looks elsewhere:
// nobody goes up in smoke because it is ten past nine or begins to rain
const SURE = 150;
let round = 0, // another number: everybody is asked anew (the clock has jumped)
  crowdWas = -1;
const sees = (p) => dist(p, camera.position) < SURE && inView(p, 1.3);
const out = (a, i) => {
  if (a.up?.has(i) || (spared.length && a !== led.a && away(a, i))) return false;
  if (a[i + 10] > 3.5) return true;
  const want = rank(a[i + 8]) < uni.uCrowd.value * (1 - 0.45 * (engine.G?.uRain?.value ?? 0) * (a[i + 10] < 0.5 ? 1 : 0)) + 0.002;
  if (a.asked !== round || !(a.is?.length >= a.length / W)) ((a.asked = round), (a.is = new Uint8Array(a.length / W)));
  const k = i / W,
    is = a.is[k]; // 0: not asked yet, 1: at home, 2: out
  if (is && (is === 2) !== want && sees(where(a, i, uni.uClock.value))) return !want;
  a.is[k] = want ? 2 : 1;
  return want;
};
const BINS = 96,
  bins = new Float32Array(BINS);
// the radius up to which no more than `cap` are found, from `from` on; distances are counted in bins up to `span`
const within = (cap, span, from = 0) => {
  let n = 0;
  for (let k = Math.max(0, Math.floor((from / span) * BINS)); k < BINS; k++)
    if ((n += bins[k]) > cap) return Math.max(1, k) * (span / BINS);
  return span;
};
const LAP = 0.86; // two neighbouring levels are both drawn over the last part of a radius, one fading into the other
const dist = (p, eye) => exact3(p[0] - eye.x, p[1] + 1 - eye.y, p[2] - eye.z);
const dirWas = new THREE.Vector3(),
  dirMid = new THREE.Vector3(),
  dirFar = new THREE.Vector3();

/** every group as it is kept, by its key: for tests */
export const groups = () => store;
export const stats = () => {
  const n = sets?.map((s) => (s.m.visible ? s.g.instanceCount : 0)) ?? [0, 0, 0, 0, 0],
    g = shade?.m.visible ? shade.g.instanceCount : 0;
  let all = 0;
  for (const { a } of store.values()) all += a.length / W;
  return { all, near: n[0] + n[1] + n[2], far: n[3] + n[4], levels: n, shades: g, tris: n.reduce((t, k, i) => t + k * (sets?.[i].tris ?? 0), g * 2) };
}; // prettier-ignore
export function update(dt, eye) {
  const i = Math.floor(hour) % 24,
    f = hour - Math.floor(hour),
    G = engine.G,
    clock = sim.clock - epoch;
  uni.uClock.value = clock;
  uni.uHour.value = hour;
  if ((laneFor -= dt) < 0) lane.k = 0;
  uni.uLane.value.set(lane.a[0], lane.a[1], lane.b[0], lane.b[1]);
  uni.uLaneBy.value.set(lane.wide, lane.k);
  uni.uCrowd.value = HOURS[i] * (1 - f) + HOURS[(i + 1) % 24] * f;
  if (Math.abs(uni.uCrowd.value - crowdWas) > 0.04) round++;
  crowdWas = uni.uCrowd.value;
  uni.uSunny.value = G && G.uSun.value.y > 0.55 && G.uSunCol.value.y > 2 && G.uRain.value < 0.05 ? 1 : 0;
  kick();
  if (engine.alt() < 60 && tidy(store, eye, dt, epoch, whereNow, hour, 0.6, sees)) dirty();
  if (mind.update && ready3) mind.update(dt, eye);
  const on = ready3 && engine.alt() < RANGE,
    guests = led.n;
  led.n = 0;
  if (!on) {
    for (const s of [...sets, shade]) s.m.visible = false;
    if (painted.by) (painted.by.begin(eye), painted.by.end());
    return;
  }
  crossings();
  const D = painted.by,
    drawn = D ? (a, i) => a !== led.a && D.has(a, i) : () => false;
  const dir = camera.getWorldDirection(dirWas),
    R2 = LEVELS[2][0],
    R3 = LEVELS[3][0],
    R4 = LEVELS[4][0];
  look(camera);
  if (D) {
    oursT += dt;
    if (!oursAt || oursAt.distanceTo(eye) > 6 || oursT > 1 || !dt) {
      oursAt = eye.clone();
      oursT = 0;
      ours = [];
      around(eye, R4 + 7, (a, i) => ours.push(a, i));
    }
    D.begin(eye);
    painted.persons?.(D, dt);
    for (let k = 0; k < ours.length; k += 2) {
      const a = ours[k],
        i = ours[k + 1];
      if (!out(a, i)) continue;
      const p = where(a, i, clock),
        d = dist(p, eye);
      if (d < R4 && inView(p, 1.3) && D.has(a, i)) D.crowd(a, i, stands(a, i, clock), clock);
    }
    D.end(dt);
  }
  // ---- near by, every frame ----
  if (!nearAt || nearAt.distanceTo(eye) > 6) {
    nearAt = eye.clone();
    near.n = 0;
    around(eye, R2 + 7, (a, i) => near.put(a, i, 0));
    near.a.length = near.n;
  }
  bins.fill(0);
  seen.n = 0;
  const count = (a, i) => {
    if (!out(a, i)) return;
    const p = where(a, i, clock),
      d = dist(p, eye);
    if (d > R2 || !inView(p, 1.3)) return;
    bins[Math.min(BINS - 1, ((d / R2) * BINS) | 0)]++;
    seen.put(a, i, d);
  };
  for (let k = 0; k < near.n; k++) count(near.a[k], near.i[k]);
  for (let k = 0; k < guests; k++) count(led.a, k * W);
  // the radii follow the crowd gently, so that nobody changes in a blink; in still pictures at once
  let from = 0;
  for (let l = 0; l < CLOSE; l++) {
    const s = sets[l],
      // whoever is close is a painted figure or has a body of their own: the finest of these is one draw for nobody
      want = D && !l ? 0 : Math.min(LEVELS[l][0], within(LEVELS[l][1], R2, from));
    s.R = dt && want > s.R * 0.75 ? s.R + (want - s.R) * Math.min(1, dt * (want < s.R ? 4 : 1.2)) : want;
    s.g.instanceCount = 0;
    from = s.R * LAP;
  }
  shade.g.instanceCount = 0;
  const r0 = sets[0].R,
    r1 = sets[1].R,
    r2 = sets[2].R;
  for (let k = 0; k < seen.n; k++) {
    const a = seen.a[k],
      i = seen.i[k],
      d = seen.d[k];
    if (d < r2) add(shade, a, i);
    if (drawn(a, i)) continue;
    if (d < r0) add(sets[0], a, i);
    if (d < r1 && d > r0 * LAP - 0.05) add(sets[1], a, i);
    if (d < r2 && d > r1 * LAP - 0.05) add(sets[2], a, i);
  }
  // ---- farther off, now and then ----
  midT += dt;
  farT += dt;
  if (!midAt || midAt.distanceTo(eye) > 4 || dirMid.dot(dir) < 0.985 || midT > 0.9 || !dt) {
    midAt = eye.clone();
    dirMid.copy(dir);
    midT = 0;
    const s = sets[3];
    list.n = 0;
    bins.fill(0);
    around(eye, R3 + 6, (a, i) => {
      if (!out(a, i)) return;
      const p = where(a, i, clock),
        d = dist(p, eye);
      if (d > R3 + 5 || d < r2 * LAP - 5 || !inView(p, 2.5 + d * 0.17)) return;
      if (drawn(a, i)) return;
      bins[Math.min(BINS - 1, ((d / (R3 + 5)) * BINS) | 0)]++;
      list.put(a, i, d);
    });
    for (let k = 0; k < guests; k++) {
      const p = where(led.a, k * W, clock),
        d = dist(p, eye);
      if (d < R3 + 5 && d > r2 * LAP && inView(p, 1.3)) bins[Math.min(BINS - 1, ((d / (R3 + 5)) * BINS) | 0)]++;
    }
    const want = Math.max(Math.min(R3, within(LEVELS[3][1], R3 + 5, r2 * LAP - 4) - 5), r2 * 1.2);
    s.R = dt && want > s.R * 0.75 ? s.R + (want - s.R) * 0.5 : want;
    s.g.instanceCount = 0;
    for (let k = 0; k < list.n; k++) if (list.d[k] < s.R + 4) add(s, list.a[k], list.i[k]);
    s.still = s.g.instanceCount;
    s.fresh = true;
  }
  const r3 = sets[3].R;
  if (!farAt || farAt.distanceTo(eye) > RANGE * 0.04 || dirFar.dot(dir) < 0.985 || farT > 5 || !dt) {
    farAt = eye.clone();
    dirFar.copy(dir);
    farT = 0;
    const s = sets[4],
      pad = RANGE * 0.04 + 4;
    list.n = 0;
    bins.fill(0);
    around(eye, R4 + pad, (a, i) => {
      if (!out(a, i)) return;
      const p = where(a, i, clock),
        d = dist(p, eye);
      if (d > R4 + pad || d < r3 * LAP - pad || !inView(p, 3 + d * 0.17)) return;
      if (drawn(a, i)) return;
      bins[Math.min(BINS - 1, ((d / (R4 + pad)) * BINS) | 0)]++;
      list.put(a, i, d);
    });
    for (let k = 0; k < guests; k++) {
      const p = where(led.a, k * W, clock),
        d = dist(p, eye);
      if (d < R4 && d > r3 * LAP && inView(p, 1.3)) bins[Math.min(BINS - 1, ((d / (R4 + pad)) * BINS) | 0)]++;
    }
    // beyond this distance every other one, then every fourth, and so on stays away
    let T = R4,
      n = 1e9;
    for (; T > r3; T *= 0.94) {
      n = 0;
      for (let k = 0; k < BINS; k++) n += bins[k] * Math.min(1, (T / (((k + 0.5) / BINS) * (R4 + pad))) ** 2);
      if (n < LEVELS[4][1]) break;
    }
    thin = T;
    s.g.instanceCount = 0;
    for (let k = 0; k < list.n; k++) {
      const d = Math.max(1, list.d[k] - pad);
      if (h1(F(F(list.a[k][list.i[k] + 8]) * 517)) < (T * T) / (d * d)) add(s, list.a[k], list.i[k]);
    }
    s.still = s.g.instanceCount;
    s.fresh = true;
  }
  // guests of the middle and far distance join behind the others
  for (const l of [3, 4]) {
    const s = sets[l],
      from = s.still;
    s.g.instanceCount = from;
    for (let k = 0; k < guests; k++) {
      const p = where(led.a, k * W, clock),
        d = dist(p, eye);
      if (d < sets[l].R && d > sets[l - 1].R * LAP && inView(p, 1.3)) add(s, led.a, k * W);
    }
    s.m.visible = s.g.instanceCount > 0;
    send(s, s.fresh ? 0 : from);
    s.fresh = false;
  }
  // shadows: those near by, then those of the middle distance, told apart by a colour that cannot be
  const S = shade.b.array;
  for (let k = 0, n = sets[3].g.instanceCount; k < n; k++)
    if (add(shade, sets[3].b.array, k * W)) S[(shade.g.instanceCount - 1) * W + 19] = -1;
  if (D)
    for (let k = 0; k < ours.length; k += 2) {
      const a = ours[k],
        i = ours[k + 1];
      if (!D.has(a, i) || !out(a, i)) continue;
      const p = where(a, i, clock),
        d = dist(p, eye);
      if (d < r2 || d > RANGE * 0.38 || !inView(p, 1.3)) continue;
      if (add(shade, a, i)) S[(shade.g.instanceCount - 1) * W + 19] = -1;
    }
  for (const s of [sets[0], sets[1], sets[2], shade]) send(s);
  sets.forEach((s, l) => {
    s.u.uNear.value = l ? sets[l - 1].R : 0;
    s.u.uFar.value = l < 4 ? s.R : R4;
  });
  sets[4].u.uThin.value = thin < R4 * 0.99 ? thin : 0;
  shade.u.uNear.value = r2;
}

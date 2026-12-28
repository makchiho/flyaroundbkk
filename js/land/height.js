// How high the ground of Thailand is, as a plain function of country metres (E east, N north; js/land/frame.js). It needs neither three.js
// nor a page, so that the picture, the workers that put up houses and the tests all ask the same thing and never differ.
//
//   await need(E0, N0, E1, N1)   fetches the land tiles of that box; until then the answers there are rough
//   at(E, N)      height of the ground in metres above the sea, with bunds, gullies and boulders
//   even(E, N)    the same without anything smaller than about 40 m: for roads, which are not laid over bunds
//   water(E, N)   height of the water's surface, or null on dry land
//   kind(E, N)    what covers the ground, a KIND
//
// The surveyed heights stand 20 m apart. Between them they are joined by a smooth curve, and what a grid cannot know is added by
// rule: banks along the outline of every river, level paddies with bunds, gullies in the hills, and cliffs made upright again.
import * as files from './sources.js';
import { hash, noise, clamp, smooth, mix } from './noise.js';
import { field, bund } from './fields.js';
import { level, dry, touched, soil, covers, reliefs, flow } from '../th/pads.js';
import { borrow, lender } from './lend.js';
import { scrap } from '../row.js';
import { tight, byte, sparse, clear } from './tight.js';
import { OLD, BLEND, old, rise, within } from '../border.js';
export const STEP = 39.0625, // metres between surveyed heights
  WEST = -25500,
  SOUTH = -30000,
  SIDE = 20000; // a land tile
const T = 1024, // heights along a tile: the files know them every 19.5 m
  Q = T + 1,
  P = T + 3, // and one more on each side from the neighbours
  D = SIDE / T,
  M = 512; // places along the coarser tables: kinds of ground, rock, water
export { OLD, old }; // Bangkok's ground stays flat (engine.js)
const RIVER = -1.6; // the water in Bangkok: WL of engine.js

// ---- tiles ----
const tiles = new Map(), // 'A_B' -> tile, or a promise of it
  lru = [];
// how many tiles to hold on to, and how many squares of 80 km, 5 MB each. far: whether need() brings the sheet of the whole country (14 MB)
// at once, or only where a tile is missing
export const keep = { most: 7, wide: 9, far: true };
const wanted = new Map(); // name -> when it was last asked for
// A tile that is given up is emptied at once, 14 MB. Nobody else holds one: all here ask tile() anew, and what other workers get is a copy
function drop(k) {
  const t = tiles.get(k);
  tiles.delete(k);
  if (!t?.h) return;
  if (near === t) near = null;
  clear(t);
}
/** Lets go of the tiles that nobody has asked for in that time (ms), 14 MB each. Only for workers, that ask before every piece of work: need() */
export function tidy(idle) {
  for (const k of [...lru])
    if (Date.now() - wanted.get(k) > idle) {
      lru.splice(lru.indexOf(k), 1);
      drop(k);
      wanted.delete(k);
    }
}
/** Lets go of all that is held for the distance as well. Only for workers, that ask before every piece of work, and between two of them */
export function forget() {
  tidy(-1);
  for (const m of [...mids.values(), whole]) clear(m);
  mids.clear();
  whole = asked = null;
}
const names = new Map(); // asked for with every point: the words are made once
export const name = (A, B) => {
  const q = (A + 2048) * 4096 + B + 2048;
  let k = names.get(q);
  if (k === undefined) names.set(q, (k = A + '_' + B));
  return k;
};
export const tileOf = (E, N) => [Math.floor((E - WEST) / SIDE), Math.floor((N - SOUTH) / SIDE)];
export const tile = (A, B) => {
  const t = tiles.get(name(A, B));
  return t?.h ? t : null;
};
lender((k) => tile(...k.split('_').map(Number)));
/** Fetches one tile. -> the tile, or null where there is none (sea, or abroad) */
export function load(A, B) {
  const k = name(A, B),
    was = tiles.get(k);
  if (was !== undefined) {
    wanted.set(k, Date.now());
    // (one that is still on its way, or does not exist, is not in the list)
    if (lru.includes(k)) {
      lru.splice(lru.indexOf(k), 1);
      lru.push(k);
    }
    return Promise.resolve(was);
  }
  const E0 = WEST + A * SIDE,
    N0 = SOUTH + B * SIDE;
  let ready = null; // says to the others that it can be had here
  const there = reliefs(E0, N0, E0 + SIDE, N0 + SIDE),
    own = async () => {
      const { lent, done, fail } = await borrow(k); // another worker may have it, or be at it
      if (lent) return ((ready = done), lent);
      try {
        const raw = await files.again(() => files.land(A, B)),
          t = raw && make(A, B, raw);
        if (t) ready = done;
        else fail();
        return t;
      } catch (e) {
        fail();
        throw e;
      }
    };
  there.catch(() => 0);
  const p = own().then(async (t) => {
    await there;
    if (!t) {
      tiles.set(k, null); // ready() must know that nothing will come
      return null;
    }
    tiles.set(k, t);
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (i || j) join(t, tile(A + i, B + j), i, j);
    lru.push(k);
    wanted.set(k, Date.now());
    ready?.();
    while (lru.length > keep.most) drop(lru.shift());
    return t;
  });
  tiles.set(k, p);
  p.catch(() => (tiles.delete(k), ready?.()));
  return p;
}
/** Is all there that need() with the same box brings? */
export function held([E0, N0, E1, N1]) {
  const m = 1500,
    [a0, b0] = tileOf(E0 - m, N0 - m),
    [a1, b1] = tileOf(E1 + m, N1 + m);
  for (let b = b0; b <= b1; b++)
    for (let a = a0; a <= a1; a++) {
      const t = tiles.get(name(a, b));
      if (t !== null && !t?.h) return false;
    }
  return true;
}
export async function need(E0, N0, E1, N1) {
  const m = 1500, // places made by hand take their height from their own middle, which may lie outside
    [a0, b0] = tileOf(E0 - m, N0 - m),
    [a1, b1] = tileOf(E1 + m, N1 + m),
    box = [];
  for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) box.push([a, b]);
  await Promise.all([keep.far && rough(), ...box.map((q) => load(...q).catch(() => 0))]); // one line of questions, not two; what failed is asked for again
  // while the last of them was on its way, another question may have pushed out the first
  for (let n = 0; n < 4; n++) {
    const got = await Promise.all(box.map((q) => load(...q)));
    // Where there is no tile the wide square answers (distant()). Everybody has to have it: the ground was drawn by a worker that did, the trees
    // were planted by one that did not, and hung a hundred metres up in the air
    const gone = box.filter((q, i) => !got[i]);
    await Promise.all([gone.length && rough(), ...gone.map(([a, b]) => loadMid(Math.floor(a / 4), Math.floor(b / 4), true))]);
    if (box.every((q, i) => !got[i] || tile(...q))) return;
  }
}
// raw: what files.land() answers. h: nh x nh metres above the sea, row 0 in the south; k: cover, nk x nk; s: metres to the shore, positive
// on water, ns x ns; w: height of the water's surface, t: what water it is, both 513 x 513
function make(A, B, raw) {
  const p = new Float32Array(P * P),
    h = raw.nh === Q ? raw.h : finer(raw.h);
  for (let j = 0; j <= T; j++) p.set(h.subarray(j * Q, j * Q + Q), (j + 1) * P + 1);
  scrap(h);
  if (raw.s && raw.t && raw.w) shades(p, raw);
  if (raw.s) lowland(p, raw);
  if (raw.k) tidal(p, raw, A, B);
  if (raw.s && raw.k) strand(p, raw, A, B);
  // until the neighbours are here the slope at the edge goes on
  for (let j = 1; j <= Q; j++) {
    p[j * P] = 2 * p[j * P + 1] - p[j * P + 2];
    p[j * P + P - 1] = 2 * p[j * P + P - 2] - p[j * P + P - 3];
  }
  for (let i = 0; i < P; i++) {
    p[i] = 2 * p[P + i] - p[2 * P + i];
    p[(P - 1) * P + i] = 2 * p[(P - 2) * P + i] - p[(P - 3) * P + i];
  }
  const t = {
    A,
    B,
    e: WEST + A * SIDE,
    n: SOUTH + B * SIDE,
    h: p,
    k: raw.k,
    nk: raw.nk,
    s: raw.s,
    ns: raw.ns,
    w: raw.w,
    t: raw.t,
    sUnit: raw.sUnit ?? 0.1,
  };
  t.mix = shares(t);
  t.town = towns(t);
  walls(t);
  t.round = GRANITE.has(name(A, B));
  t.rock = t.round ? null : cliffs(t);
  if (raw.s && raw.k) behind(t);
  if (raw.s) t.s = squared(raw.s, raw.ns, t.sUnit);
  scrap(raw.s);
  // from here on they are only read
  if (t.k) {
    t.k = tight(raw.k, t.nk);
    scrap(raw.k);
  }
  if (t.w) t.w = levels(raw.w);
  if (t.town) {
    const all = t.town;
    t.town = sparse(all, SUMS);
    scrap(all);
  }
  return t;
}
// The water's surface as the files have it, whole numbers of five centimetres: half the memory. Where one is something else (a made-up country) all stay as they are
function levels(w) {
  const o = new Uint16Array(w.length);
  for (let i = 0; i < w.length; i++) {
    o[i] = Math.round((w[i] - LEVEL) / FINE);
    if (Math.fround(LEVEL + FINE * o[i]) !== w[i]) return (scrap(o), w);
  }
  scrap(w);
  return o;
}
const LEVEL = -100, // BASE and UNIT of js/land/files.js
  FINE = 0.05,
  metres = (n) => Math.fround(LEVEL + FINE * n);
// and so is what covers the wide squares and the whole country
const covered = (f) => {
  if (ArrayBuffer.isView(f?.k)) {
    const k = f.k;
    f.k = tight(k, f.nk);
    scrap(k);
  }
  for (const i of ['d', 'sea'])
    if (ArrayBuffer.isView(f?.[i])) {
      const a = f[i];
      f[i] = tight(new Uint8Array(a.buffer, a.byteOffset, a.length), f.w); // (d has a sign: see isSea())
      scrap(a);
    }
  return f;
};
// Seen from space a pale slope behind a beach is sand as well, and bare sand climbed the hill, fifteen metres high. The sea throws it no higher than
// some three metres: above that scrub creeps down to it, and then the wood begins. The shape of the ground (t.mix, bank()) stays as it was
function behind({ A, B, h, k, nk, s, ns, w, sUnit }) {
  const side = SIDE / nk;
  for (let j = 0, c = 0; j < nk; j++)
    for (let i = 0; i < nk; i++, c++) {
      if (k[c] !== 8) continue;
      const u = (i + 0.5) / nk,
        v = (j + 0.5) / nk;
      if (w && Math.abs(w[Math.round(v * M) * 513 + Math.round(u * M)]) > 0.3) continue; // the bar of a river
      const d = -s[Math.round(v * (ns - 1)) * ns + Math.round(u * (ns - 1))] * sUnit,
        high = h[(Math.floor(v * T) + 1) * P + Math.floor(u * T) + 1],
        E = WEST + (A * nk + i) * side,
        N = SOUTH + (B * nk + j) * side,
        // about what bank() makes of it
        is = d > 46 ? high : mix(high, Math.min(high, 0.4 + 0.085 * d), smooth(46, 16, d)) - 0.7 * noise(E / 47, N / 47, 46);
      if (is > 3.1) k[c] = is > 5.5 + 2 * noise(E / 31, N / 31, 47) ? 1 : 2;
    }
}
// The satellite saw the dark shade of cliffs by the sea as ponds, some of them 60 m up on a slope, and the sea at their foot climbed towards them. A
// such pond that touches the sea is sea, any other near it dry land. Shrimp ponds and lakes lie in flat ground or in a hollow, and stay.
function shades(p, { s, ns, w, t, sUnit = 0.1 }) {
  const n = 513,
    z = (ns - 1) / (n - 1),
    NEAR = 30, // posts of 39 m
    seen = new Uint8Array(n * n);
  for (let q = 0; q < n * n; q++) {
    if (seen[q] || (t[q] !== 3 && t[q] !== 5)) continue;
    const all = [q],
      kind = t[q];
    let touches = false,
      round = 0,
      below = 0,
      top = w[q];
    seen[q] = 1;
    for (let i = 0; i < all.length; i++) {
      const x = all[i] % n,
        y = (all[i] / n) | 0;
      top = Math.max(top, w[all[i]]);
      for (let v = Math.max(0, y - 1); v <= Math.min(n - 1, y + 1); v++)
        for (let u = Math.max(0, x - 1); u <= Math.min(n - 1, x + 1); u++) {
          const r = v * n + u;
          if (t[r] === 1) touches = true;
          if (t[r] === kind) {
            if (!seen[r]) all.push(r);
            seen[r] = 1;
          } else {
            round++;
            if (p[(2 * v + 1) * P + 2 * u + 1] < w[all[i]] - 2.5) below++;
          }
        }
    }
    if (all.length > 400 || top < 1.2) continue;
    // a pond on a slope: the ground beside it falls away, or in the middle of it stands far above its water
    let steep = 0;
    for (const r of all) if (p[(2 * ((r / n) | 0) + 1) * P + 2 * (r % n) + 1] > w[r] + 8) steep++;
    if (below < round * (touches ? 0.2 : 0.3) && (!touches || steep < all.length * 0.25)) continue;
    let sea = touches;
    const X = q % n,
      Y = (q / n) | 0;
    for (let v = Math.max(0, Y - NEAR); v <= Math.min(n - 1, Y + NEAR) && !sea; v++)
      for (let u = Math.max(0, X - NEAR); u <= Math.min(n - 1, X + NEAR); u++) if (t[v * n + u] === 1) sea = true;
    if (!sea) continue;
    for (const r of all) {
      w[r] = 0;
      t[r] = touches ? 1 : 0;
    }
    if (!touches) dried(all, s, ns, z, sUnit);
  }
}
// the metres to the shore round a pond that is none: from the other waters alone
function dried(posts, s, ns, z, unit) {
  const n = 513,
    R = 26, // as far as one looks for other water, in steps of the shore
    own = new Set();
  let [x0, y0, x1, y1] = [ns, ns, 0, 0];
  for (const r of posts) {
    const x = (r % n) * z,
      y = ((r / n) | 0) * z;
    [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    // its water: all that hangs together round its posts
    const open = [y * ns + x];
    for (let q; (q = open.pop()) !== undefined;) {
      if (own.has(q) || s[q] <= 0 || Math.max(Math.abs((q % ns) - x), Math.abs(((q / ns) | 0) - y)) > 2 * z) continue;
      own.add(q);
      const c = q % ns;
      if (c) open.push(q - 1);
      if (c < ns - 1) open.push(q + 1);
      if (q >= ns) open.push(q - ns);
      if (q < ns * (ns - 1)) open.push(q + ns);
    }
  }
  if (!own.size) return;
  const far = (R * SIDE) / (ns - 1),
    step = SIDE / (ns - 1),
    X0 = Math.max(0, x0 - R),
    Y0 = Math.max(0, y0 - R),
    X1 = Math.min(ns - 1, x1 + R),
    Y1 = Math.min(ns - 1, y1 + R),
    others = [];
  // only the rims of the waters count
  for (let y = Math.max(0, Y0 - R); y <= Math.min(ns - 1, Y1 + R); y++)
    for (let x = Math.max(0, X0 - R); x <= Math.min(ns - 1, X1 + R); x++) {
      const q = y * ns + x;
      if (s[q] > 0 && s[q] * unit < 2 * step && !own.has(q)) others.push([x, y, s[q] * unit]);
    }
  const mine = [...own].filter((q) => s[q] * unit < 2 * step).map((q) => [q % ns, (q / ns) | 0, s[q] * unit]),
    to = (list, x, y) => {
      let d = far * far;
      for (const [a, b] of list) d = Math.min(d, ((a - x) ** 2 + (b - y) ** 2) * step * step);
      return Math.sqrt(d);
    },
    out = [];
  for (let y = Y0; y <= Y1; y++)
    for (let x = X0; x <= X1; x++) {
      const q = y * ns + x;
      if (!own.has(q) && (s[q] > 0 || -s[q] * unit > far)) continue;
      const o = to(others, x, y);
      // what lies nearer to another shore keeps its exact distance
      if (own.has(q) || to(mine, x, y) < o) out.push([q, -Math.max(o, 1) / unit]);
    }
  for (const [q, v] of out) s[q] = v;
}
// The survey from space has taken roofs and palms along the shore for ground: a beach of three metres stands there as a dune of eight. Within
// 400 m of the sea low ground is brought down again; what rises further than some ten metres is a real hill and stays.
function lowland(p, { s, ns, w, sUnit = 0.1 }) {
  const q = (ns - 1) / T;
  for (let j = 0; j <= T; j++) {
    const y = Math.round(j * q) * ns,
      v = (j >> 1) * 513;
    for (let i = 0; i <= T; i++) {
      const d = -s[y + Math.round(i * q)] * sUnit;
      if (d <= 0 || d > 400 || (w && Math.abs(w[v + (i >> 1)]) > 0.3)) continue;
      const c = (j + 1) * P + i + 1,
        low = 1.5 + 0.011 * d,
        more = p[c] - low;
      if (more > 0) p[c] = mix(p[c], low + more * mix(0.22, 1, smooth(4, 13, more)), smooth(400, 220, d));
    }
  }
}
// Mangroves stand where the tide comes and goes. The survey has measured their crowns, so the mud lay there eight metres above the sea
function tidal(p, { k, nk }, A, B) {
  const n = Q,
    share = new Float32Array(n * n);
  let any = false;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = Math.min(nk - 1, Math.floor((i / T) * nk)),
        v = Math.min(nk - 1, Math.floor((j / T) * nk));
      if (k[v * nk + u] === 11) any = share[j * n + i] = 1;
    }
  if (!any) return void scrap(share);
  // evened out over some sixty metres, along and across
  const row = new Float32Array(n);
  for (const [a, b] of [
    [1, n],
    [n, 1],
  ])
    for (let l = 0; l < n; l++) {
      for (let i = 0; i < n; i++) {
        let sum = 0;
        for (let m = -2; m < 3; m++) sum += share[l * b + Math.max(0, Math.min(n - 1, i + m)) * a];
        row[i] = sum / 5;
      }
      for (let i = 0; i < n; i++) share[l * b + i * a] = row[i];
    }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const m = share[j * n + i],
        c = (j + 1) * P + i + 1,
        h = p[c];
      if (m < 0.15 || h < 0.3 || h > 24) continue;
      const E = WEST + A * SIDE + i * D,
        N = SOUTH + B * SIDE + j * D,
        mud = 0.35 + 0.3 * noise(E / 70, N / 70, 45) + 0.03 * h;
      p[c] = mix(h, Math.min(h, mud), smooth(0.15, 0.6, m) * smooth(24, 15, h));
    }
  scrap(share);
}
// Ten metres to a dot are too coarse for a beach: a strip of sand counts as grass or as water there. Along the open sea, where the land comes down
// gently and nothing else is known to stand (mangrove, rock, woods), the last steps to the water are sand
function strand(p, { s, ns, w, k, nk, sUnit = 0.1 }, A, B) {
  const side = SIDE / nk;
  for (let j = 0; j < nk; j++)
    for (let i = 0; i < nk; i++) {
      const c = j * nk + i,
        was = k[c];
      if (was !== 0 && was !== 3 && was !== 7 && was !== 9 && was !== 2 && was !== 6) continue;
      const u = (i + 0.5) / nk,
        v = (j + 0.5) / nk,
        d = -s[Math.round(v * (ns - 1)) * ns + Math.round(u * (ns - 1))] * sUnit;
      if (d < -40 || d > 34) continue;
      if (w && Math.abs(w[Math.round(v * M) * 513 + Math.round(u * M)]) > 0.3) continue;
      const E = WEST + (A * nk + i) * side,
        N = SOUTH + (B * nk + j) * side;
      if (d > 17 + 13 * noise(E / 90, N / 90, 43)) continue;
      const q = (Math.min(T - 2, Math.floor(v * T)) + 2) * P + Math.min(T - 2, Math.floor(u * T)) + 2;
      if (Math.hypot(p[q + 1] - p[q - 1], p[q + P] - p[q - P]) / (2 * D) < 0.22) k[c] = 8;
    }
}
// 513 x 513 heights to twice as many, along smooth curves
function finer(h) {
  const n = 513,
    o = new Float32Array(Q * Q),
    line = (a, s) => {
      for (let i = 1; i < Q; i += 2) {
        const b = o[a + (i - 1) * s],
          c = o[a + (i + 1) * s];
        o[a + i * s] = i > 1 && i < Q - 2 ? (9 * (b + c) - o[a + (i - 3) * s] - o[a + (i + 3) * s]) / 16 : (b + c) / 2;
      }
    };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) o[2 * j * Q + 2 * i] = h[j * n + i];
  for (let i = 0; i < Q; i += 2) line(i, Q);
  for (let j = 0; j < Q; j++) line(j * Q, 1);
  return o;
}
// The share of each kind of ground round every height: what the rules below go by, so that nothing starts or stops with a jump
const ROCK = 0,
  HILL = 1,
  WETF = 2, // paddies
  SAND = 3,
  part = new Uint8Array(32);
part[1] = part[12] = part[2] = 1 << HILL;
part[14] = part[15] = part[16] = 1 << HILL; // rubber, oil palm, coconut
part[13] = 1 << ROCK;
part[5] = 1 << WETF;
part[8] = 1 << SAND;
function shares(t) {
  const o = new Uint8Array(513 * 513 * 4),
    { k, nk } = t;
  if (!k) return o;
  const q = nk / M,
    sum = new Uint8Array(M * M * 4), // how many spots of each square
    most = q * q;
  for (let y = 0; y < nk; y++) {
    const j = Math.floor(y / q) * M;
    for (let i = 0, a = y * nk; i < M; i++)
      for (let x = 0; x < q; x++, a++) {
        const m = part[k[a] & 31];
        if (!m) continue;
        const c = (j + i) * 4;
        if (m & 1) sum[c]++;
        else if (m & 2) sum[c + 1]++;
        else if (m & 4) sum[c + 2]++;
        else sum[c + 3]++;
      }
  }
  // every height takes from the four squares round it
  for (let j = 0; j < 513; j++) {
    const v = Math.max(0, j - 1) * M,
      w = Math.min(M - 1, j) * M;
    for (let i = 0; i < 513; i++) {
      const x = Math.max(0, i - 1),
        y = Math.min(M - 1, i),
        c = (j * 513 + i) * 4;
      for (let b = 0; b < 4; b++)
        o[c + b] =
          (255 * (sum[(v + x) * 4 + b] + sum[(v + y) * 4 + b] + sum[(w + x) * 4 + b] + sum[(w + y) * 4 + b])) / (4 * most);
    }
  }
  scrap(sum);
  return o;
}
// whatever the cover says: ground that rises more than a metre in a metre is a wall of rock, and so is what lies right beside it
function walls(t) {
  const n = 513,
    a = new Uint8Array(n * n);
  let any = false;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const q = (2 * j + 1) * P + 2 * i + 1,
        s = Math.hypot(t.h[q + 1] - t.h[q - 1], t.h[q + P] - t.h[q - P]) / (2 * D);
      if (s < 1) continue;
      a[j * n + i] = 255 * smooth(1, 1.35, s);
      any = true;
    }
  if (!any) return;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let m = t.mix[(j * n + i) * 4 + ROCK];
      for (let y = Math.max(0, j - 1); y <= Math.min(n - 1, j + 1); y++)
        for (let x = Math.max(0, i - 1); x <= Math.min(n - 1, i + 1); x++) m = Math.max(m, a[y * n + x]);
      t.mix[(j * n + i) * 4 + ROCK] = m;
    }
  scrap(a);
}
// Towers of limestone: the survey from space sees them as cones. lo and hi: the foot and the top of the rock round each height
// Tiles whose hills are granite: worn round, no walls, and a slope down to the sea (Ko Tao, Pha Ngan, Samui, Phuket)
const GRANITE = new Set([
  '-3_-19',
  '-2_-21',
  '-2_-22',
  '-2_-23',
  '-3_-22',
  '-3_-23',
  '-12_-29',
  '-12_-30',
  '-12_-31',
  '-12_-32',
  '-11_-29',
  '-11_-30',
  '-11_-31',
  '-11_-32',
]);
function cliffs(t) {
  let any = 0;
  for (let i = ROCK; i < t.mix.length; i += 4) any += t.mix[i] > 40;
  if (any < 6) return null;
  const n = 513,
    lo = new Float32Array(n * n),
    hi = new Float32Array(n * n),
    a = new Float32Array(n * n),
    b = new Float32Array(n * n),
    R = 3;
  const run = (src, dst, dx, best) => {
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        let m = src[j * n + i];
        for (let d = -R; d <= R; d++) {
          const x = dx ? clamp(i + d, 0, n - 1) : i,
            y = dx ? j : clamp(j + d, 0, n - 1);
          m = best(m, src[y * n + x]);
        }
        dst[j * n + i] = m;
      }
  };
  const blur = (src, dst) => {
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        let s = 0;
        for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) s += src[clamp(j + y, 0, n - 1) * n + clamp(i + x, 0, n - 1)];
        dst[j * n + i] = s / 25;
      }
  };
  const h = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = t.h[(2 * j + 1) * P + 2 * i + 1];
  run(h, a, true, Math.min);
  run(a, b, false, Math.min);
  blur(b, lo);
  run(h, a, true, Math.max);
  run(a, b, false, Math.max);
  blur(b, hi);
  for (const q of [a, b, h]) scrap(q);
  return { lo, hi };
}
// two tiles that touch: each takes the first row beyond its edge from the other, and what they say of the edge itself is made the same
function join(t, q, i, j) {
  if (!q) return;
  for (const [a, b, di, dj] of [
    [t, q, i, j],
    [q, t, -i, -j],
  ]) {
    const xs = di ? [di > 0 ? P - 1 : 0] : null,
      ys = dj ? [dj > 0 ? P - 1 : 0] : null;
    for (let m = 1; m < P - 1 || (xs && ys && m < 2); m++) {
      const x = xs ? xs[0] : m,
        y = ys ? ys[0] : m;
      // the same place in the other tile
      a.h[y * P + x] = b.h[(y - dj * T) * P + x - di * T];
      if (xs && ys) break;
    }
  }
  // Mangroves and low shores are evened out tile by tile, so the edge itself can have two heights: the lower one holds. Always the smaller or
  // the larger, never the middle: whoever loads the tiles in another order, or one of them twice, must get the same land
  for (let m = 1; m < P - 1; m++) {
    const x = i ? (i > 0 ? P - 2 : 1) : m,
      y = j ? (j > 0 ? P - 2 : 1) : m,
      p = y * P + x,
      o = (y - j * T) * P + x - i * T;
    t.h[p] = q.h[o] = Math.min(t.h[p], q.h[o]);
    if (i && j) break;
  }
  const even = (a, b, best) => {
    if (!a || !b) return;
    const w = a.length / (513 * 513);
    for (let m = 0; m < 513; m++) {
      const x = i ? (i > 0 ? M : 0) : m,
        y = j ? (j > 0 ? M : 0) : m,
        p = (y * 513 + x) * w,
        q = ((y - j * M) * 513 + x - i * M) * w;
      for (let c = 0; c < w; c++) a[p + c] = b[q + c] = best(a[p + c], b[q + c]);
      if (i && j) break;
    }
  };
  even(t.mix, q.mix, Math.max);
  even(t.rock?.lo, q.rock?.lo, Math.min);
  even(t.rock?.hi, q.rock?.hi, Math.max);
}

// ---- the whole country at once, coarse ----
let whole = null,
  asked = null;
export const rough = () =>
  (asked ??= files
    .again(() => files.far())
    .then((f) => (whole = covered(f)))
    .catch(() => null)); // { e, n, step, w, h: rows from the south, metres }
const wrap = (f, E, N) => {
  const x = clamp((E - f.e) / f.step, 0, f.w - 1.001),
    y = clamp((N - f.n) / f.step, 0, f.h.length / f.w - 1.001),
    i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j,
    q = j * f.w + i,
    { base = 0, unit = 1 } = f,
    h = (i) => Math.fround(base + unit * f.h[i]);
  return mix(mix(h(q), h(q + 1), u), mix(h(q + f.w), h(q + f.w + 1), u), v);
};
const mids = new Map();
/** Squares of 80 km with heights 156 m apart, for everything between twenty and ninety kilometres away */
// sure: fails when the file does not come, instead of going on without it
export const loadMid = (a, b, sure = false) => {
  const k = name(a, b);
  if (mids.has(k)) {
    // the one asked for last goes to the end; those at the front are the first to be let go
    const was = mids.get(k);
    mids.delete(k);
    mids.set(k, was);
  } else {
    for (const old of mids.keys())
      if (mids.size >= keep.wide) {
        const m = mids.get(old);
        mids.delete(old);
        clear(m);
      }
    const p = files.again(() => files.mid(a, b)).then((f) => (mids.set(k, covered(f)), f));
    p.catch(() => mids.get(k) === p && mids.delete(k));
    mids.set(k, p);
  }
  const p = Promise.resolve(mids.get(k));
  return sure ? p : p.catch(() => null);
};
const midAt = (E, N) => mids.get(name(Math.floor((E - WEST) / 80000), Math.floor((N - SOUTH) / 80000)));
export const midOf = (E, N) => [Math.floor((E - WEST) / 80000), Math.floor((N - SOUTH) / 80000)];
/** height for the distance */
export function distant(E, N) {
  if (old(E, N)) return 0;
  const m = midAt(E, N);
  const h = m?.h ? wrap(m, E, N) : whole ? wrap(whole, E, N) : 0;
  return h > 0 ? h * rise(E, N) : h;
}

/** what covers the ground far away, from the wide squares; KIND.none where nobody knows */
export function farKind(E, N) {
  const m = midAt(E, N);
  if (m?.k) {
    const q = m.nk / 80000;
    return byte(m.k, Math.min(m.nk - 1, Math.floor((E - m.e) * q)), Math.min(m.nk - 1, Math.floor((N - m.n) * q)));
  }
  if (whole?.k) {
    const x = Math.floor((E - whole.pe) / whole.pstep),
      y = Math.floor((N - whole.pn) / whole.pstep);
    if (x >= 0 && x < whole.nk && y >= 0 && y * whole.nk + x < whole.k.n) return byte(whole.k, x, y);
  }
  return distant(E, N) < -0.5 ? 9 : 0;
}
// the nearest post of the sheet of the whole region, -1 outside it
const spot = (E, N) => {
  const x = Math.round((E - whole.e) / whole.step),
    y = Math.round((N - whole.n) / whole.step);
  return x < 0 || y < 0 || x >= whole.w || (y + 1) * whole.w > whole.h.length ? -1 : y * whole.w + x;
};
/** for the distance: whether low ground there is sea */
export function isSea(E, N) {
  if (old(E, N)) return false;
  const t = tile(...tileOf(E, N));
  if (t) return shore(t, E, N) > 0 && surface(t, E, N) < 0.3;
  const m = midAt(E, N);
  if (whole?.sea) {
    const q = spot(E, N);
    if (q < 0) return true;
    const x = q % whole.w,
      y = (q - x) / whole.w;
    if (!byte(whole.sea, x, y)) return false;
    if (m?.k) return farKind(E, N) === 9;
    const d = byte(whole.d, x, y);
    return d > 0 && d < 128;
  }
  return (m || whole)?.k ? farKind(E, N) === 9 : distant(E, N) < -0.3;
}
// Tiles further out, of which only the heights are wanted
const lights = new Map();
export const loadLight = async (A, B) => {
  const k = name(A, B);
  if (tile(A, B) || lights.has(k)) return false;
  // what was left behind goes; js/land/stream.js forgets it sooner, and asks again
  for (const l of lights.keys()) {
    const [a, b] = l.split('_');
    if (Math.max(Math.abs(a - A), Math.abs(b - B)) > 5) {
      scrap(lights.get(l)?.h);
      lights.delete(l);
    }
  }
  lights.set(k, null);
  const h = await files.heights(A, B);
  if (h) lights.set(k, h);
  return !!h;
};
/** heights 78 m apart, for five to twenty kilometres away: the surveyed ones, a little smoothed */
export function middling(E, N) {
  if (old(E, N)) return 0;
  const [A, B] = tileOf(E, N),
    s = lights.get(name(A, B));
  if (!s) {
    const t = tile(A, B);
    return t ? lifted(t, E, N) : distant(E, N);
  }
  const i = Math.round((E - WEST - A * SIDE) / STEP),
    j = Math.round((N - SOUTH - B * SIDE) / STEP),
    g = (x, y) => Math.fround(s.base + s.unit * s.h[clamp(j + y, 0, M) * 513 + clamp(i + x, 0, M)]);
  const m = g(0, 0) * 0.4 + (g(1, 0) + g(-1, 0) + g(0, 1) + g(0, -1)) * 0.1 + (g(1, 1) + g(-1, 1) + g(1, -1) + g(-1, -1)) * 0.05;
  return m > 0 ? m * rise(E, N) : m;
}
// Granite comes down to the sea as a slope. Only there: how far the sea is nobody knows beyond 500 m, and the 600 m of Samui's mountain were cut
// down to 230. By a stream there is no such slope either
const granite = (t, E, N, s, h) => {
  const inland = Math.max(smooth(-150, -330, s), smooth(0.05, 0.6, Math.abs(surface(t, E, N))));
  return mix(Math.min(h, 0.8 - s * (0.62 + 0.2 * noise(E / 41, N / 41, 43))), h, inland);
};

// ---- the heights themselves ----
// the smooth curve through four heights (Catmull and Rom): passes through each of them, without a kink
const curve = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
let near = null; // the tile of the last question, usually that of the next
const find = (E, N) => {
  if (near && E >= near.e && E < near.e + SIDE && N >= near.n && N < near.n + SIDE) return near;
  const t = tile(Math.floor((E - WEST) / SIDE), Math.floor((N - SOUTH) / SIDE));
  if (t) near = t;
  return t;
};
const smoothAt = (t, E, N) => {
  const x = (E - t.e) / D,
    y = (N - t.n) / D,
    i = Math.min(T - 1, Math.floor(x)),
    j = Math.min(T - 1, Math.floor(y)),
    u = x - i,
    v = y - j,
    h = t.h;
  let q = j * P + i;
  const a = curve(h[q], h[q + 1], h[q + 2], h[q + 3], u);
  q += P;
  const b = curve(h[q], h[q + 1], h[q + 2], h[q + 3], u);
  q += P;
  const c = curve(h[q], h[q + 1], h[q + 2], h[q + 3], u);
  q += P;
  return curve(a, b, c, curve(h[q], h[q + 1], h[q + 2], h[q + 3], u), v);
};
// the same beside Bangkok, where the land comes down to the flat
const lifted = (t, E, N) => {
  const h = smoothAt(t, E, N);
  return h > 0 ? h * rise(E, N) : h;
};
// straight lines between the values of a 513 x 513 table with w numbers in each place
const lerp = (a, w, c, x, y) => {
  const i = Math.min(M - 1, Math.floor(x)),
    j = Math.min(M - 1, Math.floor(y)),
    u = x - i,
    v = y - j,
    q = (j * 513 + i) * w + c,
    r = q + 513 * w;
  return (a[q] * (1 - u) + a[q + w] * u) * (1 - v) + (a[r] * (1 - u) + a[r + w] * u) * v;
};
// metres to the shore, positive on water
export const shore = (t, E, N) => {
  if (!t.s) return -300;
  const { n, at, d } = t.s,
    q = (n - 1) / SIDE,
    x = Math.max(0, (E - t.e) * q),
    y = Math.max(0, (N - t.n) * q),
    i = Math.min(n - 2, Math.floor(x)),
    j = Math.min(n - 2, Math.floor(y)),
    o = at[(j >> 5) * ((n - 1) >> 5) + (i >> 5)];
  let u = x - i,
    v = y - j,
    c = i & 31,
    r = j & 31,
    w = 33,
    a = o;
  if (o < 0) {
    // no water near: every fourth point
    u = (u + (c & 3)) / 4;
    v = (v + (r & 3)) / 4;
    c >>= 2;
    r >>= 2;
    w = 9;
    a = -1 - o;
  }
  a += r * w + c;
  return ((d[a] * (1 - u) + d[a + 1] * u) * (1 - v) + (d[a + w] * (1 - u) + d[a + w + 1] * u) * v) * t.sUnit;
};
// The metres to the shore, n x n, are the largest table of a tile, and mostly say "far from any water". In squares of 32 steps, their edges
// included: whole where something is within 250 m, elsewhere every fourth point. at: where a square begins in d, or -1 - that for a coarse one
function squared(s, n, unit) {
  if ((n - 1) & 31) throw new Error('shore: ' + n);
  const m = (n - 1) >> 5,
    at = new Int32Array(m * m),
    far = 250 / unit;
  let size = 0;
  for (let j = 0, k = 0; j < m; j++)
    for (let i = 0; i < m; i++, k++) {
      const a = j * 32 * n + i * 32;
      let close = false;
      for (let r = 0; r < 33 && !close; r++) for (let c = 0; c < 33; c++) if (Math.abs(s[a + r * n + c]) < far) close = true;
      at[k] = close ? size : -1 - size;
      size += close ? 33 * 33 : 81;
    }
  const d = new s.constructor(size);
  for (let j = 0, k = 0, p = 0; j < m; j++)
    for (let i = 0; i < m; i++, k++) {
      const a = j * 32 * n + i * 32,
        z = at[k] < 0 ? 4 : 1;
      for (let r = 0; r < 33; r += z) for (let c = 0; c < 33; c += z) d[p++] = s[a + r * n + c];
    }
  return { n, at, d };
}
const surface = (t, E, N) => {
  const w = t.w;
  if (!w) return 0;
  const x = (E - t.e) / STEP,
    y = (N - t.n) / STEP;
  if (w instanceof Float32Array) return lerp(w, 1, 0, x, y);
  const i = Math.min(M - 1, Math.floor(x)),
    j = Math.min(M - 1, Math.floor(y)),
    u = x - i,
    v = y - j,
    q = j * 513 + i,
    r = q + 513;
  return (metres(w[q]) * (1 - u) + metres(w[q + 1]) * u) * (1 - v) + (metres(w[r]) * (1 - u) + metres(w[r + 1]) * u) * v;
};
// what the last call of sample() found besides the height
export const S = { water: null, near: null, shore: -300, field: null, terrace: 0 };
/**
 * Height at a point. step: how far apart the points are that are being asked for: anything finer is left out.
 * Fills S: water (surface, or null), near (the same up to 60 m inland), shore (metres to it, positive on water), field (js/land/fields.js, or null)
 */
export function sample(E, N, step = 0, padded = true) {
  S.water = S.near = null;
  S.shore = -300;
  S.field = null;
  if (old(E, N)) {
    // a river that crosses the border keeps its bed for as far as the two grounds mix, or the flat would stand in it like a dam
    const t = within(E, N, 0, BLEND) ? null : find(E, N),
      s = t ? shore(t, E, N) : -1;
    if (s <= 0) return 0;
    S.water = S.near = RIVER;
    S.shore = s;
    return RIVER - bed(t, E, N, s, (E - t.e) / STEP, (N - t.n) / STEP);
  }
  const t = find(E, N);
  if (!t) {
    // no tile at all: open sea, or land far beyond the border
    // (a place has levelled its ground there as well: its stairs and stalls stand by it)
    if (!isSea(E, N)) return padded ? level(E, N, distant(E, N), raw, ready) : distant(E, N);
    S.water = S.near = 0;
    S.shore = 300;
    const sea = Math.min(-4, -0.03 * (whole?.d?.[spot(E, N)] ?? 1000)),
      g = padded && flow(E, N) !== undefined ? level(E, N, sea, raw, ready) : sea; // a rock that a place has set up in the open sea
    if (g > 0) S.water = null;
    return g;
  }
  const x = (E - t.e) / STEP,
    y = (N - t.n) / STEP,
    m = t.mix;
  let h = smoothAt(t, E, N);
  const rock = lerp(m, 4, ROCK, x, y) / 255,
    hill = lerp(m, 4, HILL, x, y) / 255;
  if (t.s && h > 4 && h < 60 && rock < 0.4) h = crowns(t, E, N, waterfront(t, E, N, h, rock), rock);
  if (t.rock && rock > 0.02) h = upright(t, x, y, E, N, h, rock, step);
  if (hill > 0.05 && step < 20) h += gullies(t, E, N, x, y, step) * hill * (1 - rock);
  const wet = lerp(m, 4, WETF, x, y) / 255;
  if (wet > 0.25 && step < 6) h = paddies(t, E, N, h, wet, step);
  // the shore
  const s = shore(t, E, N);
  S.shore = s;
  if (t.round && s < 0) h = granite(t, E, N, s, h);
  if (s > -60 && !dry(E, N)) {
    const w = (S.near = surface(t, E, N));
    if (s > 0) {
      S.water = w;
      h = Math.min(h, w - bed(t, E, N, s, x, y));
    } else h = bank(t, E, N, -s, x, y, h, w, rock);
  } else if (h < 0 && surface(t, E, N) < 0.05) h = 0; // no gully in the flat land behind a beach lies below the sea
  const up = rise(E, N);
  if (up < 1) {
    // beside Bangkok the land comes down to the flat, and its water to that of the river there
    let flat = 0;
    if (S.near !== null) {
      flat = Math.min(0, h - S.near + RIVER) * smooth(60, 25, -s);
      S.near = mix(RIVER, S.near, up);
      if (S.water !== null) S.water = S.near;
    }
    h = mix(flat, h, up);
  }
  if (!padded) return h;
  const g = level(E, N, h, raw, ready),
    own = flow(E, N);
  if (own !== undefined) {
    // a place that shapes its ground has its own water as well
    S.near = own;
    S.water = own !== null && g < own ? own : null;
  } else if (g !== h) {
    // a place that takes a hill of the map away takes the ponds on it along
    if (h - g > 5) S.near = S.water = null;
    // what it fills up above the water is dry
    if (S.water !== null && g > S.water) S.water = null;
    // and what it cuts down below the sea lies under water, however far the map's own shore is
    if (S.water === null && (g < 0 || surface(t, E, N) < 0.05) && !dry(E, N)) {
      S.near ??= 0;
      if (g < 0) S.water = S.near;
    }
  }
  return g;
}
// A town by the sea does not stand on a wall. In the survey some do: Nathon on Samui lay 30 m up right behind its pier, with land of 14 m behind it,
// and the guest houses of Ko Samet on the crowns of their trees. Where the low ground within some 300 m, 90 m and more from the sea, is low, the
// town goes up to it as a ramp. Where that is a hill as well the houses really stand on its slope.
// towns(): for every 78 m of a tile and PAD squares beyond it, what this tile alone adds to ten sums round there: town, land, land
// by the sea and not by a river, land 90 m from it, and the heights of that (the lower the heavier) with their weight.
// waterfront() adds up what the tiles about say, so that no edge between them shows, whoever came first
const PAD = 10,
  FEW = 256,
  WIDE = FEW + 2 * PAD,
  SUMS = 10;
function towns({ h, k, nk, s, ns, w, sUnit }) {
  if (!k || !s || !w) return null;
  const q = nk / FEW,
    z = (ns - 1) / FEW,
    a = new Float32Array(WIDE * WIDE * SUMS);
  let sea = false,
    land = false;
  for (let j = 0; j < FEW; j++)
    for (let i = 0; i < FEW; i++) {
      const d = -s[Math.round((j + 0.5) * z) * ns + Math.round((i + 0.5) * z)] * sUnit,
        flat = Math.abs(w[(2 * j + 1) * 513 + 2 * i + 1]) < 0.05,
        c = ((j + PAD) * WIDE + i + PAD) * SUMS;
      if (d <= 0) {
        sea ||= flat;
        continue;
      }
      if (d > 1200) continue;
      land = true;
      a[c + 1] = 1;
      if (flat) a[c + 2] = 1;
      // close to the shore, and behind that
      const band = d > 40 && d < 110 ? 6 : d > 150 && d < 260 ? 8 : 0;
      if (band) {
        a[c + band] = h[(4 * j + 3) * P + 4 * i + 3];
        a[c + band + 1] = 1;
      }
      if (d > 90) {
        const g = Math.max(2.5, h[(4 * j + 3) * P + 4 * i + 3]);
        a[c + 3] = 1;
        a[c + 5] = Math.exp(-g / 3);
        a[c + 4] = g * a[c + 5];
      }
      for (let y = Math.floor(j * q); y < (j + 1) * q; y++)
        for (let x = Math.floor(i * q); x < (i + 1) * q; x++) {
          const m = k[y * nk + x];
          if (m === 6 || m === 25 || m === 26) a[c] += 1 / (q * q);
        }
    }
  if (!sea || !land) return null;
  // three times a mean of five along the rows and along the columns: a hill of weights that begins at nothing, 470 m from its top
  let from = a;
  for (const step of [1, 1, 1, WIDE, WIDE, WIDE]) {
    const n = from.length,
      to = new Float32Array(n),
      o = step * SUMS,
      f = Math.fround; // as if it were summed up in the list itself
    for (let c = 0; c < n; c++) {
      let sum = c < 2 * o ? 0 : f(from[c - 2 * o] / 5);
      if (c >= o) sum = f(sum + from[c - o] / 5);
      sum = f(sum + from[c] / 5);
      if (c + o < n) sum = f(sum + from[c + o] / 5);
      if (c + 2 * o < n) sum = f(sum + from[c + 2 * o] / 5);
      to[c] = sum;
    }
    scrap(from);
    from = to;
  }
  return from;
}
const round = new Float64Array(SUMS);
function waterfront(t, E, N, h, rock) {
  if (!t.town) return h;
  const s = shore(t, E, N);
  if (s >= 0 || s < -440) return h;
  round.fill(0);
  const side = SIDE / FEW,
    far = PAD * side,
    [a0, b0] = tileOf(E - far, N - far),
    [a1, b1] = tileOf(E + far, N + far);
  for (let b = b0; b <= b1; b++)
    for (let a = a0; a <= a1; a++) {
      const q = a === t.A && b === t.B ? t : tile(a, b); // need() has loaded them all
      if (!q?.town) continue;
      const x = (E - WEST - a * SIDE) / side + PAD - 0.5,
        y = (N - SOUTH - b * SIDE) / side + PAD - 0.5,
        i = Math.floor(x),
        j = Math.floor(y);
      if (i < 0 || j < 0 || i > WIDE - 2 || j > WIDE - 2) continue;
      const { at, of: v } = q.town,
        c = j * WIDE + i,
        c0 = at[c],
        c1 = at[c + 1],
        c2 = at[c + WIDE],
        c3 = at[c + WIDE + 1];
      for (let e = 0; e < SUMS; e++) round[e] += mix(mix(v[c0 + e], v[c1 + e], x - i), mix(v[c2 + e], v[c3 + e], x - i), y - j);
    }
  const [town, land, bySea, deep, sum, weight, front, fronts, behind, behinds] = round;
  if (land < 1e-3 || deep < 0.02 * land) return h;
  const back = sum / weight,
    // What the survey has wrong is highest right at the shore. Ground that goes on rising inland is a hill, and stays: Pattaya's, for one, 60 m high,
    // had become a flat with a wall behind it
    rise = fronts > 1e-3 && behinds > 1e-3 ? (behind / behinds - front / fronts) * smooth(0.02, 0.08, behinds / land) : 0,
    hill = fronts > 1e-3 ? Math.max(rise, h - front / fronts - 4) : rise, // or stands higher than the ground by the shore
    over = h - mix(2.5, back, clamp(-s / 260)),
    k =
      smooth(0.08, 0.28, town / land) *
      Math.max(smooth(8, 3, hill), smooth(28, 14, h)) * // (what is no higher than a tree may be trees all the same: Ko Samet)
      smooth(60, 42, h) *
      smooth(0.02, 0.15, deep / land) *
      smooth(0.1, 0.4, bySea / land) *
      smooth(27, 17, back) *
      smooth(0.4, 0.15, rock) *
      smooth(-440, -260, s);
  return over > 0 ? h - over * k * smooth(1.5, 6, over) : h;
}
// The heights were measured from above, and a wood behind a beach counts as ground there: a dune as tall as its trees, with lower land behind it.
// So the last 150 m before the sea are asked what the ground is 170 m inland, and what stands above that no higher than a tree is taken away.
// Not on a cape, which has no inland. Every place is asked of its own tile, so that two tiles say the same at their common edge
const INLAND = 170;
function crowns(t, E, N, h, rock) {
  if (h <= 5 || h >= 28) return h;
  const s = shore(t, E, N);
  if (s >= 0 || s < -150 || Math.abs(surface(t, E, N)) > 0.05) return h;
  const by = (e, n) => tile(...tileOf(e, n)) || t, // need() has loaded them all
    sea = (e, n) => shore(by(e, n), e, n),
    dx = sea(E + 20, N) - sea(E - 20, N),
    dy = sea(E, N + 20) - sea(E, N - 20),
    l = Math.hypot(dx, dy);
  if (l < 12) return h;
  const far = INLAND + s,
    e = E - (dx / l) * far,
    n = N - (dy / l) * far,
    deep = smooth(-110, -145, sea(e, n)),
    over = h - Math.max(2.5, smoothAt(by(e, n), e, n));
  if (deep <= 0 || over <= 0) return h;
  return h - over * deep * smooth(19, 13, over) * smooth(0.4, 0.15, rock) * smooth(-150, -110, s) * smooth(12, 26, l);
}
// how deep it is so many metres from the shore: a beach goes on under water, a river has a steep bank
const bed = (t, E, N, s, x, y) => {
  const sand = lerp(t.mix, 4, SAND, x, y) / 255,
    a = s < 12 ? 0.09 * s : 1.08 + (s - 12) * 0.035,
    b = Math.min(3.2, 0.12 + s * 0.42);
  return (
    Math.min(mix(b, a, Math.min(1, sand * 3)), 9) + 22 * smooth(180, 480, s) + 0.12 * noise(E / 9, N / 9, 41) * Math.min(1, s / 6)
  );
};
const bank = (t, E, N, d, x, y, h, w, rock) => {
  const sand = Math.min(1, (lerp(t.mix, 4, SAND, x, y) / 255) * 3) * (1 - rock),
    // sand rises gently to a berm; elsewhere the bank is a step of earth
    beach = w + 0.085 * d + 0.35 * smooth(14, 22, d) + 0.05 * noise(E / 7, N / 7, 42),
    earth = w + Math.min(0.9, 0.05 + d * 0.5),
    low = mix(earth, beach, sand),
    k = smooth(mix(9, 46, sand), mix(2, 16, sand), d);
  // A high bank of a river is a slope of earth, not a wall: about 30 degrees, steeper and flatter in turns. The sea has its cliffs, and rock stands
  const river = smooth(0.3, 1.5, Math.abs(w)) * (1 - rock),
    top = w + 0.6 + d * (0.6 + 0.16 * noise(E / 41, N / 41, 43));
  if (river > 0 && h > top) h = mix(h, top, river);
  let g = mix(h, low, k * mix(h > low + 6 ? 0 : 1, 1, sand));
  // high ground close behind a beach comes down to it as a slope: half levelled it stood as a wall in the wash of the waves
  if (sand > 0.1) g = Math.min(g, w + 0.1 + (d * 0.45) / smooth(0.1, 0.6, sand));
  return Math.max(g, w + 0.03 + d * 0.02);
};
// Cliffs: the height between foot and top is pushed towards either end, which leaves the steep part three times as steep
function upright(t, x, y, E, N, h, rock, step) {
  const lo = lerp(t.rock.lo, 1, 0, x, y),
    hi = lerp(t.rock.hi, 1, 0, x, y),
    tall = hi - lo;
  if (tall < 12) return h;
  // where the wall stands is uneven: it runs in and out between buttresses and gullies
  const j =
      0.16 * noise(E / 31, N / 31, 51) +
      (step < 10 ? 0.09 * noise(E / 11, N / 11, 52) : 0) +
      (step < 3 ? 0.04 * noise(E / 4.3, N / 4.3, 53) : 0),
    a = clamp((h - lo) / tall + j * smooth(12, 60, tall), 0, 1),
    b = a < 0.42 ? 0.42 * (a / 0.42) ** 3.4 : 1 - 0.58 * ((1 - a) / 0.58) ** 2.6,
    k = rock * smooth(12, 34, tall);
  let q = lo + tall * mix(a, b, k);
  // the top is a field of blades and pits
  if (step < 10) q += k * smooth(0.5, 0.9, b) * Math.min(9, tall * 0.08) * (1 - 2 * Math.abs(noise(E / 13, N / 13, 54)));
  if (step < 3) q += k * smooth(0.02, 0.3, b) * 1.4 * (0.5 - Math.abs(noise(E / 3.7, N / 3.7, 55)));
  return q;
}
// Hills are cut by water into gullies and spurs that a 39 m grid has lost: ridged noise, as deep as the slope is steep
function gullies(t, E, N, x, y, step) {
  const i = Math.min(T - 1, Math.floor(x * 2)),
    j = Math.min(T - 1, Math.floor(y * 2)),
    q = (j + 1) * P + i + 1,
    h = t.h,
    // the slope between the posts, not that of the nearest one: held over a whole square it cut the hills along every line of the grid
    u = x * 2 - i,
    v = y * 2 - j,
    ex = (r) => mix(h[r + 1] - h[r - 1], h[r + 2] - h[r], u),
    ny = (r) => mix(h[r + P] - h[r - P], h[r + P + 1] - h[r - P + 1], u),
    slope = Math.hypot(mix(ex(q), ex(q + P), v), mix(ny(q), ny(q + P), v)) / (2 * D),
    a = Math.min(1, slope * 2.2);
  if (a < 0.02) return 0.1 * noise(E / 17, N / 17, 61);
  let g = 5.5 * (0.45 - Math.abs(noise(E / 58, N / 58, 62)));
  if (step < 10) g += 2.4 * (0.45 - Math.abs(noise(E / 23, N / 23, 63)));
  if (step < 4) g += 0.55 * noise(E / 6.5, N / 6.5, 64);
  return g * a;
}
// Paddies hold water, so each is level: small steps on flat land, terraces along the contour on a slope
let last = -1,
  lastH = 0;
const STEP_UP = 0.8; // metres from one terrace to the next in a field
const RISE = 1.1,
  stair = (i) => (i + 0.18 * Math.sin(i * 2.399)) * RISE; // height of terrace i of a slope: the same line stands in js/shade/land.js
function paddies(t, E, N, h, wet, step) {
  const f = field(E, N),
    inside = f.e > t.e && f.e < t.e + SIDE && f.n > t.n && f.n < t.n + SIDE;
  S.field = f;
  const k = smooth(0.25, 0.5, wet),
    there = (e, n) => smoothAt(e < t.e + SIDE && n < t.n + SIDE ? t : tile(...tileOf(e, n)) || t, e, n),
    gx = there(E + 20, N) - h,
    gy = there(E, N + 20) - h,
    // Wide steps on flat land, narrow terraces on a slope. Where one goes over into the other there is a bank a few metres wide: half of each
    // over forty metres was level nowhere, and flooded rice stood on mounds of white water
    steep = smooth(0.05, 0.058, Math.hypot(gx, gy) / 20);
  let flat = h;
  if (steep < 1) {
    // the level of the whole field is that of its middle
    if (f.id !== last || !inside) {
      last = f.id;
      const g = inside ? t : find(f.e, f.n) || t;
      lastH = smoothAt(g, clamp(f.e, g.e, g.e + SIDE - 0.01), clamp(f.n, g.n, g.n + SIDE - 0.01));
      near = t;
    }
    // No field leaves the ground by more than 0.4 m. A wide one on a slope is parted into terraces along the contour, each with a bank of
    // 45 degrees, and at its edge it comes back to the ground, where its neighbour does the same: no field stands over another like a table
    const q = (h - lastH) / STEP_UP,
      i = Math.round(q),
      w = clamp((0.9 * Math.hypot(gx, gy)) / 20 / STEP_UP, 0.02, 0.4), // 0.9 m of the way, on either side: narrower than the mesh it broke into dark slits
      a = q - i;
    flat = lastH + (i + 0.5 * smooth(0.5 - w, 0.5, a) - 0.5 * smooth(0.5 - w, 0.5, -a)) * STEP_UP;
    flat = mix(h, flat, smooth(0.1, 0.9, f.edge)) + (step < 3 ? bund(f.edge, f.lane) : 0);
  }
  // a mesh of five metres cuts across the steps, and left ripples in zigzag: it keeps the slope, and the shader draws the steps on it
  if (steep > 0 && step > 3) flat = mix(flat, h, steep);
  else if (steep > 0) {
    // Each step has a height of its own, 0.7 to 1.5 m, the same wherever it is met. (A height that changed from place to place, counted from
    // the sea, tilted every terrace: 500 m up the five hundredth step rose by a third of a metre with each metre one walked)
    let i = Math.floor(h / RISE);
    if (h < stair(i)) i--;
    const lo = stair(i),
      rise = stair(i + 1) - lo,
      a = (h - lo) / rise;
    S.terrace = a;
    // level for four fifths of the way or, where it is steep, for as much as a wall of 1.8 m leaves: narrower than the mesh it got dimples. Then a
    // bund and the wall down to the next
    const foot = 0.97 - clamp((1.8 * Math.hypot(gx, gy)) / 20 / RISE, 0.17, 0.5);
    flat = mix(
      flat,
      lo + (smooth(foot, 0.97, a) + 0.22 * smooth(foot - 0.2, foot - 0.08, a) * smooth(foot + 0.06, foot - 0.02, a)) * rise,
      steep,
    );
  }
  return mix(h, flat, k);
}

export const at = (E, N) => sample(E, N, 0);
/** The coarse height h at a corner of a mesh as wide as step, with what places have made of the ground: on average over the mesh, so that a hill
 * stands there from afar and a terrace of thirty metres does not become a pyramid */
export function levelled(E, N, h, step) {
  if (h < 0.05) return h;
  let sum = 0,
    any = false;
  for (let j = -2; j < 3; j++)
    for (let i = -2; i < 3; i++) {
      const e = E + (i * step) / 5,
        n = N + (j * step) / 5;
      if (!touched(e, n)) continue;
      any = true;
      sum += level(e, n, h, distant, () => false) - h;
    }
  // it never sinks below the sea: where that would be drawn is decided by the coarse map alone
  return any ? Math.max(0.06, h + sum / 25) : h;
}
/** the same without the places that were made level by hand (js/th/pads.js) */
export const raw = (E, N) => {
  const was = { ...S }, // it is asked in the middle of another sample, which goes on with what it has found
    h = sample(E, N, 0, false);
  Object.assign(S, was);
  return h;
};
export function even(E, N) {
  if (old(E, N)) return 0;
  const t = find(E, N);
  if (!t) return distant(E, N);
  let h = smoothAt(t, E, N);
  // The last steps to the sea as sample() has them, or a causeway runs over heaps of earth as high as the trees that were measured there. A road
  // lies a little above the tide, whatever the survey says; behind the beach it goes over into the land by itself
  const s = shore(t, E, N);
  const x = (E - t.e) / STEP,
    y = (N - t.n) / STEP,
    rock = lerp(t.mix, 4, ROCK, x, y) / 255;
  if (h > 4 && h < 60 && rock < 0.4) h = crowns(t, E, N, waterfront(t, E, N, h, rock), rock);
  if (t.round && s < 0) h = granite(t, E, N, s, h);
  if (s > -60 && Math.abs(surface(t, E, N)) < 0.05) {
    if (!dry(E, N)) {
      h = bank(t, E, N, Math.max(0, -s), x, y, h, 0, rock);
      if (s > 0) h = mix(h, Math.min(h, 2.5), smooth(0, 12, s)); // what stands there in the survey are masts and mangroves
      h = Math.max(h, 1.2 * smooth(-45, -20, s));
    }
  }
  return level(E, N, h > 0 ? h * rise(E, N) : h, raw, ready);
}
// the water where places have changed the ground: by the rule of sample(), so that a boat floats where one sees the sea
function cutWater(E, N) {
  const was = { ...S };
  sample(E, N, 0);
  const w = S.water;
  Object.assign(S, was);
  return w;
}
export function water(E, N) {
  if (old(E, N)) return null;
  const t = find(E, N);
  if (!t) return whole && distant(E, N) < -0.5 && !(flow(E, N) === 0 && sample(E, N, 0) > 0) ? 0 : null;
  if (touched(E, N)) return cutWater(E, N); // a place may have cut an island down below the sea, or taken a pond away
  return shore(t, E, N) > 0 ? mix(RIVER, surface(t, E, N), rise(E, N)) : null;
}
/** metres to the shore, positive on water; far from any less than -250 */
export function shoreAt(E, N) {
  const t = old(E, N) ? null : find(E, N);
  return t ? shore(t, E, N) : -300;
}
/** how steep the surveyed ground is there: 1 is 45 degrees */
export function slope(E, N) {
  const t = find(E, N);
  if (!t) return 0;
  const i = clamp(Math.round((E - t.e) / D), 0, T) + 1,
    j = clamp(Math.round((N - t.n) / D), 0, T) + 1,
    q = j * P + i;
  return Math.hypot(t.h[q + 1] - t.h[q - 1], t.h[q + P] - t.h[q - P]) / (2 * D);
}
/** what kind of water: 1 sea, 2 river, 3 lake, 4 canal, 5 pond, 0 unknown */
export function waterKind(E, N) {
  const t = find(E, N);
  if (!t) return 1;
  if (shore(t, E, N) <= 0 && touched(E, N) && water(E, N) !== null) return 1;
  return t.t ? t.t[Math.round((N - t.n) / STEP) * 513 + Math.round((E - t.e) / STEP)] : surface(t, E, N) > 0.3 ? 2 : 1;
}
export function kind(E, N) {
  const t = find(E, N);
  if (t?.k && within(E, N, 0, BLEND)) return 6; // where the two grounds mix the country's has its own rivers and fields
  if (!t?.k) return isSea(E, N) ? 9 : 0;
  const q = t.nk / SIDE,
    k = byte(t.k, Math.min(t.nk - 1, Math.floor((E - t.e) * q)), Math.min(t.nk - 1, Math.floor((N - t.n) * q)));
  const cut = touched(E, N);
  if (cut ? water(E, N) !== null : t.s && shore(t, E, N) > 0) return 9;
  // the banks of a river bed that a place has shaped are no rice fields
  if (cut && (k === 5 || k === 4) && flow(E, N) !== undefined) return covers(E, N) || soil(E, N) || 2;
  // (the slope of a filled beach is sand down to the sea)
  return covers(E, N) || soil(E, N) || (t.s && (k === 9 || shore(t, E, N) > 0) ? soil(E, N, 1) || 3 : k);
}
/**
 * Whether heights asked for here are the last word: the tile has come, or it is known that none will (open sea, abroad: sample() then answers from
 * the coarse table of the whole country). It does not say that there is land, nor that a tile exists.
 */
export const ready = (E, N) => old(E, N) || !!find(E, N) || tiles.get(name(...tileOf(E, N))) === null;

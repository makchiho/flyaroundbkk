// Where the map has to make room for tracks, stations and airfields. For the workers that build the country as well as for the page:
//
//   await need(E0, N0, E1, N1)      brings what is known about that part of the country (country metres), once
//   laid(E, N)                      does a track of ours run there, be it in a tunnel?
//   free(E, N, what)                may a 'house', a 'tree' or a 'road' of the map stay there? true where need() has not been
//
// Kept as small pictures of the ground, 4 m to a point, only where there is something; an answer costs two look-ups.
import { Course } from './course.js';
const SIDE = 256, // metres of a square
  STEP = 4,
  N = SIDE / STEP,
  TRACK = 1,
  VERGE = 2, // beside the track, where a tree would hang into it
  HOUSE = 4, // stations and the strip along a runway
  PAVED = 8, // platforms, runways, taxiways and aprons: no road of the map either
  BORE = 16; // a track in a tunnel: anything may stand above it
const squares = new Map(),
  key = (i, j) => (i + 8192) * 16384 + (j + 8192),
  files = new URL('./data/', import.meta.url),
  done = new Set();
function mark(E, M, bits) {
  const i = Math.floor(E / SIDE),
    j = Math.floor(M / SIDE),
    k = key(i, j);
  let q = squares.get(k);
  if (!q) squares.set(k, (q = new Uint8Array(N * N)));
  q[Math.floor((M - j * SIDE) / STEP) * N + Math.floor((E - i * SIDE) / STEP)] |= bits;
}
// a strip from a to b, w metres to the left and v to the right of the way
function strip(ax, ay, bx, by, w, v, bits, over = 0, from = -over, to = Infinity) {
  const l = Math.hypot(bx - ax, by - ay) || 1,
    ux = (bx - ax) / l,
    uy = (by - ay) / l;
  for (let s = from; s <= l + over && s < to; s += 2.5) for (let t = -v; t <= w; t += 2.5) mark(ax + ux * s - uy * t, ay + uy * s + ux * t, bits); // prettier-ignore
}
function fill(A, bits) {
  let [y0, y1] = [1e9, -1e9];
  for (const p of A) ((y0 = Math.min(y0, p[1])), (y1 = Math.max(y1, p[1])));
  for (let y = y0; y <= y1; y += 3) {
    const X = [];
    for (let i = 0, j = A.length - 1; i < A.length; j = i++)
      if (A[i][1] > y !== A[j][1] > y) X.push(A[i][0] + ((y - A[i][1]) / (A[j][1] - A[i][1])) * (A[j][0] - A[i][0]));
    X.sort((a, b) => a - b);
    for (let i = 0; i + 1 < X.length; i += 2) for (let x = X[i]; x <= X[i + 1]; x += 3) mark(x, y, bits);
  }
}
let known = null,
  low = []; // bridges of the map too near the rails, see lift()
const load = (name) =>
  fetch(new URL(name, files)).then((r) => {
    if (!r.ok) throw new Error(name + ' ' + r.status);
    return r;
  });
const smooth = (x) => ((x = Math.max(0, Math.min(1, x))), x * x * (3 - 2 * x)),
  apart = (l, s) => {
    for (const [a, b, d] of l.pairs)
      if (s > a - 70 && s < b + 70) return d * smooth((s - a + 70) / 70) * smooth((b + 70 - s) / 70);
    return 0;
  };
const p = [0, 0, 0, 0, 0],
  PART = 2000; // metres of line drawn in one go
// On the page a long stretch of railway is marked in small pieces with room for a picture between them, in a worker at one go
const page =
  typeof document !== 'undefined' && typeof requestAnimationFrame === 'function' && typeof MessageChannel === 'function';
let since = 0;
const breath = () =>
  new Promise((go) => {
    const c = new MessageChannel();
    c.port1.onmessage = () => {
      c.port1.close();
      since = performance.now();
      go();
    };
    c.port2.postMessage(0);
  });
async function line(l, E, M, r) {
  const c = await l.course,
    S = c.near(E, M, r);
  for (let q = 0; q < S.length; q += 2)
    for (let k = Math.floor(S[q] / PART); k * PART < S[q + 1]; k++) {
      const id = l.id + k;
      if (done.has(id)) continue;
      done.add(id);
      if (page && performance.now() - since > 3) await breath();
      for (let s = k * PART; s < Math.min(c.len, (k + 1) * PART); s += 2.5) {
        const not = l.not.find(([a, b]) => s > a && s < b);
        // (what else is left out is the hall at Hua Lamphong, a market on the tracks, and the way shared with another line)
        if (not && (not[0] < 300 || not[1] - not[0] > 3000)) continue;
        c.at(s, p);
        if (not) {
          for (const w of [-5, -2.5, 0, 2.5, 5]) mark(p[0] - p[3] * w, p[1] + p[2] * w, BORE);
          continue;
        }
        const d = apart(l, s);
        for (let t = 0; t <= d + 6; t += 2.5)
          for (const w of t ? [t, -t] : [0]) mark(p[0] - p[3] * w, p[1] + p[2] * w, t <= d + 3 ? TRACK | VERGE : VERGE);
      }
      for (const [s, half, left, right, houseL, houseR, long, deck] of l.stations) {
        if (s < k * PART || s >= (k + 1) * PART) continue;
        for (let x = -half - 5; x <= half + 5; x += 2.5) {
          c.at(s + x, p);
          const room = Math.abs(x) < long ? 1 : 0;
          for (let t = -right - houseR * room; t <= left + houseL * room; t += 2.5)
            mark(p[0] - p[3] * t, p[1] + p[2] * t, !deck && t > -right && t < left && Math.abs(x) < half ? HOUSE | PAVED : HOUSE);
        }
      }
    }
}
// a runway is marked 200 m at a time, at the same points as at one go
const long = async (ax, ay, bx, by, w, bits, over) => {
  const l = Math.hypot(bx - ax, by - ay) || 1;
  for (let s = -over; s <= l + over; s += 200) {
    if (page && performance.now() - since > 3) await breath();
    strip(ax, ay, bx, by, w, w, bits, over, s, s + 200);
  }
};
async function field(f) {
  const at = (L) => Array.from({ length: L.length / 2 }, (_, i) => [f.E + L[2 * i], f.N + L[2 * i + 1]]);
  for (const r of f.runs) {
    const [[ax, ay], [bx, by]] = at(r.slice(0, 4)),
      w = r[4] / 2;
    await long(ax, ay, bx, by, w + 75, HOUSE, 200);
    await long(ax, ay, bx, by, w + 12, HOUSE | PAVED, 70);
  }
  for (const L of f.taxi) {
    if (page && performance.now() - since > 3) await breath();
    at(L).forEach((b, i, P) => i && strip(...P[i - 1], ...b, 17, 17, HOUSE | PAVED, 8));
  }
  for (const A of f.apron) {
    if (page && performance.now() - since > 3) await breath();
    fill(at(A), HOUSE | PAVED);
  }
}
// One after the other: what is `done` is so for whoever asks next
let row = Promise.resolve();
export const need = (...box) => {
  const p = row.then(() => bring(...box));
  row = p.catch(() => {});
  return p;
};
async function bring(E0, N0, E1, N1) {
  known ??= Promise.all(['clear.json', 'low.json'].map((n) => load(n).then((r) => r.json()))).then(([q, l]) => ((low = l), q));
  const { rail, air } = await known,
    E = (E0 + E1) / 2,
    M = (N0 + N1) / 2,
    r = Math.hypot(E1 - E0, N1 - N0) / 2;
  for (const f of air) {
    if (done.has(f) || Math.hypot(f.E - E, f.N - M) > r + 4000) continue;
    done.add(f);
    await field(f);
  }
  const L = rail.filter(({ box: b }) => E1 > b[0] - 60 && E0 < b[2] + 60 && N1 > b[1] - 60 && N0 < b[3] + 60);
  // (their files at the same time, the marking in turn)
  for (const l of L) l.course ??= load(`rail-${l.id}.bin`).then(async (q) => Course.fromFile(l.at, l.n, await q.arrayBuffer()));
  for (const l of L) await line(l, E, M, r + 60);
}
const STOPS = { house: TRACK | VERGE | HOUSE, tree: TRACK | VERGE | HOUSE, road: PAVED, wall: TRACK };
const at = (E, M) => {
  const i = Math.floor(E / SIDE),
    j = Math.floor(M / SIDE);
  return squares.get(key(i, j))?.[Math.floor((M - j * SIDE) / STEP) * N + Math.floor((E - i * SIDE) / STEP)] ?? 0;
};
/** how high a road has to lie over the ground where it crosses the tracks: rails .4, a train 4.1, the deck 1.5, a hand's breadth */
export const HEAD = 6.2;
/**
 * h, the height of a bridge of the map at a place, or higher: it swells to HEAD where it would lie on the roof of a train. By place alone, so that
 * two pieces of one bridge meet, and nothing at its feet. LOW: js/th/transit/data/low.json, [E, N, how much is missing] of each, found by
 * tools/test/transit-headroom.mjs --all --write; -1: a ramp that has hardly begun at the rails, the road crosses them level and climbs behind them
 */
export function lift(E, M, h) {
  let up = 0,
    flat = 1;
  if (h > 0)
    for (const [e, m, d] of low) {
      if (d < 0) {
        flat = Math.min(flat, smooth((Math.hypot(E - e, M - m) - 12) / 60));
        continue;
      }
      const r = Math.max(80, 55 * d),
        t = 1 - Math.hypot(E - e, M - m) / r;
      if (t > 0) up = Math.max(up, d * Math.min(1, 1.12 * t * t * (3 - 2 * t)));
    }
  return flat * (h + up * Math.min(1, h / 2.4));
}
export const laid = (E, M) => !!(at(E, M) & (TRACK | BORE));
export const free = (E, M, what) => !(at(E, M) & STOPS[what]);
// a house l by w metres, its long side in direction a (radians, east to north): does it stand clear of the tracks with all its corners?
const RIM = [-1, -0.33, 0.33, 1].flatMap((u) => [-1, 0, 1].map((v) => [u, v]));
export function room(E, M, l, w, a, mid = 'house') {
  const c = Math.cos(a) / 2,
    s = Math.sin(a) / 2;
  return free(E, M, mid) && RIM.every(([u, v]) => free(E + u * l * c - v * w * s, M + u * l * s + v * w * c, 'wall'));
}
// the names agreed in docs/thailand/transit-asks.md: true = leave this out, with everything r metres round it
export const clearNear = need;
export const clear = (E, M, r = 0, what = 'house') =>
  !free(E, M, what) || (r > 0 && !(free(E - r, M, what) && free(E + r, M, what) && free(E, M - r, what) && free(E, M + r, what)));

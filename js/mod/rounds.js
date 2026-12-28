// The rounds of the crowd keep out of what is solid (js/play/solid.js): stalls, tables, posts, walls. They are laid when a piece of the city
// comes, long before anybody knows what will stand there; here each is looked at once the solid things round it are known, and moved a
// little to the side, or made shorter, or its walker stands still. Always from the round as it was laid, so that two players who come from
// different sides at different times see everybody on the same way.
import * as solid from '../play/solid.js';
import { O } from '../land/frame.js';
const W = 24, // numbers a person, as in people.js
  REACH = 120, // metres round the eye in which rounds are looked at
  NEAR = 25, // nobody jumps to another round before one's eyes (`sees`) nor this near, once they have one
  TURN = 0.28,
  OFF = [0, 0.5, -0.5, 1, -1, 1.7, -1.7, 2.4, -2.4],
  { hypot, PI, max, min, abs, floor } = Math,
  hit = [0, 0, 0],
  G = {};
// spots the crowd walks round: people at their alms, a dance, a prayer. key -> [{ x, z in the country, r, hours, on }]
const spots = new Map();
let open = []; // those of this hour
const inHours = (h, [a, b]) => (a <= b ? h >= a && h < b : h >= a || h < b);
// rounds and standing people there are looked at anew
const told = ({ x, z, r }) => solid.news.tell({ x0: x - r, z0: z - r, side: 2 * r, n: 1 });
/** list: [{ x, z, r, hours }], scene metres; hours: [5.5, 8] they are kept clear only then, [22, 2] past midnight; nothing: at any time. An empty
 *  list or none takes the spots of a key away again. Whoever is a monk goes there all the same */
export function skirt(key, list) {
  const old = spots.get(key) ?? [];
  spots.delete(key);
  if (list?.length) spots.set(key, list.map(({ x, z, r, hours = null }) => ({ x: x + O.x, z: z + O.z, r, hours, on: false }))); // prettier-ignore
  if (old.length) open = open.filter((q) => !old.includes(q));
  for (const q of old) if (q.on) told(q);
}
/** which of them count at this hour; asked now and then */
export function openSpots(hour) {
  for (const list of spots.values())
    for (const q of list) {
      const on = !q.hours || inHours(hour, q.hours);
      if (on === q.on) continue;
      q.on = on;
      open = on ? [...open, q] : open.filter((o) => o !== q);
      told(q);
    }
}
/** the way out of such a spot for somebody r wide, [x, z], or null when they are in none */
export function outOf(x, z, r = 0.3) {
  for (const q of open) {
    const dx = x + O.x - q.x,
      dz = z + O.z - q.z,
      d = hypot(dx, dz),
      need = q.r + r - d;
    if (need > 1e-3) return d > 0.01 ? [(dx / d) * need, (dz / d) * need] : [need, 0];
  }
  return null;
}
/** the nearest such spot whose middle is within `soon` times its radius, [x, z, r] in the scene, or null */
export function spotNear(x, z, soon) {
  let best = null,
    least = 1e9;
  for (const q of open) {
    const d = hypot(x + O.x - q.x, z + O.z - q.z);
    if (d < (q.r + 0.5) * soon && d < least) ((least = d), (best = [q.x - O.x, q.z - O.z, q.r]));
  }
  return best;
}
let pious = false; // the one looked at just now is a monk
const free = (x, y, z, r) => {
  if (solid.push(x, z, r, y + 0.4, 1.2, hit, false)[2] !== 0) return false;
  const q = pious || !open.length ? null : outOf(x, z, r);
  if (q) [hit[0], hit[1]] = q;
  return !q;
};
// groups whose standing people were strewn about, and step out of what they stand in: the crowd of the map, and that of Yaowarat round its stalls.
// Elsewhere whoever stands was put there by hand, on steps, in halls, behind counters, and stays
const STRAYS = /^(@|18_23_yw$)/;
// the big streets that pass within a few metres of a box, and whether a place is nearer to their middle than `keep` past the
// edge: 0.6 m from the kerb if there is room for it, or else 0.9 m inside, where only the outermost lane is not reached
let edges = new Map(), // js/traffic/net.js' streets and its on(), told by people.js
  on = null;
export const traffic = (net) => ({ edges, on } = net);
const streets = (x0, z0, x1, z1) => {
  const l = new Set();
  for (const list of edges.values())
    for (const e of list) {
      if (e.c > 4.5 || l.has(e)) continue;
      for (let i = 1; i < e.X.length; i++) {
        const { X, Y } = e;
        if (min(X[i], X[i - 1]) - e.w > x1 || max(X[i], X[i - 1]) + e.w < x0 || min(-Y[i], -Y[i - 1]) - e.w > z1 || max(-Y[i], -Y[i - 1]) + e.w < z0) continue; // prettier-ignore
        l.add(e);
        break;
      }
    }
  return [...l];
};
const driven = (l, x, y, z, keep) =>
  l.some((e) => {
    const q = on(e, x, -z);
    if (!q || abs(q.o) > e.w / 2 + keep) return false;
    if (!e.h) return true;
    let i = 0;
    while (i < e.D.length - 1 && e.D[i + 1] < q.s) i++;
    return abs(e.h[i] - y) < 2; // not on a flyover above, nor below one
  });
const lengthOf = (L) => 2 * max(L, 0.01) + 2 * PI * TURN; // of a whole round
const part = (v) => v - floor(v);

/** The best stretch near the line a-b, both [x, y, z] in the scene: null when it is free as it is, else { a, b, run }: run metres long,
 *  0 when there is no room at all */
export const fit = (a, b, side) => whole(fits(a, b, side));
// in small steps, for tidy(): a way through a market is tried at up to 36 places, and one alone took 20 ms
const whole = (it) => {
  for (let q; ;) if ((q = it.next()).done) return q.value;
};
function* fits(a, b, side = 0) {
  const L = hypot(b[0] - a[0], b[2] - a[2]),
    n = max(1, Math.ceil(L / 0.6)),
    ux = (b[0] - a[0]) / (L || 1),
    uz = (b[2] - a[2]) / (L || 1),
    p = (t, off) => [a[0] + (b[0] - a[0]) * t - uz * off, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + ux * off];
  const roads = streets(min(a[0], b[0]) - 2, min(a[2], b[2]) - 2, max(a[0], b[0]) + 2, max(a[2], b[2]) + 2),
    ok = (q, r, keep) => free(...q, r) && !(roads.length && driven(roads, ...q, keep));
  let best = { run: 0 },
    paved;
  const wide = 0.46 + abs(side),
    tries = roads.length ? [[wide, 0.6], [0.3, 0.6], [wide, -0.9], [0.3, -0.9]] : [[wide, 0], [0.3, 0]]; // prettier-ignore
  for (const [r, keep] of tries) {
    for (const off of OFF) {
      if (off) {
        // not on to the road, nor over an edge
        const m = p(0.5, off),
          g = solid.ground(m[0], m[2], m[1] + 0.3, G);
        paved ??= (({ kind }) => kind)(solid.ground(...[0, 2].map((k) => p(0.5, 0)[k]), a[1] / 2 + b[1] / 2 + 0.3, {}));
        if (abs(g.y - m[1]) > 0.3 || (g.kind === 'asphalt' && paved !== 'asphalt') || g.water !== null) continue;
      }
      let from = 0,
        all = true;
      for (let i = 0; i <= n + 1; i++) {
        yield;
        if (i <= n && ok(p(i / n, off), r, keep)) continue;
        if (i <= n) all = false;
        const run = ((i - 1 - from) / n) * L;
        if (i > from && run - abs(off) > best.run - abs(best.off ?? 0) + (best.a ? 0.01 : -1e-6)) best = { a: p(from / n, off), b: p((i - 1) / n, off), run, off }; // prettier-ignore
        from = i + 1;
      }
      if (all && !off) return null;
      if (all) return best;
    }
    if (best.run > min(6, L * 0.6)) return best;
  }
  return best;
}
/** row i of a as it was laid: `was`, its first twelve numbers with x and z measured in the country; epoch: see people.js */
export const lay = (...o) => whole(lays(...o));
function* lays(a, i, was, epoch, stands) {
  for (let k = 0; k < 12; k++) a[i + k] = was[k];
  for (const k of [0, 4]) ((a[i + k] = was[k] - O.x), (a[i + k + 2] = was[k + 2] - O.z));
  const m = was[10],
    A = [a[i], a[i + 1], a[i + 2]];
  if (m < 0.5) {
    const B = [a[i + 4], a[i + 5], a[i + 6]],
      q = yield* fits(A, B, was[11]);
    if (!q) return;
    if (q.a) (a.set(q.a, i), a.set(q.b, i + 4));
    if (q.run < 2) return void still(a, i, !q.a, was);
    // the share of the round at the world's own zero stays, whenever this player came
    const T0 = lengthOf(hypot(B[0] - A[0], B[2] - A[2])),
      T1 = lengthOf(hypot(a[i + 4] - a[i], a[i + 6] - a[i + 2]));
    a[i + 3] = part(part(was[3] - (epoch * was[7]) / T0) + (epoch * was[7]) / T1);
  } else if (m === 2 && stands && !free(...A, 0.25)) {
    const [dx, dz] = hit;
    A[0] += dx;
    A[2] += dz;
    if (hypot(dx, dz) < (outOf(a[i], a[i + 2]) ? 4 : 1.2) && free(...A, 0.2)) (a.set(A, i), a.set(A, i + 4));
    else still(a, i, true, was);
  }
}
// no room to walk: they stand there; none to stand either: they are not there
function still(a, i, gone, was) {
  a[i + 10] = 2;
  a[i + 3] = a[i + 11] = 0;
  a[i + 7] = was[8] * 2 * PI * 31;
  if (gone) a[i + 1] -= 90;
  for (let k = 0; k < 3; k++) a[i + 4 + k] = a[i + k];
}

let todo = [],
  at = null, // the round that is being laid, over several pictures if need be
  wait = 0;
const known = new Map(); // squares of 40 m -> are all solid things there? Asked once in a round of looking
const there = (x, z) => {
  const k = floor((x + O.x) / 40) + ' ' + floor((z + O.z) / 40);
  if (!known.has(k))
    known.set(k, solid.ready((floor((x + O.x) / 40) + 0.5) * 40 - O.x, (floor((z + O.z) / 40) + 0.5) * 40 - O.z, 30));
  return known.get(k);
};
/** Every picture: looks at some more rounds, for `ms` at most. store: as in people.js; place(a, i): where somebody is now. True when anybody
 *  has another round than before. */
export function tidy(store, eye, dt, epoch, place, hour = 12, ms = 0.6, sees = null) {
  wait -= dt;
  if (!todo.length && !at) {
    if (wait > 0) return false;
    wait = 0.5;
    known.clear();
    openSpots(hour);
    const now = solid.news.at;
    for (const s of store.values()) {
      if (eye.x < s.x0 - REACH || eye.x > s.x1 + REACH || eye.z < s.z0 - REACH || eye.z > s.z1 + REACH) continue;
      const n = s.a.length / W;
      if (!s.seen || s.seen.length < n) {
        const seen = new Float64Array(max(n, s.room.length / W)).fill(-1);
        if (s.seen) seen.set(s.seen);
        s.seen = seen;
        s.laid ??= new Map();
      }
      for (let j = 0; j < n; j++) {
        if (s.seen[j] === now) continue;
        const i = j * W,
          m = s.a[i + 10];
        if (m > 2.5 || (m > 0.5 && m < 1.5)) continue; // on a seat, or bound to a crossing
        const d = hypot((s.a[i] + s.a[i + 4]) / 2 - eye.x, (s.a[i + 2] + s.a[i + 6]) / 2 - eye.z);
        if (d < REACH) todo.push([d, s, i]);
      }
    }
    todo.sort((p, q) => q[0] - p[0]); // the nearest last: they are taken from the end
    if (!todo.length) return false;
  }
  const t = performance.now();
  let changed = false;
  while ((at || todo.length) && performance.now() - t < ms) {
    if (at) {
      const { s, a, i, first, it, since, x, z, row } = at,
        j = i / W;
      if (s.a !== a || a.up?.has(i) || i >= a.length || O.x !== x || O.z !== z || a[i] !== at.is[0] || a[i + 2] !== at.is[1]) {
        at = null; // no longer who it was, or measured from elsewhere: next time
        continue;
      }
      pious = a.roles?.[j] === 'monk';
      const { done } = it.next();
      pious = false;
      if (!done) continue;
      at = null;
      if (s.seen[j] >= 0) {
        const p = place(a, i);
        if (hypot(p[0] - eye.x, p[2] - eye.z) < NEAR || sees?.(p)) continue;
      }
      s.seen[j] = since;
      if (row.some((v, k) => abs(v - a[i + k]) > 1e-3)) {
        changed = true;
        a.set(row, i);
        s.laid.set(i, first);
        for (const k of [i, i + 4]) {
          s.x0 = min(s.x0, a[k]);
          s.x1 = max(s.x1, a[k]);
          s.z0 = min(s.z0, a[k + 2]);
          s.z1 = max(s.z1, a[k + 2]);
        }
      }
      continue;
    }
    const [, s, i] = todo.pop(),
      { a } = s,
      j = i / W;
    if (a.up?.has(i) || i >= a.length) continue;
    const was = s.laid.get(i),
      // where it was laid
      x0 = was ? was[0] - O.x : a[i],
      z0 = was ? was[2] - O.z : a[i + 2],
      x1 = was ? was[4] - O.x : a[i + 4],
      z1 = was ? was[6] - O.z : a[i + 6];
    if (s.seen[j] >= 0 && !solid.news.since(s.seen[j], min(x0, x1) - 2, min(z0, z1) - 2, max(x0, x1) + 2, max(z0, z1) + 2)) {
      s.seen[j] = solid.news.at;
      continue;
    }
    if (!there(x0, z0) || !there(x1, z1) || !there((x0 + x1) / 2, (z0 + z1) / 2)) continue;
    if (s.seen[j] >= 0) {
      const p = place(a, i);
      if (hypot(p[0] - eye.x, p[2] - eye.z) < NEAR || sees?.(p)) continue;
    }
    let first = was;
    if (!first) {
      first = Array.from(a.subarray(i, i + 12));
      for (const k of [0, 4]) ((first[k] += O.x), (first[k + 2] += O.z));
    }
    // beside the row that is on the screen, which gets it when it is ready
    const row = new Float32Array(12);
    at = { s, a, i, first, row, it: lays(row, 0, first, epoch, STRAYS.test(a.key)), since: solid.news.at, x: O.x, z: O.z, is: [a[i], a[i + 2]] }; // prettier-ignore
  }
  return changed;
}

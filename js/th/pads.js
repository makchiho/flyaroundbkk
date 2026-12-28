// The ground of the places made by hand (js/th/*/place.js): what they make level, and what of the map gives way to them. Pure sums: the page,
// the workers of the land and of the streets, and Node all ask here, for every blade of grass, so it is quick where there is no place.
//
//   pads   [{ x, z, r } | { x, z, w, d, turn } | { poly: [[x, z], ...] }, each with y = 0 (above the place's own ground) and soft = 8 (metres
//          over which the land comes up or down to it); cap: true only lowers the land, never fills;
//          soil: KIND of js/land/index.js, what the ground is there whatever the map says (3 grass, 6 trodden, 7 bare earth);
//          guests: 0.8 on sand: towels, parasols, bathers and the line of the last tide are laid there (js/th/beach), 0 to 1 how many; shallow:
//          true they only wade;
//          dry: true no water of the map within it: the place draws its own pond; pool: height of that pond's water, for those who fall in] where two overlap the later one counts
//   level  metres above the sea, if the place's own ground is not that of the untouched land at its origin: for places on a shore
//   ground [{ poly, kind: 3 }]: what covers the ground there, a KIND of js/land/index.js, instead of what the map says (a bare cape under grass)
//   relief [x0, z0, x1, z1]: within this box the place works out its ground and its water itself, in js/th/ID/rock.js (see sam-phan-bok)
//   clear  [[[x, z], ...] | { poly, roads: true, grass: true }]: outlines without the map's houses, trees and blades of grass; roads: also without
//          its roads; grass: the blades stay
import { list } from './list.js';
import { site } from './site.js';
const SIDE = 1000; // metres: squares by which places are found
const RAD = Math.PI / 180;
const key = (E, N) => Math.floor(E / SIDE) * 65536 + Math.floor(N / SIDE);
let squares = null;
/** Other places than those of the list, for tests */
export const use = (places) => (squares = index(places));
function index(places) {
  const out = new Map();
  for (const p of places) {
    if (!p.pads?.length && !p.clear?.length && !p.ground?.length && !p.relief) continue;
    const q = { at: site(p), reach: p.reach || 0, pads: (p.pads || []).map(pad), clear: (p.clear || []).map((c) => ({ poly: c.poly || c, roads: !!c.roads, grass: !!c.grass, parked: !!c.parked, line: outline(c.poly || c, 0.01) })), start: p.start, ground: (p.ground || []).map((c) => ({ ...c, line: outline(c.poly, 0.01) })), y: p.level ?? null, id: p.id, relief: p.relief || null, rock: null }; // prettier-ignore
    // what any of its pads says, so that nobody goes through them for nothing
    q.pools = q.pads.some((a) => a.pool !== null);
    q.dries = q.pads.some((a) => a.dry);
    q.soils = q.pads.some((a) => a.soil);
    q.hosts = q.pads.some((a) => a.guests);
    let R = 0;
    for (const a of q.pads) R = Math.max(R, a.far);
    for (const c of q.clear) for (const [x, z] of c.poly) R = Math.max(R, Math.hypot(x, z));
    for (const c of q.ground) for (const [x, z] of c.poly) R = Math.max(R, Math.hypot(x, z));
    if (q.relief) R = Math.max(R, Math.hypot(Math.max(-q.relief[0], q.relief[2]), Math.max(-q.relief[1], q.relief[3])));
    for (let E = Math.floor((q.at.E - R) / SIDE); E <= (q.at.E + R) / SIDE; E++)
      for (let N = Math.floor((q.at.N - R) / SIDE); N <= (q.at.N + R) / SIDE; N++) {
        const k = key(E * SIDE, N * SIDE);
        (out.get(k) || out.set(k, []).get(k)).push(q);
      }
  }
  return out;
}
// Asked for every blade of grass and every point of the land's windows, so nothing here may leave anything behind for the browser to clear up, not
// even the pair of numbers toPlace() answers with: at Phi Phi that was 18 GB in one arrival. to(q, E, N): the point in the place's own metres, in X and Z
let X = 0,
  Z = 0;
const to = (q, E, N) => {
  const { at } = q,
    e = E - at.E,
    n = N - at.N;
  X = e * at.c + n * at.s;
  Z = e * at.s - n * at.c;
};
// An outline in flat numbers, its edges in strips from north to south: for a point only those count that cross its strip, or come within `reach` metres of it
const EDGE = 6;
function outline(poly, reach) {
  const n = poly.length,
    a = new Float64Array(n * EDGE); // ax, az, bz, dx, dz, square of its length
  let [w, e, top, end] = [1e18, -1e18, 1e18, -1e18];
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const [ax, az] = poly[j],
      [bx, bz] = poly[i],
      dx = bx - ax,
      dz = bz - az;
    a.set([ax, az, bz, dx, dz, dx * dx + dz * dz || 1], i * EDGE);
    w = Math.min(w, bx);
    e = Math.max(e, bx);
    top = Math.min(top, bz);
    end = Math.max(end, bz);
  }
  const far = reach + 0.01,
    many = Math.max(1, Math.min(64, n >> 1)),
    z0 = top - far,
    step = (end - top + 2 * far) / many,
    strips = Array.from({ length: many }, (_, k) => {
      const l = [];
      for (let i = 0; i < n * EDGE; i += EDGE) {
        const lo = Math.min(a[i + 1], a[i + 2]) - far,
          hi = Math.max(a[i + 1], a[i + 2]) + far;
        // (a hair to spare: which strip a point is in is reckoned with a division)
        if (hi >= z0 + k * step - 1e-6 && lo <= z0 + (k + 1) * step + 1e-6) l.push(i);
      }
      return Uint16Array.from(l);
    });
  return { a, strips, z0, step, w: w - far, e: e + far };
}
/** Metres from a point to an outline, 0 within it. Beyond the `reach` it was made with it says some larger number than that, not how far it is */
function outside({ a, strips, z0, step, w, e }, x, z) {
  if (!(x >= w && x <= e)) return 1e9;
  const l = strips[Math.floor((z - z0) / step)];
  if (!l) return 1e9;
  let near = 1e18,
    within = false;
  for (let k = 0; k < l.length; k++) {
    const i = l[k],
      ax = a[i],
      az = a[i + 1],
      dx = a[i + 3],
      dz = a[i + 4],
      t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / a[i + 5])),
      u = ax + dx * t - x,
      v = az + dz * t - z,
      d = u * u + v * v;
    if (d < near) near = d;
    if (az > z !== a[i + 2] > z && x < ax + ((z - az) / dz) * dx) within = !within;
  }
  return within ? 0 : Math.sqrt(near);
}
// off(x, z): metres outside it, 0 or less within; from `soft` metres on it may say something else than it is, but never less than `soft`
function pad({
  x = 0,
  z = 0,
  r,
  w,
  d,
  turn = 0,
  poly,
  y = 0,
  soft = 8,
  cap = false,
  dry = false,
  soil = 0,
  pool = null,
  guests = 0,
  shallow = false,
}) {
  const c = Math.cos(turn * RAD),
    s = Math.sin(turn * RAD),
    line = poly && outline(poly, Math.max(0.01, soft)),
    off = poly
      ? (a, b) => outside(line, a, b)
      : r
        ? (a, b) => {
            const u = a - x,
              v = b - z,
              far = r + soft + 1;
            return u * u + v * v > far * far ? 1e9 : Math.hypot(u, v) - r;
          }
        : (a, b) => {
            const u = Math.abs((a - x) * c - (b - z) * s) - w / 2,
              v = Math.abs((a - x) * s + (b - z) * c) - d / 2;
            if (u <= 0 && v <= 0) return 0;
            return u > soft + 1 || v > soft + 1 ? 1e9 : Math.hypot(Math.max(0, u), Math.max(0, v));
          },
    size = poly ? Math.max(...poly.map((q) => Math.hypot(...q))) : Math.hypot(x, z) + (r || Math.hypot(w, d) / 2);
  return { off, y, cap, dry, soil, pool, guests, shallow, soft: Math.max(0.01, soft), far: size + soft };
}
const rocky = (L) => {
  for (const q of L) if (q.rock) return true;
  return false;
};
const near = (E, N) => (squares ??= index(list)).get(key(E, N));
/** Height of a place's own ground: its level, or that of the untouched land at its origin. sure: the land there is known by now and will not change */
export function zero(q, raw, sure) {
  if (q.y !== null) return q.y;
  const y = raw(q.at.E, q.at.N);
  if (sure?.(q.at.E, q.at.N)) q.y = y;
  return y;
}
/** What the pads of a place add to the land at its own origin: the place itself stands on the untouched land there */
export function lift(p) {
  let h = 0;
  for (const a of (p.pads || []).map(pad)) {
    const t = Math.max(0, a.off(0, 0) / a.soft);
    if (t < 1 && (!a.cap || a.y < h)) h += (a.y - h) * (1 - t * t * (3 - 2 * t));
  }
  return h;
}
/** Fetches the sums of the places that shape their own ground within this box; the tiles of the land wait for it */
export async function reliefs(E0, N0, E1, N1) {
  squares ??= index(list);
  const all = new Set();
  for (let E = Math.floor(E0 / SIDE); E <= E1 / SIDE; E++) for (let N = Math.floor(N0 / SIDE); N <= N1 / SIDE; N++) for (const q of squares.get(key(E * SIDE, N * SIDE)) || []) if (q.relief && !q.rock) all.add(q); // prettier-ignore
  // one that does not come must not stop the land: it stands there without that rock, and the next tile asks again
  await Promise.all(
    [...all].map(
      async (q) =>
        (q.rock = await import(`./${q.id}/rock.js`).catch((e) => (console.warn('land: no rock at', q.id, e?.message), null))),
    ),
  );
}
// the place that shapes the ground here -> its rock, and where that is in its own metres
const spot = { rock: null, x: 0, z: 0, y: 0 };
function shaped(E, N) {
  const L = near(E, N);
  if (L)
    for (const q of L) {
      if (!q.rock) continue;
      to(q, E, N);
      const x = X, z = Z, b = q.relief; // prettier-ignore
      if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) continue;
      spot.rock = q.rock;
      spot.x = x;
      spot.z = z;
      spot.y = q.y;
      return spot;
    }
  return null;
}
/** What a place that shapes its ground has there: { y, water, sand, part }, heights above the sea; fine: with all that is too small for the land's mesh.
 *  null: none does. The same object every time */
const own = { y: 0, water: 0, sand: 0, part: 0, kind: 0, crust: 0, film: 0 }; // crust, film: metres its own mesh lies over that, and of water that runs down a slope there;
// kind: what covers it, if rock.js says so (kind(x, z)); else sand or bare rock
export function relief(E, N, fine = false) {
  const s = shaped(E, N);
  if (!s) return null;
  own.part = s.rock.part(s.x, s.z);
  if (own.part <= 0) return null;
  own.y = s.y + s.rock.height(s.x, s.z, fine);
  own.water = s.y + s.rock.water(s.x, s.z);
  own.sand = s.rock.sand(s.x, s.z);
  own.kind = s.rock.kind?.(s.x, s.z) ?? 0;
  own.crust = (fine && s.rock.crust?.(s.x, s.z)) || 0;
  own.film = (fine && s.rock.film?.(s.x, s.z)) || 0;
  return own;
}
/** The place that shapes the ground here, or null: { rock, x, z } */
export const shaper = (E, N) => shaped(E, N);
/** Height of the water a place has at this point, whether it reaches it or not; undefined: it says nothing, null: the map's is gone */
export function flow(E, N) {
  const r = relief(E, N);
  if (r) return r.water;
  const s = shaped(E, N);
  return s && s.rock.shoulder(s.x, s.z) > 0.5 ? null : undefined;
}
/** The height h of the land at a point of the country, with the places applied. raw(E, N): the land without them */
export function level(E, N, h, raw, sure) {
  const L = near(E, N);
  if (!L) return h;
  if (rocky(L)) {
    const s = shaped(E, N);
    if (s) {
      const p = s.rock.part(s.x, s.z), b = s.rock.shoulder(s.x, s.z); // prettier-ignore
      if (b > 0) h += Math.max(0, s.y + 3.4 - h) * b; // the map's river is wider than the real one: its banks close up
      if (p > 0) h += (s.y + s.rock.height(s.x, s.z) - h) * p;
    }
  }
  for (const q of L) {
    if (!q.pads.length) continue;
    to(q, E, N);
    const x = X,
      z = Z;
    for (const a of q.pads) {
      const d = a.off(x, z);
      if (d >= a.soft) continue;
      const t = Math.max(0, d / a.soft),
        k = 1 - t * t * (3 - 2 * t),
        to = zero(q, raw, sure) + a.y;
      if (!a.cap || to < h) h += (to - h) * k;
    }
  }
  return h;
}
/** Does a place change the height somewhere near this point? */
export const touched = (E, N) => {
  const L = near(E, N);
  if (L) for (const q of L) if (q.pads.length || q.rock) return true;
  return false;
};
/** Height above the sea of the water a place draws itself (`pool` of its pads), or null. Who asks sees to it that the ground lies lower */
export function pool(E, N) {
  let h = null;
  const L = near(E, N);
  if (!L) return h;
  for (const q of L) {
    if (q.y === null || !q.pools) continue;
    to(q, E, N);
    const x = X,
      z = Z;
    for (const a of q.pads) if (a.pool !== null && a.off(x, z) < a.soft) h = q.y + a.pool;
  }
  return h;
}
/** Has a place taken the map's water away here? */
export function dry(E, N) {
  const L = near(E, N);
  if (!L) return false;
  for (const q of L) {
    if (!q.dries) continue;
    to(q, E, N);
    const x = X,
      z = Z;
    for (const a of q.pads) if (a.dry && a.off(x, z) <= 0) return true;
  }
  return false;
}
/** What a place says its ground is made of here, a KIND; 0: it says nothing. reach: how far out over the slope, a share of `soft` */
export function soil(E, N, reach = 0.6) {
  const L = near(E, N);
  if (!L) return 0;
  let k = 0;
  for (const q of L) {
    if (!q.soils) continue;
    to(q, E, N);
    const x = X,
      z = Z;
    for (const a of q.pads) if (a.soil && a.off(x, z) <= a.soft * reach) k = a.soil;
  }
  return k;
}
/** The beach of a place at this point whose guests js/th/beach lays out: its pad ({ guests, shallow }), or null */
export function guests(E, N) {
  const L = near(E, N);
  if (!L) return null;
  let g = null;
  for (const q of L) {
    if (!q.hosts) continue;
    to(q, E, N);
    const x = X,
      z = Z;
    for (const a of q.pads) if (a.soil && a.off(x, z) <= a.soft) g = a.guests ? a : null;
  }
  return g;
}
/** What a place says covers the ground at this point, 0: nothing */
export function covers(E, N) {
  const L = near(E, N);
  if (!L) return 0;
  if (rocky(L)) {
    const r = relief(E, N);
    if (r && r.part > 0.5) return r.kind || (r.sand > 0.5 ? 8 : 17);
  }
  for (const q of L) {
    if (!q.ground.length) continue;
    to(q, E, N);
    const x = X,
      z = Z;
    for (const c of q.ground) if (outside(c.line, x, z) <= 0) return c.kind;
  }
  return 0;
}
/** Where one begins who comes on foot to E, N, if the place there says so (`start` in place.js: [[x, z, up], ...], up: metres over the bare
 *  land within which the deck is, 3 if left out): the nearest within `reach` metres, [E, N, up], or null */
export function start(E, N, reach = 60) {
  let best = null,
    least = reach;
  for (const q of near(E, N) ?? [])
    for (const [x, z, up = 3] of q.start ?? []) {
      const [e, n] = q.at.toCountry(x, z),
        d = Math.hypot(e - E, n - N);
      if (d < least) ((least = d), (best = [e, n, up]));
    }
  return best;
}
/** Does the map's box of a house `high` metres high stay in the far view? Not where a place builds something of its own, unless it is so
 *  high that one would miss it from beyond the reach of the place, as the great chedi of Nakhon Pathom */
export const looms = (E, N, high) => kept(E, N, 'house') || !!near(E, N)?.some((q) => q.clear.length && high > q.reach / 60);
// where people of the stories stand and wait the tall grass is trodden down, or it stands between them and before the camera
const trodden = new Map();
const TREAD = 4,
  cell = (e, n) => Math.floor(e / 32) * 1048576 + Math.floor(n / 32);
export function tread(E, N) {
  for (const k of new Set([-TREAD, TREAD].flatMap((a) => [-TREAD, TREAD].map((b) => cell(E + a, N + b)))))
    trodden.has(k) ? trodden.get(k).push([E, N]) : trodden.set(k, [[E, N]]);
}
/** Does something of the map stay at this point? what: 'house', 'tree', 'blade' or 'road' */
export function kept(E, N, what) {
  if (what === 'blade' && trodden.get(cell(E, N))?.some(([e, n]) => (e - E) ** 2 + (n - N) ** 2 < TREAD * TREAD)) return false;
  const L = near(E, N);
  if (!L) return true;
  for (const q of L) {
    if (!q.clear.length) continue;
    to(q, E, N);
    const x = X,
      z = Z;
    for (const c of q.clear)
      if (
        (what !== 'road' || c.roads) &&
        !(what === 'blade' && c.grass) &&
        (what !== 'parked' || c.parked) &&
        outside(c.line, x, z) <= 0
      )
        return false;
  }
  return true;
}

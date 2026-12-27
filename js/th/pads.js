// The ground of the places made by hand (js/th/*/place.js): what they make level, and what of the map gives way to them. Pure sums: the page,
// the workers of the land and of the streets, and Node all ask here, for every blade of grass, so it is quick where there is no place.
//
//   pads   [{ x, z, r } | { x, z, w, d, turn } | { poly: [[x, z], ...] }, each with y = 0 (above the place's own ground) and soft = 8 (metres
//          over which the land comes up or down to it); cap: true only lowers the land, never fills;
//          soil: KIND of js/land/index.js, what the ground is there whatever the map says (3 grass, 6 trodden, 7 bare earth);
//          dry: true no water of the map within it: the place draws its own pond; pool: height of that pond's water, for those who fall in] where two overlap the later one counts
//   level  metres above the sea, if the place's own ground is not that of the untouched land at its origin: for places on a shore
//   ground [{ poly, kind: 3 }]: what covers the ground there, a KIND of js/land/index.js, instead of what the map says (a bare cape under grass)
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
    if (!p.pads?.length && !p.clear?.length && !p.ground?.length) continue;
    const q = { at: site(p), pads: (p.pads || []).map(pad), clear: (p.clear || []).map((c) => ({ poly: c.poly || c, roads: !!c.roads, grass: !!c.grass, box: boxOf(c.poly || c) })), ground: p.ground || [], y: p.level ?? null }; // prettier-ignore
    let R = 0;
    for (const a of q.pads) R = Math.max(R, a.far);
    for (const c of q.clear) for (const [x, z] of c.poly) R = Math.max(R, Math.hypot(x, z));
    for (const c of q.ground) for (const [x, z] of c.poly) R = Math.max(R, Math.hypot(x, z));
    for (let E = Math.floor((q.at.E - R) / SIDE); E <= (q.at.E + R) / SIDE; E++)
      for (let N = Math.floor((q.at.N - R) / SIDE); N <= (q.at.N + R) / SIDE; N++) {
        const k = key(E * SIDE, N * SIDE);
        (out.get(k) || out.set(k, []).get(k)).push(q);
      }
  }
  return out;
}
// Most questions are asked well outside a shape: its box answers those without a walk round the outline
const boxOf = (poly) => [0, 1].flatMap((k) => [Math.min(...poly.map((q) => q[k])), Math.max(...poly.map((q) => q[k]))]);
const beside = ([w, e, n, s], x, z) => Math.hypot(Math.max(0, w - x, x - e), Math.max(0, n - z, z - s));
// off(x, z): metres outside it, 0 or less within; from `soft` metres on it may say less than it is, but never less than `soft`
function pad({ x = 0, z = 0, r, w, d, turn = 0, poly, y = 0, soft = 8, cap = false, dry = false, soil = 0, pool = null }) {
  const c = Math.cos(turn * RAD),
    s = Math.sin(turn * RAD),
    box = poly && boxOf(poly),
    off = poly
      ? (a, b) => {
          const far = beside(box, a, b);
          return far >= soft && far > 0 ? far : outside(poly, a, b);
        }
      : r
        ? (a, b) => Math.hypot(a - x, b - z) - r
        : (a, b) => {
            const u = Math.abs((a - x) * c - (b - z) * s) - w / 2,
              v = Math.abs((a - x) * s + (b - z) * c) - d / 2;
            return Math.hypot(Math.max(0, u), Math.max(0, v));
          },
    size = poly ? Math.max(...poly.map((q) => Math.hypot(...q))) : Math.hypot(x, z) + (r || Math.hypot(w, d) / 2);
  return { off, y, cap, dry, soil, pool, soft: Math.max(0.01, soft), far: size + soft };
}
function outside(poly, x, z) {
  let near = 1e18,
    within = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j],
      [bx, bz] = poly[i],
      dx = bx - ax,
      dz = bz - az,
      t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))),
      u = ax + dx * t - x,
      v = az + dz * t - z;
    near = Math.min(near, u * u + v * v);
    if (az > z !== bz > z && x < ax + ((z - az) / dz) * dx) within = !within;
  }
  return within ? 0 : Math.sqrt(near);
}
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
/** The height h of the land at a point of the country, with the places applied. raw(E, N): the land without them */
export function level(E, N, h, raw, sure) {
  const L = near(E, N);
  if (!L) return h;
  for (const q of L) {
    if (!q.pads.length) continue;
    const [x, z] = q.at.toPlace(E, N);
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
export const touched = (E, N) => !!near(E, N)?.some((q) => q.pads.length);
/** Height above the sea of the water a place draws itself (`pool` of its pads), or null. Who asks sees to it that the ground lies lower */
export function pool(E, N) {
  let h = null;
  for (const q of near(E, N) || []) {
    if (q.y === null || !q.pads.some((a) => a.pool !== null)) continue;
    const [x, z] = q.at.toPlace(E, N);
    for (const a of q.pads) if (a.pool !== null && a.off(x, z) < a.soft) h = q.y + a.pool;
  }
  return h;
}
/** Has a place taken the map's water away here? */
export function dry(E, N) {
  const L = near(E, N);
  if (!L) return false;
  for (const q of L) {
    if (!q.pads.some((a) => a.dry)) continue;
    const [x, z] = q.at.toPlace(E, N);
    if (q.pads.some((a) => a.dry && a.off(x, z) <= 0)) return true;
  }
  return false;
}
/** What a place says its ground is made of here, a KIND; 0: it says nothing */
export function soil(E, N) {
  const L = near(E, N);
  if (!L) return 0;
  let k = 0;
  for (const q of L) {
    if (!q.pads.some((a) => a.soil)) continue;
    const [x, z] = q.at.toPlace(E, N);
    for (const a of q.pads) if (a.soil && a.off(x, z) <= a.soft * 0.6) k = a.soil;
  }
  return k;
}
/** What a place says covers the ground at this point, 0: nothing */
export function covers(E, N) {
  const L = near(E, N);
  if (!L) return 0;
  for (const q of L) {
    if (!q.ground.length) continue;
    const [x, z] = q.at.toPlace(E, N);
    for (const c of q.ground) if (outside(c.poly, x, z) <= 0) return c.kind;
  }
  return 0;
}
/** Does something of the map stay at this point? what: 'house', 'tree', 'blade' or 'road' */
export function kept(E, N, what) {
  const L = near(E, N);
  if (!L) return true;
  for (const q of L) {
    if (!q.clear.length) continue;
    const [x, z] = q.at.toPlace(E, N);
    for (const c of q.clear)
      if ((what !== 'road' || c.roads) && !(what === 'blade' && c.grass) && !beside(c.box, x, z) && outside(c.poly, x, z) <= 0)
        return false;
  }
  return true;
}

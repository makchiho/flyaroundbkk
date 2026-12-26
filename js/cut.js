// Roads do not follow the ground up and down: they are cut into a slope or stand on a low bank (js/roadbed.js), and the ground gives way.
//
//   cutLand(x, z)   the finished height at a place of the scene: the bed of the road there, else the bank beside it, else the land
//
// In Bangkok's old area everything is level and the answer is 0 at once.
import { GX, GY, S, cells } from './engine.js';
import { land } from './land/index.js';
import { BRIDGE, TUNNEL } from './roadbed.js';
export const SHOULDER = 1.2, // metres beside the asphalt that are as high as the road
  BANK = 1.5, // metres out for each metre up or down
  WIDEST = 16; // and no wider than this
const G = 32, // metres: squares by which the pieces of road of a cell are found
  N = Math.ceil(S / G) + 2;
const beds = new WeakMap(); // cell -> { P: pieces of road, seven numbers each: ax, ay, ah, bx, by, bh, half; at: square -> pieces }
function sort(cell) {
  const P = [],
    at = [];
  for (const L of [...(cell.plan.cars || []), ...(cell.plan.lanes || [])]) {
    if (!L.g || L.f & (4 | BRIDGE | TUNNEL) || L.c > 8.5) continue;
    const half = L.w / 2 + SHOULDER,
      R = half + WIDEST;
    for (let i = 1; i < L.x.length; i++) {
      const k = P.length / 7,
        [ax, ay, bx, by] = [L.x[i - 1], L.y[i - 1], L.x[i], L.y[i]];
      P.push(ax, ay, L.g[i - 1], bx, by, L.g[i], half);
      const s = (v) => Math.max(0, Math.min(N - 1, Math.floor((v + S / 2) / G) + 1));
      for (let j = s(Math.min(ay, by) - R), j1 = s(Math.max(ay, by) + R); j <= j1; j++)
        for (let q = s(Math.min(ax, bx) - R), q1 = s(Math.max(ax, bx) + R); q <= q1; q++) (at[j * N + q] ??= []).push(k);
    }
  }
  const o = { P: Float64Array.from(P), at };
  beds.set(cell, o);
  return o;
}
let best = 0,
  bed = 0;
function look(cell, x, y, raw) {
  const { P, at } = beds.get(cell) || sort(cell),
    here = at[(Math.floor((y + S / 2) / G) + 1) * N + Math.floor((x + S / 2) / G) + 1];
  if (here)
    for (const k of here) {
      const i = k * 7,
        dx = P[i + 3] - P[i],
        dy = P[i + 4] - P[i + 1],
        t = Math.max(0, Math.min(1, ((x - P[i]) * dx + (y - P[i + 1]) * dy) / (dx * dx + dy * dy || 1))),
        d = Math.hypot(P[i] + dx * t - x, P[i + 1] + dy * t - y) - P[i + 6];
      if (d > WIDEST) continue;
      const h = P[i + 2] + (P[i + 5] - P[i + 2]) * t,
        w = d <= 0 ? 1 - d * 1e-3 : 1 - d / Math.min(WIDEST, Math.max(1.5, Math.abs(h - raw) * BANK)); // the nearer of two roads
      if (w > best) [best, bed] = [w, h];
    }
}
export function cutLand(x, z) {
  const raw = land.at(x, z),
    u = (x - GX) / S,
    v = (-z - GY) / S,
    cx = Math.floor(u),
    cy = Math.floor(v),
    cell = cells.get(cx + '_' + cy);
  if (cell && !cell.wild) return raw;
  best = 0;
  const X = (u - cx - 0.5) * S,
    Y = (v - cy - 0.5) * S,
    see = (i, j) => {
      const c = cells.get(cx + i + '_' + (cy + j));
      if (c?.wild) look(c, X - i * S, Y - j * S, raw);
    },
    e = S / 2 - WIDEST - 8, // near the edge the next cell has a say as well
    i = X > e ? 1 : X < -e ? -1 : 0,
    j = Y > e ? 1 : Y < -e ? -1 : 0;
  see(0, 0);
  if (i) see(i, 0);
  if (j) see(0, j);
  if (i && j) see(i, j);
  return raw + (bed - raw) * Math.min(1, best);
}

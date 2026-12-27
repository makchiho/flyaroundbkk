// Where the flying tuk-tuk can come down near somebody in the street, and by which way (js/play/whistle.js). Pure: tools/test/walk.mjs asks it too.
import * as solid from './solid.js';
import { among } from './lanes.js';
const { sin, cos, hypot, atan2, PI } = Math,
  FAR = 78, // metres it comes from
  HIGH = 40;
// Is the way down free? It comes in from behind along its heading, steep at first
export const back = (k) => FAR * (1 - k) ** 1.9,
  up = (k) => HIGH * (1 - k) ** 1.5;
export function free(x, y, z, yaw, side = -1) {
  let [ax, ay, az] = [x, y + 1.6, z],
    way = 0;
  for (const k of [0.8, 0.6, 0.4, 0.15]) {
    const b = back(k) * side,
      [bx, by, bz] = [x + sin(yaw) * b, y + 1.6 + up(k), z - cos(yaw) * b],
      t = solid.ray(ax, ay, az, bx, by, bz, 0.1),
      l = hypot(bx - ax, by - ay, bz - az);
    way += t * l;
    if (t < 1) return way;
    [ax, ay, az] = [bx, by, bz];
  }
  return 999;
}
// somewhere level with room for it, rather beside the road than on it
export function landing(x, z, y) {
  const list = [];
  for (const r of [3.4, 5, 7, 10])
    for (let a = 0; a < 2 * PI; a += PI / 6) {
      const u = x + sin(a) * r,
        w = z - cos(a) * r,
        g = solid.ground(u, w, y + 0.5);
      if (g.water !== null || g.ny < 0.96 || Math.abs(g.y - y) > 1.2) continue;
      if (solid.push(u, w, 1.5, g.y + 0.4, 1.7)[2] || solid.ray(u, g.y + 1, w, u, g.y + 30, w) < 1) continue;
      if (solid.ray(x, y + 1.2, z, u, g.y + 1.2, w) < 1) continue; // not behind a wall
      const s = solid.street(u, w, 25);
      list.push({
        x: u,
        z: w,
        y: g.y,
        s,
        cost: r + (among(u, w, g.y, g.kind) || (s && s.class < 5 && s.off < s.half - 1) ? 6 : 0),
      });
    }
  list.sort((p, q) => p.cost - q.cost);
  let best = null;
  for (const p of list.slice(0, 6)) {
    const along = p.s ? atan2(p.s.dx, -p.s.dz) : 0;
    for (const turn of p.s ? [0, PI, PI / 2, -PI / 2] : [0, PI, PI / 2, -PI / 2, PI / 4, -PI / 4]) {
      const f = free(p.x, p.y, p.z, along + turn) - p.cost;
      if (!best || f > best.f) best = { ...p, f, yaw: along + turn };
    }
    if (best.f > 900) break;
  }
  return best && best.f > 25 ? best : null;
}

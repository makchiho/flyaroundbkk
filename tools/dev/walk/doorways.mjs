// Doors one can go through and stairs one can go up near a place, for play.js: node tools/dev/walk/doorways.mjs lon,lat [metres round it]
// Prints where to stand (scene x, z), which way to go (yaw, degrees) and how far one comes, for shops, and the height reached, for stairs.
import * as solid from '../../../js/play/solid.js';
import { hooks } from '../../../js/hooks.js';
import { O, home } from '../../../js/land/frame.js';
import { country, tile } from '../../test/city.mjs';
import { CITY } from '../../../js/city.js';
import { geo } from '../../../js/land/frame.js';
import { own } from '../../../js/border.js';
import { Mason } from '../../../js/th/houses/mason.js';
import { Survey, build, house, openAt } from '../../../js/th/houses/build.js';
import { S1 } from '../../../js/th/houses/rules.js';
const [lon, lat] = (process.argv[2] || '98.9867,18.7883').split(',').map(Number),
  reach = +process.argv[3] || 250,
  [E, N] = geo(lon, lat),
  city = own(Math.floor((E + 25500) / 5000), Math.floor((N + 30000) / 5000)),
  at = city
    ? { x: E, z: -N, cells: await tile([E + 25500, N + 30000].map((v) => Math.floor(v / 5000)).join('_')) }
    : await country(lon, lat),
  env = openAt(0, 0.45);
const out = [];
for (const [cell, D] of at.cells) for (const f of hooks.cell) f(cell, D);
for (const [cell, D] of at.cells) {
  if (!D.a) continue;
  const X = CITY.grid.x + (cell.cx + 0.5) * 1250 - O.x,
    Z = -(CITY.grid.y + (cell.cy + 0.5) * 1250) - O.z;
  if (Math.max(Math.abs(X - at.x), Math.abs(Z - at.z)) > 625 + reach) continue;
  const v = new Survey({ ...D, roads: [...(D.cars || []), ...(D.lanes || [])] }, 1250);
  for (const q of v.at.keys()) {
    const l = v.houses(q);
    if (!l.length || Math.hypot(X + l[0].x - at.x, Z + l[0].z - at.z) > reach) continue;
    const g = build(v, q, env, 2);
    if (!g) continue;
    solid.load(X + l[0].x, Z + l[0].z, 60);
    solid.homes(cell, q, { boxes: g.boxes, rings: g.rings, solids: g.solids });
    for (const b of l) {
      if (b.tris) continue;
      const w = b.main;
      if (b.k === 1 && [S1.STILT, S1.TEAK, S1.POLES].includes(b.st)) {
        const m = new Mason(),
          s = [];
        house(m, b, env, 2);
        for (let i = 0; i < m.solids.length; i += 8)
          if (m.solids[i] === 1 && Math.min(m.solids[i + 3], m.solids[i + 4]) < 0.16) s.push(m.solids.slice(i + 1, i + 8));
        s.sort((p, r) => p[6] - r[6]);
        if (s.length < 4) continue;
        const [a, e] = [s[0], s.at(-1)],
          n = Math.hypot(e[0] - a[0], e[1] - a[1]),
          dx = (e[0] - a[0]) / n,
          dz = (e[1] - a[1]) / n;
        out.push(['stairs', X + a[0] - dx * 2, Z + a[1] - dz * 2, dx, dz, n, e[6]]);
      } else if (w?.free > 2) {
        for (let u = -w.l / 2 + 0.6; u < w.l / 2 - 0.5; u += 0.4) {
          const x = X + w.x + w.nz * u,
            z = Z + w.z - w.nx * u,
            y = solid.ground(x + w.nx * 2.5, z + w.nz * 2.5).y + 0.6;
          if (solid.push(x + w.nx * 2.5, z + w.nz * 2.5, 0.3, y, 1)[2]) continue;
          let d = -2.5;
          while (d < 9 && !solid.push(x - w.nx * d, z - w.nz * d, 0.28, y, 1)[2]) d += 0.2;
          if (d > 2.5) (out.push(['door', x + w.nx * 2.5, z + w.nz * 2.5, -w.nx, -w.nz, d, 0]), (u = 99));
        }
      }
    }
  }
}
out.sort((p, q) => Math.hypot(p[1] - at.x, p[2] - at.z) - Math.hypot(q[1] - at.x, q[2] - at.z));
for (const [what, x, z, dx, dz, d, up] of out.slice(0, 40))
  console.log(what, `x:${x.toFixed(1)},z:${z.toFixed(1)}`, 'yaw', Math.round((Math.atan2(dx, -dz) * 180) / Math.PI), what === 'door' ? `${d.toFixed(1)} m in` : `${d.toFixed(1)} m long, ${up.toFixed(1)} m up`); // prettier-ignore
if (home() !== city) console.log('(frame', O.x, O.z, ')');
process.exit(0);

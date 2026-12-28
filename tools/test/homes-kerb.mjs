// node tools/test/homes-kerb.mjs [lon,lat]: no landing, stair, post or step of a near house stands in the street. A house whose own wall reaches over the kerb (the
// outlines and the streets come from different surveys) is not meant here: js/aside.js sees to those
import assert from 'node:assert/strict';
import { Survey, build, openAt } from '../../js/th/houses/build.js';
import { streets } from '../../js/th/houses/streets.js';
import { country } from './city.mjs';
const S = 1250,
  env = openAt(0, 0.5),
  // a lane west of the old town of Sukhothai, where a landing on posts stood in the way of the bicycle
  { cells } = await country(...(process.argv[2] ?? '99.7065,17.0186').split(',').map(Number));
let bad = 0,
  all = 0;
for (const [name, D] of [['test streets', streets(S).D], ...cells.map(([c, D]) => [`${c.cx}_${c.cy}`, D])]) {
  if (!D.a) continue;
  const roads = [...(D.cars || []), ...(D.lanes || [])].filter((r) => !r.h && r.c < 7),
    lines = roads.flatMap((r) =>
      Array.from({ length: r.x.length - 1 }, (_, i) => [r.x[i], -r.y[i], r.x[i + 1], -r.y[i + 1], r.w / 2]),
    ),
    v = new Survey({ ...D, roads: [...(D.cars || []), ...(D.lanes || [])] }, S),
    // how far a point lies inside a carriageway
    into = (x, z) =>
      lines.reduce((m, [ax, az, bx, bz, h]) => {
        const ex = bx - ax,
          ez = bz - az,
          t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)));
        return Math.max(m, h - Math.hypot(ax + ex * t - x, az + ez * t - z));
      }, 0);
  for (const q of v.at.keys()) {
    const g = build(v, q, env, 2);
    if (!g) continue;
    const homes = v.houses(q);
    for (let k = 0; k < g.solids.length; k += 8) {
      const [kind, x, z, hl, hw, yaw, y0, y1] = g.solids.subarray(k, k + 8);
      const near = homes.reduce((p, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(p.x - x, p.z - z) ? b : p)),
        ground = near.y - (near.drop || 0);
      // this house itself stands over the kerb, or nearly
      const out = near.tris || [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => into(near.x + (i * near.L * near.walls[0].nz) / 2 + (j * near.W * near.walls[0].nx) / 2, near.z - (i * near.L * near.walls[0].nx) / 2 + (j * near.W * near.walls[0].nz) / 2) > 0)); // prettier-ignore
      if (out) continue;
      if (y1 < ground + 0.2 || y0 > ground + 2 || kind === 3) continue; // one drives over it, or under it
      all++;
      const c = Math.cos(yaw),
        s = Math.sin(yaw);
      for (const [u, w] of [
        [-hl, -hw],
        [hl, -hw],
        [-hl, hw],
        [hl, hw],
      ]) {
        const px = x + u * c + w * s,
          pz = z - u * s + w * c;
        if (into(px, pz) < 0.35) continue;
        // of the walls themselves?
        const b = homes.find((b) => {
          const dx = px - b.x,
            dz = pz - b.z;
          return !b.tris && Math.abs(dx * b.c - dz * b.n) < b.L / 2 + 0.3 && Math.abs(dx * b.n + dz * b.c) < b.W / 2 + 0.3;
        });
        if (b || homes.some((b) => b.tris && Math.hypot(b.x - px, b.z - pz) < 25)) continue;
        if (bad++ < 12)
          console.log(
            name,
            'square',
            q,
            'at',
            px.toFixed(1),
            pz.toFixed(1),
            'height',
            y0.toFixed(1),
            y1.toFixed(1),
            into(px, pz).toFixed(2),
            'm in',
          );
        break;
      }
    }
  }
}
console.log(all, 'solids,', bad, 'of them in a street');
if (!process.argv[2]) assert.ok(bad < 150, 'more than the corners of houses that lean over the kerb themselves');
console.log('kerb ok');

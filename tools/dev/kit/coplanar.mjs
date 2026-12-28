// Two floors at one height: which of them is seen changes from point to point and flickers with every step.
//   node tools/dev/kit/coplanar.mjs [PLACE...]
// Looks from above at the near model of every part of a place, on a grid, and names level faces of two materials or colours less than 4 mm apart with
// nothing above them. It does not find walls, nor what lies double in the same material and colour (that costs triangles, but nobody sees it).
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const th = path.resolve(import.meta.dirname, '../../../js/th');
const load = (f) => import(pathToFileURL(path.join(th, f)).href);
const { Smith } = await load('kit/smith.js'),
  { NAMES } = await load('kit/mats.js').then((m) => ({ NAMES: Object.fromEntries(Object.entries(m.M).map(([k, v]) => [v, k])) }));
const SKIP = new Set(['rock', 'water', 'leaf', 'lawn']); // hills and seas: too many spots
const asked = process.argv.slice(2),
  all = fs.readdirSync(th).filter((d) => fs.existsSync(path.join(th, d, 'place.js')) && d !== 'kit');
const S = 0.5, GAP = 0.004; // prettier-ignore
for (const id of asked.length ? asked : all) {
  const m = await load(id + '/index.js'),
    smith = new Smith(m.place, { flat: true });
  await smith.open(m.build);
  const top = new Map(); // spot -> [height, what, part, height below, what, part]
  for (const part of smith.P.parts) {
    const o = await smith.part(part.k, 1),
      P = o.position?.[0],
      C = o.aC?.[0];
    if (!P) continue;
    for (let i = 0; i < o.index.length; i += 3) {
      const [a, b, c] = [o.index[i] * 3, o.index[i + 1] * 3, o.index[i + 2] * 3],
        ux = P[b] - P[a], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vz = P[c + 2] - P[a + 2], d = uz * vx - ux * vz; // prettier-ignore
      if (d < 1e-4 || SKIP.has(NAMES[C[(a / 3) * 4 + 3] & 127])) continue; // from below, or upright
      const uy = P[b + 1] - P[a + 1], vy = P[c + 1] - P[a + 1], k = (a / 3) * 4; // prettier-ignore
      const what = `${NAMES[C[k + 3] & 127]} #${[0, 1, 2].map((e) => C[k + e].toString(16).padStart(2, '0')).join('')}`;
      const x0 = Math.min(P[a], P[b], P[c]), x1 = Math.max(P[a], P[b], P[c]), z0 = Math.min(P[a + 2], P[b + 2], P[c + 2]), z1 = Math.max(P[a + 2], P[b + 2], P[c + 2]); // prettier-ignore
      for (let j = Math.ceil(x0 / S - 0.37); (j + 0.37) * S <= x1; j++)
        for (let l = Math.ceil(z0 / S - 0.41); (l + 0.41) * S <= z1; l++) {
          const X = (j + 0.37) * S - P[a], Z = (l + 0.41) * S - P[a + 2], s = (Z * vx - X * vz) / d, t = (uz * X - ux * Z) / d; // prettier-ignore
          if (s < 0 || t < 0 || s + t > 1) continue;
          const y = P[a + 1] + s * uy + t * vy, spot = j * 1e5 + l, q = top.get(spot), me = [y, what, part.name]; // prettier-ignore
          if (!q) top.set(spot, [me]);
          else {
            q.push(me);
            q.sort((e, f) => f[0] - e[0]);
            if (q.length > 3) q.length = 3;
          }
        }
    }
  }
  const found = new Map();
  for (const [spot, q] of top)
    for (let i = 1; i < q.length && q[0][0] - q[i][0] < GAP; i++) {
      if (q[i][1] === q[0][1]) continue;
      const key = [q[0][2] + ' ' + q[0][1], q[i][2] + ' ' + q[i][1]].sort().join('  and  '),
        f = found.get(key) ?? { n: 0, x: Math.round(spot / 1e5), z: 0, y: q[0][0] };
      f.z ||= spot - f.x * 1e5;
      f.n++;
      found.set(key, f);
      break;
    }
  for (const [key, f] of [...found].sort((a, b) => b[1].n - a[1].n))
    if (f.n * S * S > 0.7)
      console.log(
        `${id}: ${(f.n * S * S).toFixed(1)} m2  ${key}  at ${(f.x * S).toFixed(1)} ${f.y.toFixed(2)} ${(f.z * S).toFixed(1)}`,
      );
}

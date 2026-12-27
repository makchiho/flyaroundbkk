// node tools/test/doors.mjs [tile]: walks up to the fronts of near houses and as far in as it goes: open shops can be entered, shut ones not,
// stairs carry up to the floor of a house on posts, and nobody comes out through a back wall
import assert from 'node:assert/strict';
import * as solid from '../../js/play/solid.js';
import { hooks } from '../../js/hooks.js';
import { CITY } from '../../js/city.js';
import { tile } from './city.mjs';
import { Mason } from '../../js/th/houses/mason.js';
import { Survey, build, house, openAt } from '../../js/th/houses/build.js';
import { S1 } from '../../js/th/houses/rules.js';
import { streets } from '../../js/th/houses/streets.js';
if (!solid.homes) {
  console.log('js/play/solid.js has no homes() yet');
  process.exit();
}
const S = 1250,
  R = 0.28, // as in js/play/walk.js
  STEP = 0.46,
  cells = (await tile(process.argv[2] || '5_6')).filter(([, D]) => D.a),
  env = openAt(0, 0.5),
  sum = {},
  T = [];
// from x, z along dx, dz as a person walks; -> how far, and how high up at the end
function walk(x, z, y, dx, dz, far) {
  const o = [x, z];
  let still = 0;
  for (let i = 0; i < far / 0.1 && still < 5; i++) {
    const nx = x + dx * 0.1,
      nz = z + dz * 0.1,
      p = solid.push(nx, nz, R, y + STEP, 1.2),
      ax = nx + p[0],
      az = nz + p[1],
      g = solid.ground(ax, az, y + STEP - 1.2);
    still = (ax - x) * dx + (az - z) * dz < 0.02 ? still + 1 : 0;
    y = Math.max(g.y, y - 0.5);
    x = ax;
    z = az;
  }
  return { d: (x - o[0]) * dx + (z - o[1]) * dz, y, x, z };
}
let climbed = 0,
  flights = 0,
  through = 0,
  tried = 0;
const many = []; // houses with a lot to bump into
// two cells of the city, and the streets of the test page with houses of every region
const all = [...cells.slice(0, 2).map((c) => [...c, 25]), [{ cx: 90, cy: 90 }, streets(S).D, 1]];
for (const [cell, D, each] of all) {
  for (const f of hooks.cell) f(cell, D);
  const X = CITY.grid.x + (cell.cx + 0.5) * S,
    Z = -(CITY.grid.y + (cell.cy + 0.5) * S),
    v = new Survey({ ...D, roads: [...(D.cars || []), ...(D.lanes || [])] }, S),
    squares = [...v.at.keys()].filter((_, i) => i % each === 0);
  for (const q of squares) {
    const g = build(v, q, env, 2);
    if (!g) continue;
    solid.load(X + v.houses(q)[0].x, Z + v.houses(q)[0].z, 60);
    const t = performance.now();
    solid.homes(cell, q, { boxes: g.boxes, rings: g.rings, solids: g.solids });
    T.push([performance.now() - t, g.solids.length / 8]);
    for (const b of v.houses(q)) {
      const m = new Mason();
      house(m, b, env, 2);
      if (m.solids.length / 8 > 45)
        many.push(`${b.k}.${b.st}${b.tris ? 'p' : ''} ${b.L.toFixed(0)}x${b.W.toFixed(0)} ${m.solids.length / 8}`);
    }
    for (const b of v.houses(q)) {
      if (b.tris || b.k > 5) continue;
      const w = b.main,
        up = b.k === 1 && [S1.STILT, S1.TEAK, S1.POLES, S1.GRANARY, S1.HUT].includes(b.st),
        k = b.k + '.' + b.st,
        s = (sum[k] ??= { n: 0, in: 0, deep: 0, high: 0 }),
        depth = w.face < 2 ? b.L : b.W;
      if (up) {
        // the steps of its stairs, from the lowest
        const m = new Mason();
        house(m, b, env, 2);
        const steps = [];
        for (let i = 0; i < m.solids.length; i += 8) if (m.solids[i] === 1 && Math.min(m.solids[i + 3], m.solids[i + 4]) < 0.16) steps.push(m.solids.slice(i + 1, i + 8)); // prettier-ignore
        steps.sort((p, q) => p[6] - q[6]);
        if (steps.length > 3) {
          const [a, e] = [steps[0], steps[steps.length - 1]],
            l = Math.hypot(e[0] - a[0], e[1] - a[1]),
            dx = (e[0] - a[0]) / l,
            dz = (e[1] - a[1]) / l,
            x = X + a[0] - dx * 0.7,
            z = Z + a[1] - dz * 0.7,
            y = solid.ground(x, z).y,
            t = walk(x, z, y, dx, dz, l + 1.6);
          flights++;
          if (t.y > e[6] - 0.05) climbed++;
          else
            console.log(
              'stuck on the stairs of',
              k,
              'after',
              t.d.toFixed(1),
              'of',
              l.toFixed(1),
              'm, at',
              t.y.toFixed(2),
              'of',
              e[6].toFixed(2),
              'm',
            );
        } else console.log('no stairs at', k, b.L.toFixed(1), b.W.toFixed(1), b.H.toFixed(1));
      }
      if (w.free < 2) continue;
      s.n++;
      let best = 0,
        high = 0;
      for (let u = -w.l / 2 + 0.5; u < w.l / 2 - 0.4; u += 0.3) {
        const x = X + w.x + w.nz * u + w.nx * 1.5,
          z = Z + w.z - w.nx * u + w.nz * 1.5,
          y = solid.ground(x, z).y;
        if (solid.push(x, z, R, y + STEP, 1.2)[2]) continue; // something stands here
        const e = walk(x, z, y, -w.nx, -w.nz, depth + 4);
        tried++;
        best = Math.max(best, e.d - 1.5);
        high = Math.max(high, e.y - y);
        if (!up && k !== '1.13' && k !== '5.2' && k !== '5.3' && e.d - 1.5 > depth + 0.3) {
          if (through++ < 6)
            console.log('right through', k, 'L', b.L, 'W', b.W, 'H', b.H, 'at', u.toFixed(1), 'of', w.l.toFixed(1));
        }
      }
      if (best > 0.6) s.in++;
      s.deep = Math.max(s.deep, best);
      s.high = Math.max(s.high, high);
    }
  }
}
for (const k of Object.keys(sum).sort()) console.log(k.padEnd(5), String(sum[k].n).padStart(4), 'houses,', String(sum[k].in).padStart(4), 'one gets into, at most', sum[k].deep.toFixed(1), 'm deep and', sum[k].high.toFixed(1), 'm up'); // prettier-ignore
const first = T.slice(0, 3);
T.sort((a, b) => a[0] - b[0]);
const say = (l) => l.map(([ms, n]) => ms.toFixed(1) + ' ms for ' + n).join(', ');
console.log(
  tried,
  'walks,',
  through,
  'right through. Rows of a square: the first',
  say(first) + '; the middle',
  say([T[T.length >> 1]]) + '; the longest',
  say(T.slice(-3)),
);
console.log('more than 45 rows:', many.join(', ') || 'none');
console.log(climbed, 'of', flights, 'stairs climbed');
assert(through === 0 && climbed === flights);
console.log('doors ok');

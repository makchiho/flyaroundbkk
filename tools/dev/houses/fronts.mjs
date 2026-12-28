// Is what one sees along a street what one bumps into? node tools/dev/houses/fronts.mjs LON,LAT [--streets 200] [--reach 1200] [--lines 30] [--json FILE]
// Goes along the streets round a place. From both edges of the carriageway rays go out to the fronts, a metre apart and at five heights between knee and brow,
// once against the triangles of the near houses and once against what is solid. Listed by the line of js/th/houses that built it:
//   air     one stops at nothing: solid, and the first thing seen lies more than GAP behind
//   ghost   one walks through it: seen, and the first solid thing lies more than GAP behind
//   shut    solid things on the carriageway that leave a car less than 2.3 m, by what they are; the metres are the widest gap
//   road    the same, and a car gets by
import { writeFileSync } from 'node:fs';
import * as solid from '../../../js/play/solid.js';
import { land } from '../../../js/land/index.js';
import { hooks } from '../../../js/hooks.js';
import { O, geo } from '../../../js/land/frame.js';
import { own } from '../../../js/border.js';
import { CITY } from '../../../js/city.js';
import { country, tile } from '../../test/city.mjs';
import { Mason, M } from '../../../js/th/houses/mason.js';
import { Survey, build, openAt, LAND, square0 } from '../../../js/th/houses/build.js';
const a = process.argv.slice(2),
  opt = (k, d) => (a.includes('--' + k) ? a[a.indexOf('--' + k) + 1] : d),
  S = 1250,
  FAR = 6,
  GAP = 0.3,
  UP = [0.55, 0.75, 0.95, 1.2, 1.5],
  NAME = Object.fromEntries(Object.entries(M).map(([k, v]) => [v, k])),
  SOFT = new Set([M.leaf, M.cloth, M.flame]);
// who built each triangle and each solid
let by = null,
  bs = null;
Error.stackTraceLimit = 16;
const line = () =>
    new Error().stack
      .split('\n')
      .slice(3)
      .filter((l) => !/mason\.js/.test(l))
      .slice(0, 2)
      .map((l) => /(?:at (?:new )?([\w.$]+) .*?)?\/([\w-]+\.js):(\d+)/.exec(l))
      .filter(Boolean)
      .map((m) => `${m[2]}:${m[3]}${m[1] ? ' ' + m[1] : ''}`)
      .join(' < '),
  tri = Mason.prototype.tri,
  firm = Mason.prototype.solid;
Mason.prototype.tri = function (...p) {
  by?.push(line());
  return tri.apply(this, p);
};
Mason.prototype.solid = function (...p) {
  bs?.push(line());
  return firm.apply(this, p);
};
const done = Mason.prototype.done;
// the triangles as they were built, not sorted by what casts a shadow
Mason.prototype.done = function (...p) {
  const raw = this.ix.slice(0, this.i);
  return Object.assign(done.apply(this, p), { raw });
};
const [lon, lat] = a[0].split(',').map(Number),
  [E, N] = geo(lon, lat),
  city = own(Math.floor((E + 25500) / 5000), Math.floor((N + 30000) / 5000)),
  at = city
    ? { x: E, z: -N, cells: await tile([E + 25500, N + 30000].map((v) => Math.floor(v / 5000)).join('_')) }
    : await country(lon, lat),
  env = openAt(+opt('night', 0), 0.45),
  reach = +opt('reach', 1200),
  most = +opt('streets', 200);
for (const [cell, D] of at.cells) for (const f of hooks.cell) f(cell, D);
const sum = { air: new Map(), ghost: new Map(), road: new Map(), shut: new Map() },
  count = { rays: 0, streets: 0, metres: 0, air: 0, ghost: 0, met: 0, spots: 0, road: 0, shut: 0 };
const note = (kind, who, x, z, more) => {
  count[kind]++;
  const s = sum[kind].get(who) || sum[kind].set(who, { n: 0, at: [], more: 0 }).get(who);
  s.n++;
  s.more += more;
  if (s.at.length < 4 || (s.at.length < 12 && s.n % 50 === 0)) s.at.push([+x.toFixed(1), +z.toFixed(1), +more.toFixed(2)]);
};
const lie = (X, Z, q) => {
  const [x0, z0] = square0(q, S),
    l = new Float32Array(LAND.n * LAND.n);
  for (let j = 0, k = 0; j < LAND.n; j++)
    for (let i = 0; i < LAND.n; i++) l[k++] = land.at(X + x0 + i * LAND.step, Z + z0 + j * LAND.step);
  return l;
};
const places = [];
for (const [cell, D] of at.cells) {
  if (!D.a) continue;
  const X = CITY.grid.x + (cell.cx + 0.5) * S - O.x,
    Z = -(CITY.grid.y + (cell.cy + 0.5) * S) - O.z;
  if (Math.max(Math.abs(X - at.x), Math.abs(Z - at.z)) > S / 2 + reach) continue;
  const roads = [...(D.cars || []), ...(D.lanes || [])],
    p = { cell, X, Z, v: new Survey({ ...D, roads }, S), at: new Map() };
  places.push(p);
  p.roads = roads.filter((r) => r.c < 7.5 && !(r.f & 36) && r.x.length > 1);
}
// one square of near houses, solid from now on
function square(p, q) {
  if (p.at.has(q)) return p.at.get(q);
  by = [];
  bs = [];
  const g = build(p.v, q, env, 2, city ? null : lie(p.X, p.Z, q));
  const r = g && { g, by, bs };
  by = bs = null;
  p.at.set(q, r);
  if (g) {
    solid.homes(p.cell, q, { boxes: g.boxes, rings: g.rings, solids: g.solids });
    r.grid = new Map();
    for (let t = 0; t < g.raw.length; t += 3) {
      const c = [0, 1, 2].map((k) => g.raw[t + k] * 3),
        xs = c.map((k) => g.p[k]),
        zs = c.map((k) => g.p[k + 2]),
        ys = c.map((k) => g.p[k + 1]);
      if (Math.max(...ys) - Math.min(...ys) < 0.02) continue;
      for (let i = Math.floor(Math.min(...xs) / 2); i <= Math.floor(Math.max(...xs) / 2); i++)
        for (let j = Math.floor(Math.min(...zs) / 2); j <= Math.floor(Math.max(...zs) / 2); j++) {
          const k = i * 100003 + j;
          r.grid.get(k)?.push(t) || r.grid.set(k, [t]);
        }
    }
  }
  return r;
}
// nearest triangle on a level ray: [metres, index]
const seen = (list, x, y, z, dx, dz) => {
  let best = FAR,
    who = null;
  for (const r of list) {
    const { p, raw } = r.g,
      did = new Set();
    for (let s = 0; s <= FAR + 1; s += 0.5)
      for (const w of [-0.5, 0.5]) {
        const k = Math.floor((x + dx * s - dz * w) / 2) * 100003 + Math.floor((z + dz * s + dx * w) / 2);
        if (did.has(k)) continue;
        did.add(k);
        for (const t of r.grid.get(k) || []) {
          // where the triangle cuts the height of the ray: two points
          let n = 0,
            ax = 0,
            az = 0,
            bx = 0,
            bz = 0;
          for (let i = 0; i < 3; i++) {
            const u = raw[t + i] * 3,
              v = raw[t + ((i + 1) % 3)] * 3,
              h = p[u + 1] - y,
              l = p[v + 1] - y;
            if (h > 0 === l > 0) continue;
            const f = h / (h - l),
              X = p[u] + (p[v] - p[u]) * f - x,
              Z = p[u + 2] + (p[v + 2] - p[u + 2]) * f - z;
            if (n++) ((bx = X), (bz = Z));
            else ((ax = X), (az = Z));
          }
          if (n < 2) continue;
          const oa = ax * dz - az * dx,
            ob = bx * dz - bz * dx;
          if (oa > 0 === ob > 0) continue;
          const f = oa / (oa - ob),
            d = (ax + (bx - ax) * f) * dx + (az + (bz - az) * f) * dz;
          if (d > 0 && d < best) {
            if (SOFT.has(r.g.c[raw[t] * 4 + 3])) continue;
            best = d;
            who = [r, t];
          }
        }
      }
  }
  return [best, who];
};
// which of the solids of the houses a ray meets first: its line
const owner = (list, x, y, z, dx, dz, far) => {
  let best = far + 0.05,
    who = 'not of a near house';
  for (const r of list) {
    const s = r.g.solids;
    for (let k = 0; k < s.length; k += 8) {
      if (s[k + 6] > y || s[k + 7] < y) continue;
      const c = Math.cos(s[k + 5]),
        n = Math.sin(s[k + 5]),
        ox = x - s[k + 1],
        oz = z - s[k + 2],
        u = ox * c - oz * n,
        w = ox * n + oz * c,
        du = dx * c - dz * n,
        dw = dx * n + dz * c,
        t = [
          [(-s[k + 3] - u) / du, (s[k + 3] - u) / du],
          [(-s[k + 4] - w) / dw, (s[k + 4] - w) / dw],
        ].map((v) => v.sort((e, f) => e - f)),
        near = Math.max(t[0][0], t[1][0]);
      if (near < Math.min(t[0][1], t[1][1]) && near > -0.1 && near < best) ((best = near), (who = r.bs[k / 8]));
    }
  }
  return who;
};
// what stands at a place
const standing = (list, x, y, z) => {
  for (const r of list) {
    const s = r.g.solids;
    for (let k = 0; k < s.length; k += 8) {
      const c = Math.cos(s[k + 5]),
        n = Math.sin(s[k + 5]),
        ox = x - s[k + 1],
        oz = z - s[k + 2];
      if (s[k + 6] < y + 0.5 && s[k + 7] > y - 0.5 && Math.abs(ox * c - oz * n) < s[k + 3] + 0.1 && Math.abs(ox * n + oz * c) < s[k + 4] + 0.1) return r.bs[k / 8]; // prettier-ignore
    }
  }
  return 'not of a near house';
};
// the streets, spread over the place
const all = places.flatMap((p) => p.roads.map((r) => [p, r]));
let dice = 7;
const rand = () => (dice = (dice * 16807) % 2147483647) / 2147483647;
for (let i = all.length - 1; i > 0; i--) {
  const j = Math.floor(rand() * (i + 1));
  [all[i], all[j]] = [all[j], all[i]];
}
const t0 = performance.now();
for (const [p, r] of all) {
  if (count.streets >= most) break;
  const k = Math.floor(rand() * (r.x.length - 1)),
    [ax, az, bx, bz] = [r.x[k], -r.y[k], r.x[k + 1], -r.y[k + 1]],
    l = Math.hypot(bx - ax, bz - az),
    dx = (bx - ax) / l,
    dz = (bz - az) / l;
  if (l < 12 || (r.h && Math.max(r.h[k], r.h[k + 1]) > 0.05)) continue;
  const mx = (ax + bx) / 2,
    mz = (az + bz) / 2,
    half = Math.min(30, l / 2 - 2);
  if (Math.max(Math.abs(mx), Math.abs(mz)) > 560 || Math.hypot(p.X + mx - at.x, p.Z + mz - at.z) > reach) continue;
  const qs = new Set();
  for (let u = -half - 10; u <= half + 10; u += 10)
    for (let w = -20; w <= 20; w += 10) {
      const i = Math.floor((mx + dx * u - dz * w + S / 2) / 50),
        j = Math.floor((S / 2 - (mz + dz * u + dx * w)) / 50);
      if (i >= 0 && j >= 0 && i < 25 && j < 25) qs.add(i + 25 * j);
    }
  solid.load(p.X + mx, p.Z + mz, 60);
  const list = [...qs].map((q) => square(p, q)).filter(Boolean);
  if (!list.length) continue;
  count.streets++;
  count.metres += 2 * half;
  for (let u = -half; u <= half; u++) {
    const cx = mx + dx * u,
      cz = mz + dz * u,
      ground = solid.ground(p.X + cx, p.Z + cz).y,
      w0 = r.w / 2;
    // on the carriageway itself: the widest gap a car finds
    {
      let run = 0,
        widest = 0,
        first = null;
      const n = Math.max(4, Math.round(r.w / 0.25));
      for (let i = 0; i <= n; i++) {
        const o = (i / n - 0.5) * r.w,
          x = cx - dz * o,
          z = cz + dx * o,
          hit = solid.push(p.X + x, p.Z + z, 0.05, ground + 0.4, 1)[2];
        if (hit) ((run = 0), (first ??= [x, z]));
        else widest = Math.max(widest, (run += r.w / n));
      }
      if (first) {
        const [x, z] = first,
          who = standing(list, x, ground + 0.9, z);
        note(widest < 2.3 ? 'shut' : 'road', who + ', class ' + Math.floor(r.c), p.X + x, p.Z + z, widest);
      }
    }
    for (const side of [-1, 1]) {
      const x = cx - dz * w0 * side,
        z = cz + dx * w0 * side,
        ox = -dz * side,
        oz = dx * side;
      if (solid.push(p.X + x, p.Z + z, 0.05, ground + 0.5, 1)[2]) continue; // begins in something
      const f = UP.map(
          (h) => solid.ray(p.X + x, ground + h, p.Z + z, p.X + x + ox * FAR, ground + h, p.Z + z + oz * FAR, 0) * FAR,
        ),
        e = UP.map((h) => seen(list, x, ground + h, z, ox, oz)),
        firmest = Math.min(...f),
        i = e.reduce((b, v, n) => (v[0] < e[b][0] ? n : b), 0);
      count.spots++;
      count.rays += UP.length;
      if (firmest < FAR) count.met++;
      const [d, who] = e[i];
      if (firmest < d - GAP && firmest < FAR - 0.5) {
        const n = f.indexOf(firmest),
          o = owner(list, x, ground + UP[n], z, ox, oz, firmest);
        if (o !== 'not of a near house') note('air', o, p.X + x + ox * firmest, p.Z + z + oz * firmest, d - firmest);
      } else if (d < firmest - GAP && d < FAR - 0.5) {
        const [w, t] = who;
        note('ghost', w.by[t / 3] + ' ' + NAME[w.g.c[w.g.raw[t] * 4 + 3]], p.X + x + ox * d, p.Z + z + oz * d, firmest - d);
      }
    }
  }
}
console.log(a[0], JSON.stringify(count), ((performance.now() - t0) / 1000).toFixed(0) + ' s');
for (const kind of ['air', 'ghost', 'shut', 'road']) {
  const l = [...sum[kind]].sort((p, q) => q[1].n - p[1].n);
  console.log(`-- ${kind}: ${count[kind]} of ${count.spots} spots`);
  for (const [who, s] of l.slice(0, +opt('lines', 25)))
    console.log(String(s.n).padStart(5), (s.more / s.n).toFixed(1) + ' m', who, JSON.stringify(s.at[0]));
}
if (opt('json'))
  writeFileSync(
    opt('json'),
    JSON.stringify({ count, sum: Object.fromEntries(Object.entries(sum).map(([k, m]) => [k, [...m]])) }),
  );
process.exit(0);

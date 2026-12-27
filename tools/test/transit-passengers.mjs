// Who uses the elevated stations (js/th/transit/passengers.js): at every one of them everybody waits on the platform beside a door, nobody stands in
// another, all ways keep to the floors and the moving stairs. node tools/test/transit-passengers.mjs
import './dummy/files.mjs';
import { readFileSync } from 'node:fs';
const { layout } = await import('../../js/th/transit/halls.js'),
  { takers, comers, side } = await import('../../js/th/transit/passengers.js'),
  { CARS } = await import('../../js/th/transit/cars.js'),
  H = JSON.parse(readFileSync(new URL('../../js/th/transit/data/halls.json', import.meta.url))),
  bad = new Set(),
  KIND = { sukhumvit: 'bts', silom: 'bts', blue: 'mrt', purple: 'mrt', airlink: 'arl', yellow: 'mono', pink: 'mono' };
if (!CARS.metro) (console.log('the trains of the city are not built yet: nothing to test'), process.exit(0));
let all = 0;
for (const o of H)
  for (const d of [1, -1])
    for (const way of [1, -1]) {
      const h = { o, ...layout(o), d, x0: 0 },
        line = { id: o.line, kind: KIND[o.line], city: true, kindOf: () => 'city' },
        q = { line, s: 1000 + o.E, i: 3 },
        S = side(h, way),
        [z0, z1] = [S.e, S.e + S.f * S.deep].sort((a, b) => a - b),
        say = (t) => bad.add(`${o.line} ${o.en}: ${t}`),
        holes = h.ways,
        up = ([x, z]) => z > z0 - 0.01 && z < z1 + 0.01 && Math.abs(x) < o.l && !holes.some((v) => z > v.a - 0.2 && z < v.b + 0.2 && (x - v.lo) * v.k > h.run * 0.4 && (v.hi - x) * v.k > 0.05); // prettier-ignore
      // a way, looked at every 20 cm
      const walk = (L, what) => {
        for (let i = 1; i < L.length; i++)
          for (let m = 0; m <= 1; m += 0.2 / Math.max(0.2, Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])))
            if (!up([L[i - 1][0] + (L[i][0] - L[i - 1][0]) * m, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * m])) return say(what);
      };
      for (let no = 1; no < 8; no++) {
        const T = takers(h, q, no, way, 8),
          C = comers(h, q, no, way, 8);
        all += T.length + C.length;
        if (T.length < 6) say('hardly anybody');
        T.forEach((a, i) => {
          if (!up([a.x, a.z])) say('waits beside the platform');
          for (const b of T.slice(i + 1)) if (Math.hypot(a.x - b.x, a.z - b.z) < 0.45) say('two in one place');
          walk([a.up[3], ...a.on], 'the way to the door leaves the platform');
        });
        for (const a of C) walk(a.on, 'the way from the door leaves the platform');
      }
    }
console.log(`${H.length} stations, ${all} people`);
if (bad.size) {
  console.log([...bad].slice(0, 40).join('\n'));
  process.exit(1);
}
console.log('all well');

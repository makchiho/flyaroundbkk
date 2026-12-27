// node tools/test/beach.mjs [lon,lat ...] : what js/th/beach lays out on real coasts: always the same, on dry sand, afloat only in the sea, not too much of it
import assert from 'node:assert/strict';
import { land } from '../../js/land/index.js';
import { O } from '../../js/land/frame.js';
import { kept } from '../../js/th/pads.js';
import { lay, andaman, SIDE } from '../../js/th/beach/lay.js';
import { geo } from '../../js/land/frame.js';
import { country } from './city.mjs';
const asked = process.argv.slice(2).map((s) => s.split(',').map(Number)),
  WHERE = asked.length ? asked : [[98.2465, 8.65]];
const sc = (E, N) => [E - O.x, -N - O.z],
  w = {
    at: (E, N) => land.at(...sc(E, N)),
    kind: (E, N) => land.kind(...sc(E, N)),
    wet: (E, N) => land.water(...sc(E, N)),
    town: (E, N) => w.kind(E, N) === 6 || w.kind(E, N) >= 25,
    free: (E, N, r) => kept(E, N, 'house') && [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => w.kind(E + a, N + b) < 25), // prettier-ignore
  };
assert(andaman(...geo(98.3, 7.9)) && andaman(...geo(98.24, 8.65)) && andaman(...geo(99.3, 6.5)) && andaman(...geo(98.6, 9.9)));
for (const p of [[99.96, 12.57], [100.0, 9.5], [100.6, 7.2], [100.88, 12.93], [99.9, 8.6], [99.2, 10.5], [102.4, 12.0]]) assert(!andaman(...geo(...p)), 'the Gulf: ' + p); // prettier-ignore
const toLL = (E, N) => { let [a, b] = [100, 10]; for (let k = 0; k < 8; k++) { const [e, n] = geo(a, b); a += (E - e) / 109000; b += (N - n) / 110600; } return a.toFixed(5) + ',' + b.toFixed(5); }; // prettier-ignore
let found = 0;
for (const [lon, lat] of WHERE) {
  await country(lon, lat);
  const [E, N] = geo(lon, lat),
    I = Math.floor(E / SIDE),
    J = Math.floor(N / SIDE),
    names = {},
    themes = {};
  let beaches = 0,
    ms = 0,
    worst = 0;
  for (let j = J - 5; j <= J + 5; j++)
    for (let i = I - 5; i <= I + 5; i++) {
      const t = performance.now(),
        made = lay(i, j, w);
      worst = Math.max(worst, performance.now() - t);
      ms += performance.now() - t;
      if (!made) continue;
      assert.deepEqual(made.list, lay(i, j, w).list);
      beaches++;
      themes[made.theme] = (themes[made.theme] || 0) + 1;
      if (asked.length)
        made.list.forEach(
          (q) =>
            /Line|foot/.test(q.name) ||
            console.log(' ', q.name, (q.E - E).toFixed(0), (q.N - N).toFixed(0), made.busy.toFixed(2)),
        );
      for (const q of made.folk) {
        names['~' + q.as] = (names['~' + q.as] || 0) + 1;
        if (asked.length) console.log('  ~' + q.as, toLL(q.E, q.N), 'looking', ((q.a * 180) / Math.PI).toFixed(0));
        const wet = w.wet(q.E, q.N);
        if (q.as === 'wade' || q.as === 'swim') assert(wet !== null && wet - w.at(q.E, q.N) > 0.8, q.as + ' on dry land');
        else if (q.as === 'stand' || q.as === 'talk') assert(wet === null || wet - w.at(q.E, q.N) < 0.6, q.as + ' too deep');
        else assert(wet === null, q.as + ' in the water');
      }
      for (const q of made.list) {
        names[q.name] = (names[q.name] || 0) + 1;
        const wet = w.wet(q.E, q.N);
        if (q.y === undefined) assert(wet === null && w.kind(q.E, q.N) === 8, q.name + ' not on the sand');
        else assert(wet !== null && w.at(q.E, q.N) < q.y - 0.1, q.name + ' aground');
      }
    }
  found += beaches;
  console.log(
    lon,
    lat,
    beaches,
    'squares of beach',
    JSON.stringify(themes),
    JSON.stringify(names),
    ms.toFixed(0) + ' ms, longest ' + worst.toFixed(1),
  );
}
assert(found > 3, 'no beach found');
console.log('beach ok');

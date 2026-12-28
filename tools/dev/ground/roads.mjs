// Every road with cars that is on the disk, as the tile worker lays it: node tools/dev/ground/roads.mjs OUT.json [part of parts, 0/3] [a_b ...]
//   step   two roads meet, and one lies more than 30 cm above the other; also across the edge of two tiles
//   steep  a piece rises by more than 3 m in 10
//   wet    a road on the ground lies under the water
// Prints how much was looked at and how many of each, writes them all with their places, and in `picks` places for robot.js: per tile some of
// each kind of road (main, small, bridge, steep, beside water)
import { readFile } from 'node:fs/promises';
import { writeFileSync } from 'node:fs';
import * as F from '../../../js/land/frame.js';
import { mapIndex, has } from '../../../js/land/mapfiles.js';
const root = new URL('../../../', import.meta.url),
  [out, part = '0/1', ...only] = process.argv.slice(2),
  [me, of] = part.split('/').map(Number),
  lost = new Set();
globalThis.fetch = async (url) => {
  const b = await readFile(new URL(String(url).split('?')[0], root)).catch(() => null);
  if (!b) lost.add(String(url));
  return new Response(b, { status: b ? 200 : 404 });
};
let answer;
globalThis.self = { name: '', postMessage: (m) => answer(m) };
globalThis.document ??= { baseURI: root.href };
(await import('../../../js/land/files.js')).setRoot(new URL('th/land/', root).href);
await import('../../../js/worker.js');
const land = await import('../../../js/land/height.js');
await mapIndex(new URL('th/map/', root).href);
const list = [];
if (only.length) list.push(...only.map((q) => q.split('_').map(Number)));
else for (let a = -70; a < 130; a++) for (let b = -190; b < 150; b++) if (has(a, b)) list.push([a, b]);
// all that lie together go to one part, so that the edges between tiles are seen
const mine = list.filter(([a]) => (((a >> 3) % of) + of) % of === me);
const found = { step: [], steep: [], wet: [] },
  picks = [],
  ends = new Map();
let km = 0,
  tiles = 0,
  seed = 7;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647,
  r1 = (v) => +v.toFixed(1),
  r2 = (v) => +v.toFixed(2);
for (const [a, b] of mine) {
  lost.clear();
  const r = await new Promise((ok) => ((answer = ok), self.onmessage({ data: { id: a + '_' + b } })));
  if (!r?.cells?.length || [...lost].some((u) => /th\/map/.test(u))) continue; // not on this disk
  tiles++;
  const by = {};
  r.cells.forEach((D, k) => {
    const ox = -25500 + a * 5000 + ((k % 4) + 0.5) * 1250,
      oy = -30000 + b * 5000 + ((k >> 2) + 0.5) * 1250;
    for (const L of [...(D.cars || []), ...(D.lanes || [])]) {
      if (!L.g || L.c >= 6 || L.f & 32) continue;
      const n = L.x.length,
        top = (i) => L.g[i] + (L.h ? L.h[i] : 0);
      for (const i of [0, n - 1]) {
        const E = ox + L.x[i],
          N = oy + L.y[i],
          q = Math.round(E) + '_' + Math.round(N);
        (ends.get(q) || ends.set(q, []).get(q)).push([E, N, top(i), L.c, L.f || 0, a + '_' + b]);
      }
      for (let i = 1; i < n; i++) {
        const l = Math.hypot(L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1]),
          E = ox + L.x[i],
          N = oy + L.y[i],
          rise = Math.abs(top(i) - top(i - 1));
        km += l / 1000;
        if (rise > 0.4 && rise > 0.3 * l) found.steep.push([r1(E), r1(N), r2(rise), r1(l), L.c, L.f || 0]);
        const w = land.water(E, N),
          kind =
            L.h || L.f & 16
              ? 'bridge'
              : rise > 0.12 * l
                ? 'steep'
                : w !== null
                  ? 'water'
                  : L.c < 3
                    ? 'main'
                    : L.c < 5
                      ? 'street'
                      : 'lane';
        // at both edges too: a road beside a lake and lower than it is wet on one side
        if (!L.h && !(L.f & 16)) {
          const [u, v] = [((L.y[i] - L.y[i - 1]) / l) * (L.w / 2), (-(L.x[i] - L.x[i - 1]) / l) * (L.w / 2)],
            high = Math.max(...[[E, N], [E + u, N + v], [E - u, N - v]].map(([e, n]) => land.water(e, n) ?? -1e9)); // prettier-ignore
          if (l && top(i) < high + 0.02) found.wet.push([r1(E), r1(N), r2(high - top(i)), L.c, L.f || 0]);
        }
        const q = (by[kind] ??= { n: 0, at: [] });
        q.n++;
        const yaw = Math.atan2(L.x[i] - L.x[i - 1], L.y[i] - L.y[i - 1]);
        if (q.at.length < 3) q.at.push([r1(E), r1(N), r2(yaw), kind]);
        else if (rnd() < 3 / q.n) q.at[Math.floor(rnd() * 3)] = [r1(E), r1(N), r2(yaw), kind];
      }
    }
  });
  for (const k in by) picks.push(...by[k].at);
  if (tiles % 50 === 0)
    console.error(tiles, 'of', mine.length, km.toFixed(0), 'km', found.step.length, found.steep.length, found.wet.length);
}
for (const [q, L] of ends) {
  const [x, y] = q.split('_').map(Number),
    all = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) all.push(...(ends.get(x + i + '_' + (y + j)) || []));
  for (const p of L)
    for (const o of all)
      if (o !== p && (o[2] < p[2] || o[2] === p[2]) && Math.hypot(o[0] - p[0], o[1] - p[1]) < 0.4 && p[2] - o[2] > 0.3) found.step.push([r1(p[0]), r1(p[1]), r2(p[2] - o[2]), p[3], o[3], p[4], o[4], p[5] === o[5] ? '' : p[5] + '|' + o[5]]); // prettier-ignore
}
writeFileSync(out, JSON.stringify({ tiles, km, found, picks }));
console.log(
  `${tiles} tiles, ${km.toFixed(0)} km:`,
  Object.entries(found)
    .map(([k, v]) => k + ' ' + v.length)
    .join(', '),
  '; picks',
  picks.length,
);
process.exit(0);

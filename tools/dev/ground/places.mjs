// The places for robot.js, the most visited first: node tools/dev/ground/places.mjs OUT.json MOST ROADS.json ...   (ROADS: what roads.mjs wrote)
// Famous places, then what the stories use, then one of each kind of road from every tile and so on; nothing within 150 m of an earlier one
import { readFileSync, writeFileSync } from 'node:fs';
import { list } from '../../../js/th/list.js';
import { site } from '../../../js/th/site.js';
import { geo } from '../../../js/land/frame.js';
import story from '../../../js/play/missions/places.js';
const [out, most, ...roads] = process.argv.slice(2),
  all = [],
  RAD = Math.PI / 180,
  seen = new Map(),
  add = (E, N, yaw, kind) => {
    const a = Math.floor(E / 150),
      b = Math.floor(N / 150);
    if (all.length >= +most) return;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const q of seen.get(a + i + '_' + (b + j)) || []) if (Math.hypot(q[0] - E, q[1] - N) < 150) return;
    const k = a + '_' + b;
    (seen.get(k) || seen.set(k, []).get(k)).push([E, N]);
    all.push([+E.toFixed(1), +N.toFixed(1), +(yaw || 0).toFixed(2), kind]);
  };
for (const p of list) {
  const a = p.arrive;
  if (a && a.of === p.id && a.x !== undefined) add(...site(p).toCountry(a.x, a.z), (a.yaw || 0) * RAD, 'place');
  else add(...geo(p.lon, p.lat), 0, 'place');
}
for (const [E, N, kind, yaw] of Object.values(story)) if (!/air|roof|water|rail/.test(kind)) add(E, N, (yaw || 0) * RAD, 'story');
const picks = roads.flatMap((f) => JSON.parse(readFileSync(f, 'utf8')).picks);
let seed = 11;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
for (let i = picks.length - 1; i > 0; i--) {
  const j = Math.floor(rnd() * (i + 1));
  [picks[i], picks[j]] = [picks[j], picks[i]];
}
// the kinds in turns, so that any beginning of the list has something of everything
const by = {};
for (const p of picks) (by[p[3]] ??= []).push(p);
for (let k = 0; all.length < +most && Object.values(by).some((l) => l[k]); k++)
  for (const l of Object.values(by)) if (l[k]) add(...l[k]);
writeFileSync(out, JSON.stringify(all));
const n = {};
for (const p of all) n[p[3]] = (n[p[3]] || 0) + 1;
console.log(all.length, 'places', n);

// People at the stations (js/th/transit/waiting.js): off the track, at real doors, in time.   node tools/test/transit-waiting.mjs
import { readFile } from 'node:fs/promises';
import { readLines } from '../../js/th/transit/lines.js';
import {
  waiters,
  leavers,
  doors,
  standing,
  begins,
  calling,
  deck,
  onward,
  queue,
  sideOf,
  spot,
  HALF,
  WIDE,
} from '../../js/th/transit/waiting.js';
import { readWater, HEAD } from '../../js/th/transit/water.js';
const base = new URL('../../js/th/transit/data/', import.meta.url);
const read = async (f) => {
  const b = await readFile(new URL(f, base));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};
let bad = 0,
  stops = 0,
  people = 0,
  none = 0,
  short = 0;
const fault = (...a) => (bad++ < 20 && console.log('  FAULT', ...a), 1),
  ids = new Set();
for (const l of await readLines(read)) {
  if (l.city) continue;
  await l.load(read);
  for (const q of l.stations.filter((_, i) => i % 7 === 3 || q0(_))) {
    for (const a of l.arrivals(q, 5e6 + 7, 4)) {
      if (l.kindOf(a.no) === 'freight') continue;
      const T = 5e6 + 7 + a.in,
        m = sideOf(q, a.way);
      let is = null;
      for (let x = -5; x < 15 && !is; x++) is = standing(q, T + x).find((b) => b.no === a.no && b.way === a.way);
      if (!is) { fault(l.id, q.en, 'does not stand there', a.no, a.way, is); continue; } // prettier-ignore
      stops++;
      const D = doors(q, a.no, a.way, is.s);
      if (!D.length) none++;
      const goes = onward(q, a.no, a.way, T + 5),
        last = l.stations[a.way > 0 ? l.stations.length - 1 : 0] === q;
      if (goes && last) fault(l.id, q.en, 'goes on?', goes);
      let long = 0;
      while (long < 60 && Math.abs(l.where(a.no, a.way, T + long + 4)?.[1] ?? 1) < 0.03) long++;
      for (const p of waiters(q, a.no, a.way, 12)) {
        people++;
        if (ids.has(p.id)) fault('twice', p.id);
        ids.add(p.id);
        if (p.z < 0.9 || p.z > WIDE(q.rank) || Math.abs(p.x) > HALF(q.rank)) fault(l.id, q.en, 'beside the platform', p);
        const d = Math.min(...D.map((x) => Math.abs(x - p.x)));
        if (goes && D.length && p.off + (d + p.z) / p.pace > long) short++;
      }
      for (const p of leavers(q, a.no, a.way, 12, 1, is.s)) {
        people++;
        for (const [x, z] of p.path)
          if (z < 0.5 || z > WIDE(q.rank) || Math.abs(x) > HALF(q.rank)) fault(l.id, q.en, 'walks off it', x, z);
      }
      const [e, n] = spot(q, m, 0, 1),
        r = l.course.near?.(e, n);
      if (r && Math.abs(r.d ?? 9) < 1.6) fault('on the track', q.en);
    }
    for (const d of l.departures(q, 5e6, 2)) if ((begins(q, d.no, d.way, 5e6) !== null) !== (l.stations[d.way > 0 ? 0 : l.stations.length - 1] === q)) fault(l.id, q.en, 'begins?'); // prettier-ignore
  }
}
function q0(q) {
  return q.rank <= 1;
}
// ---- the piers ----
const boats = await readWater(read);
let calls = 0,
  on = 0;
for (const v of boats) {
  if (v.kind === 'car') continue;
  for (const q of v.stations) {
    const seen = new Set();
    let last = null;
    for (let t = 5e6; t < 5e6 + Math.min(3000, v.round); t += 1.7) {
      const { lies, next } = calling(q, t);
      for (const a of lies) {
        // whoever lies there was the next one to come
        const key = `${a.no}:${a.way}`;
        if (!seen.has(key)) (calls++, seen.add(key));
        if (a.since < 1.7 && !a.end && last && last !== key && !lies.some((b) => b !== a))
          fault(v.id, q.en, 'came unexpected', key, last);
        const w = v.where(a.no % v.boats, t);
        if (!w) fault(v.id, q.en, 'is not there');
      }
      last = next && `${next.no}:${next.way}`;
      if (next) on += queue(q, next.no, next.way, 12).length && 1;
    }
    for (const p of queue(q, 3, 1, 12))
      if (Math.abs(p.x) > 10.5 || p.z < 0.6 || p.z > HEAD - 1.7) fault(v.id, q.en, 'beside the pontoon', p);
    const [e, n] = deck(q, 0, 0),
      far = Math.hypot(e - q.E, n - q.N);
    if (q.own && far > 6) fault(v.id, q.en, 'the pontoon is not where the boat lies', far.toFixed(1));
  }
}
if (!calls || !on) fault('no boats');
console.log(`${calls} boats at piers`);
console.log(`${stops} stops, ${people} people, ${none} without a door at the platform, ${short} too late for the train`);
console.log(bad ? `${bad} faults` : 'all well');
process.exit(bad ? 1 : 0);

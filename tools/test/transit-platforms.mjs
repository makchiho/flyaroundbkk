// Where a road crosses the line at a station the platform makes room for it: nothing solid of the station stands in the road, there is still a platform
// to get off at, and nobody waits in the road.   node tools/test/transit-platforms.mjs
import { readFile } from 'node:fs/promises';
import { readLines } from '../../js/th/transit/lines.js';
import { station, DEEP } from '../../js/th/transit/places.js';
import { cuts, ground, long, waiters, doors } from '../../js/th/transit/waiting.js';
const base = new URL('../../js/th/transit/data/', import.meta.url),
  read = async (f) => {
    const b = await readFile(new URL(f, base));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  };
let bad = 0,
  all = 0,
  cut = 0,
  short = [];
const fail = (...a) => bad++ < 25 && console.log('FAIL', ...a),
  Q = [0, 0, 0, 0, 0];
const text = () => [0, 0, 1, 1, 3];
for (const l of await readLines(read)) {
  if (l.city) continue;
  await l.load(read);
  for (const q of l.stations) {
    all++;
    const C = cuts(q);
    if (!C.length) continue;
    cut++;
    const { P, mid } = ground(q),
      level = P.reduce((s, [a, b]) => s + b - a, 0);
    if (level < 24) short.push(`${l.id} ${q.en} ${level.toFixed(0)} m`);
    // the line is laid straight here, as the cuts are given along it
    const S = station(
        {
          rank: q.rank,
          side: -q.side,
          uv: [0, 0, 1, 1, 3],
          apart: l.apart(q.s),
          cuts: C,
          half: long(q),
          bend: (x) => [x, 0, 0, 0],
          seed: 1,
        },
        text,
      ),
      B = S.hard.boxes;
    for (const [s, deg, w] of l.cross) {
      if (w < 2.5 || Math.abs(s - q.s) > long(q) + 5) continue;
      let hits = 0,
        box;
      const a = (deg * Math.PI) / 180;
      for (let u = -14; u <= 14; u += 0.5)
        for (const v of [-w / 2, 0, w / 2])
          for (let i = 0; i < B.length; i += 7) {
            const x = s - q.s + u * Math.cos(a) - v * Math.sin(a) - B[i],
              z = -(u * Math.sin(a) + v * Math.cos(a)) - B[i + 1],
              c = Math.cos(B[i + 2]),
              d = Math.sin(B[i + 2]);
            if (Math.abs(x * c - z * d) < B[i + 3] && Math.abs(x * d + z * c) < B[i + 4] && B[i + 6] > 0.2) {
              hits++;
              box = Array.from(B.slice(i, i + 7), (v) => +v.toFixed(1));
            }
          }
      if (hits)
        fail(
          l.id,
          q.en,
          `in the road at ${(s - q.s).toFixed(0)}, ${deg} degrees, ${w} m wide, level ${P.map((p) => p.map((v) => v.toFixed(0)))}`,
          hits,
          box,
          mid,
        );
    }
    for (const no of [1, 2, 3])
      for (const way of [1, -1])
        for (const p of waiters(q, no, way, 12))
          if (!P.some(([a, b]) => p.x >= a && p.x <= b)) fail(l.id, q.en, 'waits in the road', p.x);
    if (Math.abs(mid) > long(q)) fail(l.id, q.en, 'house off the platform');
  }
}
void (Q, doors, DEEP);
console.log(`${all} stations, ${cut} with a road across; short ones: ${short.join(', ') || 'none'}`);
console.log(bad ? bad + ' faults' : 'all well');
process.exit(bad ? 1 : 0);

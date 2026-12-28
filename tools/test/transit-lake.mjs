// The floating train: node tools/test/transit-lake.mjs [--say]
// It runs from Bangkok to the lake behind the Pa Sak dam on the rails of others: nobody on them ever comes face to face with it or into it, it stands on the
// water every three hours each way for twenty minutes, and where trains pass each other there are two tracks.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert';
import { readLines, LAKE } from '../../js/th/transit/lines.js';
import { consist } from '../../js/th/transit/consist.js';
import { carried } from '../../js/th/transit/way.js';
const read = async (f) => {
  const b = await readFile(new URL('../../js/th/transit/data/' + f, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};
const by = Object.fromEntries((await readLines(read)).map((l) => [l.id, l])),
  { pasak, ubon, nongkhai, north, buayai } = by;
for (const l of [north, ubon, nongkhai, buayai, pasak]) await l.load(read);
if (process.argv.includes('--say'))
  for (const T of pasak.plan.tables)
    console.log(T.id, T.stops.filter((q) => q.s > 110000).map((q) => [q.station?.en, Math.round(q.s - 105487), q.meet, ...[T.S.findIndex((x) => Math.abs(x - q.s) < 0.6), T.S.findLastIndex((x) => Math.abs(x - q.s) < 0.6)].map((i) => Math.round(T.T[i] - 10800))].join(' ')).join('\n   ')); // prettier-ignore
const root = (l, s) => {
    for (let q; (q = l.same(s));) [l, s] = q;
    return [l, s];
  },
  len = (l, no, way) => consist(l, l.kindOf(no), no, way).len;
let worst = 0,
  hits = [],
  n = 0,
  stood = 0;
const lake = pasak.stations.find((q) => q.en === 'Pa Sak Lake');
assert(Math.abs(lake.s - LAKE - 105487.2) < 1 && carried(buayai, LAKE) === 'deck', 'no bridge there');
for (let t = 0; t < 21600; t += 7) {
  const T = [];
  for (const l of [north, ubon, nongkhai, buayai, pasak])
    l.each(t, 0, l.len, (no, way, k, s, v) => {
      const [r, x] = root(l, s);
      T.push({ l, no, way: way, r, x, half: len(l, no, way) / 2, apart: r.apart(x), v });
      if (l === pasak && Math.abs(s - lake.s) < 1 && v === 0) stood += 7;
    });
  for (const a of T)
    if (a.l === pasak)
      for (const b of T) {
        if (a === b || a.r !== b.r || (b.l === pasak && b.no === a.no && b.way === a.way)) continue;
        const gap = Math.abs(a.x - b.x) - a.half - b.half;
        // (the rails it shares with the north and the east: tools/test/transit-same.mjs)
        if (a.r === north || gap > 0 || (a.way !== b.way && Math.min(a.apart, b.apart) > 1.5)) continue;
        // the train that turns is one and the same
        if (b.l === pasak && a.way !== b.way && Math.abs(a.x - b.x) < 1 && a.v === 0 && b.v === 0) continue;
        n++;
        if (hits.length < 12) hits.push(`${t}: ${a.l.id} ${a.l.kindOf(a.no)} ${a.no} ${a.way} with ${b.l.id} ${b.l.kindOf(b.no)} ${b.no} ${b.way} on ${a.r.id} at ${Math.round(a.x)}, apart ${a.apart.toFixed(1)}`); // prettier-ignore
      }
}
assert(!n, `${n} times one in the other:\n` + hits.join('\n'));
assert(stood > 2 * 2 * 1150 && stood < 2 * 2 * 1300, 'stands on the lake for ' + stood / 4);
const d = pasak.departures(lake, 0, 4);
assert(d.length === 4 && new Set(d.map((q) => q.way)).size === 2, 'no way back from the lake');
assert(
  d.every((q) => ['Khok Salung', 'Krung Thep Aphiwat'].includes(q.train.to.en)),
  'where to? ' + d.map((q) => q.train.to?.en),
);
console.log(`all well: it stands on the lake ${Math.round(stood / 4 / 60)} minutes at a time, four times in six hours`);

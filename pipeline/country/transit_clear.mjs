// What js/th/transit/clear.js has to know beside the curves of the lines: where two tracks lie, how wide the stations are, and the ground of
// the airports. nice -n 10 node pipeline/country/transit_clear.mjs   (after transit_rail.py and transit_air.mjs)
import { readFileSync, writeFileSync } from 'node:fs';
import { readLines } from '../../js/th/transit/lines.js';
import { carried } from '../../js/th/transit/way.js';
const dir = new URL('../../js/th/transit/data/', import.meta.url),
  read = async (n) => {
    const b = readFileSync(new URL(n, dir));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
  },
  r = Math.round;
const rail = [];
for (const l of await readLines(read)) {
  if (l.city || l.joined) continue;
  await l.load(read);
  const { bare = 1e9, gone = [] } = l.hand;
  rail.push({
    id: l.id,
    at: l.at,
    n: l.n,
    box: l.box.map(r),
    pairs: l.pairs.map(([a, b, d]) => [r(a), r(b), +d.toFixed(2)]),
    not: [...(l.tunnel || []).map(([a, b]) => [r(a), r(b)]), ...(l.shares ? [[0, r(l.shares[1])]] : []), ...(bare < 1e9 ? [[r(bare), 1e9]] : [])],
    // place, how far to both ends, metres to the left and right that are platform, and then the depth and half length of the house
    stations: l.stations
      .filter((q) => !gone.includes(q.en))
      .map((q) => {
        const k = q.rank,
          deck = carried(l, q.s) === 'deck',
          half = k <= 1 ? 125 : k <= 2 ? 110 : k <= 4 ? 75 : 28,
          wide = k <= 2 ? 8.5 : k <= 4 ? 6.4 : 3.2,
          d = l.apart(q.s) + 1.56,
          other = d > 2.56 && k <= 4 ? d + (k <= 2 ? 5 : 3) : 0,
          house = deck || l.hand.plain?.includes(q.en) || k > 4 ? 0 : k <= 2 ? 12 : 8,
          sides = q.side > 0 ? [d + wide, other, house, 0] : [other, d + wide, 0, house];
        return [r(q.s), half, ...sides.map((v) => +v.toFixed(1)), k <= 2 ? 25 : 14, deck ? 1 : 0];
      }),
  }); // prettier-ignore
}
const air = JSON.parse(new TextDecoder().decode(await read('air.json'))).map((f) => {
  const flat = (L) => L.map((v) => r(v / 10)); // from the airport's own point
  return { E: f.E, N: f.N, runs: f.runs.map((q) => [...flat([...q.a, ...q.b]), q.w]), taxi: f.taxi.map(flat), apron: f.apron.map(flat) }; // prettier-ignore
});
writeFileSync(new URL('clear.json', dir), JSON.stringify({ rail, air }));
console.log(rail.length, 'lines', air.length, 'airports', (JSON.stringify({ rail, air }).length / 1024).toFixed(0), 'kB');

// "Skip the wait" needs a train that has left the station and is still under way: there must be one at every station of a city line but the last,
// at every hour of its day. Once the look back went so far that all it found had long arrived, and nobody was ever offered to skip anything.
//   node tools/test/transit-skip.mjs
import { readFile } from 'node:fs/promises';
import { readLines } from '../../js/th/transit/lines.js';
const src = await readFile(new URL('../../js/th/transit/ride.js', import.meta.url), 'utf8'),
  back = Number(src.match(/departures\(p, t - \(l\.city \? (\d+)/)[1]),
  read = async (n) => {
    const b = await readFile(new URL('../../js/th/transit/data/' + n, import.meta.url));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
  },
  decks = JSON.parse(new TextDecoder().decode(await read('decks.json')));
let asked = 0,
  none = 0,
  late = 0; // seconds since the oldest of them left
for (const l of (await readLines(read)).filter((l) => l.city)) {
  await l.load(read);
  l.tracks(decks[l.id]);
  for (const way of [1, -1])
    for (const q of way > 0 ? l.stations.slice(0, -1) : l.stations.slice(1))
      for (let h = 0; h < 24; h += 1.7) {
        const t = 31262400 + h * 3600;
        if (!l.departures(q, t, 4).some((d) => d.way === way && d.at - t < 900)) continue; // the line sleeps
        asked++;
        const r = l.departures(q, t - back, 40).filter((d) => d.way === way && d.at < t - 20).reverse().find((d) => l.where(d.no, way, t)); // prettier-ignore
        if (!r) none++;
        else late = Math.max(late, t - r.at);
      }
}
console.log(
  `${asked} waits on the lines of the city, ${none} with nothing to skip to, the longest gone left ${Math.round(late)} s before`,
);
if (!asked || none > asked * 0.06 || late > 700) {
  console.error('FAIL: too many');
  process.exit(1);
}

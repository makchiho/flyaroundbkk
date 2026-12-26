// Where a railway line of js/th/transit runs in the metres of a place, and its stations near there:
//   node tools/dev/gulf/line.mjs south hua-hin 221000 221500 20
import { readFileSync } from 'node:fs';
const root = new URL('../../../js/th/', import.meta.url),
  { readLines } = await import(new URL('transit/lines.js', root)),
  { site } = await import(new URL('site.js', root));
const read = async (name) => new Uint8Array(readFileSync(new URL('transit/data/' + name, root))).buffer;
const [id, name, from, to, step = 20] = process.argv.slice(2),
  line = (await readLines(read)).find((l) => l.id === id),
  { place } = await import(new URL(name + '/place.js', root)),
  P = site(place),
  p = [0, 0, 0, 0, 0];
await line.load(read);
for (let s = +from; s <= +to; s += +step) {
  line.course.at(s, p);
  const [x, z] = P.toPlace(p[0], p[1]);
  console.log(`s ${s}  x ${x.toFixed(2)}  z ${z.toFixed(2)}`);
}
for (const q of line.stations) if (q.s > +from - 500 && q.s < +to + 500) console.log('station', q.en, 's', q.s, 'side', q.side);

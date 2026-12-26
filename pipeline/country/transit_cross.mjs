// The railways as plain lines for transit_cross.py, only where they lie on the ground: node pipeline/country/transit_cross.mjs > lines.json
import { readFile } from 'node:fs/promises';
import { readLines } from '../../js/th/transit/lines.js';
import { carried } from '../../js/th/transit/way.js';
const base = new URL('../../js/th/transit/data/', import.meta.url),
  read = async (f) => {
    const b = await readFile(new URL(f, base));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  };
const out = [];
for (const l of await readLines(read)) {
  if (l.city) continue;
  await l.load(read);
  let run = null;
  for (let s = l.shares ? l.shares[1] : 0; s <= l.len; s += 10) {
    const [E, N] = l.course.at(s, []);
    if (carried(l, s) !== 'bank') {
      run = null;
      continue;
    }
    if (!run) out.push((run = { id: l.id, s, P: [] }));
    run.P.push([+E.toFixed(2), +N.toFixed(2)]);
  }
}
console.log(JSON.stringify(out));

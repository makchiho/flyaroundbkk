// node tools/dev/transit/parts.mjs : where lines leave the rails of another, and how they do: metres beside it, and how far its tracks lie apart
import { readFile } from 'node:fs/promises';
import { readLines } from '../../../js/th/transit/lines.js';
const read = async (f) => {
  const b = await readFile(new URL('../../../js/th/transit/data/' + f, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};
const L = (await readLines(read)).filter((l) => !l.city);
for (const l of L) await l.load(read);
const P = [0, 0, 0, 0, 0];
// the foot of a point on a line, near s: [metres along, metres to the left]
const foot = (l, s, E, N) => {
  for (let k = 0; k < 12; k++) {
    l.course.at(s, P);
    s += (E - P[0]) * P[2] + (N - P[1]) * P[3];
  }
  return [s, (N - P[1]) * P[2] - (E - P[0]) * P[3]];
};
for (const l of L)
  for (const [a, b, o, d] of l.on || [])
    for (const [end, out] of [
      [a, -1],
      [b, 1],
    ]) {
      // prettier-ignore
      if (end < 1 || end > l.len - 1) continue;
      const row = [-60, -20, 0, 20, 40, 60, 80, 120, 160, 240, 400].map((k) => {
        l.course.at(end + out * k, P);
        const [s, left] = foot(o, end + out * k + d, P[0], P[1]);
        return `${k}:${left.toFixed(1)}(${l.apart(end + out * k).toFixed(1)}|${o.apart(s).toFixed(1)})`;
      });
      console.log(l.id, 'on', o.id, end, out > 0 ? 'parts' : 'joins', l.stations.reduce((x, q) => (Math.abs(q.s - end) < Math.abs(x.s - end) ? q : x)).en, row.join(' ')); // prettier-ignore
    }

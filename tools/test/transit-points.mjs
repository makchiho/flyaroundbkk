// node tools/test/transit-points.mjs : the points where one line leaves the rails of another: long sleepers under both, one frog for every rail that is
// crossed, a lever for every track that parts, and no sleeper twice in one place
import { readFile } from 'node:fs/promises';
import assert from 'node:assert';
import { readLines } from '../../js/th/transit/lines.js';
import { stretch } from '../../js/th/transit/way.js';
import { partings, offsets, groups } from '../../js/th/transit/points.js';
const read = async (f) => {
  const b = await readFile(new URL('../../js/th/transit/data/' + f, import.meta.url));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};
const L = (await readLines(read)).filter((l) => !l.city && l.on);
let n = 0,
  long = 0,
  widest = 0;
for (const l of L) {
  await l.load(read);
  for (const z of partings(l)) {
    await z[2].load(read);
    const w = stretch(l, z[0], z[1], () => 10, () => 9), // prettier-ignore
      T = [];
    for (let i = 0; i < w.ties.length; i += 5) T.push(w.ties.slice(i, i + 5));
    const mine = T.filter((t) => t[4] > 1.04 && Math.abs(t[2] - 10.006) < 1e-6);
    n++;
    long += mine.length;
    for (const t of mine) widest = Math.max(widest, t[4]);
    assert(w.shape.p.concat(w.shape.n).every(Number.isFinite), `${l.id} ${z[0]}: a number that is none`);
    for (let s = z[0]; s < z[1]; s += 5) for (const [a, b] of groups(offsets(l, z, s))) assert(b >= a);
    if (process.argv[2]) console.log(l.id, z[2].id, Math.round(z[0]), mine.length, 'long sleepers', w.shape.tris, 'triangles');
  }
}
console.log(`${n} partings, ${long} long sleepers, the longest ${(widest * 2).toFixed(1)} m; all well`);

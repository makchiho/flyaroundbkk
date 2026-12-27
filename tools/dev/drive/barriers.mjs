// how long the barriers of level crossings are down, with the trains of every line that shares the track: node tools/dev/drive/barriers.mjs [E N radius]
import { readFile } from 'node:fs/promises';
import { readLines } from '../../../js/th/transit/lines.js';
import { what, shut } from '../../../js/th/transit/barrier.js';
const base = new URL('../../../js/th/transit/data/', import.meta.url),
  [E = 0, N = 0, R = 12000] = process.argv.slice(2).map(Number),
  read = async (f) => {
    const b = await readFile(new URL(f, base));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  },
  lines = (await readLines(read)).filter((l) => !l.city),
  P = [0, 0, 0, 0],
  out = [];
for (const l of lines) await l.load(read);
for (const l of lines)
  for (let i = 0; i < l.cross.length; i++) {
    const q = what(l, i);
    l.course.at(q.s, P);
    if (Math.hypot(P[0] - E, P[1] - N) > R || out.some((o) => Math.hypot(o[2] - P[0], o[3] - P[1]) < 12)) continue;
    const kin = l.kin(q.s);
    let n = 0,
      run = 0,
      most = 0;
    for (let t = 0; t < 7200; t++) {
      const s = shut(kin, q.s, 5e6 + t);
      run = s.down > 0.02 || s.red ? run + 1 : 0;
      n += run > 0;
      most = Math.max(most, run);
    }
    out.push([n / 72, most, Math.round(P[0]), Math.round(P[1]), q.rank, kin.length]);
  }
out.sort((a, b) => b[0] - a[0]);
console.log(
  `${out.length} crossings; shut more than 30 % of the time: ${out.filter((o) => o[0] > 30).length}, more than half: ${out.filter((o) => o[0] > 50).length}`,
);
for (const o of out.slice(0, 14))
  console.log(`  ${o[0].toFixed(0)} % shut, longest ${o[1]} s, at ${o[2]},${o[3]}, street rank ${o[4]}, ${o[5]} lines`);

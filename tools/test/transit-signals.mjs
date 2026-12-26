// Level crossings and signals: no train crosses an open road or passes a red light.   node tools/test/transit-signals.mjs [-v]
import { readFile } from 'node:fs/promises';
import { readLines } from '../../js/th/transit/lines.js';
import { what, shut, passage } from '../../js/th/transit/barrier.js';
import { posts, aspect } from '../../js/th/transit/lights.js';
import { crossing, GATES } from '../../js/th/transit/gates.js';
const base = new URL('../../js/th/transit/data/', import.meta.url),
  loud = process.argv.includes('-v'),
  T0 = 5e6;
const read = async (f) => {
  const b = await readFile(new URL(f, base));
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
};
let bad = 0,
  crossings = 0,
  guarded = 0,
  signals = 0,
  open = 0,
  asked = 0;
const fault = (...a) => bad++ < 30 && console.log('  FAULT', ...a);
for (const l of await readLines(read)) {
  if (l.city) continue;
  await l.load(read);
  const n = l.cross.length;
  for (let i = 0; i < n; i++) (crossings++, (guarded += what(l, i).guarded));
  for (const k of n ? new Set([Math.floor(n / 3), Math.floor(n * 0.7)]) : []) {
    const s = l.cross[k][0];
    let closed = 0;
    for (let t = 0; t < 7200; t += 0.5) {
      const q = shut([l], s, T0 + t);
      closed += q.down > 0.5;
      if (q.train && q.down < 0.99) fault(l.id, 'crossing', k, 'open with a train on it at', t);
    }
    if (loud) console.log(l.id, 'crossing', k, 'shut', (closed / 144).toFixed(1) + ' %');
    if (closed / 144 > 30) fault(l.id, 'crossing', k, 'nearly always shut');
  }
  const P = posts(l);
  signals += P.length;
  P.forEach((p, i) => {
    if (i % 5) return;
    for (let t = 0; t < 900; t += 20) (asked++, (open += aspect(l, p, T0 + t) !== 'red'));
    l.each(T0, p.s - 60000, p.s + 60000, (no, way) => {
      const w = way === p.way && passage(l, no, way, p.s);
      if (w && aspect(l, p, w[0] - 1) === 'red') fault(l.id, no, 'passes the red light at', p.s);
    });
  });
}
const T = () => [0, 0, 1, 1, 3];
for (const q of [
  { turn: 1.57, w: 7, rank: 3 },
  { turn: 0.6, w: 4, rank: 1 },
  { turn: 2, w: 14, rank: 5, hut: 4 },
])
  // prettier-ignore
  if (crossing({ apart: 2.1, foot: -0.6, guarded: q.rank > 2, hut: 0, ...q }, T).tris > 6000) fault('a heavy crossing', q);
for (const k in GATES) {
  const n = [0, 1, 2].map((l) => GATES[k].make(l, T).tris);
  if (loud) console.log(k, n);
  if (n[0] > 1500 || n[1] > n[0] || n[2] > n[1]) fault(k, 'triangles', n);
}
console.log(
  `${crossings} crossings, ${guarded} guarded; ${signals} signals, open ${((100 * open) / asked).toFixed(1)} % of the time`,
);
console.log(bad ? `${bad} faults` : 'all well');
process.exit(bad ? 1 : 0);

// Moving stairs (js/th/transit/stairs.js) carry whoever stands on them from end to end and nobody else, and the boards of the great terminal
// (timeboard.js) tell the truth: every train on them stands there and leaves when they say.
//   node tools/test/transit-stairs.mjs
import { readFile } from 'node:fs/promises';
import { strips, carrier } from '../../js/th/transit/stairs.js';
import { PACE } from '../../js/th/transit/steps.js';
import { rows } from '../../js/th/transit/timeboard.js';
import { readLines } from '../../js/th/transit/lines.js';
import { O as AT } from '../../js/lm/aphiwat/plan.js';
let bad = 0;
const fail = (...a) => (bad++, console.log('FAIL', ...a)),
  file = (f) => readFile(new URL('../../js/th/transit/data/' + f, import.meta.url)),
  read = async (f) => {
    const b = await file(f);
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  };
const L = JSON.parse(await file('halls.json')),
  O = { x: 0, z: 0 };
let n = 0;
const all = new Map([...strips(...AT, []), ...L.flatMap((o) => strips(o.E, o.N, [o]))].map((g) => [g.join(), g]));
for (const g of all.values()) {
  const [e0, n0, h0, e1, n1, h1, wide, hand] = g,
    l = Math.hypot(e1 - e0, n1 - n0),
    [x, y] = [(e1 - e0) / l, (n1 - n0) / l];
  if (Math.abs(l / (h1 - h0) - 1.72) > 0.08) fail('too steep or too flat', g);
  for (const up of [true, false]) {
    n++;
    const right = (up ? -hand : hand) * wide * 0.5,
      body = { mode: 'foot' },
      go = carrier({ play: { mode: 'foot' }, walk: { body }, O, list: () => [g] }),
      put = (s, r) => Object.assign(body, { x: e0 + x * s + y * r, z: -(n0 + y * s - x * r) }),
      along = () => (body.x - e0) * x + (-body.z - n0) * y;
    put(up ? 0.1 : l - 0.1, right);
    let t = 0;
    for (; t < 90 && along() > 0 && along() < l; t += 1 / 60) ((body.y = h0 + ((h1 - h0) * along()) / l), go(1 / 60));
    if (up ? along() < l : along() > 0) fail('does not arrive', up, g);
    if (Math.abs(t - (l - 0.1) / PACE / (l / Math.hypot(l, h1 - h0))) > 0.5) fail('at another pace', t);
    // beside them, and on the floor below, nobody moves
    for (const [s, r, h] of [
      [l / 2, wide + 0.3, (h0 + h1) / 2],
      [l * 0.8, right, h0],
    ]) {
      put(s, r);
      body.y = h;
      const was = body.x;
      go(1 / 60);
      if (body.x !== was) fail('carries who does not stand on it', g);
    }
  }
}
for (const o of L) if (strips(o.E, o.N, [o]).length < 2) fail(o.en, 'has no stairs');
// the boards: whatever hour it is, eight trains in order, each of which stands at the station and leaves within that minute
const lines = (await readLines(read)).filter((l) => l.stations.some((q) => q.en === 'Krung Thep Aphiwat'));
for (const l of lines) await l.load(read);
let shown = 0;
for (let t = 1e6; t < 1e6 + 86400; t += 5377) {
  const R = rows(lines, t);
  let last = -1;
  if (R.length !== 8) fail('trains on the board', R.length);
  for (const [min, , to, track] of R) {
    const m = min === 'ออก Now' ? 0 : +min;
    shown++;
    if (m < last) fail('not in order', R);
    last = m;
    if (track !== '6' && track !== '7') fail('leaves from track', track);
    const goes = lines.some((l) => {
      const q = l.stations.find((s) => s.en === 'Krung Thep Aphiwat'),
        there = (at) => {
          const S = new Map();
          l.each(at, q.s - 400, q.s + 900, (no, way, k, x) => l.train(no, way).to?.en === to && S.set(no + ':' + way, x));
          return S;
        },
        a = there(t + m * 60 - 2),
        b = there(t + m * 60 + 95);
      return [...a].some(([k, x]) => x < q.s + 250 && !(b.get(k) < x + 100));
    });
    if (!goes) fail('does not leave when the board says', min, to);
  }
}
console.log(bad ? bad + ' faults' : `all well: ${n} moving stairs, ${shown} trains on the boards`);
process.exit(bad ? 1 : 0);

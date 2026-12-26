// Together in one train or boat: the number of a carriage means the same to everybody, and whoever walks about in there is shown walking, at
// 100 km/h and over a bad line. No page, no server.   node tools/test/online-aboard.mjs
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { page } from './online-page.mjs';
import { Teller, Track } from '../../js/play/online/track.js';
import { Out, In, writeMove, readMove, EMPTY, MODE, BIT } from '../../js/play/online/wire.js';
import { pipe } from './online-track.mjs';
import { dice } from '../../js/play/online/clock.js';
const G = await page(class { addEventListener() {} close() {} send() {} }), // prettier-ignore
  { transit, trains } = await G.trains(
    (n) => readFile(new URL('../../js/th/transit/data/' + n, import.meta.url)),
    ['south', 'maeklong', 'north'],
  ),
  { number, find, carrier } = await import('../../js/play/online/aboard.js');
carrier(0); // fetches what it needs
await new Promise((r) => setTimeout(r, 300));
let n = 0;
for (const t of [1000, 3e6, transit.time(), 6e8])
  // also years from now
  for (const l of transit.lines.filter((l) => l.course))
    l.each(t, 0, l.len, (no, way) => {
      const trip = trains.train(l, no, way);
      trip.parts.forEach((p, i) => {
        if (!p.model.walk || i > 31) return;
        const id = number(trip, i),
          q = find(id, t);
        assert(id === id >>> 0 && q, `no such train: ${trip.key} ${i}`);
        assert(q.part === i && q.trip.key === trip.key, `${trip.key} ${i} became ${q.trip.key} ${q.part}`);
        n++;
      });
    });
assert(n > 500);
console.log('ok  ', n, 'carriages of', transit.lines.filter((l) => l.course).length, 'lines found again by their number');

// up and down the aisle in a train at 28 m/s, 100 ms each way on both sides, 5 % lost
const rnd = (
    (k) => () =>
      dice(5, k++)
  )(1),
  out = { off: 0, worst: 0, frames: 0, back: 0, msgs: 0, bytes: 0, stood: 0 };
for (let run = 0; run < 12; run++) {
  const T = new Teller(),
    R = new Track(),
    line = pipe(rnd, 200, 40, 0.05),
    S = { ...EMPTY, mode: MODE.aboard, vE: 28, on: { id: 77, x: -6, y: 1.2, z: 0.05, yaw: 0 } };
  let want = 0,
    next = 0,
    dir = 1,
    was = null;
  const true_ = [];
  for (let t = 1e6, k = 0; k < 60 * 60; k++, t += 1000 / 60) {
    if (k > next) {
      want = rnd() < 0.45 ? 0 : 1.35;
      next = k + 60 * (1 + rnd() * 4);
      if (rnd() < 0.4) dir = -dir;
    }
    const x = S.on.x + (dir * want) / 60;
    if (Math.abs(x) > 8) dir = -dir;
    S.E += 28 / 60;
    S.on = { ...S.on, x: S.on.x + (dir * want) / 60, yaw: dir > 0 ? 0 : Math.PI };
    S.bits = want ? 0 : BIT.sits;
    true_.push([t, S.on.x]);
    const m = T.step(t, S, { d: 3, n: 1 });
    if (m) {
      const b = writeMove(new Out(), m).done();
      ((out.msgs += 1), (out.bytes += b.length + 2));
      line.put(t, b);
    }
    line.take(t, (b) => R.add(readMove(new In(b), t), t, 3));
    const s = R.step(t, 1 / 60, 3);
    if (!s?.on || k < 200) continue;
    // what it was at the time that is shown
    const at = true_[Math.max(0, true_.length - 1 - Math.round((t - s.t) / (1000 / 60)))][1],
      e = Math.abs(s.on.x - at),
      v = was === null ? 0 : (s.on.x - was) * 60;
    was = s.on.x;
    out.off += e;
    out.worst = Math.max(out.worst, e);
    out.frames++;
    out.late = (out.late ?? 0) + t - s.t;
    if (Math.abs(v) > 3.2) out.back++;
    assert(Math.abs(s.on.vx) < 6, `legs at ${s.on.vx.toFixed(1)} m/s`);
  }
}
console.log(`ok   walking about in a train: ${((out.off / out.frames) * 100).toFixed(1)} cm off on average, ${out.worst.toFixed(2)} m at worst, ${((out.back / out.frames) * 100).toFixed(2)} % of the pictures faster than one runs, ${(out.msgs / 720).toFixed(1)} messages, shown ${(out.late / out.frames).toFixed(0)} ms late, and ${(out.bytes / 720).toFixed(0)} bytes a second`); // prettier-ignore
// at worst: a message lost and sent again half a second later, just when somebody turned round
assert(out.off / out.frames < 0.12 && out.worst < 2.2 && out.back / out.frames < 0.01);
process.exit(0);

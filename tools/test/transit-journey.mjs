// The flights with a window seat (js/th/transit/journey.js): nobody jumps or spins but in the white, at most three minutes, and the ground is far enough
// away.   node tools/test/transit-journey.mjs [-v]
import { readFile } from 'node:fs/promises';
import assert from 'node:assert';
import { readAir } from '../../js/th/transit/air.js';
import * as J from '../../js/th/transit/journey.js';
const F = readAir(JSON.parse(await readFile(new URL('../../js/th/transit/data/air.json', import.meta.url), 'utf8')));
assert(J.TOTAL <= 180, 'too long: ' + J.TOTAL);
const turn = (a) => Math.abs(a - 2 * Math.PI * Math.round(a / (2 * Math.PI)));
let routes = 0,
  steep = 0,
  worst = 0;
for (const a of F)
  for (const b of J.flightsFrom(F, a)) {
    routes++;
    const [p, q] = J.unpack(F, J.pack(F, a, b));
    assert(p === a && q === b);
    let was = null;
    const no = 2000000 + routes;
    for (let s = -14; s < J.TOTAL + 10; s += 0.05) {
      const w = { ...J.where(a, b, no, J.starts(no) + s) };
      for (const k of ['E', 'N', 'h', 'a', 'pitch', 'roll', 'v']) assert(Number.isFinite(w[k]), `${a.id}-${b.id} ${k} at ${s}`);
      if (was && was.field === w.field && J.over(was.s) === J.over(w.s)) {
        const d = Math.hypot(w.E - was.E, w.N - was.N, w.h - was.h),
          v = ((w.v + was.v) / 2) * 0.05;
        assert(Math.abs(d - v) < 0.12 + v * 0.02, `${a.id}-${b.id} jumps ${d.toFixed(2)} for ${v.toFixed(2)} at ${s.toFixed(2)}`);
        assert(turn(w.a - was.a) < 0.006, `${a.id}-${b.id} spins at ${s.toFixed(2)}`);
        assert(Math.abs(w.pitch - was.pitch) < 0.006, `${a.id}-${b.id} nods at ${s.toFixed(2)}`);
        assert(Math.abs(w.roll - was.roll) < 0.012, `${a.id}-${b.id} rolls at ${s.toFixed(2)}`);
        steep = Math.max(steep, Math.abs(w.h - was.h) / 0.05);
      } else if (was) assert(J.white(was.s) > 0.98 && J.white(w.s) > 0.98, 'it jumps where one can see: ' + s);
      const up = w.h - w.field.top(w.E, w.N);
      assert(up > -0.05, `${a.id}-${b.id} in the ground at ${s.toFixed(1)}: ${up}`);
      if (w.stage === 'there') {
        const L = b.land,
          x = (w.E - L.a[0]) * L.ux + (w.N - L.a[1]) * L.uy;
        worst = Math.max(worst, x / L.len);
      }
      if (process.argv[2] === '-v' && routes === 1 && Math.round(s * 20) % 80 === 0)
        console.log(s.toFixed(0).padStart(4), w.stage.padEnd(6), up.toFixed(0).padStart(5), 'm', w.v.toFixed(0), 'm/s pitch', ((w.pitch * 180) / Math.PI).toFixed(1), 'roll', ((w.roll * 180) / Math.PI).toFixed(1), 'white', J.white(w.s).toFixed(2)); // prettier-ignore
      was = w;
    }
  }
assert(worst < 0.92, 'over the end of the runway: ' + worst);
console.log(`${routes} routes, ${J.TOTAL.toFixed(0)} s each; white from ${J.LOW.toFixed(0)} m, ground seen from ${J.BASE.toFixed(0)} m, clouds up to ${J.TOPS.toFixed(0)} m; at most ${steep.toFixed(1)} m/s up or down; stands after ${(worst * 100).toFixed(0)} % of the shortest runway`); // prettier-ignore

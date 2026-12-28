// Two players run into each other, each on a page of their own with the line between them: do both cars end up as they would in one world, is the
// crash counted once, does nobody hang in the other or jump about on the other's screen?   node tools/test/online-crash.mjs [-v] [--before]
import assert from 'node:assert/strict';
import { Rig } from '../../js/play/wheels.js';
import { SPECS } from '../../js/play/vehicles-specs.js';
import { Teller, Track } from '../../js/play/online/track.js';
import { Knocks, Answer, turn } from '../../js/play/online/crash.js';
import { EMPTY, MODE } from '../../js/play/online/wire.js';
const loud = process.argv.includes('-v'),
  before = process.argv.includes('--before'), // as it was: only the speed, without any of this
  { hypot, cos, sin, max, min, PI } = Math,
  T0 = 1.8e12;
let seed = 5;
Math.random = () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647);
const NO = { steer: 0, gas: 0, back: 0, kind: 'keys' };
class Page {
  constructor(id, x, z, a, v) {
    this.S = SPECS[id];
    this.rig = new Rig(this.S);
    this.rig.assist = 1;
    this.rig.place(x, 0.02, z, a);
    this.rig.body.v[0] = this.rig.body.R[0] * v;
    this.rig.body.v[2] = this.rig.body.R[2] * v;
    this.teller = new Teller();
    this.track = new Track();
    this.knocks = new Knocks();
    this.answer = new Answer();
    this.mail = [];
    this.hits = 0;
  }
  get v() {
    return this.rig.body.v;
  }
  // where the other one stands on my screen
  shown(now, dt) {
    const s = this.track.step(now, dt, 8);
    if (!s) return null;
    if (dt) this.answer.step(dt, now, s.vE, -s.vN);
    return {
      x: s.E + this.answer.x,
      z: -s.N + this.answer.z,
      a: PI / 2 - s.yaw + this.answer.a,
      vx: s.vE + this.answer.vx,
      vz: -s.vN + this.answer.vz,
    };
  }
}
// one: ms from page to page
function crash({ a, b, one, apart = false }) {
  const A = new Page(...a),
    B = new Page(...b),
    two = [A, B],
    dt = 1 / 60,
    kinks = [];
  let seen = [null, null],
    meet = null;
  for (let i = 0; i < 60 * 7; i++) {
    const now = T0 + i * dt * 1000;
    two.forEach((p, k) => {
      const q = two[1 - k],
        me = p.rig.body,
        yaw = PI / 2 - me.heading,
        msg = p.teller.step(
          now,
          { ...EMPTY, mode: MODE.drive, E: me.p[0], N: -me.p[2], y: 0, yaw, vE: me.v[0], vN: -me.v[2], vy: 0, turn: 0 },
          { d: 8 },
        );
      if (msg) q.mail.push([now + one, 'move', msg]);
    });
    two.forEach((p, k) => {
      const q = two[1 - k],
        m = p.S.mass;
      p.mail = p.mail.filter(([t, what, d]) => {
        if (t > now) return true;
        if (what === 'move') p.track.add(d, now, 8);
        else {
          const [x, z] = d,
            got = before ? ((l) => [x * l, z * l])(min(1, 4 / hypot(x, z))) : p.knocks.told('q', x, z, now);
          if (got) {
            const b = p.rig.body;
            if (before) ((b.v[0] += got[0]), (b.v[2] += got[1]));
            else {
              const P = b.at([(d[2] * p.S.size[0]) / 2, 0, (d[3] * p.S.size[1]) / 2]);
              b.hit([P[0], b.p[1], P[2]], got[0] * m, 0, got[1] * m);
            }
            p.hits++;
          }
        }
        return false;
      });
      const o = apart
          ? { x: q.rig.body.p[0], z: q.rig.body.p[2], a: q.rig.body.heading, vx: q.v[0], vz: q.v[2] }
          : p.shown(now, dt),
        [L, W, H] = q.S.size;
      if (o && !apart) {
        const was = seen[k];
        if (was) {
          const v = [(o.x - was.x) / dt, (o.z - was.z) / dt];
          if (was.v && meet !== null) kinks.push(hypot(v[0] - was.v[0], v[1] - was.v[1]) * dt);
          seen[k] = { x: o.x, z: o.z, v };
        } else seen[k] = { x: o.x, z: o.z };
      }
      const box = o && {
        ...{ x: o.x, z: o.z, a: o.a, vx: o.vx, vz: o.vz, hl: L / 2, hw: W / 2, y0: 0, y1: H, m: q.S.mass },
        hit(h) {
          meet ??= i;
          const x = h.jx / q.S.mass,
            z = h.jz / q.S.mass;
          if (apart) return void q.rig.body.hit([h.x, q.rig.body.p[1], h.z], h.jx, 0, h.jz);
          if (!x && !z) return;
          if (!before) {
            p.knocks.mine('q', -h.jx / m, -h.jz / m, now);
            p.answer.knock(x, z, now, one * 2 + (p.track.delay ?? 200), turn(x, z, h.x - o.x, h.z - o.z, L, W));
          }
          const c = cos(o.a),
            s = sin(o.a),
            cl = (v) => max(-1, min(1, v));
          const along = cl((((h.x - o.x) * c - (h.z - o.z) * s) * 2) / L),
            side = cl((((h.x - o.x) * s + (h.z - o.z) * c) * 2) / W);
          // the first at once, the next added up, as js/play/online/net.js does it
          p.sum = p.sum ? [p.sum[0] + x, p.sum[1] + z, along, side] : [x, z, along, side];
        },
      };
      if (p.sum && now - (p.sent ?? 0) > 600) (q.mail.push([now + one, 'bump', p.sum]), (p.sum = null), (p.sent = now));
      const pass = !before && !apart && p.knocks.passes('q', now);
      p.rig.step(dt, NO, {
        wet: 0,
        ground: () => ({ y: 0, nx: 0, ny: 1, nz: 0, kind: 'asphalt' }),
        others: () => (box && !pass && !(apart && k) ? [box] : []) /* in one world the crash is worked out once */,
      });
    });
    if (meet !== null && i === meet + 48) A.after = [[...A.v], [...B.v]].map((v) => [v[0], v[2]]);
  }
  return {
    met: meet !== null,
    after: A.after,
    end: two.map((p) => [p.rig.body.p[0], p.rig.body.p[2], p.rig.body.heading]),
    kink: max(0, ...kinks),
    hits: A.hits + B.hits,
    sane: two.every((p) => [...p.rig.body.p, ...p.v].every(Number.isFinite)),
  };
}
const f = (x) => (x >= 0 ? ' ' : '') + x.toFixed(1);
let bad = 0;
for (const [what, a, b, off] of [
  ['into the back of one that stands, 50 km/h', ['sedan', -20, 0, 0, 14], ['sedan', 0, 0, 0, 0], 1.5],
  ['the same with a tuk-tuk in front', ['sedan', -20, 0, 0, 14], ['tuktuk', 0, 0, 0, 0], 1.5],
  ['head on, 40 km/h each', ['sedan', -20, 0, 0, 11], ['sedan', 20, 0, PI, 11], 1.5],
  ['into the side of one that drives by', ['sedan', -18, 0, 0, 12], ['hatch', 0, 18, PI / 2, 12], 0],
  ['one catches up with the other', ['suv', -30, 0.4, 0, 20], ['sedan', 0, 0, 0, 10], 1.5],
  [
    'into the tail from the side: it spins',
    ['sedan', -18, 0, 0, 12],
    ['sedan', 0, -1.4, PI / 2, 0],
    2.5,
  ] /* the tail that comes round may touch once more, on one page and not on the other */,
])
  for (const one of [25, 100, 180]) {
    const real = crash({ a, b, one, apart: true }),
      r = crash({ a, b, one }),
      d = [0, 1].map((k) => hypot(r.after[k][0] - real.after[k][0], r.after[k][1] - real.after[k][1]));
    const place = [0, 1].map((k) => hypot(r.end[k][0] - real.end[k][0], r.end[k][1] - real.end[k][1]));
    // nobody comes out of it with more than was there; corner against corner a finger's breadth decides, so there only that counts
    const force = (v) => v.reduce((s, [x, z]) => s + x * x + z * z, 0),
      ok = r.sane && r.met && (off ? max(...d) < off : force(r.after) < a[4] ** 2 + b[4] ** 2) && r.kink < 0.35;
    if (!ok) bad++;
    if (!ok || loud)
      console.log(ok ? 'ok  ' : 'BAD ', what.padEnd(44), `${one} ms`.padEnd(7), 'speeds after 0.8 s', r.after.flat().map(f).join(' '), '| one world', real.after.flat().map(f).join(' '), '| ends', place.map(f).join(' '), 'm off, largest step', r.kink.toFixed(2)); // prettier-ignore
  }
if (!before) assert.equal(bad, 0, `${bad} crashes that two pages would not see alike`);
console.log(before ? `${bad} of 18 crashes wrong` : 'ok   18 crashes between two pages end as in one world');

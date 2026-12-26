// Does it look smooth over a bad line? Two ends and a server in between, in made-up time: walkers, scooters, cars and a boat are told and shown
// over a link of 100 ms each way on both sides (200 ms from one to the other), 5 % of the packets lost and sent again as TCP does, with
// everything behind them waiting. Prints how far off and how jerky the picture is and how many messages it took.   node tools/test/online-track.mjs
import { Teller, Track } from '../../js/play/online/track.js';
import { Out, In, writeMove, readMove, EMPTY, MODE } from '../../js/play/online/wire.js';
import assert from 'node:assert';
const rng = (s) => () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
// movements as people make them: at 60 pictures a second, with a driver who turns, brakes, changes his mind
export const MOVERS = {
  walk: { top: 1.5, acc: 6, turn: 2.6, busy: 3, stop: 0.25 },
  run: { top: 5.5, acc: 8, turn: 2.4, busy: 2, stop: 0.12 },
  scooter: { top: 14, acc: 4, turn: 0.9, busy: 2.5, stop: 0.12 },
  car: { top: 22, acc: 3.2, turn: 0.6, busy: 3, stop: 0.1 },
  boat: { top: 12, acc: 1.2, turn: 0.35, busy: 5, stop: 0.05 },
};
export function mover(kind, seed) {
  const m = MOVERS[kind],
    r = rng(seed),
    s = { ...EMPTY, E: 1000 * r(), N: 1000 * r(), y: 0, mode: kind === 'walk' || kind === 'run' ? MODE.foot : MODE.drive };
  let v = 0,
    want = m.top * 0.7,
    w = 0,
    bend = 0,
    next = 0,
    a = 0;
  return (t, dt) => {
    if (t > next) {
      next = t + 1000 * (0.4 + r() * m.busy);
      want = r() < m.stop ? 0 : m.top * (0.35 + 0.65 * r());
      bend = r() < 0.45 ? 0 : (r() * 2 - 1) * m.turn;
    }
    a += (Math.max(-m.acc * 1.6, Math.min(m.acc, (want - v) * 3)) - a) * Math.min(1, dt * 6);
    v = Math.max(0, v + a * dt);
    if (want === 0 && v < 0.08) v = a = 0;
    w += (bend * Math.min(1, v) - w) * Math.min(1, dt * 5);
    s.yaw += w * dt;
    s.turn = w;
    s.vE = Math.sin(s.yaw) * v;
    s.vN = Math.cos(s.yaw) * v;
    s.E += s.vE * dt;
    s.N += s.vN * dt;
    s.y = Math.sin(s.E / 60) * 2;
    s.vy = (Math.cos(s.E / 60) / 30) * s.vE;
    return { ...s };
  };
}
// one direction of a TCP connection: in order, and what is lost comes after the time-out
export function pipe(r, one, jit, loss) {
  let last = 0;
  const q = [];
  return {
    put(t, x) {
      let d = one + r() * jit,
        rto = Math.max(200, one * 2 + 50);
      while (r() < loss) {
        d += rto;
        rto *= 2;
      }
      last = Math.max(last, t + d);
      q.push([last, x]);
    },
    take(t, f) {
      while (q.length && q[0][0] <= t) f(...q.shift().reverse());
    },
  };
}
export function run(kind, { d = 10, seconds = 240, one = 100, jit = 25, loss = 0.05, seed = 5, fps = 60, skew = 15 } = {}) {
  const r = rng(seed * 77 + 1),
    go = mover(kind, seed),
    teller = new Teller(),
    track = new Track(),
    up = pipe(r, one, jit, loss),
    down = pipe(r, one, jit, loss),
    truth = new Map(),
    T0 = 1.8e12;
  let n = 0,
    bytes = 0,
    worst = 0,
    back = 0,
    kink = 0,
    prev = null;
  const errs = [],
    jerks = [],
    delays = [],
    hist = [];
  for (let i = 0; i < seconds * fps; i++) {
    const t = T0 + (i * 1000) / fps,
      dt = 1 / fps,
      me = go(t, dt);
    hist.push({ t, E: me.E, N: me.N, vE: me.vE, vN: me.vN });
    if (hist.length > 400) hist.shift();
    const m = teller.step(t, me, { d });
    if (m) {
      const o = writeMove(new Out(), m).done();
      n++;
      bytes += o.length;
      up.put(t, o);
    }
    up.take(t, (o) => down.put(t, o));
    down.take(t, (o) => track.add(readMove(new In(o), t), t + skew, d));
    const s = track.step(t + skew, dt, d);
    if (!s || i < fps * 5) continue;
    // against the truth at the time that is shown
    const k = hist.findIndex((h) => h.t >= s.t - skew * 0);
    if (k < 1) continue;
    const a = hist[k - 1],
      b = hist[k],
      u = (s.t - a.t) / (b.t - a.t),
      e = Math.hypot(a.E + (b.E - a.E) * u - s.E, a.N + (b.N - a.N) * u - s.N);
    errs.push(e);
    delays.push(track.delay);
    if (prev) {
      const v = [(s.E - prev.E) / dt, (s.N - prev.N) / dt],
        sp = Math.hypot(b.vE, b.vN);
      if (prev.v) {
        const j = Math.hypot(v[0] - prev.v[0], v[1] - prev.v[1]) / dt; // the acceleration one sees
        jerks.push(j);
        kink = Math.max(kink, Math.hypot(v[0] - prev.v[0], v[1] - prev.v[1]) * dt);
      }
      // going backwards while it really goes forwards
      if (sp > 0.8 && v[0] * b.vE + v[1] * b.vN < -0.05 * sp) back++;
      prev = { E: s.E, N: s.N, v };
    } else prev = { E: s.E, N: s.N };
    worst = Math.max(worst, e);
  }
  const at = (a, p) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * p)];
  return { kind, d, perSec: n / seconds, bytes: bytes / n, mid: at(errs, 0.5), p95: at(errs, 0.95), worst, acc99: at(jerks, 0.99), accMax: at(jerks, 1), kink, back, delay: at(delays, 0.5), delay95: at(delays, 0.95) }; // prettier-ignore
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const f = (x) => String(Math.round(x * 100) / 100).padStart(7);
  for (const [name, o] of [
    ['good line: 30 ms, no loss', { one: 15, jit: 5, loss: 0 }],
    ['200 ms from one to the other, 5 % lost', {}],
    ['400 ms, 5 % lost', { one: 200, jit: 60 }],
  ]) {
    // prettier-ignore
    console.log('\n' + name + '\nwho       metres  msg/s  bytes   off: middle  95 %   most   acceleration 99 %  most   largest step   backwards   delay, middle  95 %'); // prettier-ignore
    for (const kind in MOVERS)
      for (const d of [10, 60, 300]) {
        const R = [1, 2, 3, 4].map((seed) => run(kind, { d, seed, seconds: 120, ...o })),
          m = (k) => R.reduce((a, x) => a + x[k], 0) / R.length,
          M = (k) => Math.max(...R.map((x) => x[k]));
        console.log(kind.padEnd(8), f(d), f(m('perSec')), f(m('bytes')), '    ', f(m('mid')), f(m('p95')), f(M('worst')), '         ', f(m('acc99')), f(M('accMax')), '    ', f(M('kink')), '    ', f(M('back')), '       ', f(m('delay')), f(m('delay95'))); // prettier-ignore
        // nobody is thrown about: no change of speed one could see as a jolt, and no walking backwards where it can be seen
        assert(M('kink') < 0.05, `${kind} at ${d} m jumps by ${M('kink')} m in one picture`);
        if (d < 100) assert(M('back') < 100 && m('acc99') < 45, `${kind} at ${d} m is jerky`);
        if (d === 10 && !name.startsWith('400')) assert(m('p95') < 0.25, `${kind} at ${d} m is ${m('p95')} m off`);
      }
  }
}

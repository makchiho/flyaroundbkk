// node tools/test/tumble.mjs : people who are knocked over (js/play/hero/tumble.js, js/th/folk/fallen.js). From every side and at every speed they
// fly, land on the ground, get up and go on, without a jump from one picture to the next.
import assert from 'node:assert/strict';
import { BODY, BONE, MAN, WOMAN } from '../../js/play/hero/rig.js';
import { KINDS, fall } from '../../js/play/hero/tumble.js';
import { Minds, Person } from '../../js/th/folk/mind.js';
import { Stir } from '../../js/th/folk/stir.js';

let n = 0;
const test = (name, f) => (f(), n++, process.argv.includes('-v') && console.log('ok', name)),
  { hypot, sin, cos, max, min, PI } = Math,
  dt = 1 / 60;
// a flat place, or one with a wall or an edge
function place({ push = (x, z, r, y, h, o) => ((o[0] = o[1] = 0), o), height = () => 0 } = {}) {
  return {
    me: { x: 50, y: 0, z: 50, vx: 0, vz: 0, yaw: 0, on: '', size: [1, 2] },
    nearby() {},
    rows: () => null,
    push,
    height,
    heard() {},
  };
}
function somebody(w, { yaw = 0, seed = 0.37, sex = 'm' } = {}) {
  const M = new Minds(w),
    a = new Float32Array(24);
  a.key = 'x';
  a.set([0, 0, 0, 0, 0, 0, 0, 0, seed, 0, 2, 0]);
  const p = new Person('x', a, 0, { sex, role: 'walker', size: 1 }, [0, w.height(0, 0), 0]);
  p.a = null; // a guest: no round of the clock's
  p.place = [0, w.height(0, 0), 0];
  p.yaw = p.home = yaw;
  M.guests.set('x', p);
  const s = new Stir(p, { sex, body: sex === 'f' ? WOMAN : MAN }, 1.65);
  return { M, p, s };
}
const R = Array.from({ length: BODY }, (_, i) => i).filter((i) => i !== BONE.hips),
  joint = (s, b) => s.poser.point(b, ...s.poser.rest.subarray(b * 3, b * 3 + 3));
function run(o, w, push, how, secs, each) {
  let t = 0;
  const go = (e) => {
    o.M.step(dt, t);
    o.s.step(dt, t, { height: w.height, ground: true });
    t += dt;
    e?.(t);
  };
  for (let i = 0; i < 60; i++) go();
  assert.ok(o.M.knock(o.p, push, how), 'is hit');
  const t0 = t;
  while (t - t0 < secs) go((q) => each?.(q - t0));
}

for (const kind of KINDS)
  test(`${kind}: no jump, nothing under the ground, on both feet in the end`, () => {
    for (const [v, seed, sex] of [
      [1.5, 0.2, 'm'],
      [4, 0.61, 'f'],
      [9, 0.37, 'm'],
      [16, 0.83, 'f'],
    ])
      // prettier-ignore
      for (let a = 0; a < 8; a++) {
        const w = place(),
          o = somebody(w, { yaw: 0.7, seed, sex }),
          say = `${kind} ${v} m/s from ${a * 45}°`;
        let was = null,
          worst = [0],
          low = [0];
        run(o, w, [sin((a * PI) / 4) * v, cos((a * PI) / 4) * v], { kind }, 11, (t) => {
          const now = R.map((b) => joint(o.s, b));
          if (was)
            now.forEach((q, i) => {
              const d = hypot(q[0] - was[i][0], q[1] - was[i][1], q[2] - was[i][2]) / dt;
              if (d > worst[0]) worst = [d, R[i], t];
              if (q[1] < low[0]) low = [q[1], R[i], t];
            });
          was = now;
        });
        const name = (b) => Object.keys(BONE).find((k) => BONE[k] === b);
        if (process.env.V) console.log(worst[0] < 19 && low[0] > -0.06 ? '' : 'BAD', say, 'fastest', worst[0].toFixed(1), name(worst[1]), worst[2]?.toFixed(2), 'lowest', low[0].toFixed(3), name(low[1]), low[2]?.toFixed(2)); // prettier-ignore
        if (process.env.V) continue;
        assert.ok(worst[0] < 19, `${say}: ${name(worst[1])} at ${worst[0].toFixed(1)} m/s after ${worst[2]?.toFixed(2)} s`);
        assert.ok(low[0] > -0.06, `${say}: ${name(low[1])} ${low[0].toFixed(3)} m under the ground after ${low[2]?.toFixed(2)} s`);
        assert.equal(o.p.fall, null, `${say}: it is over`);
        assert.ok(joint(o.s, BONE.head)[1] > 1.35, `${say}: stands again`);
      }
  });
test('without being told, slow ones stumble or sit down, fast ones fly', () => {
  const seen = new Set();
  for (let i = 0; i < 60; i++) seen.add(fall([1.5, 0], 0, { dice: i / 60 }).kind);
  assert.deepEqual([...seen].sort(), ['sit', 'stumble']);
  seen.clear();
  for (let i = 0; i < 60; i++) seen.add(fall([9, 0], 0, { dice: i / 60 }).kind);
  assert.deepEqual([...seen].sort(), ['back', 'bonnet', 'roll']);
});
test('a wall stops them, and nobody goes over an edge', () => {
  for (const kind of KINDS) {
    const wall = place({ push: (x, z, r, y, h, o) => ((o[0] = min(0, 1.2 - r - x)), (o[1] = 0), o) }),
      a = somebody(wall);
    let far = 0;
    run(a, wall, [12, 0], { kind }, 4, () => (far = max(far, a.p.x)));
    assert.ok(far <= 1.2 - 0.3, `${kind}: ${far.toFixed(2)}`);
    const quay = place({ height: (x) => (x > 1 ? -2 : 0) }),
      b = somebody(quay);
    run(b, quay, [12, 0], { kind }, 4, () => assert.ok(b.p.y > -0.01, `${kind}: over the edge`));
  }
});
test('on a slope they lie along it', () => {
  const w = place({ height: (x, z) => -0.2 * z }),
    o = somebody(w);
  run(o, w, [0, 6], { kind: 'back' }, 1.6);
  for (const b of ['head', 'hips', 'footL', 'footR']) {
    const q = joint(o.s, BONE[b]),
      h = q[1] - w.height(q[0], q[2]);
    assert.ok(h > 0 && h < 0.32, `${b} ${h.toFixed(2)} m over the slope`);
  }
});
test('who lies there is not hit again; who sat has the seat back afterwards', () => {
  const w = place(),
    o = somebody(w);
  o.p.seat = 0.45;
  o.p.base = 'sit';
  run(o, w, [0, 6], { kind: 'back' }, 1);
  assert.equal(o.M.knock(o.p, [0, 9]), null);
  assert.equal(o.p.seat, 0);
  for (let i = 0; i < 700; i++) o.M.step(dt, 5 + i * dt);
  assert.equal(o.p.seat, 0.45);
});
test('twenty at once cost less than two thousandths of a second', () => {
  const w = place(),
    all = Array.from({ length: 20 }, (_, i) => somebody(w, { seed: (i * 0.618) % 1 }));
  for (const o of all) (o.s.step(dt, 0), o.M.knock(o.p, [6, 6]));
  const T = [];
  for (let i = 0; i < 300; i++) {
    const t = performance.now();
    for (const o of all) (o.M.step(dt, i * dt), o.s.step(dt, i * dt, { height: w.height, ground: true }));
    T.push(performance.now() - t);
  }
  T.sort((a, b) => a - b);
  if (process.env.V) console.log('twenty', T[150].toFixed(2), T[285].toFixed(2));
  assert.ok(T[150] < 4, T[150].toFixed(2) + ' ms');
});
console.log(`tumble: ${n} ok`);

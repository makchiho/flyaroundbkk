// node tools/test/folkface.mjs [-v]: faces. Eyes rest on whoever is looked at, lids blink, the mouth moves with the words and is shut without them.
import assert from 'node:assert/strict';
import { Stir } from '../../js/th/folk/stir.js';
import { AT } from '../../js/th/folk/pose.js';
import { BONE } from '../../js/play/hero/rig.js';
import { mouthTime } from '../../js/play/missions/steps.js';
let n = 0;
const test = (name, f) => (f(), n++, process.argv.includes('-v') && console.log('ok', name));
const person = (more) => ({ x: 0, y: 0, z: 0, yaw: 0, speed: 0, go: 0, steps: 0, seed: 0.37, mood: 'plain', act: null, base: null, speak: 0, point: 0, rate: 1, seat: 0, place: [0, 0, 0], ...more }); // prettier-ignore
const stir = (p, tall = 1.7) => new Stir(p, { sex: 'f', body: {}, legs: {} }, tall);
const run = (s, secs, each, dt = 1 / 30) => {
  for (let t = 0; t < secs; t += dt) (s.step(dt, t), each?.(t, dt));
};
/** by how much, in radians, the eyes miss the point: to the side and up */
function miss(s, to) {
  const { P, p } = s,
    f = AT.face,
    h = AT.head,
    own = s.poser.toScene([0, s.poser.p[BONE.head * 3 + 1], 0])[1] + 0.07 * s.poser.scale,
    dx = to[0] - p.x,
    dz = to[2] - p.z,
    a = -Math.atan2(dx, -dz) + p.yaw,
    down = Math.atan2(own - to[1], Math.hypot(dx, dz));
  return [P[h + 2] + P[f + 4] * 0.45 - a, P[h] + P[f + 5] * 0.8 - down];
}

test('eyes rest on whoever is looked at, to the side, up and down, standing and sitting', () => {
  for (const seat of [0, 0.45])
    for (const to of [
      [0, 1.55, -1.5],
      [1, 1.6, -1.2],
      [-1.4, 1.3, -1],
      [0.3, 1.1, -1.4],
      [0.5, 1.75, -2],
    ]) {
      // prettier-ignore
      const s = stir(person({ eyes: to, seat }));
      let bad = 0,
        all = 0;
      run(s, 12, (t) => {
        if (t < 1.5) return;
        const [x, y] = miss(s, to);
        (all++, Math.hypot(x, y) > 0.14 && bad++);
      });
      assert.ok(bad / all < 0.25, `seat ${seat}, to ${to}: beside it ${bad} of ${all} pictures`);
    }
});
test('everybody blinks, shortly, and nobody stares', () => {
  for (const seed of [0.1, 0.5, 0.9]) {
    const s = stir(person({ seed, eyes: [0, 1.55, -1.5] }));
    let shut = 0,
      blinks = 0,
      was = false,
      all = 0;
    run(s, 40, () => {
      const now = s.face[0] > 0.6;
      (now && !was && blinks++, now && shut++, (was = now), all++);
    });
    assert.ok(blinks >= 5 && blinks <= 30, `${blinks} blinks in 40 s`);
    assert.ok(shut / all < 0.12, `shut for ${shut} of ${all}`);
  }
});
test('the mouth moves with the words, comes to rest with the last and stays shut without any', () => {
  const p = person({ eyes: [0, 1.55, -1.5] }),
    s = stir(p),
    open = [];
  run(s, 6, (t, dt) => {
    if (t < 1) return void assert.ok(s.face[1] < 0.1, 'open before the first word');
    if (t < 1 + dt) p.speak = 3;
    p.speak = Math.max(0, p.speak - dt);
    if (t < 3.9) open.push(s.face[1]);
    else if (t > 4.7) assert.ok(s.face[1] < 0.1, `open ${s.face[1].toFixed(2)} at ${t.toFixed(1)} s, the words ended at 4`);
  });
  assert.ok(Math.max(...open) > 0.4, 'hardly opens');
  assert.ok(open.filter((o) => o < 0.1).length > open.length * 0.1, 'never closes between words');
});
test('what is done and not said moves no mouth', () => {
  assert.equal(mouthTime('(She nods.)', 3), 0);
  assert.equal(mouthTime('...', 3), 0);
  assert.ok(mouthTime('Sit down, eat first.', 3) > 1);
  assert.ok(mouthTime('Sit down, eat first. (laughs)', 1) < 1);
});
console.log(n, 'groups of checks passed');

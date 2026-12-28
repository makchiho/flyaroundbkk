// node tools/test/folkmoves.mjs : people of the stories move like people: no hand through the body, no necks turned too far, nothing that jumps when
// one gesture follows another, feet that stay where they stand while the body turns. What is measured, and how: tools/dev/hero/audit.mjs
import assert from 'node:assert/strict';
import { jumps, measure, person, play, WORDS } from '../dev/hero/audit.mjs';
import { BONE, MAN } from '../../js/play/hero/rig.js';
import { Stir } from '../../js/th/folk/stir.js';
import { ACTS, LAST } from '../../js/th/folk/acts.js';
import { AT, fresh, gait } from '../../js/th/folk/pose.js';
const { does } = await import('../../js/play/missions/bodies.js');
let n = 0;
const test = (name, f) => (f(), n++, process.argv.includes('-v') && console.log('ok', name));
const FPS = 1 / 30;

test('every word of the scenes is a movement there is', () => {
  for (const w of WORDS) if (does(w)) assert.ok(ACTS[does(w)], `${w} -> ${does(w)}`);
  // somebody who smiles does not hold their belly, and who salutes does not hide their face from the rain
  const own = ['smile', 'wink', 'laugh', 'salute', 'shout', 'whistle', 'hug', 'count', 'take'].map(does);
  assert.equal(new Set(own).size, own.length);
});
test('no hand goes through the body, no wrist or neck beyond what they can', () => {
  for (const base of ['stand', 'sit'])
    for (const w of WORDS)
      for (const sex of ['m', 'f'])
        play(base, [w], (s, p, t) => {
            const m = measure(s), at = `${base}:${w} ${sex} at ${t.toFixed(1)}`; // prettier-ignore
            assert.ok(m.deep < (w === 'phone' ? 0.055 : 0.025), `${at}: a hand ${(m.deep * 100).toFixed(1)} cm inside`); // a phone lies at the ear
            assert.ok(m.thigh < 0.03, `${at}: a hand in the thigh`);
            assert.ok(m.wrist < 80, `${at}: a wrist bent by ${m.wrist.toFixed(0)} degrees`);
            assert.ok(m.neck < 62, `${at}: the neck turned by ${m.neck.toFixed(0)} degrees`);
          }, { sex, talk: false }); // prettier-ignore
});
test('one gesture passes into the next without a jump', () => {
  // dancers and cooks do so for minutes, never between two sentences
  const W = WORDS.filter((w) => !['dance', 'cook'].includes(w));
  for (const base of ['stand', 'sit'])
    for (let i = 0; i < W.length; i++)
      for (const j of [7, 16, 29]) {
        const b = W[(i + j) % W.length],
          jump = jumps();
        play(base, [W[i], b], (s, p, t) => {
            const q = jump(s, FPS);
            assert.ok(q.fast < 6, `${base}: ${W[i]} > ${b} at ${t.toFixed(2)}: ${q.where} at ${q.fast.toFixed(1)} m/s`);
            assert.ok(q.spin < 3000, `${base}: ${W[i]} > ${b} at ${t.toFixed(2)}: ${q.spun} turns ${q.spin.toFixed(0)} degrees a second`);
          }, { gap: 1.3 }); // prettier-ignore
      }
});
test('a gesture lets go of the body when its time is over', () => {
  for (const a in LAST) {
    const w = { t: 3, seed: 0.3, go: 0, phase: 0, stride: 1.3, run: 0 },
      A = gait(fresh(), w),
      B = gait(fresh(), w);
    ACTS[a](B, 1, LAST[a], w);
    for (const slot of ['wantL', 'wantR', 'chest', 'hip', 'glance'])
      assert.ok(Math.abs(A[AT[slot]] - B[AT[slot]]) < 1e-3, `${a}: ${slot}`);
  }
});
test('who turns on the spot steps round: no foot slides', () => {
  const p = person({ told: true, seed: 0.9 }),
    s = new Stir(p, { sex: 'm', body: MAN }, 1.7),
    foot = (f) => s.poser.point(BONE['foot' + f], ...s.poser.rest.subarray(BONE['foot' + f] * 3, BONE['foot' + f] * 3 + 3)),
    was = {};
  let steps = 0;
  for (let i = 0; i < 180; i++) {
    if (i > 20 && p.yaw < 2) p.yaw += 2.2 * FPS;
    s.step(FPS, i * FPS, {});
    for (const f of ['L', 'R']) {
      const q = foot(f),
        o = was[f];
      const down = s.feet[f === 'L' ? 0 : 1].t >= 1;
      if (o && down && o.down)
        assert.ok(Math.hypot(q[0] - o.q[0], q[2] - o.q[2]) < 0.004, `foot ${f} slides at ${(i * FPS).toFixed(2)}`);
      if (o && down && !o.down) steps++;
      was[f] = { q, down };
    }
  }
  assert.ok(steps >= 4 && steps < 16, steps + ' steps for a third of a turn');
  for (const f of s.feet) assert.ok(Math.abs(f.yaw - p.yaw) < 0.07, 'the feet stand as the body does in the end');
});
console.log(n + ' groups of checks passed');

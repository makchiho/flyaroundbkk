// node tools/test/folkpose.mjs : do the bodies of the people close by move as they should?
import assert from 'node:assert/strict';
import { rest, MAN, WOMAN, BONE, PARENT, BODY } from '../../js/play/hero/rig.js';
import { ACTS, FIXED } from '../../js/th/folk/acts.js';
import { held } from '../../js/th/folk/hold.js';
import { Poser, gait, fresh, set, strideOf } from '../../js/th/folk/pose.js';
let n = 0;
const test = (name, f) => (f(), n++, process.argv.includes('-v') && console.log('ok', name));
const near = (a, b, e, what) => assert.ok(Math.abs(a - b) <= e, `${what}: ${a} is not ${b} (within ${e})`);
const P3 = (p, b) => [0, 1, 2].map((i) => p.p[BONE[b] * 3 + i]);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const walk = (o) => gait(fresh(), { t: 3, seed: 0.37, go: 1, phase: 0, stride: 1.25, ...o });

test('no nonsense, and every bone only turns', () => {
  for (const b of [MAN, WOMAN])
    for (const run of [0, 1])
      for (let f = 0; f < 1; f += 0.07) {
        const p = new Poser(rest(b), b.tall);
        p.set(walk({ phase: f, run, fem: b.fem }), 5, 1, -3, 0.7);
        const out = new Float32Array(BODY * 12);
        p.write(out, 0);
        for (let i = 0; i < BODY; i++) {
          const m = out.subarray(i * 12, i * 12 + 12);
          assert.ok(m.every(Number.isFinite), 'bone ' + i);
          near(Math.hypot(m[0], m[4], m[8]), b.tall / 1.72, 1e-4, 'as large as the person');
          near(m[0] * m[1] + m[4] * m[5] + m[8] * m[9], 0, 1e-4, 'square axes');
        }
      }
});
test('bones keep their length', () => {
  const r = rest(MAN),
    p = new Poser(r, 1.72);
  for (let f = 0; f < 1; f += 0.09) {
    p.set(walk({ phase: f }), 0, 0, 0, 0);
    for (const [a, b] of [['armL', 'foreL'], ['foreL', 'handL'], ['armR', 'foreR'], ['thighL', 'shinL'], ['shinR', 'footR'], ['chest', 'neck'], ['handL', 'index0L']])
      near(dist(P3(p, a), P3(p, b)), dist(r[BONE[a]], r[BONE[b]]), 2e-3, a + ' ' + b);
  } // prettier-ignore
  void PARENT;
});
test('the foot that carries does not slip and does not sink', () => {
  const p = new Poser(rest(MAN), 1.72),
    S = 1.25,
    sole = (f) => {
      p.set(walk({ phase: f, stride: S }), 0, 0, 0, 0);
      const a = P3(p, 'footR');
      return [a[2] + f * S * (p.legs / 0.815), a[1]]; // the body moves on by one stride a double step
    };
  const [z0] = sole(0.1);
  for (let f = 0.1; f < 0.32; f += 0.04) near(sole(f)[0], z0, 0.012, 'slip at ' + f.toFixed(2));
  for (let f = 0; f < 1; f += 0.03) assert.ok(sole(f)[1] > p.ankle - 0.02, 'sunk at ' + f);
});
test('a hand goes where it is wanted', () => {
  const p = new Poser(rest(WOMAN), 1.62);
  for (const [x, y, z] of [[0.1, 0.02, 0.25], [0.15, 0.2, 0.2], [0.25, -0.3, 0.2]]) {
    const P = walk({ go: 0 });
    set(P, 'handL', x, y, z);
    set(P, 'wantL', 1);
    p.set(P, 0, 0, 0, 0);
    const w = [...p.chestPoint(x, y, z)];
    near(dist(P3(p, 'handL'), w), 0, 0.01, 'left wrist');
  } // prettier-ignore
});
test('standing in the scene: yaw 0 looks north, a quarter turn looks east', () => {
  const p = new Poser(rest(MAN), 1.72);
  const nose = (yaw) => {
    p.set(walk({ go: 0, seed: 0.5, t: 0 }), 10, 2, 20, yaw);
    const a = p.point(BONE.chest, 0, 1.3, 0.3),
      b = p.point(BONE.chest, 0, 1.3, 0);
    return [a[0] - b[0], a[2] - b[2]];
  };
  assert.ok(nose(0)[1] < -0.25, 'north is -z');
  assert.ok(nose(Math.PI / 2)[0] > 0.25, 'east is +x');
});
test('stairs: each foot finds its own step', () => {
  const p = new Poser(rest(MAN), 1.72);
  p.set(walk({ go: 0 }), 0, 0, 0, 0, [0.17, 0]);
  near(P3(p, 'footL')[1] - P3(p, 'footR')[1], 0.17, 0.02, 'left foot higher');
});
test('the steps are as long as those of the crowd further off', () => {
  for (const seed of [0.1, 0.4, 0.9]) {
    const l = strideOf(1.3, 1, seed);
    assert.ok(l > 1.2 && l < 1.5, 'a double step of ' + l);
    assert.ok(strideOf(1.3, 0.7, seed) < l, 'children take shorter ones');
  }
});
test('whatever people do, nothing goes through the floor and nothing breaks', () => {
  for (const b of [MAN, WOMAN]) {
    const p = new Poser(rest(b), b.tall);
    for (const act in ACTS)
      for (let t = 0; t < 6; t += 0.37) {
        const w = { t, seed: 0.37, go: 0, phase: 0, stride: 1.3, fem: b.fem },
          P = gait(fresh(), w);
        ACTS[act](P, 1, t, w);
        p.set(P, 0, 0, 0, 0);
        assert.ok(p.q.every(Number.isFinite) && p.p.every(Number.isFinite), act);
        for (const j of ['shinL', 'shinR', 'footL', 'footR', 'hips', 'handL', 'handR', 'foreL', 'foreR'])
          assert.ok(P3(p, j)[1] > 0.02, `${act} at ${t.toFixed(1)}: ${j} at ${P3(p, j)[1].toFixed(3)}`);
      }
  }
  for (const a of FIXED) assert.ok(ACTS[a], a);
});
test('a short person is a small one: head and feet where they belong', () => {
  for (const tall of [1.5, 1.72, 1.85]) {
    const p = new Poser(rest(WOMAN), tall);
    p.set(walk({ go: 0 }), 7, 3, -2, 1);
    near(p.point(BONE.head, 0, 1.72, 0)[1] - 3, tall, 0.06, 'top of the head');
    near(p.point(BONE.footL, 0.12, 0, 0)[1] - 3, 0, 0.03, 'sole');
  }
});
test('standing at ease no bone is far from where the clothes were cut: no leg on back to front', () => {
  const P = fresh(),
    p = new Poser(rest(MAN), 1.72);
  for (const go of [0, 1])
    for (let t = 0; t < 10; t += 0.7) {
      gait(P, { t, seed: 0.3, go, run: 0, phase: t, stride: 1.25 });
      p.set(P, 0, 0, 0, 0);
      for (const n in BONE) {
        if (/thumb|index|middle|ring|little/.test(n) || BONE[n] >= BODY || (go && /shin|foot|toe|Knee/.test(n))) continue;
        const a = 2 * Math.acos(Math.min(1, Math.abs(p.q[BONE[n] * 4 + 3])));
        assert.ok(a < 1.25, `${n} is turned by ${((a * 180) / Math.PI).toFixed(0)} degrees`);
      }
    }
});
test('who drums or strums to a song keeps its time', () => {
  for (const [act, side, own] of [
    ['drum', 'handL', 1.9],
    ['strum', 'handR', 2.1],
  ])
    // prettier-ignore
    for (const rate of [undefined, 2.1, 1 / 0.62]) {
      const p = new Poser(rest(MAN), 1.72);
      let up = 0,
        last = [0, 0];
      for (let t = 0; t < 20; t += 0.01) {
        const w = { t, seed: 0.3, go: 0, phase: 0, stride: 1.3, rate },
          P = gait(fresh(), { ...w, t: 0 });
        ACTS[act](P, 1, t, w);
        p.set(P, 0, 0, 0, 0);
        const y = P3(p, side)[1];
        if (last[1] > last[0] + 1e-6 && last[1] >= y + 1e-6 && last[1] > 0.02) up++; // the top of a stroke
        last = [last[1], y];
      }
      near(up / 20, rate ?? own, 0.12, act);
    }
});
test('a carrier bag hangs down, whichever way its bearer goes', () => {
  for (const b of [MAN, WOMAN])
    for (const yaw of [0, 1, 2.5, 4])
      for (let f = 0; f < 1; f += 0.09) {
        const p = new Poser(rest(b), b.tall),
          w = { t: f * 5, seed: 0.37, go: 1, phase: f, stride: 1.25, fem: b.fem },
          P = gait(fresh(), w);
        ACTS.bag(P, 1, w.t, w);
        p.set(P, 0, 0, 0, yaw);
        const [x, y, z, at] = held('bag', p, 'R');
        near(y[1], 1, 1e-6, 'its handles up');
        near(x[1] ** 2 + z[1] ** 2, 0, 1e-6, 'level');
        near(x[0] * (y[1] * z[2] - y[2] * z[1]) - x[1] * (y[0] * z[2] - y[2] * z[0]) + x[2] * (y[0] * z[1] - y[1] * z[0]), 1, 1e-6, 'neither squashed nor inside out'); // prettier-ignore
        const wrist = p.point(BONE.handR, ...[0, 1, 2].map((i) => p.rest[BONE.handR * 3 + i]));
        near(dist(at, wrist), 0.09, 0.02, 'in the hand');
        assert.ok(at[1] > 0.45, 'clear of the ground: ' + at[1]);
      }
});
console.log(n, 'groups of checks passed');

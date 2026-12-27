// Nobody does the splits: a friend walks on while my page stands still for a moment, or draws only a few pictures a second. Measured: how far apart
// the two feet are on the ground, against the longest stride of somebody walking at that speed undisturbed. No server, never drawn.
// node tools/test/online-stride.mjs
import assert from 'node:assert/strict';
import { Mover } from '../../js/play/hero/motion.js';
import { MAN, rest } from '../../js/play/hero/rig.js';
// times: [seconds a picture took, how often]
function walk(v, times, watch = 0) {
  const m = new Mover(rest(MAN), { tall: 1.72, seed: 7 });
  let z = 0,
    most = 0,
    behind = 0,
    n = 0;
  for (const [t, times_] of times)
    for (let i = 0; i < times_; i++) {
      z -= v * t;
      m.step(t, { x: 0, y: 0, z, yaw: 0 }, { mode: 'foot', vx: 0, vy: 0, vz: -v });
      const { L, R } = m.feet;
      if (n++ < watch) continue;
      most = Math.max(most, Math.abs(L.z - R.z));
      behind = Math.max(behind, Math.abs(L.z - z), Math.abs(R.z - z));
    }
  return { most, behind };
}
let bad = 0;
for (const v of [1.1, 1.4, 3, 5]) {
  const calm = walk(v, [[1 / 60, 400]], 120);
  for (const [what, times] of [
    [
      'a pause of 0.4 s',
      [
        [1 / 60, 200],
        [0.4, 1],
        [1 / 60, 90],
      ],
    ],
    [
      'a pause of 1 s',
      [
        [1 / 60, 200],
        [1, 1],
        [1 / 60, 90],
      ],
    ],
    [
      'a pause of 2 s',
      [
        [1 / 60, 200],
        [2, 1],
        [1 / 60, 90],
      ],
    ],
    [
      'a pause of 3 s',
      [
        [1 / 60, 200],
        [3, 1],
        [1 / 60, 90],
      ],
    ],
    [
      '3 pictures a second',
      [
        [1 / 60, 200],
        [0.33, 40],
      ],
    ],
    [
      '12 pictures a second',
      [
        [1 / 60, 200],
        [0.083, 90],
      ],
    ],
  ]) {
    // prettier-ignore
    const w = walk(v, times, 120),
      ok = w.most < calm.most * 1.45 && w.behind < calm.behind * 1.55;
    if (!ok) bad++;
    console.log(ok ? 'ok  ' : 'BAD ', `${v} m/s,`, what.padEnd(20), `feet ${w.most.toFixed(2)} m apart, usual ${calm.most.toFixed(2)}; foot ${w.behind.toFixed(2)} m from the body, usual ${calm.behind.toFixed(2)}`); // prettier-ignore
  }
}
assert(!bad, bad + ' times the legs were stretched');

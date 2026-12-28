// node tools/test/steps.mjs : the player's feet while somebody plays, starts, stops, corners, about turns, taps on the keys: a standing foot
// stays where it stands, also when the body whirls round above it, and nothing jumps
import assert from 'node:assert/strict';
import { MAN, WOMAN } from '../../js/play/hero/rig.js';
import { WAYS, play } from '../dev/hero/steps.mjs';
let worst = [0, ''];
for (const [who, body] of Object.entries({ man: MAN, woman: WOMAN }))
  for (const [name, way] of Object.entries(WAYS))
    for (const dt of [1 / 60, 1 / 30]) {
      const o = play(way, { body, dt }),
        what = `${who}, ${name}, ${Math.round(1 / dt)} pictures a second`,
        // whoever turns sharply at speed may push off a little; otherwise not a millimetre
        most = /turn|corner|taps/.test(name) ? 0.06 : 0.004;
      assert(o.slip < most, `${what}: a foot slides ${(o.slip * 100).toFixed(1)} cm at ${o.slipAt.toFixed(2)} s`);
      assert(o.total < 0.006, `${what}: feet slide too long: ${o.total}`);
      assert(o.fast < 9, `${what}: ${o.joint} jumps at ${o.fast.toFixed(1)} m/s, ${o.fastAt.toFixed(2)} s`);
      if (o.slip > worst[0]) worst = [o.slip, what];
    }
console.log(`steps ok: a foot slides ${(worst[0] * 100).toFixed(1)} cm at most (${worst[1]})`);

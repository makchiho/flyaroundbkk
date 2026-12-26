// The turn of each joint of somebody who stands still, for finding a limb that is off: node tools/dev/people/legs.mjs
import { Poser, fresh, gait } from '../../../js/th/folk/pose.js';
import { MAN, rest, BONE } from '../../../js/play/hero/rig.js';
const P = fresh(),
  p = new Poser(rest(MAN), 1.72);
gait(P, { t: 3, seed: 0.3, go: 0, run: 0, phase: 0, stride: 1.2 });
p.set(P, 0, 0, 0, 0);
for (const n of [
  'hips',
  'thighL',
  'midThighL',
  'thighTL',
  'midKneeL',
  'shinL',
  'footL',
  'thighR',
  'thighTR',
  'shinR',
  'armL',
  'armTL',
  'foreL',
  'foreTL',
  'handL',
]) {
  const q = p.q.slice(BONE[n] * 4, BONE[n] * 4 + 4);
  console.log(
    n,
    [...q].map((v) => v.toFixed(3)).join(' '),
    'angle',
    (2 * Math.acos(Math.min(1, Math.abs(q[3]))) * 57.3).toFixed(0),
  );
}

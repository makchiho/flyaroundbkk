// Poses for the pictures of look.mjs:  --pose sit   --pose "walk@.25" (speed kept, phase .25)   --pose "v2.2@.5"   --pose "{y:-.1}"
import { rigOf, posture, newPose } from '../../js/th/animals/rig.js';
import { Feet } from '../../js/th/animals/gait.js';
export function stand(K, A, what) {
  const rig = rigOf(K, A),
    out = new Float32Array(A.bones.length * 12);
  const m = /^v([\d.]+)@([\d.]+)$/.exec(what);
  if (m) {
    const f = new Feet(rig),
      v = +m[1],
      flat = () => 0,
      base = K.poses?.stand || {};
    f.put(0, 0, 0, 0, flat);
    let x = 0,
      p;
    // run until the gait has settled, then on to the phase asked for
    for (let i = 0, d = 1 / 240; i < 9000; i++) {
      x += v * d;
      p = posture(base);
      const was = f.phase;
      f.step(d, x, 0, 0, 0, v, 0, flat, p);
      const t = +m[2];
      if (i > 2400 && (was <= t && f.phase > t)) break; // prettier-ignore
    }
    return rig.solve(p, 0, 0, 0, f.rel, out);
  }
  const p = what[0] === '{' ? posture((0, eval)(`(${what})`)) : posture(K.poses?.[what] || {});
  return rig.solve(p, 0, 0, 0, null, out);
}

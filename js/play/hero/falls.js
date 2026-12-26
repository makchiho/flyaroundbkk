// The poses in which cloth is let fall when a garment is made: standing, arms forward and up, and sitting.
import { ARM_DIR, SIDES } from './rig.js';
import { set, still } from './pose.js';
import { between, spin, unit } from './maths.js';
const arm = (p, s, x, y, z) => {
  const m = s === 'L' ? 1 : -1;
  set(p, 'arm' + s, between([ARM_DIR[0] * m, ARM_DIR[1], 0], unit([x * m, y, z])));
};
export const FALLS = {
  stand() {
    const p = still();
    for (const s of SIDES) {
      arm(p, s, 0.36, -1, 0.04); // clear of the hips, so that the hands do not push the cloth
      set(p, 'thigh' + s, spin([0, 0, 1], s === 'L' ? -0.035 : 0.035));
    }
    return p;
  },
  reach() {
    const p = FALLS.stand();
    for (const s of SIDES) {
      arm(p, s, 0.3, 0.12, 1);
      set(p, 'clav' + s, spin([0, s === 'L' ? -1 : 1, 0], 0.18));
    }
    return p;
  },
  lap() {
    const p = FALLS.stand();
    for (const s of SIDES) {
      set(p, 'thigh' + s, spin([1, 0, 0], -1.5));
      set(p, 'shin' + s, spin([1, 0, 0], 1.45));
      arm(p, s, 0.16, -1, 0.35);
    }
    return p;
  },
};

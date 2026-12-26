// White-handed gibbon: modelled hanging, arms straight up; swings from hand to hand (P.beat, P.wave) or sits on a branch (P.open)
import { ss } from '../field.js';
export const gibbon = {
  id: 'gibbon',
  en: 'White-handed gibbon',
  th: 'ชะนีมือขาว',
  size: 1.1,
  height: 1.5, // from the soles to the hands that hold the branch
  cell: 0.018,
  close: [[0.0, 0.13, 0.74, 0.92, 0, 0.09, 0.008]],
  melt: 0.03,
  lods: [4200, 1100, 280],
  trunk: [0.1, 0.12],
  bones: {
    hips: [null, 0, 0.38, 0],
    chest: ['hips', 0.0, 0.56, 0],
    head: ['chest', 0.01, 0.74, 0],
    armR: ['chest', 0.0, 0.67, 0.1],
    foreR: ['armR', 0.0, 0.95, 0.12],
    handR: ['foreR', 0.0, 1.27, 0.11],
    thighR: ['hips', 0.01, 0.37, 0.06],
    shankR: ['thighR', 0.13, 0.25, 0.085],
    footR: ['shankR', 0.03, 0.09, 0.08],
  },
  // [amplitude, lag, still, bend, open, sweep, flap]
  swing: {
    hips: { pitch: [0.3, 0, 0, 0, 0.12] },
    chest: { pitch: [0.08, 0.6, 0, 0, -0.25], yaw: [0.25, 0, 0] },
    head: { pitch: [-0.25, 0.3, 0, 0, 0.2], yaw: [0, 0, 0, 0.9] },
    armR: { pitch: [0.62, 0, -0.1, 0, -2.35, 0, 0], lagL: Math.PI },
    foreR: { pitch: [-0.3, 1.2, -0.3, 0, 0.75, 0, 0], lagL: Math.PI },
    handR: { pitch: [0.2, 0, 0, 0, -0.5] },
    thighR: { pitch: [0.15, 1.5, 0.1, 0, 0.75] },
    shankR: { pitch: [0.12, 2, -0.1, 0, -0.55] },
    footR: { pitch: [0, 0, 0, 0, 0.3] },
  },
  shape(b) {
    const f = [0, 0, 1];
    b.egg('chest', [-0.005, 0.6, 0], [0.078, 0.135, 0.098], [0, 0], { k: 0.04, tag: 1 });
    b.egg('hips', [0, 0.45, 0], [0.066, 0.12, 0.076], [0, 0], { k: 0.05, tag: 1 });
    b.rod('head', [0, 0.68, 0], [0.01, 0.76, 0], 0.048, 0.045, { k: 0.03, tag: 1 });
    b.egg('head', [0.015, 0.825, 0], [0.07, 0.066, 0.063], [0, 0], { k: 0.02, tag: 2, soft: 0.006 });
    b.egg('head', [0.066, 0.808, 0], [0.026, 0.038, 0.04], [0, 0], { k: 0.015, tag: 3 }); // the short face
    b.egg('head', [0.085, 0.787, 0], [0.016, 0.016, 0.022], [0, 0], { k: 0.01, tag: 3 });
    b.egg('head', [0.082, 0.836, 0.017], [0.011, 0.006, 0.016], [0, 0], { k: 0.008, tag: 3 });
    b.egg('head', [0.0895, 0.823, 0.0165], [0.011, 0.0075, 0.0095], [0, 0], { cut: true, k: 0.006 });
    b.rod('armR', [0, 0.665, 0.085], [0, 0.95, 0.12], 0.036, 0.026, { k: 0.035, tag: 4, soft: 0.01 });
    b.rod('foreR', [0, 0.95, 0.12], [0, 1.26, 0.11], 0.028, 0.017, { k: 0.015, tag: 4 });
    b.rod('handR', [0, 1.26, 0.11], [0.0, 1.35, 0.108], 0.016, 0.017, { k: 0.01, flat: [[1, 0, 0], 0.7], tag: 5 });
    b.rod('handR', [0.0, 1.35, 0.108], [0.035, 1.415, 0.108], 0.017, 0.012, { k: 0.01, flat: [f, 1.5], tag: 5 }); // hooked fingers
    b.rod('handR', [0.035, 1.415, 0.108], [0.066, 1.385, 0.108], 0.011, 0.007, { k: 0.006, flat: [f, 1.7], tag: 5 });
    b.rod('thighR', [0, 0.38, 0.05], [0.13, 0.25, 0.085], 0.05, 0.034, { k: 0.04, tag: 4 });
    b.rod('shankR', [0.13, 0.25, 0.085], [0.03, 0.09, 0.08], 0.031, 0.018, { k: 0.02, tag: 4 });
    b.rod('footR', [0.03, 0.085, 0.08], [0.13, 0.055, 0.085], 0.019, 0.014, { k: 0.012, flat: [[0, 1, 0], 0.7], tag: 5 });
  },
  detail: (x, y) => (y > 0.74 && y < 0.92 && x > 0.02 ? 6 : y > 1.25 ? 2 : 1),
  fur: { n: 6500, len: 0.038, wide: 0.05, lift: 0.1 },
  paint(x, y, z, { tag }) {
    const over = [0, 0, 0],
      r = Math.hypot(y - 0.812, z);
    if (tag === 5)
      return { over: [0, 1, 0], hair: 0.5, flow: [0, 1, 0], skin: [0.05, 0.04, 0.036], own: ss(1.33, 1.38, y) * 0.8 };
    if (tag === 3 && r < 0.037) return { skin: [0.035, 0.028, 0.026], hair: 0, over };
    // a ring of white round the bare black face
    if (tag === 2 || tag === 3) over[1] = ss(0.036, 0.043, r) * ss(0.064, 0.054, r) * (x > 0.03 ? 1 : 0);
    return { over, hair: tag === 3 ? 0.4 : 1, flow: tag === 4 && y > 0.7 ? [0, -1, 0.1] : [-0.2, -1, 0] };
  },
  extras(F) {
    F.pair(() => {
      F.eye('head', [0.0835, 0.823, 0.0165], 0.0085, [1, 0, 0.12], [0.06, 0.028, 0.01]);
      F.ear('head', [[0.0, 0.82, 0.058, 0.01], [0.0, 0.835, 0.066, 0.013], [0, 0.848, 0.07, 0.006]], [0.6, 0, 0.8], { inside: [0.05, 0.04, 0.036] }); // prettier-ignore
    });
  },
  poses: { stand: { open: 1 }, sit: { open: 1 }, swing: { wave: 1 }, hang: { wave: 0.25 } },
};

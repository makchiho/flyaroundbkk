// Long-tailed macaque of Lopburi and the viewpoints: low shoulders, strong brow, bare pinkish face with pale whiskers, a tail longer than
// the body, hands that take what is not theirs.
import { ss } from '../field.js';
const finger = [-0.95, -0.32, 0.32, 0.95];
export const macaque = {
  id: 'macaque',
  en: 'Long-tailed macaque',
  th: 'ลิงแสม',
  size: 0.62,
  height: 0.36,
  cell: 0.0088,
  close: [
    [0.25, 0.345, 0.335, 0.45, 0, 0.045, 0.0042],
    [0.12, 0.2, 0, 0.03, 0.03, 0.075, 0.0045],
    [-0.14, -0.04, 0, 0.03, 0.03, 0.085, 0.005],
  ],
  melt: 0.03,
  lods: [5600, 1500, 380],
  trunk: [0.2, 0.09],
  gait: { top: [1.3, 2.4], walk: { duty: 0.62, lift: 0.1 }, long: 1.05 },
  toes: [0.045, 0.055],
  level: 0.8,
  bones: {
    hips: [null, -0.13, 0.32, 0],
    loin: ['hips', -0.04, 0.335, 0],
    chest: ['loin', 0.07, 0.33, 0],
    neck1: ['chest', 0.17, 0.35, 0],
    head: ['neck1', 0.225, 0.385, 0],
    jaw: ['head', 0.262, 0.366, 0],
    earR: ['head', 0.232, 0.402, 0.046],
    tail1: ['hips', -0.185, 0.335, 0],
    tail2: ['tail1', -0.26, 0.375, 0],
    tail3: ['tail2', -0.35, 0.39, 0],
    tail4: ['tail3', -0.45, 0.365, 0],
    tail5: ['tail4', -0.55, 0.31, 0],
    tail6: ['tail5', -0.64, 0.24, 0],
    armR: ['chest', 0.145, 0.3, 0.056],
    elbowR: ['armR', 0.1, 0.185, 0.066],
    wristR: ['elbowR', 0.145, 0.05, 0.056],
    handR: ['wristR', 0.15, 0.018, 0.055],
    thighR: ['hips', -0.14, 0.295, 0.045],
    kneeR: ['thighR', -0.055, 0.185, 0.072],
    hockR: ['kneeR', -0.15, 0.058, 0.06],
    footR: ['hockR', -0.115, 0.016, 0.06],
  },
  shape(b) {
    b.egg('chest', [0.085, 0.308, 0], [0.1, 0.072, 0.066], [0, 0.1], { k: 0.03, tag: 1 });
    b.egg('loin', [-0.02, 0.306, 0], [0.105, 0.066, 0.066], [0, 0], { k: 0.04, tag: 1 });
    b.egg('hips', [-0.13, 0.305, 0], [0.072, 0.062, 0.06], [0, 0.2], { k: 0.04, tag: 1 });
    b.rod('neck1', [0.13, 0.345, 0], [0.215, 0.38, 0], 0.056, 0.046, { k: 0.03, tag: 2 });
    // head: round behind, flat steep forehead, brow ridge, short square muzzle
    b.egg('head', [0.238, 0.398, 0], [0.05, 0.046, 0.043], [0, -0.1], { k: 0.022, tag: 3 });
    b.egg('head', [0.242, 0.372, 0.024], [0.035, 0.028, 0.02], [0, 0], { k: 0.02, tag: 3 }); // cheeks
    b.rod('head', [0.279, 0.408, 0.006], [0.272, 0.407, 0.028], 0.0085, 0.008, { k: 0.01, tag: 4 }); // brow
    b.rod('head', [0.268, 0.385, 0], [0.312, 0.373, 0], 0.024, 0.018, { k: 0.016, flat: [[0, 0, 1], 0.95], tag: 5 }); // muzzle
    b.rod('head', [0.283, 0.399, 0], [0.319, 0.381, 0], 0.0085, 0.0075, { k: 0.008, tag: 5 }); // nose
    b.egg('head', [0.318, 0.367, 0.005], [0.014, 0.0095, 0.0135], [0, -0.1], { k: 0.008, tag: 6 }); // upper lip
    b.rod('jaw', [0.262, 0.362, 0], [0.312, 0.3555, 0], 0.02, 0.0125, { k: 0.009, flat: [[0, 0, 1], 1.1], tag: 7 });
    b.rod('head', [0.292, 0.3605, 0.024], [0.332, 0.361, 0.006], 0.0012, 0.0012, { cut: true, k: 0.003 }); // mouth
    b.egg('head', [0.2835, 0.3965, 0.0175], [0.0075, 0.0055, 0.0075], [0, 0], { cut: true, k: 0.006 });
    b.egg('head', [0.327, 0.3805, 0.0045], [0.004, 0.0026, 0.0022], [0.4, -0.6], { cut: true, k: 0.002 });
    b.egg('head', [0.236, 0.4, 0.041], [0.01, 0.013, 0.007], [0, 0], { k: 0.008, tag: 8 });
    b.chain(['tail1', 'tail2', 'tail3', 'tail4', 'tail5', 'tail6'], [[-0.175, 0.328, 0, 0.022], [-0.26, 0.375, 0, 0.0145], [-0.35, 0.39, 0, 0.0125], [-0.45, 0.365, 0, 0.0115], [-0.55, 0.31, 0, 0.0105], [-0.64, 0.24, 0, 0.0095], [-0.7, 0.16, 0, 0.007]], { k: 0.022, join: 0.005, tag: 9 }); // prettier-ignore
    // arms and hands
    b.egg('armR', [0.13, 0.295, 0.053], [0.034, 0.05, 0.022], [0, -0.2], { k: 0.025, tag: 10 });
    b.rod('armR', [0.142, 0.285, 0.057], [0.103, 0.19, 0.066], 0.026, 0.02, { k: 0.022, tag: 10 });
    b.rod('elbowR', [0.1, 0.19, 0.066], [0.143, 0.06, 0.057], 0.0205, 0.0112, { k: 0.012, tag: 10 });
    b.rod('wristR', [0.144, 0.056, 0.056], [0.15, 0.022, 0.055], 0.0112, 0.0118, { k: 0.008, tag: 10 });
    b.egg('handR', [0.16, 0.0105, 0.055], [0.021, 0.0095, 0.0155], [0, 0], { k: 0.008, tag: 11 });
    for (const q of finger) b.rod('handR', [0.17, 0.0095, 0.055 + q * 0.0125], [0.202 - Math.abs(q) * 0.006, 0.0055, 0.055 + q * 0.0165], 0.0052, 0.0042, { k: 0.0035, tag: 11 }); // prettier-ignore
    b.rod('handR', [0.153, 0.009, 0.043], [0.168, 0.0055, 0.034], 0.0052, 0.004, { k: 0.004, tag: 11 });
    // legs
    b.egg('thighR', [-0.11, 0.262, 0.05], [0.05, 0.07, 0.029], [0, 0.6], { k: 0.03, tag: 12 });
    b.rod('thighR', [-0.12, 0.265, 0.052], [-0.062, 0.19, 0.07], 0.04, 0.026, { k: 0.025, tag: 12 });
    b.rod('kneeR', [-0.062, 0.192, 0.071], [-0.142, 0.07, 0.061], 0.0255, 0.0125, { k: 0.014, tag: 12 });
    b.rod('hockR', [-0.15, 0.055, 0.06], [-0.118, 0.018, 0.06], 0.0135, 0.013, { k: 0.008, tag: 12 });
    b.egg('hockR', [-0.156, 0.03, 0.06], [0.014, 0.017, 0.0115], [0, 0], { k: 0.01, tag: 13 });
    b.rod('footR', [-0.14, 0.014, 0.06], [-0.085, 0.0105, 0.06], 0.0125, 0.0135, { k: 0.008, flat: [[0, 1, 0], 0.7], tag: 13 });
    for (const q of finger) b.rod('footR', [-0.085, 0.0095, 0.06 + q * 0.012], [-0.046 - Math.abs(q) * 0.006, 0.0058, 0.06 + q * 0.0165], 0.0055, 0.0044, { k: 0.0035, tag: 13 }); // prettier-ignore
    b.rod('footR', [-0.112, 0.01, 0.048], [-0.083, 0.0062, 0.034], 0.006, 0.0046, { k: 0.004, tag: 13 });
  },
  detail: (x, y) => (x > 0.2 && y > 0.33 ? (x > 0.262 ? 13 : 6) : y < 0.03 ? 6 : x < -0.2 ? 2 : 1),
  fur: { n: 8500, len: 0.021, wide: 0.05, lift: 0.16 },
  paint(x, y, z, { n, tag }) {
    const over = [0, 0, 0]; // saddle: warmer crown and back; belly: pale; points: dark hands
    let hair = 1,
      flow = [-1, -0.5, 0.15];
    over[0] = ss(0.29, 0.36, y) * ss(-0.2, 0.7, n[1]);
    over[1] = ss(0.31, 0.27, y) * ss(0.1, -0.7, n[1]) * (tag < 3 ? 1 : 0);
    if (tag >= 10) {
      flow = [-0.2, -1, 0.1];
      hair = y < 0.05 ? 0.3 : 0.75;
      over[1] = ss(0.062, 0.046, z) * 0.45;
      over[2] = ss(0.07, 0.03, y) * 0.55;
    }
    if (tag === 11 || tag === 13)
      return {
        skin: [0.13, 0.085, 0.07],
        own: 0.85,
        hair: y > 0.014 && n[1] > 0.3 ? 0.25 : 0,
        over: [0, 0, 0.6],
        flow: [1, 0, 0],
      };
    if (tag === 9) {
      flow = [-1, x > -0.35 ? 0.2 : -0.6, 0];
      hair = 0.6;
      over[2] = ss(0.2, 0.7, n[1]) * 0.35;
      over[1] = ss(0, -1, n[1]) * 0.5;
    }
    if (tag > 2 && tag < 9) {
      // the bare face: an oval from brow to lip
      const f = Math.hypot((y - 0.386) / 0.03, z / 0.03),
        bare = ss(0.268, 0.276, x) * ss(1.25, 0.95, f);
      flow = [-0.8, 0.5, 0.5];
      hair = 0.9;
      if (y > 0.415) ((over[0] = 1), (flow = [-1, 0.25, 0]), (hair = z < 0.012 ? 1.05 : 0.8)); // crest
      if (y < 0.39 && x < 0.285)
        ((over[1] = ss(0.4, 0.37, y) * ss(0.02, 0.035, z) * 0.95), (over[0] = 0), (hair = 1.15), (flow = [-0.85, -0.35, 0.4])); // whiskers
      if (tag === 7 && n[1] < -0.2 && x < 0.3) ((over[1] = 0.8), (hair = 1.2), (flow = [-0.5, -1, 0]));
      if (Math.hypot(x - 0.284, y - 0.3965) < 0.0095 && z > 0.008) return { skin: [0.12, 0.075, 0.06], hair: 0, over };
      if (bare > 0.02) {
        const lid = ss(0.014, 0.008, Math.hypot(x - 0.284, y - 0.402));
        return {
          skin: [0.25 - 0.04 * ss(0.38, 0.365, y) + 0.09 * lid, 0.155 + 0.05 * lid, 0.12 + 0.045 * lid],
          own: bare,
          hair: (1 - bare) * 0.8,
          over,
          flow,
          wet: Math.abs(y - 0.361) < 0.003 && x > 0.3 ? 0.5 : 0.15,
        };
      }
      if (tag === 8) return { skin: [0.3, 0.18, 0.14], own: 0.8, hair: 0.2, over, flow };
    }
    return { over, hair, flow };
  },
  // each hair is banded grey and gold: the coat looks peppered from near by
  skin: `
    a *= 1. + (nz(b, .05).a * 1.1 + nz(b, .14).g * .5) * (1. - own);
    vec4 q = nz(b, .06);
    h = (.0007 * q.g + .0005 * q.r) * own;
    a *= 1. + own * (q.g * .5 + q.r * .5);
    rough = mix(rough, .55, own);`,
  extras(F) {
    F.pair(() => {
      F.eye('head', [0.2797, 0.3965, 0.0162], 0.0058, [0.93, 0.0, 0.32], [0.2, 0.09, 0.02]);
      F.ear('earR', [[0.236, 0.386, 0.044, 0.007], [0.231, 0.396, 0.05, 0.0125], [0.228, 0.41, 0.0525, 0.0115], [0.229, 0.421, 0.05, 0.002]], [0.55, 0.05, 0.83], { over: [0, 0, 0.2], inside: [0.32, 0.19, 0.15], cup: 0.35 }); // prettier-ignore
      if (F.fine) return;
      F.ink([0.05, 0.035, 0.03], 2);
      for (const [bone, x, z] of [
        ['handR', 0.202, 0.055],
        ['footR', -0.046, 0.06],
      ])
        for (const q of finger)
          F.tied(bone).ball([x - Math.abs(q) * 0.006 + 0.0015, 0.0082, z + q * 0.0165], [0.0042, 0.0018, 0.0032], 6, 4);
    });
  },
  poses: {
    stand: { tail: 0, wave: 0 },
    // on its haunches, back rounded, hands in the lap or on the ground
    sit: {
      y: -0.305,
      x: -0.12,
      pitch: 0.82,
      arch: 0.8,
      neck: -0.5,
      nod: -0.35,
      tail: -0.4,
      curl: 0.12,
      fore: { x: 0.02, y: 0.02, z: -0.02, can: 0.3 },
      hind: { x: 0.52, z: 0.12, can: -0.6, out: 0.45 },
    },
    // one hand at the mouth
    eat: {
      y: -0.305,
      x: -0.12,
      pitch: 0.95,
      arch: 0.45,
      neck: -0.35,
      nod: -0.22,
      tail: -0.4,
      curl: 0.12,
      jaw: 0.1,
      rf: { x: -0.03, y: 0.8, z: -0.12, can: 1.5, toe: -0.9 },
      lf: { x: -0.1, can: 0.1 },
      hind: { x: 0.55, z: 0.12, can: -0.6, out: 0.5 },
    },
    // a piece of fruit in both hands before the breast; life.js lifts it to the mouth
    hold: {
      y: -0.305,
      x: -0.12,
      pitch: 0.95,
      arch: 0.45,
      neck: -0.35,
      nod: -0.1,
      tail: -0.4,
      curl: 0.12,
      fore: { x: 0.05, y: 0.6, z: -0.12, can: 1.5, toe: -0.9 },
      hind: { x: 0.55, z: 0.12, can: -0.6, out: 0.5 },
    },
    // on a wall, its limbs wide; and in the air
    climb: { own: 1, tail: -0.5, nod: 0.25, fore: { x: 0.15, z: 0.12 }, hind: { x: 0.25, z: 0.2 } },
    leap: { own: 1, tail: 0.25, pitch: 0.12, fore: { x: 0.45, y: 0.3 }, hind: { x: -0.5, y: 0.22, toe: 0.6 } },
    // upright on the hind legs, reaching for something
    reach: {
      y: 0.05,
      x: -0.25,
      pitch: 1.05,
      arch: 0.1,
      neck: -0.3,
      nod: -0.4,
      tail: -0.9,
      fore: { x: 0.2, y: 1.35, z: -0.08, can: 1.3, toe: -0.3 },
      hind: { x: 0.1, can: 0.05 },
    },
  },
};

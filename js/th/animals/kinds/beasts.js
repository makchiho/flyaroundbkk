// Humped cattle, goat, sambar deer, cat, squirrel: measures and coats
import { ss } from '../field.js';
import { beast } from './beast.js';
const lying = (y) => ({
  y,
  roll: 0.08,
  tail: -0.1,
  side: 0.4,
  rf: { y: -0.006, x: 0.08, can: 1.05, toe: 0.2 },
  lf: { y: -0.006, x: 0.05, can: 1.1, toe: 0.2 },
  rh: { x: 0.34, y: 0.005, z: 0.08, can: -1.25, out: 0.4 },
  lh: { x: 0.42, y: -0.01, z: 0.14, can: -1.3, out: 0.7 },
});
export const cow = {
  id: 'cow',
  calf: [1.02, 1.385, 0.075, 1], // where the horns sit, and above which height nothing else is of horn
  en: 'Humped cow',
  th: 'วัว',
  ...beast({
    size: 2.3,
    height: 1.3,
    back: 1.26,
    belly: 0.6,
    wide: 0.27,
    rump: -0.82,
    chest: 0.62,
    neck: [[0.52, 1.1, 0.21], [0.78, 1.22, 0.14]], // prettier-ignore
    neckFlat: 0.56,
    head: [0.95, 1.31],
    muzzle: [1.29, 1.05],
    skull: [0.14, 0.11, 0.098],
    muzzleR: [0.098, 0.06],
    muzzleFlat: 0.88,
    bridge: 0.08,
    nose: { r: [0.05, 0.056, 0.066] },
    nostril: [1.09, 0.03, 0.09],
    eye: { at: [0.27, 0.1, 0.2], r: 0.02, colour: [0.025, 0.012, 0.006] },
    ear: { at: [-0.02, 0.06, 0.2], root: 0.035, leaf: [[-0.03, 0.06, 0.23, 0.03], [-0.07, 0.03, 0.36, 0.055], [-0.12, -0.04, 0.53, 0.052], [-0.15, -0.12, 0.66, 0.008]], face: [0.7, -0.3, 0.15], over: [0.1, 0, 0.2] }, // prettier-ignore
    horn: { colour: [0.1, 0.085, 0.07], lines: [[[0.0, 0.24, 0.13, 0.034], [-0.03, 0.34, 0.22, 0.03], [-0.02, 0.5, 0.27, 0.022], [0.05, 0.64, 0.24, 0.003]]], flat: 0.95 }, // prettier-ignore
    tail: [[-0.82, 1.18, 0.045], [-0.93, 1.02, 0.028], [-0.95, 0.76, 0.018], [-0.94, 0.5, 0.016], [-0.93, 0.36, 0.024]], // prettier-ignore
    tailFlow: [0, -1, 0],
    fore: [[0.53, 0.86, 0.15, 0.1], [0.4, 0.71, 0.165, 0.072], [0.45, 0.37, 0.155, 0.044], [0.445, 0.09, 0.155, 0.036]], // prettier-ignore
    hind: [[-0.62, 1.0, 0.13, 0.13], [-0.49, 0.74, 0.185, 0.085], [-0.725, 0.45, 0.16, 0.045], [-0.68, 0.09, 0.16, 0.037]], // prettier-ignore
    hoof: 0.88,
    tuck: 0.1,
    paunch: 1.02,
    frame: 1,
    shape(b) {
      b.egg('chest', [0.33, 1.34, 0], [0.16, 0.13, 0.075], [0, -0.15], { k: 0.09, tag: 11 }); // the hump
      // dewlap: a thin curtain from throat to brisket
      b.rod('neck1', [0.6, 0.8, 0], [0.86, 1.05, 0], 0.16, 0.07, { k: 0.06, flat: [[0, 0, 1], 0.16], tag: 2 });
      b.rod('chest', [0.42, 0.68, 0], [0.62, 0.82, 0], 0.12, 0.15, { k: 0.07, flat: [[0, 0, 1], 0.2], tag: 2 });
    },
    paint(part, { x, y, n, u, v }) {
      const over = [0, 0, 0];
      let hair = 0.4;
      if (part === 'body' || part === 'neck' || part === 'hump') {
        over[0] = part === 'hump' ? 0.9 : part === 'neck' ? 0.55 : ss(0.75, 1, x) * 0.6;
        over[1] = ss(0.62, 0.5, y) * ss(0, -0.7, n[1]);
      }
      if (part === 'fore' || part === 'hind') ((over[1] = ss(0.4, 0.25, y) * 0.6), (over[2] = ss(0.1, 0.07, y) * 0.5));
      if (part === 'foot') return y < 0.055 ? { skin: [0.03, 0.025, 0.02], hair: 0, over } : { over: [0, 0, 0.6], hair: 0.3 };
      if (part === 'muzzle') over[1] = ss(0.68, 0.82, u) * 0.9;
      if (part === 'nose') return { skin: [0.03, 0.026, 0.026], wet: 0.8, hair: 0, over: [0, 1, 0] };
      if (part === 'jaw') over[1] = 0.7;
      if (part === 'tail') ((hair = y < 0.36 ? 2.4 : 0.3), (over[2] = ss(0.42, 0.34, y)));
      return { over, hair };
    },
    also: {
      fur: { n: 3200, len: 0.04, wide: 0.035, lift: 0.15 },
      shag: 0.55,
      gait: { top: [1.5, 3.4], walk: { duty: 0.66, lift: 0.07 }, long: 1.0 },
      poses: { stand: {}, graze: { neck: -1.5, nod: 0.75, pitch: -0.13, y: -0.02 }, look: { neck: 0.15 }, lie: lying(-0.465) },
      skin: `vec4 q = nz(b, .6); h = .003 * sin((b.x * 1.2 + b.y * .35 + q.r * .06) * 60.) * smoothstep(.45, .6, b.x) * smoothstep(1.1, .9, b.y) * smoothstep(.6, .75, b.y) + .003 * q.g + .003 * sin((b.x + b.y * .2) * 52.) * smoothstep(-.3, -.1, b.x) * smoothstep(.3, .1, b.x) * smoothstep(.7, .8, b.y) * smoothstep(1.15, 1.05, b.y); gloss = .2; rough = .66;`,
      horn: `a *= .8 + .5 * vX.y;`,
    },
  }),
};
export const goat = {
  id: 'goat',
  en: 'Goat',
  th: 'แพะ',
  ...beast({
    size: 1.15,
    height: 0.64,
    back: 0.63,
    belly: 0.31,
    wide: 0.125,
    rump: -0.42,
    chest: 0.29,
    neck: [[0.25, 0.56, 0.108], [0.36, 0.69, 0.06]], // prettier-ignore
    neckFlat: 0.54,
    head: [0.42, 0.79],
    muzzle: [0.565, 0.685],
    skull: [0.066, 0.052, 0.045],
    muzzleR: [0.045, 0.025],
    nose: { r: [0.021, 0.025, 0.025] },
    nostril: [1.06, 0.05, 0.075],
    eye: { at: [0.28, 0.13, 0.21], r: 0.0105, colour: [0.55, 0.36, 0.1] },
    ear: { at: [0.02, 0.08, 0.2], root: 0.014, leaf: [[0.0, 0.08, 0.22, 0.013], [-0.03, 0.02, 0.36, 0.024], [-0.08, -0.12, 0.54, 0.022], [-0.1, -0.24, 0.66, 0.004]], face: [0.75, -0.2, 0.2], over: [0.3, 0, 0.2] }, // prettier-ignore
    horn: { colour: [0.13, 0.11, 0.09], lines: [[[0.1, 0.24, 0.09, 0.0155], [-0.02, 0.45, 0.14, 0.0135], [-0.2, 0.58, 0.19, 0.01], [-0.4, 0.6, 0.23, 0.0015]]], flat: 0.7 }, // prettier-ignore
    tail: [[-0.42, 0.6, 0.02], [-0.455, 0.63, 0.016], [-0.48, 0.665, 0.008]], // prettier-ignore
    fore: [[0.235, 0.42, 0.07, 0.042], [0.175, 0.34, 0.078, 0.029], [0.2, 0.18, 0.073, 0.0175], [0.198, 0.045, 0.073, 0.0145]], // prettier-ignore
    hind: [[-0.32, 0.5, 0.062, 0.052], [-0.255, 0.36, 0.085, 0.032], [-0.375, 0.225, 0.075, 0.0185], [-0.35, 0.045, 0.075, 0.0145]], // prettier-ignore
    hoof: 0.42,
    tuck: 0.0,
    paunch: 1.08,
    frame: 0.7,
    shape(b, { at }) {
      b.rod('jaw', at(0.62, -0.26), at(0.6, -0.72), 0.012, 0.003, { k: 0.01, tag: 5 }); // beard
    },
    paint(part, { x, y, n, u, v }) {
      const over = [
        ss(0.86, 0.96, y) * ss(0.6, 0.95, n[1]) * (part === 'body' ? 1 : 0),
        ss(0.55, 0.45, y) * ss(0, -0.8, n[1]) * (part === 'body' ? 1 : 0),
        0,
      ];
      let hair = part === 'body' || part === 'neck' ? 0.9 : 0.45;
      if (part === 'fore' || part === 'hind') over[2] = ss(0.35, 0.2, y) * 0.9;
      if (part === 'foot') return y < 0.055 ? { skin: [0.04, 0.032, 0.026], hair: 0, over } : { over: [0, 0, 0.8], hair: 0.4 };
      if (part === 'nose') return { skin: [0.05, 0.035, 0.032], wet: 0.4, own: 0.7, hair: 0, over: [0, 0, 1] };
      if (part === 'head' || part === 'muzzle') over[2] = ss(0.09, 0.02, Math.abs(v - 0.1 + u * 0.1)) * 0.75;
      if (part === 'jaw' && v < -0.35) ((hair = 2.4), (over[2] = 0.6));
      return { over, hair, flow: part === 'jaw' && v < -0.35 ? [0, -1, 0] : undefined };
    },
    also: {
      fur: { n: 5200, len: 0.032, wide: 0.045, lift: 0.14 },
      gait: { top: [1.3, 2.8] },
      pupil: 'max(abs(vX.x) * .8, abs(vX.y) * 2.2) / .5',
      horn: `h += .0; a *= .7 + .5 * smoothstep(.3, .7, fract(vX.y * 14.));`,
      poses: { stand: {}, graze: { neck: -1.5, nod: 0.45, pitch: -0.32, y: -0.1 }, look: { neck: 0.15 }, lie: lying(-0.475), reach: { pitch: 0.7, y: 0.2, neck: 0.3, fore: { y: 0.75, x: 0.05, can: 0.3 }, tail: 0.3 } }, // prettier-ignore
    },
  }),
};
export const deer = {
  id: 'deer',
  en: 'Sambar deer',
  th: 'กวางป่า',
  ...beast({
    size: 1.95,
    height: 1.2,
    back: 1.18,
    belly: 0.66,
    wide: 0.185,
    rump: -0.68,
    chest: 0.5,
    neck: [[0.46, 1.06, 0.182], [0.63, 1.31, 0.098]], // prettier-ignore
    neckFlat: 0.56,
    head: [0.75, 1.5],
    muzzle: [1.0, 1.36],
    skull: [0.108, 0.08, 0.07],
    muzzleR: [0.066, 0.036],
    nose: { r: [0.03, 0.034, 0.036] },
    nostril: [1.08, 0.05, 0.075],
    eye: { at: [0.27, 0.12, 0.19], r: 0.0185, colour: [0.03, 0.014, 0.006] },
    ear: { at: [-0.02, 0.12, 0.18], root: 0.026, leaf: [[-0.03, 0.12, 0.2, 0.024], [-0.1, 0.22, 0.34, 0.052], [-0.17, 0.32, 0.5, 0.05], [-0.22, 0.38, 0.62, 0.006]], face: [0.85, -0.1, 0.35], over: [0.2, 0, 0.3], cup: 0.7 }, // prettier-ignore
    tail: [[-0.68, 1.1, 0.045], [-0.76, 1.0, 0.04], [-0.79, 0.86, 0.02]], // prettier-ignore
    tailFlow: [-0.2, -1, 0],
    fore: [[0.42, 0.84, 0.105, 0.075], [0.32, 0.69, 0.115, 0.052], [0.36, 0.38, 0.108, 0.0275], [0.355, 0.08, 0.108, 0.0215]], // prettier-ignore
    hind: [[-0.52, 0.97, 0.095, 0.1], [-0.4, 0.715, 0.13, 0.06], [-0.61, 0.46, 0.112, 0.0305], [-0.565, 0.08, 0.112, 0.022]], // prettier-ignore
    hoof: 0.62,
    paunch: 0.95,
    frame: 0.7,
    paint(part, { x, y, n, u, v }) {
      const over = [0, 0, 0];
      let hair = 0.7;
      if (part === 'body')
        ((over[0] = ss(0.85, 0.98, y) * 0.6), (over[1] = ss(0.65, 0.55, y) * ss(0, -0.8, n[1]) + ss(0.08, 0, x) * 0.5));
      if (part === 'neck') ((hair = 1.5), (over[0] = 0.7));
      if (part === 'fore' || part === 'hind') over[1] = ss(0.35, 0.2, y) * 0.55;
      if (part === 'foot') return y < 0.045 ? { skin: [0.025, 0.02, 0.018], hair: 0, over } : { over: [0, 0.4, 0.3], hair: 0.4 };
      if (part === 'nose') return { skin: [0.02, 0.017, 0.017], wet: 0.9, hair: 0, over: [0, 0, 1] };
      if (part === 'muzzle') ((over[2] = ss(0.6, 0.95, u) * 0.5), (hair = 0.35));
      if (part === 'jaw') over[1] = 0.8;
      if (part === 'tail') ((over[2] = 0.8), (hair = 2));
      return { over, hair };
    },
    also: {
      fur: { n: 5200, len: 0.045, wide: 0.04, lift: 0.16 },
      gait: { top: [1.6, 3.2], gallop: { lift: 0.24, bob: 0.1 }, long: 1.05 },
      poses: { stand: {}, graze: { neck: -1.75, nod: 0.45, pitch: -0.32, y: -0.1 }, look: { neck: 0.2 }, lie: lying(-0.548) },
      horn: `a *= .7 + .5 * smoothstep(.3, .7, fract(vX.x * 5. + .3 * sin(vX.y * 20.)));`,
    },
  }),
};
// a stag carries antlers of three points
export const stag = {
  ...deer,
  id: 'stag',
  en: 'Sambar stag',
  extras(F) {
    deer.extras(F);
    F.pair(() => {
      F.tied('head').ink([0.2, 0.145, 0.095], 2);
      const T = (...P) => F.tube(P, [8, 5, 3][F.fine], { up: [1, 0, 0.01] });
      T(
        [0.765, 1.565, 0.045, 0.024],
        [0.71, 1.64, 0.08, 0.019],
        [0.64, 1.78, 0.155, 0.0175],
        [0.62, 1.95, 0.19, 0.016],
        [0.66, 2.1, 0.17, 0.014],
        [0.71, 2.24, 0.14, 0.002],
      );
      T([0.745, 1.6, 0.058, 0.017], [0.82, 1.68, 0.09, 0.013], [0.88, 1.79, 0.11, 0.002]);
      T([0.635, 2.02, 0.185, 0.013], [0.58, 2.12, 0.21, 0.01], [0.55, 2.22, 0.215, 0.002]);
    });
  },
};
const catPaw = (b, bone, x, z) => {
  b.egg(bone, [x + 0.004, 0.0115, z], [0.0155, 0.0105, 0.0122], [0, 0.1], { k: 0.006, tag: 10 });
  for (const [q, f] of [[-1.35, 0.008], [-0.45, 0.0145], [0.45, 0.0145], [1.35, 0.008]]) b.egg(bone, [x + f + 0.003, 0.0078, z + q * 0.0058], [0.0082, 0.0075, 0.0046], [0, 0], { k: 0.0025, tag: 10 }); // prettier-ignore
};
export const cat = {
  id: 'cat',
  en: 'Cat',
  th: 'แมว',
  ...beast({
    size: 0.6,
    height: 0.26,
    back: 0.262,
    belly: 0.14,
    wide: 0.052,
    rump: -0.214,
    chest: 0.145,
    neck: [[0.122, 0.233, 0.043], [0.147, 0.25, 0.037]], // prettier-ignore
    neckFlat: 0.9,
    head: [0.17, 0.27],
    muzzle: [0.2225, 0.2575],
    skull: [0.0395, 0.0375, 0.0405],
    muzzleR: [0.024, 0.0138],
    muzzleFlat: 1.25,
    nose: { r: [0.0085, 0.0042, 0.0052], up: 0.24 },
    nostril: [1.17, 0.1, 0.06],
    jawWide: 1.2,
    fine: 0.062,
    eye: { set: [0.1945, 0.2686, 0.0207], at: [0.67, 0.14, 0.54], r: 0.0115, gaze: [0.76, 0.06, 0.65], open: 0.95, rim: 1.0, colour: [0.36, 0.42, 0.08] }, // prettier-ignore
    ear: { at: [0.1, 0.6, 0.44], root: 0.0135, leaf: [[0.1, 0.56, 0.46, 0.0195], [0.09, 0.74, 0.52, 0.018], [0.07, 0.92, 0.57, 0.0115], [0.05, 1.08, 0.6, 0.0012]], face: [0.85, -0.05, 0.42], over: [0.4, 0, 0], inside: [0.4, 0.24, 0.2], cup: 0.55 }, // prettier-ignore
    tail: [[-0.214, 0.243, 0.0165], [-0.26, 0.232, 0.0118], [-0.31, 0.205, 0.0108], [-0.37, 0.185, 0.0102], [-0.43, 0.19, 0.0095], [-0.48, 0.21, 0.0055]], // prettier-ignore
    tailFlow: [-1, 0, 0],
    fore: [[0.125, 0.185, 0.032, 0.0225], [0.088, 0.135, 0.035, 0.0155], [0.108, 0.05, 0.032, 0.0108], [0.113, 0.0125, 0.032, 0.0105]], // prettier-ignore
    hind: [[-0.168, 0.215, 0.028, 0.03], [-0.113, 0.143, 0.041, 0.0215], [-0.188, 0.073, 0.034, 0.0112], [-0.168, 0.0125, 0.034, 0.0105]], // prettier-ignore
    paw: catPaw,
    sole: 0.02,
    tuck: 0.03,
    frame: 0.45,
    soft: true,
    shape(b, { at, face }) {
      for (const k of [0]) b.egg('head', at(0.92, -0.08, 0.13), [0.0105, 0.0088, 0.0085], [0, 0], { k: 0.005, tag: 4 }); // pads of the whiskers
    },
    paint(part, { x, y, n, u, v, w }) {
      const over = [ss(0.75, 0.95, y) * ss(0, 0.8, n[1]) * 0.6, part === 'body' || part === 'neck' ? ss(0.1, -0.7, n[1]) : 0, 0];
      let hair = 0.75;
      if (part === 'nose') return { skin: [0.34, 0.14, 0.11], wet: 0.3, hair: 0, over };
      if (part === 'muzzle' || part === 'jaw') ((over[1] = u > 0.72 ? 0.9 : 0.35), (hair = 0.4));
      if (part === 'foot')
        return { over: [0, 0.8, 0], hair: 0.35, ...(n[1] < -0.7 && y < 0.025 ? { skin: [0.25, 0.12, 0.1], hair: 0 } : {}) };
      if (part === 'tail') hair = 0.95;
      if (part === 'head' && v < -0.12) ((over[1] = 0.5), (hair = 0.9));
      return { over, hair };
    },
    extras(F, { at }) {
      if (F.fine) return;
      F.tied('head').ink([0.75, 0.74, 0.7], 2);
      for (const [v, dy] of [[-0.03, 0.1], [-0.08, -0.05], [-0.13, -0.25]]) F.tube([[...at(0.95, v, 0.2), 0.00035], [...at(0.9, v + dy * 0.5, 0.65), 0.00028], [...at(0.7, v + dy, 1.05), 0.0001]], 3); // prettier-ignore
    },
    also: {
      fur: { n: 7000, len: 0.012, wide: 0.06, lift: 0.18 },
      gait: { top: [0.9, 2.4], walk: { duty: 0.62, lift: 0.08 }, long: 1.05 },
      pupil: 'length(vec2(vX.x * mix(3.4, 1.25, uNight), vX.y * .95)) / .62',
      poses: {
        stand: { tail: 0.0 },
        sit: { pitch: 0.7, y: -0.17, x: -0.06, neck: 0.05, nod: -0.25, arch: 0.25, tail: -0.2, side: 0.5, curl: 0.16, fore: { x: -0.1, can: 0.05 }, hind: { x: 0.4, can: -1.25, out: 0.1 } }, // prettier-ignore
        loaf: {
          y: -0.5,
          tail: -0.75,
          side: 0.9,
          neck: 0.05,
          fore: { x: -0.05, y: 0.03, can: -1.4 },
          hind: { x: 0.2, can: -1.2, out: 0.6, y: 0.03 },
        },
        sleep: {
          y: -0.574,
          pitch: 0.02,
          roll: 1.4,
          bend: -0.106,
          arch: 0.487,
          neck: -0.35,
          nod: 0.093,
          tail: 0.035,
          own: 1,
          rf: { x: 0.12, y: 0.397, can: -1.37, toe: 0.7 },
          lf: { x: 0.2, y: -0.308, can: -0.3, toe: 0.7 },
          rh: { x: 0.25, y: 0.566, can: -1.616, toe: 0.7 },
          lh: { x: 0.32, y: -0.291, can: -0.5, toe: 0.7 },
        },
        arch: { arch: 0.9, y: 0.1, tail: 1.6, curl: 0.1, ear: 1, neck: -0.2 },
      },
      // mackerel stripes on back, flanks, legs and tail; marks 0: none, 1: strong
      skin: `
        vec4 m0 = nz(b, .3), m1 = nz(b + seed, .11);
        float t1 = sin((b.x + b.y * .3 + m0.r * .035) * 390. + m1.r * 2.) * smoothstep(.15, .19, b.y) + sin(b.y * 390. + b.x * 60. + m1.r * 2.) * smoothstep(.15, .1, b.y);
        // stripes are ticked hairs, not paint: soft, broken on the flanks, darkest along the spine
        float str = smoothstep(.05, .95, t1 + m1.g * .9 + m0.g * .8) * (.42 + .5 * smoothstep(.2, .26, b.y) * smoothstep(.0, .7, n.y)) * smoothstep(.09, .16, b.y + .05);
        a = mix(a, mix(c3, a * .3, .4), str * marks * step(marks, 1.5) * (1. - vK) * (1. - own));
        // the coat of three colours: patches
        if (marks > 1.5) a = mix(vec3(.74, .70, .63), a, max(own, vK));
        float p1 = nz(b, .55).r + nz(b + .3, .9).g * .5;
        a = mix(a, c1, smoothstep(.0, .03, p1) * step(1.5, marks) * (1. - own)); a = mix(a, c3, smoothstep(.10, .13, p1) * step(1.5, marks) * (1. - own));`,
    },
  }),
};
export const squirrel = {
  id: 'squirrel',
  en: 'Variable squirrel',
  th: 'กระรอก',
  ...beast({
    size: 0.36,
    height: 0.09,
    back: 0.093,
    belly: 0.04,
    wide: 0.025,
    rump: -0.095,
    chest: 0.06,
    neck: [[0.055, 0.082, 0.021], [0.073, 0.094, 0.0175]], // prettier-ignore
    neckFlat: 0.95,
    head: [0.087, 0.103],
    muzzle: [0.117, 0.095],
    skull: [0.0165, 0.0145, 0.0138],
    muzzleR: [0.0105, 0.0052],
    nose: { r: [0.0022, 0.0025, 0.0026], up: 0.08 },
    eye: { at: [0.42, 0.2, 0.36], r: 0.0036, colour: [0.012, 0.008, 0.006], deep: 0.2 },
    ear: { at: [0.02, 0.4, 0.32], root: 0.0045, leaf: [[0.02, 0.4, 0.34, 0.005], [0.0, 0.55, 0.39, 0.0068], [-0.03, 0.72, 0.42, 0.0052], [-0.04, 0.8, 0.43, 0.001]], face: [0.7, 0, 0.7], over: [0.2, 0, 0], cup: 0.4 }, // prettier-ignore
    tail: [[-0.095, 0.083, 0.0095], [-0.125, 0.083, 0.0135], [-0.16, 0.086, 0.0175], [-0.195, 0.095, 0.0185], [-0.23, 0.106, 0.0165], [-0.262, 0.112, 0.0105], [-0.28, 0.113, 0.003]], // prettier-ignore
    tailFlow: [-1, 0.0, 0.25],
    fore: [[0.046, 0.058, 0.0155, 0.0092], [0.03, 0.038, 0.019, 0.0065], [0.042, 0.014, 0.0175, 0.0042], [0.045, 0.005, 0.0175, 0.0038]], // prettier-ignore
    hind: [[-0.07, 0.066, 0.015, 0.0145], [-0.035, 0.04, 0.0225, 0.01], [-0.078, 0.018, 0.0195, 0.0048], [-0.066, 0.005, 0.0195, 0.0042]], // prettier-ignore
    paw(b, bone, x, z) {
      b.egg(bone, [x + 0.003, 0.0042, z], [0.008, 0.0038, 0.0046], [0, 0], { k: 0.002, tag: 10 });
      for (const q of [-1, -0.33, 0.33, 1])
        b.rod(bone, [x + 0.008, 0.0036, z + q * 0.0032], [x + 0.0165, 0.0018, z + q * 0.0048], 0.0014, 0.0008, {
          k: 0.0012,
          tag: 10,
        });
    },
    sole: 0.022,
    tuck: 0.05,
    lods: [3600, 900, 220],
    paint: (part, { y, n, u }) =>
      part === 'nose' ? { skin: [0.12, 0.06, 0.05], hair: 0, over: [0, 0, 0] } : { over: [ss(0.6, 0.95, y) * 0.5, part === 'body' || part === 'neck' || part === 'jaw' ? ss(0.15, -0.6, n[1]) : 0, part === 'tail' ? 0.4 : 0], hair: part === 'tail' ? 2.6 : part === 'foot' ? 0.2 : 0.7 }, // prettier-ignore
    also: {
      fur: { n: 6000, len: 0.0085, wide: 0.05, lift: 0.3 },
      gait: { top: [0.35, 0.6], gallop: { arch: 0.7, bob: 0.08, lift: 0.25 }, long: 1.2 },
      poses: { stand: {}, sit: { pitch: 0.95, y: -0.1, arch: 0.6, neck: -0.35, nod: -0.4, tail: 1.6, curl: 0.35, fore: { x: 0.12, y: 0.55, z: -0.12, can: 1.4 }, hind: { x: 0.2, can: -0.5 } } }, // prettier-ignore
    },
  }),
};

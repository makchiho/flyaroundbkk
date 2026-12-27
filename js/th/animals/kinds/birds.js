// The birds: measures and colours. Shares of colour are [saddle, belly, points] over the base colour of the coat.
import { ss } from '../field.js';
import { bird } from './bird.js';
export const egret = {
  id: 'egret',
  en: 'Egret',
  th: 'นกยาง',
  ...bird({
    body: [0.145, 0.06, 0.054],
    y0: 0.375,
    tilt: 0.42,
    size: 0.62,
    height: 0.64,
    neck: [[0.118, 0.44, 0.026], [0.158, 0.482, 0.0185], [0.13, 0.545, 0.0148], [0.108, 0.6, 0.0132]], // prettier-ignore
    head: [0.142, 0.655, 0.02],
    skull: [1.4, 0.86, 0.78],
    bill: { at: [0.166, 0.653], long: 0.085, r: 0.0072, colour: [0.02, 0.018, 0.016], blunt: 1.2 },
    eye: { r: 0.0042, at: [0.62, 0.1, 0.62], colour: [0.75, 0.55, 0.12] },
    leg: { hip: [-0.005, 0.34, 0.03], knee: [0.05, 0.28, 0.036], hock: [-0.03, 0.172, 0.031], foot: [0.0, 0.012, 0.031], toe: 0.062, r: 0.0042, bare: 0.32, thigh: 0.014, colour: [0.018, 0.017, 0.015] }, // prettier-ignore
    wing: { arm: 0.115, fore: 0.155, hand: 0.105, chord: 0.17, long: 0.2, prim: 10, sec: 11, fan: 1.15, folded: 0.31, shape: [0.72, 0.86, 0.96, 1, 0.94], high: 0.35 }, // prettier-ignore
    tail: { long: 0.1, wide: 0.3, n: 10 },
    // the neck drawn back into a tight S
    ess: [-0.56, 0.73, 1.26, -0.28, -0.73],
    coil: 1.12,
    legsOut: 0.33,
    fur: { n: 1500, len: 0.03, wide: 0.1, lift: 0.05 },
    paint(part, { x, y, z, v }) {
      if (part === 'head' && x > 0.85 && Math.abs(y + 0.1) < 0.5 && z > 0.12)
        return { skin: [0.42, 0.4, 0.08], own: ss(0.85, 1.1, x), over: [0, 0, 0], hair: 0 };
      if (part === 'head' || part === 'neck') return { over: [0.7, 0, 0], hair: 0.35 };
      return { over: [0.2, 0, 0], hair: part === 'body' && v < -0.3 ? 1.3 : 0.7 };
    },
    feathers: () => [0, 0, 0],
    also: { sheds: 0.05 },
    poses: {
      stand: { neck: 0 },
      // bent forward, neck cocked, about to strike
      hunt: { pitch: -0.36, coil: 0.55, neck: -0.25, y: -0.06, nod: 0.05 },
      strike: { pitch: -0.75, coil: -0.3, neck: -1.5, nod: -0.35, y: -0.1 },
      rest: { coil: 0.85, neck: 0, nod: -0.25 },
    },
  }),
};
// ---- town birds ----
export const pigeon = {
  id: 'pigeon',
  en: 'Pigeon',
  th: 'นกพิราบ',
  ...bird({
    body: [0.098, 0.048, 0.047],
    y0: 0.128,
    tilt: 0.3,
    size: 0.32,
    height: 0.24,
    neck: [[0.082, 0.17, 0.03], [0.09, 0.19, 0.0225], [0.09, 0.207, 0.0185]], // prettier-ignore
    head: [0.099, 0.224, 0.0168],
    skull: [1.2, 0.95, 0.88],
    bill: { at: [0.114, 0.2215], long: 0.0175, r: 0.0042, drop: 0.12, hook: 0.2, colour: [0.03, 0.026, 0.026] },
    eye: { r: 0.0036, at: [0.3, 0.16, 0.74], colour: [0.8, 0.16, 0.02] },
    leg: { hip: [0.0, 0.112, 0.021], knee: [0.03, 0.082, 0.026], hock: [-0.012, 0.038, 0.021], foot: [0.008, 0.005, 0.021], toe: 0.029, r: 0.0032, bare: 0.86, thigh: 0.016, colour: [0.42, 0.075, 0.06] }, // prettier-ignore
    wing: { arm: 0.055, fore: 0.068, hand: 0.048, chord: 0.1, long: 0.145, prim: 10, sec: 9, fan: 1.32, folded: 0.2, shape: [0.55, 0.7, 0.85, 0.97, 1], taper: 0.5, high: 0.3 }, // prettier-ignore
    tail: { long: 0.1, wide: 0.16, n: 10, vane: 0.24 },
    ess: [0, 0.3, 0.3, -0.5],
    fur: { n: 900, len: 0.014, wide: 0.25, lift: 0.05 },
    paint(part, { x, y, z, v }) {
      if (part === 'head' && x > 0.75 && y > -0.1 && z < 0.4)
        return { skin: [0.62, 0.6, 0.57], own: ss(0.8, 0.95, x) * ss(0.45, 0.3, z), over: [0, 0, 1], hair: 0 }; // cere
      return { over: [0, 0, part === 'head' ? 0.8 : part === 'neck' ? 1 : 0], hair: 0.6 };
    },
    // two dark bars across the wing, dark tips, a dark band at the end of the tail
    feathers: (part, i, t, how, j) =>
      part === 'tail'
        ? [0, 0, t > 0.78 ? 1 : 0.1]
        : how
          ? [
              t > 0.5 && part === 'prim' ? 0.9 : 0.05,
              0,
              (part === 'sec' && t > 0.72 && t < 0.95) || (part === 'cover' && t > 0.8) ? 0.95 : 0,
            ]
          : [part === 'prim' ? 0.35 + 0.5 * t : part === 'sec' ? (t > 0.72 ? 0.95 : 0.1) : 0, part === 'under' ? 0.8 : 0, 0],
    also: {
      // green and purple on the neck, changing with the direction it is seen from
      last: `{ float k = vK2 * smoothstep(.16, .185, b.y) * smoothstep(.215, .20, b.y) * step(m, .5), w = dot(N, V);
        a = mix(a, mix(vec3(.05, .22, .12), vec3(.22, .05, .24), smoothstep(.35, .8, w + (nz(b, .05).r) * .3)) * .62, k * .7); gloss = max(gloss, k); rough = mix(rough, .42, k); }`,
      gait: {
        top: [9, 9],
        walk: { duty: 0.6, lift: 0.09, roll: 0.06, bend: 0.05, nod: 0, bob: 0.012 },
        long: 0.85,
        bird: true,
        jerk: 0.09,
      },
    },
  }),
};
export const sparrow = {
  id: 'sparrow',
  en: 'Tree sparrow',
  th: 'นกกระจอก',
  ...bird({
    body: [0.044, 0.0225, 0.022],
    y0: 0.056,
    tilt: 0.3,
    size: 0.15,
    height: 0.1,
    neck: [[0.04, 0.0745, 0.0142], [0.048, 0.082, 0.0112]], // prettier-ignore
    head: [0.0525, 0.0885, 0.0128],
    skull: [1.12, 0.98, 0.95],
    bill: { at: [0.064, 0.0862], long: 0.0105, r: 0.0042, drop: 0.12, colour: [0.02, 0.018, 0.018], blunt: 1.1 },
    eye: { r: 0.0021, at: [0.42, 0.12, 0.82] },
    leg: { hip: [0, 0.048, 0.011], knee: [0.014, 0.035, 0.013], hock: [-0.006, 0.02, 0.011], foot: [0.004, 0.0025, 0.011], toe: 0.0145, r: 0.0012, bare: 0.9, thigh: 0.0075, colour: [0.35, 0.2, 0.14] }, // prettier-ignore
    wing: { arm: 0.022, fore: 0.027, hand: 0.018, chord: 0.042, long: 0.055, prim: 9, sec: 8, fan: 1.2, folded: 0.078, shape: [0.62, 0.76, 0.9, 1, 0.98], high: 0.3 }, // prettier-ignore
    tail: { long: 0.052, wide: 0.12, n: 10, vane: 0.2, fork: 0.08 },
    fur: { n: 700, len: 0.009, wide: 0.22, lift: 0.12 },
    paint(part, { x, y, z, v, n, up }) {
      if (part === 'head' || part === 'neck') {
        const black = Math.max(ss(-0.25, -0.45, y) * ss(0.45, 0.75, x) * ss(0.7, 0.45, z), ss(0.32, 0.2, Math.hypot(x - 0.05, y + 0.2)) * (z > 0.5 ? 1 : 0), ss(0.35, 0.6, x) * ss(0.35, 0.05, Math.abs(y - 0.05)) * 0.9); // prettier-ignore
        const cap = ss(0.12, 0.35, y);
        return { over: [cap, (1 - cap) * 0.95, black], hair: 0.5 };
      }
      return { over: [up > 0.2 ? 0.25 : 0, ss(0.25, -0.35, v) * 0.75, 0], hair: 0.7 };
    },
    feathers: (part, i, t, how, j) =>
      part === 'tail' ? [0.1, 0, 0.35] : how ? [part === 'cover' ? 1 : 0.35, t > 0.86 && part !== 'prim' ? 0.8 : 0, part === 'prim' ? 0.45 : j > 0.3 && j < 0.6 ? 0.5 : 0.1] : [0.4, part === 'under' ? 0.7 : 0, 0.35], // prettier-ignore
    also: { gait: { top: [9, 9], hop: true, long: 0.8, bird: true } },
  }),
};
export const myna = {
  id: 'myna',
  en: 'Common myna',
  th: 'นกเอี้ยง',
  ...bird({
    body: [0.068, 0.0335, 0.0325],
    y0: 0.108,
    tilt: 0.42,
    size: 0.25,
    height: 0.17,
    neck: [[0.058, 0.145, 0.0235], [0.066, 0.156, 0.0195]], // prettier-ignore
    head: [0.077, 0.1655, 0.0162],
    skull: [1.2, 0.92, 0.88],
    bill: { at: [0.0925, 0.1625], long: 0.019, r: 0.0046, drop: 0.1, colour: [0.72, 0.42, 0.03], blunt: 1.2 },
    eye: { r: 0.0029, at: [0.4, 0.16, 0.76], colour: [0.24, 0.06, 0.02] },
    leg: { hip: [0, 0.09, 0.016], knee: [0.022, 0.07, 0.02], hock: [-0.01, 0.04, 0.017], foot: [0.006, 0.0045, 0.017], toe: 0.026, r: 0.0024, bare: 0.8, thigh: 0.012, colour: [0.62, 0.36, 0.03] }, // prettier-ignore
    wing: { arm: 0.036, fore: 0.044, hand: 0.03, chord: 0.07, long: 0.092, prim: 9, sec: 8, fan: 1.2, folded: 0.13, high: 0.3 }, // prettier-ignore
    tail: { long: 0.075, wide: 0.2, n: 10, vane: 0.24 },
    fur: { n: 700, len: 0.012, wide: 0.22, lift: 0.08 },
    paint(part, { x, y, z, v }) {
      // yellow skin round and behind the eye
      if (part === 'head' && Math.hypot((x - 0.18) * 0.7, y - 0.02) < 0.34 && z > 0.45)
        return { skin: [0.75, 0.45, 0.03], own: 1, over: [0, 0, 1], hair: 0 };
      if (part === 'head' || part === 'neck') return { over: [0, 0, 0.95], hair: 0.5 };
      return { over: [0, v < -0.35 ? ss(-0.35, -0.8, v) * 0.5 : 0, ss(0.75, 1, x)], hair: 0.6 };
    },
    // a white patch that flashes in flight, white tips to the tail
    feathers: (part, i, t, how) =>
      part === 'tail' ? [0, t > 0.82 ? 1 : 0, 0.9] : how ? [0.3, part === 'prim' && t > 0.42 && t < 0.56 ? 0.9 : 0, part === 'prim' ? 0.85 : 0] : [0, part === 'prim' ? ss(0.42, 0.36, t) : part === 'under' ? 0.5 : 0, part === 'prim' ? 0.95 : part === 'sec' ? 0.5 : 0], // prettier-ignore
    also: { gait: { top: [1.2, 9], walk: { roll: 0.07, bob: 0.015, duty: 0.58, lift: 0.1 }, long: 0.95, bird: true } },
  }),
};
export const swallow = {
  id: 'swallow',
  en: 'Barn swallow',
  th: 'นกนางแอ่น',
  ...bird({
    body: [0.046, 0.0175, 0.017],
    y0: 0.04,
    tilt: 0.75,
    size: 0.2,
    height: 0.085,
    neck: [[0.03, 0.069, 0.0135], [0.034, 0.075, 0.012]], // prettier-ignore
    head: [0.039, 0.0805, 0.0108],
    skull: [1.12, 0.9, 0.95],
    bill: { at: [0.0485, 0.0785], long: 0.0055, r: 0.0032, colour: [0.012, 0.012, 0.014], flat: 1.5, blunt: 1 },
    eye: { r: 0.002, at: [0.4, 0.15, 0.8] },
    leg: { hip: [0.002, 0.026, 0.008], knee: [0.01, 0.019, 0.009], hock: [-0.002, 0.012, 0.008], foot: [0.003, 0.002, 0.008], toe: 0.01, r: 0.0009, bare: 0.9, thigh: 0.006, colour: [0.02, 0.016, 0.014] }, // prettier-ignore
    wing: { arm: 0.018, fore: 0.026, hand: 0.022, chord: 0.036, long: 0.098, prim: 9, sec: 7, fan: 1.35, folded: 0.125, shape: [0.42, 0.55, 0.7, 0.86, 1], slim: 1.9, taper: 0.3, high: 0.3 }, // prettier-ignore
    tail: { long: 0.075, wide: 0.17, n: 8, vane: 0.1, fork: 0.85 },
    fur: { n: 300, len: 0.006, wide: 0.25, lift: 0.04 },
    paint(part, { x, y, v, up }) {
      if (part === 'head' || part === 'neck') {
        const red = Math.max(ss(0.05, -0.15, y) * ss(-0.1, 0.25, x), ss(0.7, 0.9, x) * ss(0.7, 0.4, y));
        return { over: [red, 0, 0], hair: 0.3 };
      }
      return { over: [0, ss(0.05, -0.2, v), 0], hair: 0.3 };
    },
    feathers: (part, i, t) => (part === 'under' ? [0, 0.7, 0] : part === 'tail' ? [0, t > 0.55 && t < 0.7 ? 0.7 : 0, 0.3] : part === 'prim' || part === 'sec' ? [0, 0, 0.7] : [0, 0, 0]), // prettier-ignore
  }),
};
// ---- birds of prey ----
const raptor = (S) =>
  bird({
    body: [0.15, 0.066, 0.064],
    y0: 0.22,
    tilt: 0.6,
    size: 0.56,
    height: 0.42,
    neck: [[0.108, 0.312, 0.037], [0.124, 0.336, 0.0265]], // prettier-ignore
    head: [0.144, 0.358, 0.029],
    skull: [1.18, 0.9, 0.88],
    bill: { at: [0.172, 0.354], long: 0.036, r: 0.0115, drop: 0.25, hook: 1, high: 1.15, colour: [0.32, 0.32, 0.26], blunt: 1.8 },
    eye: { r: 0.006, at: [0.45, 0.2, 0.68], colour: [0.25, 0.1, 0.02] },
    leg: { hip: [0.0, 0.17, 0.034], knee: [0.05, 0.13, 0.042], hock: [-0.01, 0.066, 0.034], foot: [0.012, 0.012, 0.034], toe: 0.045, r: 0.0065, bare: 0.8, thigh: 0.024, colour: [0.62, 0.5, 0.1], stout: 0.8, talon: 2.4 }, // prettier-ignore
    wing: { arm: 0.13, fore: 0.17, hand: 0.11, chord: 0.2, long: 0.3, prim: 10, sec: 12, fan: 1.3, folded: 0.42, shape: [0.62, 0.78, 0.92, 1, 0.9], slim: 2.0, taper: 0.55, waist: 0.92, high: 0.3 }, // prettier-ignore
    tail: { long: 0.2, wide: 0.24, n: 12, vane: 0.2 },
    fur: { n: 1500, len: 0.022, wide: 0.24, lift: 0.05 },
    ...S,
  });
export const kite = {
  id: 'kite',
  en: 'Brahminy kite',
  th: 'เหยี่ยวแดง',
  ...raptor({
    paint: (part, { v, u }) => ({
      over: [0, part === 'head' || part === 'neck' ? 1 : ss(0.15, 0.4, u) * (v < 0.6 ? 1 : 0.6), 0],
      hair: 0.8,
      skin: null,
    }),
    feathers: (part, i, t, how) => [
      part === 'under' ? 1 : 0,
      0,
      part === 'prim' && !how ? ss(0.4, 0.6, t) : how && part === 'prim' ? ss(0.8, 1, t) : 0,
    ],
  }),
};
export const seaeagle = {
  id: 'seaeagle',
  en: 'White-bellied sea eagle',
  th: 'นกออก',
  ...raptor({
    body: [0.21, 0.1, 0.095],
    y0: 0.33,
    tilt: 0.75,
    size: 0.85,
    height: 0.62,
    neck: [[0.14, 0.485, 0.068], [0.155, 0.515, 0.056]], // prettier-ignore
    head: [0.18, 0.548, 0.042],
    bill: { at: [0.222, 0.542], long: 0.058, r: 0.019, drop: 0.22, hook: 1, high: 1.15, colour: [0.2, 0.21, 0.23], blunt: 1.8 },
    eye: { r: 0.0085, at: [0.45, 0.2, 0.68], colour: [0.1, 0.05, 0.02] },
    leg: { hip: [0.0, 0.25, 0.05], knee: [0.07, 0.2, 0.062], hock: [-0.015, 0.095, 0.05], foot: [0.018, 0.018, 0.05], toe: 0.07, r: 0.01, bare: 0.85, thigh: 0.03, colour: [0.55, 0.5, 0.36], stout: 0.8, talon: 2.4 }, // prettier-ignore
    wing: { arm: 0.22, fore: 0.29, hand: 0.17, chord: 0.36, long: 0.44, prim: 10, sec: 14, fan: 1.3, folded: 0.62, shape: [0.66, 0.82, 0.95, 1, 0.9], slim: 1.9, taper: 0.55, waist: 0.85, high: 0.3 }, // prettier-ignore
    tail: { long: 0.2, wide: 0.5, n: 12, vane: 0.3, fork: -0.4 },
    fur: { n: 1700, len: 0.03, wide: 0.24, lift: 0.05 },
    paint: (part, { v, u }) => ({ over: [0, part === 'body' ? ss(0.5, 0.1, v + (u > 0.4 ? -0.4 : 0)) : 1, 0], hair: 0.8 }),
    feathers: (part, i, t, how) =>
      part === 'under'
        ? [0, 1, 0]
        : part === 'tail'
          ? [0, t > 0.5 ? 1 : 0, 0.6]
          : [0.2, 0, part === 'prim' || part === 'sec' ? 0.8 : 0],
  }),
};
export const hornbill = {
  id: 'hornbill',
  en: 'Great hornbill',
  th: 'นกกก',
  ...bird({
    body: [0.21, 0.092, 0.086],
    y0: 0.27,
    tilt: 0.62,
    size: 1.05,
    height: 0.62,
    neck: [[0.14, 0.42, 0.058], [0.165, 0.465, 0.043], [0.17, 0.505, 0.037]], // prettier-ignore
    head: [0.195, 0.545, 0.038],
    skull: [1.25, 0.98, 0.86],
    bill: {
      at: [0.232, 0.54],
      long: 0.2,
      r: 0.026,
      drop: 0.24,
      colour: [0.75, 0.5, 0.12],
      lower: [0.72, 0.58, 0.3],
      high: 1.1,
      flat: 0.62,
      blunt: 1.7,
      gape: 0.42,
    },
    eye: { r: 0.0085, at: [0.42, 0.05, 0.72], colour: [0.6, 0.06, 0.03] },
    leg: { hip: [0.0, 0.2, 0.046], knee: [0.06, 0.16, 0.055], hock: [-0.015, 0.085, 0.045], foot: [0.015, 0.014, 0.045], toe: 0.06, r: 0.0095, bare: 0.8, thigh: 0.032, colour: [0.1, 0.1, 0.09], stout: 0.85 }, // prettier-ignore
    wing: { arm: 0.17, fore: 0.22, hand: 0.14, chord: 0.33, long: 0.36, prim: 10, sec: 12, fan: 1.2, folded: 0.5, shape: [0.72, 0.88, 0.98, 1, 0.86], slim: 2.0, taper: 0.6, high: 0.3 }, // prettier-ignore
    tail: { long: 0.4, wide: 0.12, n: 10, vane: 0.17 },
    fur: { n: 1500, len: 0.05, wide: 0.16, lift: 0.08 },
    paint: (part, { x, y, v, u }) =>
      part === 'head' ? { over: [0, 0, ss(-0.2, 0.2, x) * ss(0.9, 0.5, y)].map((q, i) => (i === 1 ? 1 - ss(-0.2, 0.2, x) : q)), hair: 0.7 } : { over: [0, part === 'neck' ? 1 : ss(-0.35, -0.55, u) * ss(0.4, -0.1, v), 0], hair: part === 'neck' ? 1.4 : 0.7 }, // prettier-ignore
    feathers: (part, i, t, how) =>
      part === 'tail' ? [0, t > 0.88 || t < 0.6 ? 1 : 0, t < 0.88 && t > 0.6 ? 1 : 0] : part === 'prim' ? [0, t > 0.85 && !how ? 1 : 0, 0] : part === 'sec' ? [0, (how ? t > 0.86 : t > 0.88) ? 1 : 0, 0] : [0, how && t > 0.8 ? 0.8 : 0, 0], // prettier-ignore
    extras(F) {
      // the casque: a hollow double-ridged helmet on the bill
      F.tied('head').ink([0.78, 0.52, 0.1], 2);
      const n = [7, 5, 3][F.fine];
      F.tube(Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [0.172 + 0.165 * t, 0.588 + 0.012 * Math.sin(t * 2.6) - 0.022 * t, 0, 0.027 * Math.sqrt(Math.max(0.01, 1 - (t * 2 - 1) ** 6)) * (1 - 0.25 * t)]; }), [10, 7, 5][F.fine], { sq: 0.85, up: [0, 0, 1] }); // prettier-ignore
    },
  }),
};
// ---- poultry ----
const comb = (F, H, big) => {
  // a serrated leaf along the crown, wattles under the bill
  const { hx, hy, hr } = H,
    n = F.fine === 2 ? 3 : 12;
  F.tied('head').ink([0.5, 0.025, 0.02], 0);
  for (const s of [1, -1])
    F.sheet(
      Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n,
          x = hx + hr * (1.25 - 2.5 * t),
          y0 = hy + hr * (0.35 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.1))),
          h = big * hr * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.12)) * (0.65 + 0.35 * Math.abs(Math.cos(t * Math.PI * 5)));
        return [0, 0.5, 1].map((u) => [x - 0.25 * h * u, y0 + h * u, s * hr * 0.16 * (1 - u * 0.85)]);
      }),
      { out: [hx, hy, -s * 9], flat: true },
    );
  F.pair(() =>
    F.tied('jaw')
      .ink([0.5, 0.025, 0.02], 0)
      .ball(
        [hx + hr * 0.95, hy - hr * (0.75 + 0.3 * big), hr * 0.22],
        [hr * 0.28, hr * 0.42 * big, hr * 0.14],
        F.fine ? 5 : 8,
        F.fine ? 4 : 6,
      ),
  );
};
const fowl = (S) =>
  bird({
    body: [0.125, 0.074, 0.066],
    y0: 0.215,
    tilt: 0.18,
    size: 0.44,
    height: 0.4,
    neck: [[0.108, 0.262, 0.044], [0.13, 0.3, 0.031], [0.137, 0.335, 0.0235]], // prettier-ignore
    head: [0.147, 0.366, 0.0195],
    skull: [1.2, 0.98, 0.85],
    bill: { at: [0.165, 0.363], long: 0.02, r: 0.0065, drop: 0.25, hook: 0.35, colour: [0.35, 0.24, 0.1], blunt: 1.4 },
    eye: { r: 0.0043, at: [0.35, 0.15, 0.72], colour: [0.6, 0.2, 0.03] },
    leg: { hip: [0, 0.185, 0.035], knee: [0.045, 0.145, 0.043], hock: [-0.02, 0.085, 0.036], foot: [0.004, 0.0085, 0.036], toe: 0.052, r: 0.006, bare: 0.72, thigh: 0.026, colour: [0.42, 0.34, 0.12], stout: 0.75 }, // prettier-ignore
    wing: { arm: 0.07, fore: 0.08, hand: 0.05, chord: 0.12, long: 0.12, prim: 10, sec: 10, fan: 1.1, folded: 0.19, shape: [0.8, 0.95, 1, 0.95, 0.8], high: 0.25 }, // prettier-ignore
    tail: { long: 0.13, wide: 0.12, n: 10, vane: 0.3, rise: 0.75, y: 0.028 },
    ess: [0, 0.4, 0.4, -0.7],
    fur: { n: 1600, len: 0.03, wide: 0.24, lift: 0.08 },
    ...S,
    poses: { peck: { pitch: -0.42, neck: -1.75, nod: -0.55, y: -0.06 }, scratch: { pitch: -0.2, neck: -0.9, nod: -0.4 }, brood: { y: -0.27, hind: { x: 0.0 }, neck: 0.1 }, ...S.poses }, // prettier-ignore
  });
const face = (x, y, z) => x > 0.15 && Math.abs(y + 0.05) < 0.75 && z > 0.3;
export const hen = {
  id: 'hen',
  en: 'Hen',
  th: 'แม่ไก่',
  ...fowl({
    paint: (part, { x, y, z, v, n }) => (part === 'head' && face(x, y, z) ? { skin: [0.42, 0.06, 0.045], own: 0.85, over: [1, 0, 0], hair: 0.1 } : { over: [part === 'neck' || part === 'head' ? 1 : 0, part === 'body' ? ss(0.1, -0.5, v) * 0.5 : 0, 0], hair: 0.8 }), // prettier-ignore
    feathers: (part, i, t, how) => (part === 'tail' ? [0, 0, 0.9] : [0.1, 0, part === 'prim' ? 0.6 : 0.15]),
    extras: (F, H) => comb(F, H, 0.45),
  }),
};
export const rooster = {
  id: 'rooster',
  en: 'Rooster',
  th: 'ไก่ชน',
  ...fowl({
    y0: 0.27,
    tilt: 0.38,
    height: 0.52,
    size: 0.6,
    spur: true,
    neck: [[0.115, 0.345, 0.047], [0.14, 0.395, 0.033], [0.143, 0.44, 0.0255]], // prettier-ignore
    head: [0.153, 0.478, 0.0215],
    bill: { at: [0.173, 0.475], long: 0.022, r: 0.0072, drop: 0.25, hook: 0.35, colour: [0.45, 0.32, 0.12], blunt: 1.4 },
    leg: { hip: [0, 0.225, 0.037], knee: [0.05, 0.18, 0.046], hock: [-0.022, 0.108, 0.038], foot: [0.004, 0.0095, 0.038], toe: 0.058, r: 0.007, bare: 0.72, thigh: 0.03, colour: [0.5, 0.4, 0.12], stout: 0.75 }, // prettier-ignore
    tail: { long: 0.13, wide: 0.14, n: 10, vane: 0.3, rise: 0.55, y: 0.028 },
    paint: (part, { x, y, z, v, u }) => (part === 'head' && face(x, y, z) ? { skin: [0.5, 0.045, 0.035], own: 0.9, over: [1, 0, 0], hair: 0.1 } : { over: [part === 'neck' || part === 'head' ? 1 : ss(-0.2, -0.5, u) * ss(0.2, 0.6, v), 0, part === 'body' && v < 0.2 ? 1 : 0], hair: part === 'neck' ? 1.5 : 0.8 }), // prettier-ignore
    feathers: (part, i, t, how) =>
      part === 'tail'
        ? [0, 0, 1]
        : part === 'cover'
          ? [0.35, 0, 0]
          : part === 'sec'
            ? [0.1, 0, t > 0.6 ? 0.9 : 0.2]
            : [0.3, 0, 0.5],
    extras(F, H) {
      comb(F, H, 0.95);
      // sickle feathers in a high arc, falling behind
      const n = [7, 5, 3][F.fine];
      for (const [k, l, w, up] of [
        [0, 0.3, 0.02, 1],
        [1, 0.27, 0.019, 0.85],
        [-1, 0.27, 0.019, 0.85],
        [2, 0.22, 0.017, 0.6],
        [-2, 0.22, 0.017, 0.6],
        [3, 0.17, 0.015, 0.35],
        [-3, 0.17, 0.015, 0.35],
      ]) {
        const P = Array.from({ length: n + 1 }, (_, i) => {
            const t = i / n,
              c = H.T([-0.115 - l * (0.25 * t + 0.62 * t * t), 0.03 + l * up * (1.35 * t - 1.25 * t * t), k * 0.006 + k * 0.012 * t]);
            return [-1, 0, 1].map((j) => [c[0] - j * w * 0.5 * Math.sin(Math.PI * Math.min(1, t + 0.18)) * (1 - t), c[1] + j * w * 0.8 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.12)), c[2] + (j ? -0.004 * Math.sign(k || 1) : 0)]);
          }); // prettier-ignore
        F.tied('tail1')
          .coat([0, 0, 1], 6)
          .sheet(P, { out: H.T([-0.2, 0.1, k >= 0 ? -9 : 9]), flat: true, uv: (i, j) => [j - 1, i / n] });
      }
    },
    poses: { crow: { pitch: 0.35, neck: 0.55, nod: 0.45, jaw: 0.45, coil: -0.2, flap: 0 } },
  }),
};
export const chick = {
  id: 'chick',
  en: 'Chick',
  th: 'ลูกเจี๊ยบ',
  ...bird({
    body: [0.03, 0.022, 0.021],
    y0: 0.046,
    tilt: 0.25,
    size: 0.1,
    height: 0.085,
    neck: [[0.022, 0.062, 0.0155], [0.026, 0.068, 0.0135]], // prettier-ignore
    head: [0.03, 0.0755, 0.0122],
    bill: { at: [0.0415, 0.074], long: 0.006, r: 0.0026, colour: [0.55, 0.3, 0.1], blunt: 1.2 },
    eye: { r: 0.002, at: [0.35, 0.1, 0.84] },
    leg: { hip: [0, 0.036, 0.01], knee: [0.01, 0.028, 0.012], hock: [-0.005, 0.017, 0.01], foot: [0.002, 0.0024, 0.01], toe: 0.014, r: 0.0014, bare: 0.75, thigh: 0.007, colour: [0.55, 0.32, 0.12] }, // prettier-ignore
    wing: { arm: 0.008, fore: 0.009, hand: 0.006, chord: 0.013, long: 0.012, prim: 4, sec: 4, folded: 0.026, high: 0.25 }, // prettier-ignore
    tail: { long: 0.008, wide: 0.2, n: 4, vane: 0.6 },
    fur: { n: 2200, len: 0.004, wide: 0.13, lift: 0.5 },
    paint: (part, { v, up }) => ({ over: [ss(0.5, 0.9, up) * 0.8, 0, 0], hair: 1 }),
    poses: { peck: { pitch: -0.3, neck: -1.1, nod: -0.5, y: -0.05 } },
  }),
};

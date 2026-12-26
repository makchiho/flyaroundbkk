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
    coil: 1,
    legsOut: 0.33,
    fur: { n: 1500, len: 0.03, wide: 0.1, lift: 0.05 },
    paint(part, { x, y, z, v }) {
      if (part === 'head' && x > 0.85 && Math.abs(y + 0.1) < 0.5 && z > 0.12) return { skin: [0.42, 0.4, 0.08], own: ss(0.85, 1.1, x), over: [0, 0, 0], hair: 0 };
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
      rest: { coil: 0.78, neck: 0.05 },
    },
  }),
};

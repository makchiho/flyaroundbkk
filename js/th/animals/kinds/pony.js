// The small sturdy ponies that go before the carriages of Lampang: a deep barrel, a thick neck with a falling mane, a long tail, one round hoof
// to a leg. Coats are [body, legs and mane, belly, muzzle].
import { ss } from '../field.js';
import { beast } from './beast.js';
// one solid hoof: a pastern and a cone cut off flat
const hoofs = (b, bone, x, z) => {
  b.rod(bone, [x - 0.012, 0.105, z], [x + 0.012, 0.055, z], 0.034, 0.037, { k: 0.02, tag: 8 });
  b.rod(bone, [x + 0.012, 0.05, z], [x + 0.026, 0.016, z], 0.04, 0.05, { k: 0.008, tag: 10 });
  b.egg(bone, [x + 0.022, -0.035, z], [0.12, 0.035, 0.12], [0, 0], { cut: true, k: 0.004 });
};
export const pony = {
  id: 'pony',
  en: 'Pony',
  th: 'ม้า',
  ...beast({
    size: 2,
    height: 1.3,
    back: 1.25,
    belly: 0.6,
    wide: 0.235,
    rump: -0.72,
    chest: 0.5,
    neck: [[0.44, 1.14, 0.19], [0.66, 1.36, 0.125]], // prettier-ignore
    neckFlat: 0.48,
    head: [0.76, 1.47],
    muzzle: [1.0, 1.14],
    skull: [0.13, 0.115, 0.083],
    muzzleR: [0.084, 0.05],
    muzzleFlat: 0.74,
    jawWide: 0.85,
    nose: { r: [0.044, 0.05, 0.05] },
    nostril: [1.06, 0.03, 0.095],
    eye: { at: [0.26, 0.1, 0.17], r: 0.0225, deep: 0.12, rim: 1.1, colour: [0.03, 0.014, 0.006] },
    ear: { at: [-0.12, 0.2, 0.12], root: 0.026, leaf: [[-0.12, 0.22, 0.13, 0.024], [-0.14, 0.3, 0.145, 0.03], [-0.15, 0.4, 0.14, 0.022], [-0.13, 0.48, 0.12, 0.003]], face: [0.8, 0.1, 0.5] }, // prettier-ignore
    tail: [[-0.72, 1.17, 0.05], [-0.82, 1.08, 0.06], [-0.86, 0.86, 0.075], [-0.86, 0.6, 0.068], [-0.84, 0.36, 0.02]], // prettier-ignore
    tailFlow: [-0.05, -1, 0],
    fore: [[0.42, 0.85, 0.12, 0.105], [0.32, 0.7, 0.13, 0.07], [0.355, 0.4, 0.122, 0.041], [0.35, 0.13, 0.122, 0.031]], // prettier-ignore
    hind: [[-0.54, 1.0, 0.11, 0.135], [-0.42, 0.74, 0.15, 0.082], [-0.655, 0.47, 0.128, 0.045], [-0.615, 0.13, 0.128, 0.033]], // prettier-ignore
    paw: hoofs,
    sole: 0.014,
    paunch: 1.03,
    frame: 0.55,
    shape(b) {
      // the mane falls to the right of the crest, with a lock over the forehead
      const crest = [[0.36, 1.34], [0.5, 1.45], [0.62, 1.545], [0.72, 1.6]]; // prettier-ignore
      for (let i = 1; i < crest.length; i++) {
        const [a, c] = [crest[i - 1], crest[i]];
        b.rod(i < 2 ? 'neck1' : 'neck2', [a[0], a[1] - 0.045, 0], [c[0], c[1] - 0.045, 0], 0.045, 0.042, { k: 0.02, flat: [[0, 0, 1], 0.55], tag: 11 }); // prettier-ignore
      }
      for (let i = 0; i < 6; i++) {
        const t = i / 5,
          x = 0.37 + t * 0.33,
          y = 1.335 + t * 0.25,
          l = 0.17 - 0.05 * t + 0.02 * Math.sin(i * 2.4);
        b.rod(i < 2 ? 'neck1' : 'neck2', [x, y - 0.03, 0.035], [x - 0.01, y - l, 0.098 - 0.02 * t], 0.034, 0.014, {
          k: 0.012,
          tag: 11,
        });
      }
      b.egg('head', [0.8, 1.545, 0], [0.055, 0.035, 0.034], [0, -0.7], { k: 0.02, tag: 11 });
    },
    paint(part, { x, y, n, u, v }) {
      const over = [0, 0, 0];
      let hair = 0.4;
      if (part === 'hump') return { over: [1, 0, 0], hair: 1.5, flow: x > 1.18 ? [0.5, -0.9, 0.15] : [-0.15, -0.75, 0.75] };
      if (part === 'body') over[1] = ss(0.62, 0.5, y) * ss(0, -0.7, n[1]);
      if (part === 'fore' || part === 'hind') over[0] = ss(0.42, 0.28, y) * 0.9;
      if (part === 'foot') return { skin: [0.045, 0.036, 0.03], hair: 0, over: [1, 0, 0] };
      if (part === 'muzzle') over[2] = ss(0.6, 0.95, u) * 0.9;
      if (part === 'nose') return { over: [0, 0, 1], hair: 0.15, wet: 0.2 };
      if (part === 'jaw') over[2] = ss(0.55, 0.85, u) * 0.8;
      if (part === 'tail') return { over: [1, 0, 0], hair: 2, flow: [-0.05, -1, 0.05] };
      if (part === 'head' && Math.abs(v) < 0.0001) hair = 0.3;
      return { over, hair };
    },
    also: {
      fur: { n: 5200, len: 0.034, wide: 0.05, lift: 0.12 },
      shag: 0.45,
      gait: { top: [1.45, 3.6], walk: { duty: 0.62, lift: 0.09 }, trot: { duty: 0.44, lift: 0.15, bob: 0.03 }, long: 1.05 },
      poses: {
        stand: {},
        // one hind hoof tipped, the head low
        rest: { neck: -0.28, nod: -0.05, y: -0.006, roll: 0.03, rh: { x: 0.07, y: 0.035, toe: 0.55 } },
        graze: { neck: -1.75, nod: 0.6, pitch: -0.2, y: -0.06 },
        look: { neck: 0.12 },
      },
    },
  }),
};

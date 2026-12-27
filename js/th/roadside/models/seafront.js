// Before the shops and guest houses behind a beach: a board on two legs and a stand hung with swimming rings and masks. Front is +z.
import { M, TINT, rnd, sign } from './parts.js';
const { sin, cos, PI } = Math,
  BRIGHT = [0xf2c21c, 0xe8417a, 0x2f9fd0, 0x3fae6a, 0xf07a1c];
const ring = (n, r, c, tilt = 0) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * 2 * PI;
    return [c[0] + cos(a) * r, c[1] + sin(a) * r, c[2] + sin(a) * r * tilt];
  });
export const SEAFRONT = {
  // what is to be had: scooters, washing, trips to the islands (TOURS in prints.js)
  tourBoard: (f) => {
    for (const s of [-1, 1]) {
      f.push()
        .move(0, 0, s * 0.23)
        .tilt(-s * 0.19);
      f.ink(0xe9e6dc, M.wood).box(0, 0.08, 0, 0.8, 1.2, 0.028);
      for (const x of [-0.37, 0.37]) f.ink(0x6a4526, M.wood).box(x, 0, 0, 0.05, 1.32, 0.045);
      sign(f, 0, 0.7, s * 0.019, 0.68, 1.02, s > 0 ? 2 : 3, 'tour');
      f.pop();
    }
  },
  // the same words in a box of white plastic with tubes in it, on a post where cars see it
  // a lantern on a wooden post in the sand; +z is the sea
  beachLamp: (f) => {
    f.ink(0x6b4e34, M.wood).rod([0, -0.3, 0], [0, 2.75, 0], 0.05, 0.042, 7).rod([0, 2.55, -0.12], [0, 2.62, 0.52], 0.026, undefined, 6).rod([0, 2.2, 0], [0, 2.58, 0.3], 0.018, undefined, 5);
    f.ink(0x23262a, M.paint).rod([0, 2.6, 0.45], [0, 2.44, 0.45], 0.006, undefined, 4).lathe([[0.03, 2.44], [0.15, 2.34], [0.16, 2.32]].reverse(), 12, 0, 0, 0.45);
    f.ink(0xffd9a0, M.lamp).ball(0, 2.29, 0.45, 0.06, 0.07, 0.06, 8);
    f.lamp(0, 2.29, 0.45, 1.6);
  }, // prettier-ignore
  lightBox: (f) => {
    f.ink(0x3a3f44, M.paint).rod([0, 0, 0], [0, 2.1, 0], 0.045, undefined, 8).box(0, 0, 0, 0.3, 0.03, 0.3);
    f.ink(0x23262a, M.paint).box(0, 2.08, 0, 0.84, 1.24, 0.17, { r: 0.015 });
    for (const s of [1, -1]) sign(f, 0, 2.7, s * 0.088, 0.76, 1.15, s > 0 ? 2 : 3, 'tour');
    for (const s of [1, -1]) f.lamp(0, 2.7, s * 0.45, 1.4);
  },
  // a frame with rings, mats and a crocodile's worth of plastic, moving a little in the wind
  swimRings: (f) => {
    const R = rnd(31),
      n = [18, 12, 8, 6][f.q];
    f.ink(0xb9bdbe, M.chrome);
    for (const s of [-1, 1]) f.rod([s * 1.05, 0, 0.3], [s * 1.05, 1.95, 0], 0.014, undefined, 6).rod([s * 1.05, 0, -0.3], [s * 1.05, 1.95, 0], 0.014, undefined, 6);
    f.rod([-1.1, 1.95, 0], [1.1, 1.95, 0], 0.014, undefined, 6).rod([-1.05, 1.0, 0.146], [1.05, 1.0, 0.146], 0.01, undefined, 5);
    [[-0.72, 1.54, 0.29], [-0.06, 1.5, 0.33], [0.66, 1.55, 0.28]].forEach(([x, y, r], i) => {
      f.ink(i === 1 ? TINT : BRIGHT[i], M.plastic).tube(ring(n, r, [x, y, 0.09], -0.08), 0.085, [9, 7, 5, 4][f.q]);
      if (f.q < 2) for (let k = 0; k < 5; k++) {
        const a = (k / 5) * 2 * PI + i;
        f.ink(0xf7f5ee, M.plastic).ball(x + cos(a) * r, y + sin(a) * r, 0.15, 0.045, 0.045, 0.03, 6);
      }
    });
    // masks and snorkels below
    if (f.q < 3) for (let x = -0.9; x < 0.95; x += 0.26) {
      const c = R.pick(BRIGHT);
      f.ink(c, M.plastic).box(x, 0.78, 0.17, 0.17, 0.1, 0.06, { r: 0.02 }).ink(0x24343c, M.dark).box(x, 0.795, 0.202, 0.14, 0.07, 0.004);
      if (f.q < 2) f.ink(c, M.plastic).tube([[x + 0.1, 0.99, 0.16], [x + 0.11, 0.68, 0.17], [x + 0.07, 0.63, 0.18], [x + 0.02, 0.66, 0.19]], 0.011, 5);
    }
    // a basket of balls
    f.ink(0xe9e6dc, M.plastic).lathe([[0.2, 0], [0.27, 0.36], [0.255, 0.36], [0.19, 0.03]], 12, 0.62, 0, 0.32);
    for (const [x, z, c] of [[0.54, 0.3, 0], [0.71, 0.38, 2], [0.63, 0.24, 1], [0.64, 0.33, 3]]) f.ink(BRIGHT[c], M.plastic).ball(x, 0.37 + (c === 3 ? 0.13 : 0), z, 0.105, 0.105, 0.105, 8);
  }, // prettier-ignore
};

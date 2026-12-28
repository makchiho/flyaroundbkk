// What is brought in the morning: ice in sacks, vegetables on a pickup hung all over with bags, gas, the papers; and low seats in the sand
// before a bar. Vehicles: nose to +x, the kerb with the shops is -z. The seats: +z is the sea.
import { M, TINT, rnd, heap, crate, gas, bottle, STEEL } from './parts.js';
import { THINGS } from './things.js';
import { pickup } from './auto.js';
const { sin, PI } = Math;
// a woven sack, full of crushed ice and tied: lies along x and sags over what is below it, or stands
function sack(f, x, y, z, turn, col, up = false) {
  const n = f.q > 1 ? 7 : 12;
  f.push().move(x, y, z).turn(turn).ink(col, M.cloth);
  if (up) f.lathe([[0.12, 0], [0.19, 0.04], [0.205, 0.2], [0.18, 0.37], [0.1, 0.47], [0.035, 0.52], [0.075, 0.6], [0.05, 0.62]], n);
  else {
    f.ball(-0.12, 0.12, 0, 0.2, 0.125, 0.185, n).ball(0.09, 0.115, 0.01, 0.21, 0.12, 0.175, n);
    if (f.q < 2) f.rod([0.27, 0.12, 0], [0.33, 0.13, 0.01], 0.045, 0.02, 7).rod([0.33, 0.13, 0.01], [0.4, 0.12, 0.03], 0.02, 0.06, 7);
  }
  if (f.q < 2) f.ink(0xc8321e, M.plastic).rod(up ? [0, 0.505, 0] : [0.32, 0.128, 0.01], up ? [0, 0.525, 0] : [0.34, 0.132, 0.01], up ? 0.04 : 0.027, undefined, 7);
  f.pop();
} // prettier-ignore
// a thin bag hung by its knot, what is in it draws it out to a drop; or a bunch of greens hung by the stalks
function bag(f, R, x, h, z, col, far) {
  const r = R.in(0.042, 0.062),
    l = R.in(0.15, 0.24);
  if (far) return f.ink(col, M.liquid).lathe([[0.001, h - l], [r, h - l * 0.75], [r * 0.7, h - l * 0.35], [0.006, h]], 5, x, 0, z);
  const k = R.pick([0, 0, 1, 2]);
  if (k === 0) {
    // round things, two and one, seen through the skin
    f.ink(col, M.plain);
    for (const [u, v, w] of [[-0.4, 0.17, 0.1], [0.45, 0.2, -0.15], [0.02, 0.36, 0.05]]) f.ball(x + u * r, h - l + v * l, z + w * r, r * 0.62, r * 0.6, r * 0.62, 7);
    f.ink(0xe6eeee, M.plastic).lathe([[r * 0.42, h - l * 0.42], [0.007, h - 0.02], [0.016, h]], 6, x, 0, z);
  } else if (k === 1) f.ink(col, M.plastic).lathe([[0.001, h - l], [r * 0.8, h - l * 0.93], [r, h - l * 0.7], [r * 0.72, h - l * 0.4], [0.008, h - l * 0.1], [0.018, h]], 8, x, 0, z);
  else f.ink(0x7fae4a, M.leaf).rod([x, h, z], [x, h - 0.1, z], 0.012, 0.02, 5).leaves(x, h - 0.17, z, 0.06, 0.1, 0.05, 14, 0.07, [0x3f7a2c, 0x5f9a34, 0x4a8a30], x * 31 + h, 0.2);
} // prettier-ignore
export const BROUGHT = {
  // the ice comes before anybody opens: sacks under a wet cloth, water runs from the bed
  iceTruck: (f) => {
    const y = pickup(f, TINT),
      R = rnd(41);
    const far = f.q > 1;
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 4; j++) {
          if (k === 2 && (i === 0 || j > 2)) continue; // some are gone already
          if (far && k < 2 && j % 2) continue;
          sack(f, -2.18 + i * 0.7, y + 0.02 + k * 0.17, -0.6 + j * 0.4, R.in(-0.08, 0.08), R.pick([0xe6eef0, 0xdce8ee, 0xf0f2ee]));
        }
    // the cloth that keeps the sun off, thrown back over the cabin's end
    f.ink(0x2f6ea8, M.cloth).sheet([-1.5, y + 0.62, -0.8], [-1.05, y + 0.72, -0.8], [-1.05, y + 0.72, 0.8], [-1.5, y + 0.62, 0.8], 4, 6, (u, v) => [0, 0.05 * sin(v * 19 + u * 5), 0]);
    f.ink(STEEL, M.steel);
    for (const s of [-1, 1]) f.rod([-2.5, 1.28, s * 0.84], [-1.05, 1.42, s * 0.84], 0.016, undefined, 5);
    // a barrow leans at the back, tongs and a saw hang beside it
    f.ink(0xc8321e, M.paint).rod([-2.92, 0.1, 0.42], [-2.72, 1.32, 0.42], 0.016, undefined, 5).rod([-2.92, 0.1, 0.78], [-2.72, 1.32, 0.78], 0.016, undefined, 5).box(-2.98, 0.08, 0.6, 0.22, 0.02, 0.42);
    f.ink(0x15161a, M.dark).rod([-2.87, 0.12, 0.34], [-2.87, 0.12, 0.38], 0.12, undefined, 10).rod([-2.87, 0.12, 0.82], [-2.87, 0.12, 0.86], 0.12, undefined, 10);
  }, // prettier-ignore
  // set down before a door: three sacks, one open, in the water that runs from them
  iceSacks: (f) => {
    sack(f, -0.22, 0, 0, 0.15, 0xe6eef0, true);
    sack(f, 0.2, 0, -0.06, 0.9, 0xdce8ee, true);
    sack(f, 0.02, 0, 0.36, 0.3, 0xf0f2ee);
    f.ink(0xe4f2f8, M.ice);
    const R = rnd(8);
    if (f.q < 2) for (let i = 0; i < 12; i++) f.push().move(R.in(0.36, 0.62), 0.0, R.in(0.18, 0.5)).turn(R() * 6).box(0, 0, 0, 0.04, 0.035, 0.04, { r: 0.006 }).pop();
  }, // prettier-ignore
  // a whole market on four wheels: crates in the bed, and from the frame above it everything else in little bags
  greenTruck: (f) => {
    const y = pickup(f, TINT),
      R = rnd(43),
      far = f.q > 1,
      GREEN = [0x5f9a34, 0x7ab04a, 0x3f7a2c, 0x9ac45a],
      ALL = [...GREEN, ...GREEN, 0xc8281c, 0xe07a1c, 0xe8d8a8, 0x6a2f6a, 0xf0e6c8, 0xd8b02c];
    f.ink(STEEL, M.steel);
    for (const x of [-2.52, -1.06]) for (const s of [-1, 1]) f.rod([x, 1.2, s * 0.86], [x, 2.3, s * 0.92], 0.018, undefined, far ? 4 : 6);
    for (const h of [1.62, 2.02, 2.3]) for (const s of [-1, 1]) f.rod([-2.6, h, s * 0.95], [-0.98, h, s * 0.95], 0.011, undefined, 4);
    for (const h of [1.72, 2.3]) f.rod([-2.62, h, -0.95], [-2.62, h, 0.95], 0.011, undefined, 4);
    f.ink(0x2f8f5c, M.cloth).sheet([-2.8, 2.36, 1.1], [-0.8, 2.36, 1.1], [-0.8, 2.36, -1.1], [-2.8, 2.36, -1.1], 5, 8, (u, v) => [0, 0.14 * sin(v * PI) - 0.02 * sin(u * 15), 0]);
    // the bags sway a little
    f.hang((_, h) => (h < 2.24 ? 0.25 : 0), () => {
      const hang = (x, h, z) => bag(f, R, x, h, z, R.pick(ALL), far);
      for (const h of [1.62, 2.02])
        for (const s of [-1, 1]) for (let i = 0, n = far ? 7 : 16; i < n; i++) hang(-2.54 + (i * 1.5) / (n - 1) + R.in(-0.02, 0.02), h, s * 0.985);
      for (let i = 0, n = far ? 5 : 13; i < n; i++) hang(-2.67, 1.72, -0.86 + (i * 1.72) / (n - 1));
    });
    // in the bed: cabbages, tomatoes, onions, morning glory in bundles
    heap(f, -2.2, y + 0.02, -0.45, 0.62, 0.6, 0.085, [0xa8c878, 0x9ac06a, 0xb8d08a], { rows: 2 });
    heap(f, -2.2, y + 0.02, 0.38, 0.6, 0.62, 0.04, [0xc8281c, 0xd83a24, 0xe0602c], { rows: 3 });
    heap(f, -1.42, y + 0.02, -0.4, 0.6, 0.62, 0.05, [0xb06a3a, 0x9a4a5a, 0xc88a5a], { rows: 3 });
    for (let i = 0; i < (far ? 3 : 8); i++) f.ink(R.pick(GREEN), M.leaf).rod([-1.68 + R.in(-0.02, 0.02), y + 0.08 + (i % 3) * 0.07, 0.18 + (i >> 1) * 0.13], [-1.14, y + 0.12 + (i % 3) * 0.08, 0.18 + (i >> 1) * 0.13], 0.035, 0.07, 6);
    // the scales, and what is left of ice
    f.ink(0x3a6fb5, M.plastic).box(-2.88, 0.02, -0.62, 0.42, 0.34, 0.34, { r: 0.03 });
    f.ink(0xd8d4c8, M.paint).box(-2.75, 1.33, 0.45, 0.02, 0.2, 0.2).ink(STEEL, M.chrome).lathe([[0.0, 1.16], [0.13, 1.19], [0.14, 1.21]], 12, -2.78, 0, 0.45);
    crate(f, -3.2, 0, 0.35, 0xc8321e, 0.2);
  }, // prettier-ignore
  // four bottles of gas on one scooter: two on each side of the seat
  gasRider: (f) => {
    THINGS.scooter(f);
    f.ink(0x2a2c2e, M.steel).box(-0.62, 0.34, 0, 0.5, 0.025, 0.86).rod([-0.62, 0.34, -0.42], [-0.62, 0.95, -0.42], 0.012, undefined, 5).rod([-0.62, 0.34, 0.42], [-0.62, 0.95, 0.42], 0.012, undefined, 5);
    f.push().move(0, 0.36, 0);
    gas(f, -0.6, -0.27, 0x3f8a46);
    gas(f, -0.6, 0.27, 0xd8741c);
    f.pop();
  }, // prettier-ignore
  // two bundles of papers with string round them, one opened
  papers: (f) => {
    const R = rnd(6);
    for (const [x, z, n, a] of [[-0.12, 0, 7, 0.1], [0.26, 0.06, 4, -0.35]]) {
      f.push().move(x, 0, z).turn(a);
      for (let i = 0; i < (f.q ? 1 : n); i++) f.ink(R.pick([0xe6e2d6, 0xdcd8ca, 0xeae6da]), M.card).box(R.in(-0.006, 0.006), i * 0.021, R.in(-0.006, 0.006), 0.3, f.q ? n * 0.021 : 0.019, 0.21);
      const h = n * 0.021 + 0.0015;
      // a headline, a picture, columns: too small to be read
      f.ink(0x1c1c1e, M.card).box(0, h, -0.075, 0.26, 0.001, 0.026).ink(0x7a8a90, M.card).box(-0.06, h, 0.0, 0.13, 0.001, 0.085);
      if (f.q < 1) for (let i = 0; i < 7; i++) f.ink(0x8a8880, M.card).box(0.075, h, -0.045 + i * 0.019, 0.1, 0.001, 0.007);
      f.ink(0xd8a01c, M.plastic).box(0, 0, 0, 0.012, h + 0.002, 0.216).box(0, 0, 0, 0.306, h + 0.002, 0.012);
      f.pop();
    }
  }, // prettier-ignore
  // a mat in the sand, a low round table with a lantern and two drinks, on either side a flat cushion with a three-cornered pillow to lean on
  sandTable: (f) => {
    f.ink(0xb58a4a, M.weave).box(0, -0.12, 0, 2.3, 0.145, 1.3).ink(TINT, M.weave);
    for (const z of [0.56, -0.56]) f.box(0, 0.024, z, 2.3, 0.004, 0.1);
    f.ink(0x8a6438, M.wood).lathe([[0.36, 0.26], [0.37, 0.28], [0.36, 0.3], [0, 0.3]], f.q > 1 ? 8 : 20, 0, 0, 0.1).lathe([[0.16, 0.024], [0.07, 0.08], [0.07, 0.22], [0.2, 0.26]], 10, 0, 0, 0.1);
    for (const s of [-1, 1]) {
      f.push().move(s * 0.8, 0.025, 0).turn(-s * 0.1);
      f.ink(TINT, M.cloth).box(0, 0, 0.1, 0.56, 0.075, 0.88, { r: f.q > 1 ? 0 : 0.03 });
      const [y, a, b, h] = [0.075, -0.52, -0.12, 0.4];
      // the pillow: bands of two colours along it, its ends sewn in a lighter cloth
      const at = (k, u) => [u, y + k * h, k ? (a + b) / 2 - 0.05 : b];
      for (let i = 0; i < 5; i++) {
        const [u, v] = [-0.27 + i * 0.108, -0.27 + (i + 1) * 0.108];
        f.ink(i % 2 ? 0xe8d8a8 : TINT, M.cloth).quad(at(0, u), at(0, v), at(1, v), at(1, u)).quad([v, y, a], [u, y, a], at(1, u), at(1, v));
      }
      f.ink(0xd8b860, M.cloth).tri([0.27, y, b], [0.27, y, a], at(1, 0.27)).tri([-0.27, y, a], [-0.27, y, b], at(1, -0.27));
      f.pop();
    }
    // the lantern: a jar with sand and a candle
    f.ink(0xe8dcc0, M.glass).lathe([[0.05, 0.3], [0.06, 0.32], [0.06, 0.42], [0.045, 0.44]], 10, 0, 0, 0.1).ink(0xffc070, M.lamp).ball(0, 0.36, 0.1, 0.02, 0.035, 0.02, 6);
    f.lamp(0, 0.38, 0.1, 0.55);
    if (f.q < 2) {
      bottle(f, 0.2, 0.3, 0.02, 0.028, 0.2, 0x3a2a10, 0xd8a01c);
      f.ink(0xf0a030, M.liquid).lathe([[0.03, 0.3], [0.036, 0.41], [0, 0.412]], 9, -0.19, 0, 0.18).ink(0xd8361c, M.plastic).rod([-0.19, 0.36, 0.18], [-0.16, 0.5, 0.17], 0.004, undefined, 4);
    }
  }, // prettier-ignore
};

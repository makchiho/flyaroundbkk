// What stands along the expressways of Bangkok: on the parapet of a deck (0.95 m high, 0.25 m wide) or beside a way up. +x is the way they drive,
// +z over the carriageway; y = 0 is the road. js/traffic/express.js puts them there.
import { M, TINT, pick, STEEL, WHITE } from './parts.js';
const GREY = 0x8f979a,
  CONC = 0xb9b6ae;
export const EXPRESS = {
  // the lamp hangs 9 m up, a step inside the parapet, where js/static.js has its light
  deckLamp: (f) => {
    f.ink(CONC, M.concrete).box(0, 0.93, 0, 0.62, 0.14, 0.42, { r: 0.02 });
    f.ink(STEEL, M.steel).lathe(
      [
        [0.2, 1.07],
        [0.2, 1.1],
        [0.115, 1.14],
        [0.075, 8.2],
        [0, 8.22],
      ],
      14,
    );
    if (f.q < 2)
      for (const x of [-1, 1])
        for (const z of [-1, 1])
          f.lathe(
            [
              [0.03, 1.1],
              [0.03, 1.16],
              [0, 1.17],
            ],
            6,
            x * 0.14,
            0,
            z * 0.14,
          );
    f.tube(
      [
        [0, 8.1, 0],
        [0, 8.7, 0.08],
        [0, 9.02, 0.36],
        [0, 9.12, 0.9],
      ],
      0.05,
      8,
    );
    f.ink(0x9aa0a2, M.paint).box(0, 9.05, 1.1, 0.28, 0.1, 0.72, { r: 0.03 });
    f.ink(0xffffff, M.lamp).box(0, 9.035, 1.12, 0.2, 0.018, 0.54);
  },
  // the board over the lanes, 5.6 x 2.8 m, on a lattice arm from a mast on the parapet
  overhead: (f) => {
    f.ink(CONC, M.concrete).box(0, -0.6, -0.32, 1.1, 1.75, 0.7, { r: 0.03 });
    f.ink(STEEL, M.steel).lathe(
      [
        [0.36, 1.15],
        [0.36, 1.2],
        [0.23, 1.24],
        [0.19, 9.0],
        [0, 9.05],
      ],
      18,
      0,
      0,
      -0.3,
    );
    for (const y of [6.5, 8.3]) for (const x of [-0.16, 0.16]) f.rod([x, y, -0.3], [x, y, 9.1], 0.055, 0.045, 8);
    const n = 11;
    for (let i = 0; i < n; i++) {
      const a = -0.1 + (i * 9.1) / n,
        b = a + 9.1 / n;
      for (const x of [-0.16, 0.16]) f.rod([x, i % 2 ? 6.5 : 8.3, a], [x, i % 2 ? 8.3 : 6.5, b], 0.028, undefined, 5);
      if (f.q < 2) for (const y of [6.5, 8.3]) f.rod([-0.16, y, b], [0.16, y, b], 0.02, undefined, 5);
    }
    // the board with its ribs behind, and a walk with a rail for whoever cleans it
    f.ink(GREY, M.paint).box(-0.3, 5.95, 6.1, 0.05, 2.9, 5.7);
    for (const z of [3.8, 5.3, 6.9, 8.4]) f.box(-0.23, 5.95, z, 0.1, 2.9, 0.09);
    f.ink(0xffffff, pick('guide')).face(-0.335, 7.4, 6.1, 5.6, 2.8, 1);
    f.ink(STEEL, M.steel).box(-0.75, 5.72, 6.1, 0.55, 0.04, 5.8);
    for (const z of [3.4, 5.2, 7, 8.8]) f.box(-0.5, 5.66, z, 1.0, 0.06, 0.07);
    // three lamps shine up at it
    for (const z of [4.2, 6.1, 8]) f.ink(0x3a4042, M.paint).box(-1.0, 5.76, z, 0.16, 0.12, 0.5, { r: 0.02 }).ink(0xffffff, M.lamp).box(-0.98, 5.885, z, 0.1, 0.012, 0.42); // prettier-ignore
    f.lamps.push([-1.2, 6.2, 4.2, 0.8], [-1.2, 6.2, 6.1, 0.8], [-1.2, 6.2, 8, 0.8]);
  },
  // four metres of wall against the noise: ribbed panels in the colour of the copy, glass above, a rounded top
  soundWall: (f) => {
    for (const x of [-2, 2]) f.ink(GREY, M.paint).box(x, 0.2, -0.16, 0.14, 3.9, 0.16);
    f.ink(TINT, M.paint);
    for (let i = 0; i < 3; i++) f.box(0, 0.98 + i * 0.52, -0.12, 3.86, 0.49, 0.09, { r: 0.02 });
    if (f.q < 1) for (let i = 0; i < 12; i++) f.box(0, 1.04 + i * 0.13 + Math.floor(i / 4) * 0.002, -0.068, 3.8, 0.05, 0.02);
    f.ink(0x9fc4c0, M.glass).box(0, 2.56, -0.12, 3.86, 1.36, 0.02);
    f.ink(GREY, M.paint).box(0, 2.53, -0.12, 3.86, 0.05, 0.1).box(0, 3.92, -0.12, 4.0, 0.09, 0.13, { r: 0.03 });
  },
  // where two spans of a deck meet: two steel edges with teeth, rubber between; one metre wide, stretched over the road
  deckJoint: (f) => {
    f.ink(0x1a1a1c, M.rubber).box(0, -0.02, 0, 0.34, 0.026, 1);
    for (const s of [-1, 1]) f.ink(0x70757a, M.steel).box(s * 0.12, -0.02, 0, 0.09, 0.034, 1);
  },
  // on the road before a toll gate, towards +x: an arrow of white paint, 4 m; bars that hum under the wheels, one metre wide and stretched
  laneArrow: (f) => {
    f.ink(0xcfccc2, M.paint).box(-0.7, 0.05, 0, 2.6, 0.012, 0.15);
    for (let i = 0; i < 6; i++) f.box(0.7 + i * 0.2, 0.05, 0, 0.2, 0.012, 0.78 - i * 0.13);
  },
  hums: (f) => {
    f.ink(0xc9c4b4, M.paint);
    for (let i = 0; i < 6; i++) f.box((i - 2.5) * 0.55, 0.045, 0, 0.16, 0.018, 1);
  },
  // the kilometre, on a post on the parapet, to be read by those who come
  kmPlate: (f) => {
    f.ink(STEEL, M.steel).box(0, 0.93, 0, 0.07, 1.42, 0.07);
    f.ink(GREY, M.paint).box(-0.045, 1.78, 0, 0.02, 0.52, 1.98);
    f.ink(0xffffff, pick('strip')).face(-0.058, 2.04, 0, 1.92, 0.48, 1);
  },
  // the roof over a way up, 10 m across it, with the name of the road; stretched to the width (z = 0: the middle)
  tollRoof: (f) => {
    for (const x of [-2.2, 2.2]) for (const z of [-4.7, 4.7]) f.ink(WHITE, M.paint).box(x, 0, z, 0.32, 5.2, 0.32, { r: 0.03 }).ink(0xd8b01c, M.paint).box(x, 0.0, z, 0.4, 1.1, 0.4); // prettier-ignore
    f.ink(WHITE, M.paint).box(0, 5.2, 0, 7.4, 0.9, 11, { r: 0.08 });
    f.ink(0x12439b, M.paint).box(0, 5.42, 0, 7.46, 0.16, 11.06);
    f.ink(0xffffff, pick('strip')).face(-3.75, 5.98, 0, 6.4, 1.6, 1);
    f.ink(GREY, M.paint).box(-3.68, 5.12, 0, 0.12, 1.72, 6.52);
    for (const z of [-3, 0, 3]) for (const x of [-1.6, 1.6]) f.ink(0xffffff, M.lamp).box(x, 5.17, z, 1.3, 0.03, 0.24);
    f.lamps.push([-2, 4.8, 0, 1], [2, 4.8, 0, 1], [-4.6, 6, 0, 0.7]);
  },
  // the cabin on its island, window to the driver, who sits on the right
  tollBooth: (f) => {
    f.ink(CONC, M.concrete).box(0, 0, 0, 7, 0.22, 1.5, { r: 0.1 });
    f.ink(0xd8b01c, M.paint)
      .box(-3.3, 0.22, 0, 0.3, 0.8, 1.1, { r: 0.08 })
      .ink(0x17191b, M.paint)
      .box(-3.3, 0.5, 0, 0.32, 0.2, 1.12);
    f.ink(WHITE, M.paint).box(0, 0.22, 0, 2.2, 1.05, 1.2, { r: 0.05 });
    f.ink(0x12439b, M.paint).box(0, 0.95, 0, 2.23, 0.14, 1.23);
    f.ink(0x9fc4c0, M.glass).box(0, 1.27, 0, 2.1, 0.95, 1.1);
    f.ink(WHITE, M.paint);
    for (const x of [-1.05, -0.35, 1.05]) for (const z of [-0.55, 0.55]) f.box(x, 1.27, z, 0.08, 0.97, 0.08);
    f.box(0, 2.22, 0, 2.6, 0.14, 1.6, { r: 0.05 });
    f.ink(STEEL, M.steel).box(0.1, 1.2, -0.66, 0.9, 0.05, 0.3); // the sill where one pays, towards the lane
    f.ink(0xffffff, M.lamp).box(0, 2.19, 0, 1.2, 0.03, 0.3);
    f.ink(0x22282b, M.paint).box(1.9, 0.22, -0.35, 0.34, 0.98, 0.34, { r: 0.04 }); // the box the arm turns on
    f.lamps.push([0, 2, 0, 0.8]);
  },
  // the arm, 4.35 m from its hinge towards the lane (-z), and the same upright. Things here can slope or lean but not turn: the page takes the
  // first below 45 degrees and the second above (js/traffic/express.js)
  tollArm: (f) => {
    for (let i = 0; i < 8; i++) f.ink(i % 2 ? 0xc41a16 : WHITE, M.paint).box(0, -0.06, -0.45 - i * 0.52, 0.06, 0.12, 0.52);
  },
  tollArmUp: (f) => {
    for (let i = 0; i < 8; i++) f.ink(i % 2 ? 0xc41a16 : WHITE, M.paint).box(0, 0.19 + i * 0.52, 0, 0.06, 0.52, 0.12);
  },
};

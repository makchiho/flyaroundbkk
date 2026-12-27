// The old city bus of Bangkok, from inside as well: cream above, red below, windows wide open, planks on the floor, fans on the ceiling and doors
// that stand open. As long and as wide as the one of the traffic (js/traffic/big.js), whose place it takes for whoever rides in it.
// x forward, y up from the asphalt, z to the right; the doors are on the left, where the pavement is. Pure sums, runs in Node.
//   bus(lod, text) -> Shape      SEATS, WALK, FLOOR, DOOR: what a passenger needs to know
import { Shape } from './shape.js';
import { K } from './kinds.js';
import { fan } from './cars.js';
const HALF = 5.95,
  SOLE = 0.42, // lower edge of the body
  W = 1.25,
  EAVES = 2.74,
  AXLES = [3.45, -2.55],
  R = 0.48,
  CREAM = 0xdaceb3,
  RED = 0xa3242e,
  INNER = 0xcfd6c4;
export const FLOOR = 0.95;
export const DOOR = [-0.2, 0.62]; // the middle one: where, and half its width
const DOORS = [[4.5, 5.4], [-0.82, 0.42]], // prettier-ignore
  WIN = Array.from({ length: 10 }, (_, i) => [3.86 - i * 0.98 - 0.435, 1.52, 3.86 - i * 0.98 + 0.435, 2.42]),
  // the left side has a door where two of the windows would be
  LEFT = WIN.filter(([a, , b]) => b < DOORS[1][0] || a > DOORS[1][1]);
const zOut = (y) => (y > 2.42 ? W - (y - 2.42) * 0.14 : W),
  zIn = (y) => zOut(y) - 0.055,
  ROOF = [[zOut(EAVES), EAVES], [1.12, 2.9], [0.92, 3.0], [0.5, 3.05], [0, 3.06]], // prettier-ignore
  CEIL = [[zIn(EAVES), EAVES], [1.05, 2.82], [0.6, 2.86], [0, 2.87]]; // prettier-ignore
const arch = (P) => [...P, ...P.slice(0, -1).reverse().map(([z, y]) => [-z, y])]; // prettier-ignore
// rows of two on either side of the aisle, all looking ahead; the left ones leave room at the doors
const PITCH = 0.82,
  ROWS = Array.from({ length: 10 }, (_, i) => 3.3 - i * PITCH),
  kept = (x, s) => s > 0 || x < DOORS[1][0] - 0.35 || x > DOORS[1][1] + 0.45,
  LAST = -5.3;
const sees = (x, s) =>
  (s > 0 ? WIN : LEFT).reduce((n, h) => Math.max(n, 1.25 - Math.abs((h[0] + h[2]) / 2 - x - 0.3) / 0.435), 0);
export const SEATS = [
  // whoever drives sits on the right
  { hip: [4.55, FLOOR + 0.56, 0.72], f: 1, crew: true, view: 0 },
  ...ROWS.flatMap((x) =>
    [1, -1].flatMap((s) =>
      kept(x, s)
        ? [0.97, 0.56].map((z) => ({ hip: [x - 0.02, FLOOR + 0.53, s * z], f: 1, view: sees(x, s) * (z > 0.8 ? 1 : 0.6) }))
        : [],
    ),
  ),
  ...[-0.9, -0.45, 0, 0.45, 0.9].map((z) => ({ hip: [LAST, FLOOR + 0.53, z], f: 1, view: Math.abs(z) > 0.8 ? 0.5 : 0.1 })),
];
export const WALK = [[-4.85, -0.27, 3.9, 0.27], [3.7, -0.4, 5.4, 0.2], [4.6, -1.05, 5.3, 0.2], [-0.7, -1.05, 0.3, 0.27]]; // prettier-ignore

export function bus(lod, text) {
  const b = new Shape(),
    paint = [K.paint, CREAM],
    lower = [K.paint, RED],
    inner = [K.paint, INNER, { light: 0.85 }],
    low = [K.paint, 0x7f9a90, { light: 0.85 }],
    steel = [K.steel, 0xc6c1b4, { light: 0.7 }],
    dark = [K.gear, 0x1f1e1d],
    arches = AXLES.map((x) => [x - 0.6, SOLE, x + 0.6, 1.04]);
  // sides
  for (const s of [1, -1]) {
    const win = s > 0 ? WIN : LEFT,
      doors = s > 0 ? [] : DOORS.map(([a, c]) => [a, SOLE, c, 2.5]);
    b.wall(-HALF, HALF, [[SOLE, lower], [1.36, [K.paint, 0xd9b34a]], [1.4, paint], [2.42, paint], [EAVES]], zOut, [...(lod > 1 ? [] : win), ...doors, ...arches], s); // prettier-ignore
    if (lod > 1) {
      b.ink(K.dark, 0x141210);
      for (const h of win) b.box(h[0], h[1], s * 1.24 - 0.02, h[2], h[3], s * 1.24 + 0.02);
      continue;
    }
    b.wall(-HALF + 0.05, HALF - 0.05, [[SOLE, low], [1.5, inner], [2.42, inner], [EAVES]], zIn, [...win, ...doors, ...arches], s, false); // prettier-ignore
    for (const h of [...win, ...doors]) b.ink(K.paint, 0xb9b09a, { light: 0.4 }).reveal(h, zOut, zIn, s);
    // two bars across each window, and half a sash of glass pushed up in some
    win.forEach((h, i) => {
      b.ink(...steel);
      if (!lod) for (const y of [1.62, 1.72]) b.rod([h[0], y, s * 1.215], [h[2], y, s * 1.215], 0.009, { n: 5 });
      if ((i * 5 + (s > 0 ? 1 : 0)) % 4 === 0) {
        b.ink(K.pane, 0xdfe6e0, { more: 60 }).box(h[0], 2.06, s * 1.22, h[2], h[3], s * 1.22, 'xXyYz');
        b.ink(K.paint, 0x8d8a80, { light: 0.4 }).box(h[0], 2.03, s * 1.22 - 0.012, h[2], 2.07, s * 1.22 + 0.012, 'xX');
      }
    });
  }
  // roof and ceiling
  const roof = arch(ROOF),
    ceil = arch(CEIL),
    ring = (P, x) => P.map(([z, y]) => [x, y, z]);
  b.ink(...paint).loft([ring(roof, -HALF), ring(roof, HALF)], { closed: false, flip: true });
  if (lod < 2) b.ink(...inner).loft([ring(ceil, -HALF + 0.05), ring(ceil, HALF - 0.05)], { closed: false, flip: false });
  for (const x of [3.4, 1.2, -1, -3.2]) b.ink(K.paint, 0xb5ab93).box(x - 0.31, 3.03, -0.31, x + 0.31, 3.15, 0.31, 'y');
  // both ends, each with an opening for glass
  for (const s of [1, -1]) {
    const x = s * HALF,
      [y0, y1, g] = s > 0 ? [1.38, 2.42, 1.1] : [1.6, 2.4, 0.95],
      end = (q, ink, xx, dir) => (b.ink(...ink), b.face((dir > 0 ? q : q.slice().reverse()).map(([z, y]) => [xx, y, z]), (dir > 0 ? q : q.slice().reverse()))), // prettier-ignore
      parts = [
        [[[-W, SOLE], [-W, 1.36], [W, 1.36], [W, SOLE]], lower], // prettier-ignore
        [[[-W, 1.36], [-W, y0], [W, y0], [W, 1.36]], paint], // prettier-ignore
        [[[-W, y0], [-W, y1], [-g, y1], [-g, y0]], paint], // prettier-ignore
        [[[g, y0], [g, y1], [W, y1], [W, y0]], paint], // prettier-ignore
        [[[-W, y1], ...roof.map(([z, y]) => [-z, y]), [W, y1]], paint], // prettier-ignore
      ];
    for (const [q, ink] of parts) {
      end(q, ink, x, s);
      if (lod < 2) end(q, inner, x - s * 0.05, -s);
    }
    if (lod > 1) b.ink(K.dark, 0x15181a).box(x - 0.01, y0, -g, x + 0.01, y1, g);
    else {
      b.ink(K.pane, 0xd9e4e2, { more: 40 }).box(x, y0, -g, x, y1, g, 'xyYzZ');
      b.ink(...dark).box(x - 0.03, y0, -0.02, x + 0.03, y1, 0.02);
    }
    // bumper, lamps
    b.ink(K.paint, 0xb7ae96).box(Math.min(x, x + s * 0.1), 0.34, -1.2, Math.max(x, x + s * 0.1), 0.56, 1.2);
    for (const z of [0.86, -0.86]) {
      const a = Math.min(x, x + s * 0.03),
        c = Math.max(x, x + s * 0.03);
      b.ink(K.lamp, s > 0 ? 0xfff4da : 0xd02018, { seed: s > 0 ? 1 : 2 });
      b.box(a, 0.72, z - 0.1, c, 0.9, z + 0.1);
    }
  }
  // underneath: a dark frame, wheels, boxes over them
  b.ink(...dark).box(-5.8, 0.3, -0.9, 5.8, SOLE + 0.02, 0.9);
  for (const x of AXLES)
    for (const s of [1, -1]) {
      const z = (a, c) => [Math.min(s * a, s * c), Math.max(s * a, s * c)],
        [i, o] = z(0.72, 1.2);
      b.ink(...dark).box(x - 0.62, 1.0, i, x + 0.62, 1.06, o);
      for (const e of [x - 0.62, x + 0.6]) b.box(e, SOLE, i, e + 0.02, 1.04, o);
      b.box(x - 0.62, SOLE, s * 0.72 - 0.01, x + 0.62, 1.04, s * 0.72 + 0.01);
      const [w0, w1] = z(x > 0 ? 0.95 : 0.76, 1.2);
      b.ink(K.wheel, 0x1b1a1a, { more: R * 100, seed: 1 }).wheel(x, R, w0, w1, R, { n: lod ? 12 : 24 });
    }
  if (lod > 1) return b;

  // the floor of planks with a step down at each door
  b.ink(K.boards, 0x6d4f35, { light: 0.8 });
  const Y = FLOOR,
    cuts = [-HALF + 0.05, DOORS[1][0], DOORS[1][1], DOORS[0][0], DOORS[0][1], HALF - 0.05];
  cuts.slice(1).forEach((c, i) => {
    const a = cuts[i],
      z0 = i % 2 ? -0.95 : -1.19;
    b.face([[a, Y, 1.19], [c, Y, 1.19], [c, Y, z0], [a, Y, z0]], [[a, 1.19], [c, 1.19], [c, z0], [a, z0]]); // prettier-ignore
  });
  for (const [a, c] of DOORS) {
    b.ink(K.floor, 0x5c5850, { light: 0.6 });
    b.box(a, 0.62, -1.24, c, 0.66, -0.95);
    b.face([[a, 0.66, -0.95], [a, Y, -0.95], [c, Y, -0.95], [c, 0.66, -0.95]]); // prettier-ignore
    b.ink(...steel).box(a, Y - 0.005, -0.98, c, Y + 0.006, -0.93);
    // the leaves stand folded against the edges, a pole in between
    b.ink(...lower);
    for (const x of [a + 0.03, c - 0.07]) b.box(x, 0.66, -1.24, x + 0.04, 2.45, -0.94);
    b.ink(...steel);
    for (const x of [a + 0.12, c - 0.12]) b.rod([x, 0.66, -0.92], [x, 2.84, -0.92], 0.017, { n: 8 });
  }
  // seats of worn vinyl on bent pipe, two and two
  const vinyl = [K.seat, 0x8c2a24, { light: 0.8 }],
    seat = (x, z0, z1) => {
      if (lod) return void b.ink(...vinyl).box(x - 0.22, Y + 0.34, z0, x + 0.2, Y + 0.44, z1).box(x - 0.27, Y + 0.44, z0, x - 0.21, Y + 0.95, z1); // prettier-ignore
      b.ink(...vinyl).box(x - 0.22, Y + 0.35, z0, x + 0.2, Y + 0.44, z1);
      b.put(x - 0.22, Y + 0.44, 0, 0, () => b.box(-0.06, 0, z0, 0, 0.5, z1), 0.14);
      b.ink(...steel);
      for (const z of [z0 + 0.05, z1 - 0.05]) b.pipe([[x + 0.16, Y, z], [x + 0.14, Y + 0.34, z], [x - 0.2, Y + 0.34, z], [x - 0.24, Y, z]], 0.013, 6); // prettier-ignore
      b.pipe([[x - 0.3, Y + 0.6, z0 + 0.03], [x - 0.36, Y + 1.02, z0 + 0.03], [x - 0.36, Y + 1.02, z1 - 0.03], [x - 0.3, Y + 0.6, z1 - 0.03]], 0.013, 6); // prettier-ignore
    };
  for (const x of ROWS)
    for (const s of [1, -1]) if (kept(x, s)) seat(x, Math.min(s * 0.35, s * 1.17), Math.max(s * 0.35, s * 1.17));
  seat(LAST, -1.15, 1.15);
  // where the driver sits: the engine under a padded hump, wheel, lever, board
  b.ink(K.seat, 0x3a3530, { light: 0.6 }).box(4.35, Y, 0.02, 5.5, Y + 0.5, 0.36, 'y');
  b.ink(...vinyl).box(4.32, Y + 0.38, 0.48, 4.76, Y + 0.47, 0.96);
  b.box(4.26, Y + 0.47, 0.48, 4.32, Y + 1.05, 0.96);
  b.ink(...dark).box(4.4, Y, 0.58, 4.68, Y + 0.38, 0.86);
  b.ink(K.paint, 0x4d5a55, { light: 0.6 }).box(5.4, Y, -0.2, 5.88, Y + 0.44, 1.18);
  if (!lod) {
    b.ink(...dark).rod([5.42, Y + 0.3, 0.72], [5.14, Y + 0.76, 0.72], 0.025, { n: 6 });
    const n = 20,
      rim = Array.from({ length: n + 1 }, (_, i) => {
        const a = (i / n) * 2 * Math.PI;
        return [5.14 + Math.sin(a) * 0.11, Y + 0.76 + Math.sin(a) * 0.2, 0.72 + Math.cos(a) * 0.23];
      });
    b.pipe(rim, 0.013, 6);
    b.pipe([rim[0], rim[n / 2]], 0.01, 5);
    b.pipe([[5.0, Y, 0.42], [4.98, Y + 0.7, 0.42]], 0.012, 5); // prettier-ignore
    // a garland of flowers at the windscreen, as in every bus
    b.ink(K.leaf, 0xf2ead2, { light: 0.5 }).pipe([[5.86, 2.36, -0.06], [5.85, 2.18, -0.08], [5.85, 2.12, 0], [5.85, 2.18, 0.08], [5.86, 2.36, 0.06]], 0.018, 6); // prettier-ignore
    b.ink(K.leaf, 0xd9861c, { light: 0.5 }).rod([5.85, 2.12, 0], [5.85, 2.0, 0], 0.022, { n: 6, cap: true });
  }
  // rails to hold on to, with straps; lamps and fans
  for (const s of [1, -1]) {
    b.ink(...steel).rod([-4.7, 2.68, s * 0.34], [4.1, 2.68, s * 0.34], 0.016, { n: 6 });
    if (lod) continue;
    for (const x of [-4.7, -2.5, -0.3, 1.9, 4.1]) b.rod([x, 2.68, s * 0.34], [x, 2.86, s * 0.34], 0.012, { n: 5 });
    for (let x = -4.4; x < 4; x += 0.55) {
      b.ink(K.gear, 0x37342f, { light: 0.6 }).box(x - 0.012, 2.46, s * 0.34 - 0.003, x + 0.012, 2.68, s * 0.34 + 0.003, 'Y');
      b.ink(K.paint, 0xd8d2c0, { light: 0.8 }).pipe([[x, 2.46, s * 0.34], [x + 0.06, 2.38, s * 0.34], [x, 2.34, s * 0.34], [x - 0.06, 2.38, s * 0.34], [x, 2.46, s * 0.34]], 0.007, 4); // prettier-ignore
    }
  }
  for (const x of [2.6, 0.2, -2.2, -4.4])
    b.ink(K.lamp, 0xf4f8ff, { light: 0.5 }).box(x - 0.3, 2.8, -0.04, x + 0.3, 2.85, 0.04, 'Y');
  if (!lod) for (const x of [1.4, -1.0, -3.3]) fan(b, x, 2.62, 0, 0.2);
  // where it goes
  const uv = text('47  คลองเตย', 'sign'),
    h = 0.2,
    l = h * uv[4],
    S = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]; // prettier-ignore
  b.ink(K.gear, 0x23211f).box(5.94, 2.46, -0.62, 5.97, 2.74, 0.62);
  b.ink(K.text, 0xf4e9c0, { light: 0.6 });
  b.face([[5.975, 2.5, l / 2], [5.975, 2.5, -l / 2], [5.975, 2.5 + h, -l / 2], [5.975, 2.5 + h, l / 2]], S); // prettier-ignore
  return b;
}

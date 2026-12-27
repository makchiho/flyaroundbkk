// The coach between the cities, from inside as well: a high floor with the luggage under it, wide windows of tinted glass with curtains, seats that lie back
// two and two, racks overhead, and coloured lamps along the ceiling, without which no Thai coach leaves. As long and wide as that of the traffic.
// x forward, y up from the asphalt, z to the right; the door is at the front on the left. Pure sums, runs in Node.
//   coach(lod, text) -> Shape      COACH: what a passenger needs to know (see js/th/transit/street.js)
import { Shape } from './shape.js';
import { K } from './kinds.js';
const HALF = 5.95,
  SOLE = 0.36,
  W = 1.25,
  EAVES = 3.18,
  AXLES = [3.55, -2.35],
  R = 0.5,
  SILL = 1.92,
  HEAD = 2.98,
  FLOOR = 1.32,
  DOOR = [4.72, 5.62],
  WHITE = 0xe9e6dd,
  LILAC = 0x5a2f7c,
  PINK = 0xc2417a,
  GOLD = 0xd6a23a,
  INNER = 0xd5cec2;
const { min, max, abs, sin, cos, PI } = Math;
const PANES = [[2.86, 4.5], [1.08, 2.74], [-0.7, 0.96], [-2.48, -0.82], [-4.26, -2.6], [-5.55, -4.38]], // prettier-ignore
  HOLES = PANES.map(([a, b]) => [a, SILL, b, HEAD]);
const zOut = (y) => (y > HEAD ? W - (y - HEAD) * 0.22 : W),
  zIn = (y) => zOut(y) - 0.06,
  arch = (P) => [...P, ...P.slice(0, -1).reverse().map(([z, y]) => [-z, y])], // prettier-ignore
  ROOF = arch([[zOut(EAVES), EAVES], [1.12, 3.34], [0.9, 3.42], [0.5, 3.46], [0, 3.47]]), // prettier-ignore
  CEIL = arch([[zIn(EAVES), EAVES], [1.0, 3.24], [0.42, 3.27], [0.34, 3.32], [0, 3.33]]); // prettier-ignore
const PITCH = 0.92,
  ROWS = Array.from({ length: 10 }, (_, i) => 3.55 - i * PITCH);
// how much of a window whoever sits there has beside the face
const sees = (x) => PANES.reduce((n, [a, b]) => max(n, 1.3 - abs((a + b) / 2 - x - 0.35) / 0.95), 0);
const SEATS = [
  { hip: [4.72, FLOOR + 0.42, 0.68], f: 1, crew: true, view: 0 },
  ...ROWS.flatMap((x) => [1, -1].flatMap((s) => [0.93, 0.47].map((z) => ({ hip: [x - 0.02, FLOOR + 0.54, s * z], f: 1, view: max(0.05, sees(x)) * (z > 0.8 ? 1 : 0.4) })))),
]; // prettier-ignore
const WALK = [[-5.4, -0.2, 4.2, 0.2], [4.0, -0.9, 5.4, 0.2]]; // prettier-ignore
export const COACH = {
  coach: {
    make: coach,
    half: 5.9,
    side: 1.18,
    floor: FLOOR,
    open: false,
    seats: SEATS,
    walk: WALK,
    doors: null,
    door: [5.17, 0.45],
  },
};

function seat(b, x, s, i, lod) {
  const Y = FLOOR,
    cloth = [K.curtain, i % 5 === 2 ? 0x4a4258 : 0x514a61, { light: 0.7, seed: i * 3 + (s > 0 ? 1 : 0) }],
    dark = [K.gear, 0x2b2a2e, { light: 0.6 }];
  for (const z of [0.93, 0.47]) {
    b.ink(...cloth).put(x + 0.2, Y + 0.46, s * z, 0, () => b.box(-0.45, -0.12, -0.215, 0.05, 0, 0.215), 0.08);
    // the back, laid back a little: wings at the head, a white cloth over it
    b.put(x - 0.23, Y + 0.42, s * z, 0, () => {
      b.ink(...cloth).box(-0.05, 0, -0.215, 0.075, 0.78, 0.215);
      if (lod) return;
      b.box(0.075, 0.05, -0.215, 0.115, 0.55, -0.15).box(0.075, 0.05, 0.15, 0.115, 0.55, 0.215);
      b.box(0.075, 0.56, -0.215, 0.14, 0.76, -0.17).box(0.075, 0.56, 0.17, 0.14, 0.76, 0.215);
      b.ink(K.hull, 0xe8e3d8, { light: 0.75 }).box(-0.056, 0.63, -0.17, 0.083, 0.79, 0.17);
      // a pocket of net with a bottle of water and a snack, a handle to hold on to
      b.ink(K.curtain, 0x2a2030, { light: 0.6 }).box(-0.1, 0.08, -0.17, -0.05, 0.27, 0.17);
      b.ink(K.pane, 0xbfd8e6, { more: 90 }).rod([-0.085, 0.16, -0.08], [-0.085, 0.36, -0.08], 0.03, { n: 8, cap: true });
      b.ink(K.hull, i & 1 ? 0xd98a2a : 0xb8323a, { light: 0.6 }).box(-0.098, 0.18, 0.0, -0.066, 0.33, 0.12);
      b.ink(...dark).pipe([[-0.05, 0.74, -0.09], [-0.09, 0.75, -0.08], [-0.09, 0.75, 0.08], [-0.05, 0.74, 0.09]], 0.009, 5); // prettier-ignore
    }, 0.24); // prettier-ignore
  }
  b.ink(...dark).box(x - 0.16, Y, min(s * 0.36, s * 1.04), x + 0.12, Y + 0.33, max(s * 0.36, s * 1.04));
  if (!lod) for (const z of [1.165, 0.7, 0.235]) b.box(x - 0.16, Y + 0.6, s * z - 0.022, x + 0.2, Y + 0.645, s * z + 0.022).box(x - 0.16, Y + 0.3, s * z - 0.012, x - 0.08, Y + 0.6, s * z + 0.012); // prettier-ignore
}
// a curtain drawn aside, in folds, with a band round it
function curtain(b, x0, x1, s, seed) {
  const n = 9,
    P = [],
    Q = [],
    M = [];
  for (let i = 0; i <= n; i++) {
    const f = i / n,
      z = s * (1.12 + (i & 1 ? 0.024 : -0.024)),
      waist = (x0 + x1) / 2 + (x0 + (x1 - x0) * f - (x0 + x1) / 2) * 0.55;
    P.push([x0 + (x1 - x0) * f, HEAD + 0.06, z]);
    M.push([waist, SILL + 0.36, z]);
    Q.push([x0 + (x1 - x0) * f, SILL - 0.04, z]);
  }
  b.ink(K.curtain, 0xb9aec4, { light: 0.6, seed });
  for (const [A, C] of [
    [P, M],
    [M, Q],
  ])
    // prettier-ignore
    for (let i = 0; i < n; i++) {
      const q = [C[i], C[i + 1], A[i + 1], A[i]],
        S = q.map(([x, y]) => [x, y]);
      b.face(q, S).face(q.slice().reverse(), S.slice().reverse());
    }
  b.ink(K.curtain, GOLD, { light: 0.6 }).box(M[0][0] - 0.01, SILL + 0.33, s * 1.12 - 0.032, M[n][0] + 0.01, SILL + 0.385, s * 1.12 + 0.032); // prettier-ignore
}
export function coach(lod, text) {
  const b = new Shape(),
    paint = [K.paint, WHITE],
    lilac = [K.paint, LILAC],
    inner = [K.paint, INNER, { light: 0.8 }],
    low = [K.curtain, 0x6a6472, { light: 0.7 }],
    steel = [K.steel, 0xc8c6c2, { light: 0.6 }],
    dark = [K.gear, 0x1f1e1f],
    arches = AXLES.map((x) => [x - 0.64, SOLE, x + 0.64, 1.08]),
    door = [DOOR[0], SOLE, DOOR[1], 2.95];
  for (const s of [1, -1]) {
    const holes = [...(lod > 1 ? [] : HOLES), ...(s < 0 ? [door] : [[4.62, SILL - 0.1, 5.6, HEAD]]), ...arches];
    b.wall(-HALF, HALF, [[SOLE, lilac], [0.98, [K.paint, PINK]], [1.06, [K.paint, GOLD]], [1.1, paint], [1.8, [K.paint, 0x2a2730]], [HEAD + 0.06, paint], [EAVES]], zOut, holes, s); // prettier-ignore
    if (lod > 1) {
      b.ink(K.dark, 0x141218);
      for (const h of HOLES) b.box(h[0], h[1], s * 1.24 - 0.02, h[2], h[3], s * 1.24 + 0.02);
      continue;
    }
    b.wall(-HALF + 0.06, HALF - 0.06, [[SOLE, low], [SILL - 0.05, inner], [HEAD, inner], [EAVES]], zIn, holes, s, false); // prettier-ignore
    for (const h of holes) b.ink(K.paint, 0x39353b, { light: 0.3 }).reveal(h, zOut, zIn, s);
    for (const h of [...HOLES, s > 0 ? holes[holes.length - 3] : [DOOR[0], 1.2, DOOR[1], 2.95]]) b.ink(K.pane, 0xffffff, { more: 14, seed: 7 }).box(h[0], h[1], s * 1.225, h[2], h[3], s * 1.225, 'xXyYz'); // prettier-ignore
    PANES.forEach(
      ([a, c], i) => (curtain(b, c - 0.02, c + 0.14, s, i), i === PANES.length - 1 && curtain(b, a - 0.16, a + 0.02, s, 7)),
    );
    // the lower half of the door, and flaps of the hold
    if (s < 0) b.ink(...lilac).box(DOOR[0], SOLE, -1.245, DOOR[1], 1.2, -1.215);
    b.ink(K.gear, 0x2a2140);
    for (const x of [2.7, 1.3, -0.1, -1.5]) b.box(x - 0.006, 0.44, s * 1.25 - 0.004, x + 0.006, 0.95, s * 1.25 + 0.004);
  }
  const ring = (P, x) => P.map(([z, y]) => [x, y, z]);
  b.ink(...paint).loft([ring(ROOF, -HALF), ring(ROOF, HALF)], { closed: false, flip: true });
  if (lod < 2) b.ink(K.hull, 0xe2dbd0, { light: 0.85 }).loft([ring(CEIL, -HALF + 0.06), ring(CEIL, HALF - 0.06)], { closed: false, flip: false }); // prettier-ignore
  b.ink(K.paint, 0xd4d0c6).box(-3.6, 3.42, -0.8, -0.9, 3.62, 0.8, 'y'); // cold air is made up there
  for (const s of [1, -1]) {
    const x = s * HALF,
      [y0, y1, g] = s > 0 ? [1.38, 3.0, 1.14] : [2.1, 2.9, 0.95],
      end = (q, ink, xx, dir) => (b.ink(...ink), b.face((dir > 0 ? q : q.slice().reverse()).map(([z, y]) => [xx, y, z]), dir > 0 ? q : q.slice().reverse())); // prettier-ignore
    for (const [q, ink] of [
      [[[-W, SOLE], [-W, 1.1], [W, 1.1], [W, SOLE]], lilac], // prettier-ignore
      [[[-W, 1.1], [-W, y0], [W, y0], [W, 1.1]], paint], // prettier-ignore
      [[[-W, y0], [-W, y1], [-g, y1], [-g, y0]], paint], // prettier-ignore
      [[[g, y0], [g, y1], [W, y1], [W, y0]], paint], // prettier-ignore
      [[[-W, y1], ...ROOF.map(([z, y]) => [-z, y]), [W, y1]], paint], // prettier-ignore
    ]) {
      end(q, ink, x, s);
      if (lod < 2) end(q, inner, x - s * 0.06, -s);
    }
    if (lod > 1) b.ink(K.dark, 0x15131a).box(x - 0.01, y0, -g, x + 0.01, y1, g);
    else b.ink(K.pane, 0xffffff, { more: 10, seed: 5 }).box(x, y0, -g, x, y1, g, 'xyYzZ');
    b.ink(...dark).box(min(x, x + s * 0.12), 0.32, -1.22, max(x, x + s * 0.12), 0.6, 1.22);
    for (const z of [0.9, -0.9]) {
      b.ink(K.lamp, s > 0 ? 0xfff4da : 0xd02018, { seed: s > 0 ? 1 : 2 });
      b.box(min(x, x + s * 0.03), 0.74, z - 0.16, max(x, x + s * 0.03), 0.9, z + 0.16);
    }
  }
  b.ink(...dark).box(-5.8, 0.28, -0.95, 5.8, SOLE + 0.02, 0.95);
  for (const x of AXLES)
    for (const s of [1, -1]) {
      const z = (a, c) => [min(s * a, s * c), max(s * a, s * c)],
        [i, o] = z(0.72, 1.2);
      b.ink(...dark).box(x - 0.66, 1.06, i, x + 0.66, 1.12, o);
      for (const e of [x - 0.66, x + 0.64]) b.box(e, SOLE, i, e + 0.02, 1.08, o);
      const [w0, w1] = z(x > 0 ? 0.95 : 0.72, 1.2);
      b.ink(K.wheel, 0x1b1a1a, { more: R * 100, seed: 1 }).wheel(x, R, w0, w1, R, { n: lod ? 12 : 24 });
    }
  if (lod > 1) return b;

  // inside: carpet, steps down to the door
  const Y = FLOOR,
    H = HALF - 0.06,
    z = zIn(Y);
  b.ink(K.floor, 0x3c3444, { light: 0.6 });
  for (const [a, c, z0] of [[-H, DOOR[0], -z], [DOOR[0], DOOR[1], -0.55], [DOOR[1], H, -z]]) b.face([[a, Y, z], [c, Y, z], [c, Y, z0], [a, Y, z0]], [[a, z], [c, z], [c, z0], [a, z0]]); // prettier-ignore
  for (const [k, y] of [[0, 0.98], [1, 0.68]]) b.box(DOOR[0], y - 0.04, -0.82 - k * 0.34, DOOR[1], y, -0.55 - k * 0.27).box(DOOR[0], y, -0.56 - k * 0.27, DOOR[1], y + 0.34, -0.55 - k * 0.27); // prettier-ignore
  ROWS.forEach((x, i) => (seat(b, x, 1, i, lod), seat(b, x, -1, i, lod)));
  // racks with nets and what people take along, lamps in many colours below them
  for (const s of [1, -1]) {
    const q = (a, c) => [min(s * a, s * c), max(s * a, s * c)],
      [z0, z1] = q(0.74, 1.13),
      [e0, e1] = q(0.72, 0.75);
    b.ink(K.hull, 0xcfc7ba, { light: 0.75 }).box(-5.6, 3.0, z0, 4.2, 3.02, z1);
    b.ink(...steel).box(-5.6, 2.99, e0, 4.2, 3.07, e1);
    b.ink(K.neon, 0xb050ff, { light: 0.9, seed: 3 }).box(-5.6, 2.978, q(0.755, 0.775)[0], 4.2, 2.99, q(0.755, 0.775)[1], 'Y');
    b.ink(K.neon, 0x40a0ff, { light: 0.9, seed: 4 }).box(-5.6, 3.268, q(0.4, 0.42)[0], 4.6, 3.274, q(0.4, 0.42)[1], 'Y');
    if (!lod)
      for (let k = 0; k < 13; k++) {
        const n = (k * 7 + (s > 0 ? 3 : 0)) % 11,
          x = 3.7 - k * 0.72;
        if (n > 7) continue;
        b.ink(K.curtain, [0x2f5d8c, 0xb8503c, 0x3c6b4a, 0x222228, 0xc9b27a, 0x7a3a5a, 0xd0ccc0, 0x54616b][n], { light: 0.6, seed: n + k }); // prettier-ignore
        b.put(x, 3.02, s * 0.95, 0.1 * (n - 4), () =>
          b.box(-0.16 - n * 0.015, 0, -0.13, 0.16 + n * 0.015, 0.1 + (n % 3) * 0.02, 0.13),
        );
      }
    // over every pair a panel: air, a lamp
    for (const x of ROWS) {
      b.ink(K.hull, 0xb9b2a8, { light: 0.7 }).box(x - 0.02, 2.965, q(0.8, 1.02)[0], x + 0.3, 3.0, q(0.8, 1.02)[1]);
      if (!lod) b.ink(...dark).box(x + 0.02, 2.96, s * 0.87 - 0.03, x + 0.08, 2.966, s * 0.87 + 0.03).ink(K.lamp, 0xffe9c4, { light: 0.8 }).box(x + 0.16, 2.96, s * 0.91 - 0.03, x + 0.22, 2.966, s * 0.91 + 0.03); // prettier-ignore
    }
  }
  // the front: a wall behind the driver, a screen above, wheel and board, garlands at the glass
  b.ink(K.hull, 0x8d8378, { light: 0.6 }).box(4.22, Y, 0.28, 4.26, Y + 1.0, 1.17);
  b.ink(K.seat, 0x33303a, { light: 0.6 })
    .box(4.48, Y + 0.28, 0.44, 4.95, Y + 0.38, 0.92)
    .box(4.42, Y + 0.38, 0.44, 4.5, Y + 1.0, 0.92);
  b.ink(...dark)
    .box(4.58, Y, 0.55, 4.85, Y + 0.3, 0.82)
    .box(5.45, Y, -0.55, 5.86, Y + 0.45, 1.17);
  b.ink(...dark).box(4.55, 2.86, -0.3, 4.62, 3.22, 0.3);
  b.ink(K.neon, 0x5aa8d8, { light: 0.6, seed: 9 }).box(4.546, 2.89, -0.27, 4.551, 3.19, 0.27, 'XyYzZ');
  if (!lod) {
    const n = 20,
      rim = Array.from({ length: n + 1 }, (_, i) => [5.2 + sin((i / n) * 2 * PI) * 0.12, Y + 0.66 + sin((i / n) * 2 * PI) * 0.19, 0.68 + cos((i / n) * 2 * PI) * 0.23]); // prettier-ignore
    b.ink(...dark).pipe(rim, 0.014, 6).pipe([rim[0], rim[n / 2]], 0.01, 5).rod([5.46, Y + 0.3, 0.68], [5.2, Y + 0.66, 0.68], 0.025, { n: 6 }); // prettier-ignore
    b.ink(K.leaf, 0xf2ead2, { light: 0.5 }).pipe([[5.86, 2.95, -0.06], [5.85, 2.76, -0.08], [5.85, 2.7, 0], [5.85, 2.76, 0.08], [5.86, 2.95, 0.06]], 0.018, 6); // prettier-ignore
    b.ink(K.leaf, 0xd9861c, { light: 0.5 }).rod([5.85, 2.7, 0], [5.85, 2.56, 0], 0.022, { n: 6, cap: true });
  }
  const uv = text('กรุงเทพฯ - เชียงใหม่', 'sign'),
    h = 0.2,
    l = h * uv[4],
    S = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]; // prettier-ignore
  b.ink(K.gear, 0x23211f).box(5.94, 3.0, -l / 2 - 0.05, 5.96, 3.24, l / 2 + 0.05);
  b.ink(K.text, 0xf4e9c0, { light: 0.6 });
  b.face([[5.966, 3.02, l / 2], [5.966, 3.02, -l / 2], [5.966, 3.02 + h, -l / 2], [5.966, 3.02 + h, l / 2]], S); // prettier-ignore
  return b;
}

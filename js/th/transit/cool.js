// The cooled city buses, from inside as well: `cool`, blue, orange or white, with a floor to climb to, and `volt`, the electric one, low and with tall
// windows. Two pairs of leaves on the left that slide apart (skin.js, `leaf`), ducts of cold air along the ceiling, yellow poles with bell buttons.
// Windows, doors and lamps lie where the traffic paints them (STYLES in js/traffic/big.js), whose place they take for whoever rides.
// x forward, y up from the asphalt, z to the right. Pure sums, runs in Node.
//   COOL: { cool, volt }, each with make(lod, text) -> Shape and what a passenger needs to know (see js/th/transit/street.js)
import { Shape } from './shape.js';
import { K } from './kinds.js';
const { min, max, abs, sin, cos, PI } = Math;
const HALF = 5.95,
  W = 1.25,
  AXLES = [3.45, -2.55],
  R = 0.48,
  GLIDE = 0.5, // how far a leaf slides
  PITCH = 0.82,
  LAST = -5.3;
const KINDS = {
  cool: { floor: 0.72, sole: 0.4, sill: 1.38, head: 2.5, eaves: 2.84, top: 3.19, pane: 1.42, post: 0.035, line: 1.12, lead: [4.25, -5.6], doors: [[4.41, 5.45], [-0.7, 0.5]], front: [1.08, 2.42, 1.12], back: [1.75, 2.5, 0.95], board: 2.72, seat: 0x3c4660, wear: 0x53565c }, // prettier-ignore
  volt: { floor: 0.5, sole: 0.3, sill: 1.18, head: 2.56, eaves: 2.92, top: 3.27, pane: 1.62, post: 0.02, line: 0.7, lead: [4.25, -5.7], doors: [[4.37, 5.49], [-0.66, 0.66]], front: [0.98, 2.56, 1.16], back: [1.75, 2.5, 0.98], board: 2.84, seat: 0x44686a, wear: 0x5b6064 }, // prettier-ignore
};
const zOut = (m) => (y) => (y > m.head ? W - (y - m.head) * 0.13 : W),
  zIn = (m) => (y) => zOut(m)(y) - 0.06,
  arch = (P) => [...P, ...P.slice(0, -1).reverse().map(([z, y]) => [-z, y])]; // prettier-ignore
// panes of glass on one side: [from, to] along x; on the left the doors take their share
function panes(m, s) {
  const out = [];
  for (let x = m.lead[0]; x - 0.4 > m.lead[1]; x -= m.pane) {
    let P = [[max(m.lead[1], x - m.pane) + m.post, x - m.post]];
    if (s < 0) for (const [a, c] of m.doors) P = P.flatMap(([u, v]) => (v < a - 0.06 || u > c + 0.06 ? [[u, v]] : [[u, a - 0.06], [c + 0.06, v]])); // prettier-ignore
    out.push(...P.filter(([u, v]) => v - u > 0.3));
  }
  return out;
}
// how high the row stands: over the wheels of the low one on a step
const step = (m, x) => (m.floor < 0.6 && AXLES.some((a) => abs(a - x) < 0.98) ? 0.3 : 0);
// [x, side]: two and two; none at the doors, and room to stand across from the middle one
function rows(m) {
  const [a, c] = m.doors[1],
    out = [];
  for (let i = 0; i < 10; i++)
    for (const s of [1, -1]) {
      const x = 3.2 - i * PITCH;
      if (s < 0 ? x < a - 0.35 || x > c + 0.45 : x < a - 0.1 || x > c + 0.1) out.push([x, s]);
    }
  return out;
}
function seats(m) {
  const sees = (x, s) => panes(m, s).reduce((n, [a, b]) => max(n, 1.3 - abs((a + b) / 2 - x - 0.3) / 0.8), 0.05);
  return [
    { hip: [4.62, m.floor + 0.6, 0.68], f: 1, crew: true, view: 0 },
    ...rows(m).flatMap(([x, s]) => [0.95, 0.53].map((z) => ({ hip: [x - 0.02, m.floor + step(m, x) + 0.53, s * z], f: 1, view: sees(x, s) * (z > 0.8 ? 1 : 0.5) }))), // prettier-ignore
    ...[-0.94, -0.47, 0, 0.47, 0.94].map((z) => ({ hip: [LAST, m.floor + 0.73, z], f: 1, view: abs(z) > 0.8 ? 0.5 : 0.1 })),
  ];
}
function build(m, lod, text) {
  const b = new Shape(),
    upper = [K.paint, 0xffffff, { slot: 1 }],
    lower = [K.paint, 0xffffff, { slot: 2 }],
    inner = [K.hull, 0xd3d5d3, { light: 0.85 }],
    low = [K.paint, 0x9aa0a4, { light: 0.8 }],
    yellow = [K.steel, 0xe0ae22, { light: 0.7 }],
    dark = [K.gear, 0x1f1f21],
    out = zOut(m),
    inn = zIn(m),
    Y = m.floor,
    H = HALF - 0.06,
    arches = AXLES.map((x) => [x - 0.62, m.sole, x + 0.62, 1.06]),
    HEAD = m.head;
  for (const s of [1, -1]) {
    const glass = [...panes(m, s).map(([a, c]) => [a, m.sill, c, HEAD]), ...(s > 0 ? [[4.36, m.sill - 0.08, 5.5, HEAD]] : [])],
      doors = s > 0 ? [] : m.doors.map(([a, c]) => [a, m.sole, c, HEAD]);
    b.wall(-HALF, HALF, [[m.sole, lower], [m.line, upper], [m.eaves]], out, [...(lod > 1 ? [] : glass), ...doors, ...arches], s); // prettier-ignore
    if (lod > 1) {
      b.ink(K.dark, 0x14171a);
      for (const h of [...glass, ...doors]) b.box(h[0], max(h[1], 0.8), s * 1.24 - 0.02, h[2], h[3], s * 1.24 + 0.02);
      continue;
    }
    b.wall(-H, H, [[m.sole, low], [m.sill, inner], [m.eaves]], inn, [...glass, ...doors, ...arches], s, false); // prettier-ignore
    for (const h of [...glass, ...doors]) b.ink(K.gear, 0x26282b, { light: 0.2 }).reveal(h, out, inn, s);
    for (const h of glass) {
      b.ink(K.pane, 0xe2ebee, { more: 26, seed: 7 }).box(h[0], h[1], s * 1.225, h[2], h[3], s * 1.225, 'xXyYz');
      // a small sash above that can be pushed open when the cooling fails
      if (!lod) b.ink(...dark).box(h[0], HEAD - 0.3, s * 1.222 - 0.008, h[2], HEAD - 0.278, s * 1.222 + 0.008, 'xX');
    }
  }
  // the doors: two leaves each, almost all glass, that slide apart along the outside
  for (const [a, c] of lod > 1 ? [] : m.doors) {
    const mid = (a + c) / 2;
    for (const d of [1, -1]) {
      const [x0, x1] = d > 0 ? [mid, c] : [a, mid],
        more = 128 + d * GLIDE * 50,
        z0 = -1.285,
        z1 = -1.255,
        y0 = m.sole + 0.04,
        y1 = HEAD + 0.02;
      b.ink(K.leaf, 0x26282b, { more, light: 0.1 });
      b.box(x0, y0, z0, x1, y0 + 0.14, z1).box(x0, y1 - 0.08, z0, x1, y1, z1);
      b.box(x0, y0 + 0.14, z0, x0 + 0.05, y1 - 0.08, z1).box(x1 - 0.05, y0 + 0.14, z0, x1, y1 - 0.08, z1);
      b.ink(K.slide, 0xc4d0d2, { more }).box(x0 + 0.05, y0 + 0.14, -1.27, x1 - 0.05, y1 - 0.08, -1.27, 'xXyYz');
      if (!lod) b.ink(K.leaf, 0xe0ae22, { more, light: 0.5 }).rod([mid + d * 0.1, Y + 0.55, -1.22], [mid + d * 0.1, Y + 1.25, -1.22], 0.014, { n: 6 }); // prettier-ignore
    }
  }
  // roof, ceiling, and the box in which the cold is made
  const ring = (P, x) => P.map(([z, y]) => [x, y, z]),
    roof = arch([[out(m.eaves), m.eaves], [1.13, m.eaves + 0.17], [0.94, m.top - 0.07], [0.5, m.top - 0.015], [0, m.top]]), // prettier-ignore
    top = m.top - 0.28,
    ceil = arch([[inn(m.eaves), m.eaves - 0.08], [1.0, top - 0.02], [0.5, top], [0, top]]); // prettier-ignore
  b.ink(...upper).loft([ring(roof, -HALF), ring(roof, HALF)], { closed: false, flip: true });
  if (lod < 2) b.ink(...inner).loft([ring(ceil, -H), ring(ceil, H)], { closed: false, flip: false });
  b.ink(K.paint, 0xd4d5d2).box(-3.9, m.top - 0.06, -0.82, -1.0, m.top + 0.14, 0.82, 'y');
  if (Y < 0.6) b.box(0.4, m.top - 0.06, -0.86, 3.2, m.top + 0.16, 0.86, 'y'); // the batteries
  // both ends
  for (const s of [1, -1]) {
    const x = s * HALF,
      [y0, y1, g] = s > 0 ? m.front : m.back,
      end = (q, ink, xx, dir) => (b.ink(...ink), b.face((dir > 0 ? q : q.slice().reverse()).map(([z, y]) => [xx, y, z]), dir > 0 ? q : q.slice().reverse())), // prettier-ignore
      foot = min(m.line, y0);
    for (const [q, ink] of [
      [[[-W, m.sole], [-W, foot], [W, foot], [W, m.sole]], lower], // prettier-ignore
      [[[-W, foot], [-W, y0], [W, y0], [W, foot]], upper], // prettier-ignore
      [[[-W, y0], [-W, y1], [-g, y1], [-g, y0]], upper], // prettier-ignore
      [[[g, y0], [g, y1], [W, y1], [W, y0]], upper], // prettier-ignore
      [[[-W, y1], ...roof.map(([z, y]) => [-z, y]), [W, y1]], s > 0 ? [K.paint, 0x1b1d20] : upper], // prettier-ignore
    ]) {
      if (q[1][1] - q[0][1] < 0.005) continue;
      end(q, ink, x, s);
      if (lod < 2) end(q, inner, x - s * 0.06, -s);
    }
    if (lod > 1) b.ink(K.dark, 0x15181b).box(x - 0.01, y0, -g, x + 0.01, y1, g);
    else b.ink(K.pane, 0xeef3f4, { more: 12, seed: 5 }).box(x, y0, -g, x, y1, g, 'xyYzZ');
    b.ink(...dark).box(min(x, x + s * 0.1), 0.3, -1.2, max(x, x + s * 0.1), 0.52, 1.2);
    for (const z of [0.92, -0.92]) {
      b.ink(K.lamp, s > 0 ? 0xfff4da : 0xd02018, { seed: s > 0 ? 1 : 2 });
      s > 0
        ? b.box(x, 0.68, z - 0.2, x + 0.03, 0.82, z + 0.2)
        : b.box(x - 0.03, 0.9, z + (z > 0 ? 0.08 : -0.18), x, 1.4, z + (z > 0 ? 0.18 : -0.08));
    }
  }
  b.ink(...dark).box(-5.8, 0.24, -0.9, 5.8, m.sole + 0.02, 0.9);
  for (const x of AXLES)
    for (const s of [1, -1]) {
      const [i, o] = [min(s * 0.72, s * 1.2), max(s * 0.72, s * 1.2)],
        [w0, w1] = [min(s * (x > 0 ? 0.95 : 0.76), s * 1.2), max(s * (x > 0 ? 0.95 : 0.76), s * 1.2)];
      b.ink(...low).box(x - 0.64, 1.04, i, x + 0.64, 1.08, o);
      for (const e of [x - 0.64, x + 0.62]) b.box(e, m.sole, i, e + 0.02, 1.06, o);
      b.box(x - 0.64, m.sole, s * 0.72 - 0.01, x + 0.64, 1.06, s * 0.72 + 0.01);
      b.ink(K.wheel, 0x1b1a1a, { more: R * 100, seed: 1 }).wheel(x, R, w0, w1, R, { n: lod ? 12 : 24 });
    }
  if (lod > 1) return b;

  // the floor, speckled grey, with a yellow edge at the doors
  b.ink(K.floor, m.wear, { light: 0.7 });
  b.face([[-H, Y, 1.19], [H, Y, 1.19], [H, Y, -1.19], [-H, Y, -1.19]], [[-H, 1.19], [H, 1.19], [H, -1.19], [-H, -1.19]]); // prettier-ignore
  for (const [a, c] of m.doors) b.ink(K.paint, 0xe0ae22, { light: 0.6 }).box(a, Y, -1.2, c, Y + 0.006, -1.12).box(a, m.sole, -1.24, c, Y, -1.2); // prettier-ignore
  // seats: shells of plastic with a thin cushion, on one leg
  const shell = [K.hull, m.seat, { light: 0.75 }],
    cloth = [K.seat, m.seat, { light: 0.75 }];
  const seat = (x, z, y) => {
    b.ink(...cloth).box(x - 0.2, y + 0.39, z - 0.2, x + 0.21, y + 0.45, z + 0.2);
    b.put(x - 0.21, y + 0.42, z, 0, () => {
      b.ink(...shell).box(-0.045, 0, -0.205, 0, 0.56, 0.205);
      if (!lod) b.ink(...cloth).box(0, 0.06, -0.17, 0.02, 0.48, 0.17);
    }, 0.16); // prettier-ignore
  };
  for (const [x, s] of rows(m)) {
    const y = Y + step(m, x);
    if (y > Y) b.ink(...low).box(x - 0.42, Y, min(s * 0.3, s * 1.18), x + 0.42, y, max(s * 0.3, s * 1.18));
    for (const z of [0.95, 0.53]) seat(x, s * z, y);
    b.ink(K.gear, 0x6d7276, { light: 0.6 }).box(x - 0.14, y, s * 0.72 - 0.04, x + 0.1, y + 0.39, s * 0.72 + 0.04);
    if (!lod) b.ink(...yellow).pipe([[x - 0.27, y + 0.82, s * 0.36], [x - 0.33, y + 1.02, s * 0.36], [x - 0.33, y + 1.02, s * 0.62], [x - 0.27, y + 0.82, s * 0.62]], 0.014, 6); // prettier-ignore
  }
  // the bench at the back, over the engine
  b.ink(...low).box(-H, Y, -1.18, LAST + 0.22, Y + 0.2, 1.18);
  for (const z of [-0.94, -0.47, 0, 0.47, 0.94]) seat(LAST, z, Y + 0.2);
  b.ink(...low).box(LAST - 0.21, Y + 0.2, -1.18, LAST + 0.18, Y + 0.58, 1.18);
  // rails and poles in yellow, straps, bells to ring
  for (const s of [1, -1]) {
    const z = s * 0.36;
    b.ink(...yellow).rod([-4.9, top - 0.2, z], [4.0, top - 0.2, z], 0.017, { n: lod ? 4 : 8 });
    for (const [i, x] of [3.62, 1.16, -1.3, -3.76].entries()) {
      b.ink(...yellow).rod([x, Y + step(m, x), z], [x, top, z], 0.018, { n: lod ? 4 : 8 });
      if (!lod && i % 2 === (s > 0 ? 0 : 1)) b.ink(K.paint, 0x2a2c30, { light: 0.6 }).box(x - 0.035, Y + 1.22, z - 0.03, x + 0.035, Y + 1.36, z + 0.03).ink(K.lamp, 0xd8261c, { light: 0.35, seed: 0 }).box(x - 0.018, Y + 1.27, z - 0.034, x + 0.018, Y + 1.31, z + 0.034); // prettier-ignore
    }
    if (lod) continue;
    for (let x = -4.6; x < 3.9; x += 0.62) {
      b.ink(K.gear, 0x3a3c40, { light: 0.6 }).box(x - 0.014, top - 0.42, z - 0.003, x + 0.014, top - 0.2, z + 0.003, 'Y');
      b.ink(K.paint, 0xe4e4de, { light: 0.8 }).pipe([[x, top - 0.42, z], [x + 0.065, top - 0.5, z], [x + 0.04, top - 0.56, z], [x - 0.04, top - 0.56, z], [x - 0.065, top - 0.5, z], [x, top - 0.42, z]], 0.008, 4); // prettier-ignore
    }
  }
  // poles at the middle door
  for (const x of m.doors[1]) b.ink(...yellow).rod([x, Y, -0.86], [x, top, -0.86], 0.018, { n: lod ? 4 : 8 });
  // the ducts of cold air above the windows, a round vent for every pair of seats; long lamps beside them
  for (const s of [1, -1]) {
    const q = (a, c) => [min(s * a, s * c), max(s * a, s * c)],
      [d0, d1] = q(0.84, 1.15),
      [l0, l1] = q(0.6, 0.7);
    b.ink(K.hull, 0xc3c7c7, { light: 0.8 }).box(-5.6, HEAD + 0.06, d0, 4.3, top, d1);
    b.ink(K.lamp, 0xeef4ff, { light: 0.55 }).box(-5.3, top - 0.035, l0, 4.2, top - 0.005, l1, 'Y');
    if (lod) continue;
    for (let i = 0; i < 12; i++) {
      const x = 3.9 - i * PITCH;
      for (const e of [-0.09, 0.09]) b.ink(...dark).rod([x + e, HEAD + 0.062, s * 0.96], [x + e, HEAD + 0.045, s * 0.96], 0.042, { n: 10, cap: true }); // prettier-ignore
    }
  }
  // the driver: behind a screen, on a sprung seat; wheel, board, the box the fare goes into
  b.ink(...low).box(4.16, Y, 0.3, 4.2, Y + 1.0, 1.18);
  b.ink(K.pane, 0xe6eef0, { more: 20 }).box(4.18, Y + 1.0, 0.3, 4.18, top - 0.3, 1.18, 'yYzZ');
  b.ink(K.seat, 0x2b2d33, { light: 0.6 }).box(4.4, Y + 0.44, 0.44, 4.86, Y + 0.53, 0.92).box(4.32, Y + 0.53, 0.44, 4.4, Y + 1.2, 0.92); // prettier-ignore
  b.ink(...dark)
    .box(4.48, Y, 0.55, 4.78, Y + 0.44, 0.82)
    .box(5.45, Y, -0.35, 5.86, m.front[0] - 0.02, 1.17);
  b.ink(K.paint, 0xd8722a, { light: 0.6 }).box(5.05, Y, -0.22, 5.27, Y + 0.95, 0.02);
  if (!lod) {
    const n = 20,
      rim = Array.from({ length: n + 1 }, (_, i) => [5.2 + sin((i / n) * 2 * PI) * 0.12, Y + 0.82 + sin((i / n) * 2 * PI) * 0.19, 0.68 + cos((i / n) * 2 * PI) * 0.23]); // prettier-ignore
    b.ink(...dark).pipe(rim, 0.014, 6).pipe([rim[0], rim[n / 2]], 0.01, 5).rod([5.46, Y + 0.45, 0.68], [5.2, Y + 0.82, 0.68], 0.025, { n: 6 }); // prettier-ignore
    b.ink(K.leaf, 0xf2ead2, { light: 0.5, more: 128 }).pipe([[5.86, 2.4, -0.06], [5.85, 2.21, -0.08], [5.85, 2.15, 0], [5.85, 2.21, 0.08], [5.86, 2.4, 0.06]], 0.018, 6); // prettier-ignore
    b.ink(K.leaf, 0xd9861c, { light: 0.5, more: 128 }).rod([5.85, 2.15, 0], [5.85, 2.02, 0], 0.022, { n: 6, cap: true });
  }
  // where it goes, in amber lamps: outside over the windscreen, inside behind the driver
  const uv = text('47  คลองเตย', 'led'),
    S = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]; // prettier-ignore
  const board = (x, y, h, s) => {
    const l = (h * uv[4]) / 2;
    b.ink(K.gear, 0x101113).box(x - 0.012, y - h / 2 - 0.04, -l - 0.08, x + 0.012, y + h / 2 + 0.04, l + 0.08);
    b.ink(K.text, 0x101113, { light: 1, more: 1 });
    b.face([[x + s * 0.016, y - h / 2, s * l], [x + s * 0.016, y - h / 2, -s * l], [x + s * 0.016, y + h / 2, -s * l], [x + s * 0.016, y + h / 2, s * l]], S); // prettier-ignore
  };
  board(5.965, m.board, 0.22, 1);
  board(4.22, top - 0.16, 0.13, -1);
  return b;
}
export const COOL = Object.fromEntries(
  Object.entries(KINDS).map(([name, m]) => [
    name,
    {
      make: (lod, text) => build(m, lod, text),
      half: 5.9,
      side: 1.18,
      floor: m.floor,
      open: false,
      seats: seats(m),
      // the aisle, the front with its door, the middle one with the room across from it
      walk: [[-4.8, -0.26, 4.0, 0.26], [3.75, -0.9, 5.0, 0.2], [4.5, -1.05, 5.3, 0.0], [m.doors[1][0] + 0.12, -1.05, m.doors[1][1] - 0.12, 0.9]], // prettier-ignore
      doors: null,
      door: [(m.doors[1][0] + m.doors[1][1]) / 2, (m.doors[1][1] - m.doors[1][0]) / 2],
    },
  ]),
);

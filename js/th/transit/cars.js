// The carriages, engines and wagons of the State Railway, on metre gauge: x forward, y up from the top of the rail, z to the right.
// make(name, lod, text) -> Shape: lod 0 for walking through, 1 for across the platform, 2 for the distance. text(words, style) gives the
// place of some lettering on the sheet, [u0, v0, u1, v1]. PLAN has what a passenger needs to know. Runs in Node.
import { Shape } from './shape.js';
import { K } from './kinds.js';
import { METRO } from './metro.js';
const FLOOR = 1.12, // of the carriages
  SOLE = 0.92, // lower edge of the body
  W = 1.4, // half as wide
  EAVES = 3.05;
const zSide = (y) => (y < 1.1 ? 1.37 + ((y - SOLE) / 0.18) * 0.03 : y > 2.85 ? W - (y - 2.85) * 0.2 : W),
  ROOF = [[1.36, 3.05], [1.27, 3.26], [1.07, 3.44], [0.74, 3.59], [0.38, 3.68], [0, 3.71]], // prettier-ignore
  CEIL = [[1.3, 3.02], [1.12, 3.24], [0.62, 3.4], [0, 3.44]]; // prettier-ignore
const arch = (P) => [
  ...P,
  ...P.slice(0, -1)
    .reverse()
    .map(([z, y]) => [-z, y]),
];
const DARK = 0x1d1c1b,
  IRON = 0x34302c;

// ---- running gear ----
// bogie with two axles; x: its middle. simple: a few boxes that read right from the side
function bogie(b, x, lod, { base = 1.05, r = 0.42, frame = IRON } = {}) {
  if (lod > 1) {
    b.ink(K.gear, DARK).box(x - base - 0.35, 0.18, -0.9, x + base + 0.35, 0.78, 0.9, 'y');
    return;
  }
  for (const a of [x - base, x + base]) {
    for (const z of [0.5, -0.5])
      b.ink(K.wheel, 0x4a443e, { more: r * 100 }).wheel(a, r, z - 0.065, z + 0.065, r, { n: lod ? 12 : 20 });
    if (!lod) b.ink(K.gear, IRON).rod([a, r, -0.95], [a, r, 0.95], 0.075, { n: 8 });
  }
  b.ink(K.gear, frame);
  for (const s of [1, -1]) {
    const z0 = Math.min(s * 0.78, s * 0.92),
      z1 = Math.max(s * 0.78, s * 0.92);
    // side frame: a deep beam that dips between the axles, with an axle box hanging at each
    b.box(x - base - 0.38, 0.5, z0, x + base + 0.38, 0.68, z1);
    b.box(x - 0.55, 0.26, z0, x + 0.55, 0.5, z1, 'Y');
    for (const a of [x - base, x + base]) {
      b.box(a - 0.17, 0.24, z0 - 0.02, a + 0.17, 0.52, z1 + 0.02);
      if (!lod) b.rod([a, r, z1 * 0.5 + z0 * 0.5 + s * 0.05], [a, r, (z0 + z1) / 2 + s * 0.13], 0.09, { n: 8, cap: true });
    }
    if (!lod) {
      // springs either side of the bolster, brake blocks and a step for the shunter
      for (const d of [-0.28, 0, 0.28]) b.rod([x + d, 0.3, s * 0.98], [x + d, 0.66, s * 0.98], 0.075, { n: 8 });
      for (const a of [x - base + 0.5, x + base - 0.5]) b.box(a - 0.05, 0.2, s * 0.5 - 0.06, a + 0.05, 0.62, s * 0.5 + 0.06);
    }
  }
  b.box(x - 0.18, 0.44, -0.95, x + 0.18, 0.86, 0.95);
}
// boxes, tanks and pipes slung below the floor between the bogies
function belly(b, lod, reach, busy = 1) {
  b.ink(K.gear, DARK);
  if (lod > 1) return b.box(-reach, 0.42, -0.95, reach, SOLE, 0.95, 'Y');
  b.box(-reach - 1.6, 0.72, -0.16, reach + 1.6, SOLE, 0.16);
  const list = [
    [-reach + 0.4, 1.5, 0.42, 0.62, 1.22],
    [-0.6, 2.0, 0.36, 0.55, 1.25],
    [reach - 2.3, 1.7, 0.44, 0.62, 1.2],
    [-reach + 2.6, 1.1, 0.5, 0.7, 1.16],
  ];
  list.forEach(([x, l, y, a, z], i) => {
    if (i >= 2 + 2 * busy) return;
    const s = i % 2 ? -1 : 1;
    b.ink(K.gear, i % 2 ? 0x3a3733 : 0x2a2826).box(x, y, Math.min(s * a, s * z), x + l, SOLE, Math.max(s * a, s * z), 'Y');
    if (!lod) b.ink(K.gear, 0x55504a).box(x + 0.08, y + 0.06, s * z, x + l - 0.08, SOLE - 0.08, s * (z + 0.012));
  });
  if (!lod) {
    b.ink(K.gear, IRON).rod([-reach + 1, 0.62, -0.7], [-reach + 3.2, 0.62, -0.7], 0.2, { n: 10, cap: true });
    b.rod([1.6, 0.6, -0.8], [3.6, 0.6, -0.8], 0.17, { n: 10, cap: true });
    for (const z of [0.92, -0.92]) b.rod([-reach - 1, 0.84, z], [reach + 1, 0.84, z], 0.025, { n: 5 });
  }
  return b;
}
const coupler = (b, x, s, lod) => {
  if (lod > 1) return;
  b.ink(K.gear, IRON).box(Math.min(x, x + s * 0.42), 0.62, -0.09, Math.max(x, x + s * 0.42), 0.82, 0.09);
  b.box(Math.min(x + s * 0.3, x + s * 0.46), 0.54, -0.15, Math.max(x + s * 0.3, x + s * 0.46), 0.9, 0.15);
  if (!lod) b.pipe([[x, 0.62, 0.42], [x + s * 0.2, 0.36, 0.4], [x + s * 0.42, 0.42, 0.34]], 0.026, 5); // prettier-ignore
};

// has whoever sits at x, facing f, a window beside them that is open? 0 no .. 1 in the middle of it
const sees = (win, x, f, open = () => true) =>
  win.reduce((n, h, i) => {
    const d = Math.abs((h[0] + h[2]) / 2 - x - f * 0.25) / ((h[2] - h[0]) / 2);
    return open(i) ? Math.max(n, 1.25 - d) : n;
  }, 0);
// ---- the body of a carriage ----
// o: { half, windows, doors: [[x0, x1]], rows, inner, ribs, gang: a gangway at both ends }
function shell(b, o, lod) {
  const { half, windows, doors } = o,
    holes = [...windows, ...doors.map(([a, c]) => [a, SOLE, c, 2.98])],
    zIn = (y) => zSide(y) - 0.07;
  for (const s of [1, -1]) {
    b.wall(-half, half, o.rows, zSide, lod > 1 ? [] : holes, s);
    if (lod > 1) continue;
    b.wall(-half + 0.05, half - 0.05, o.inner, zIn, holes, s, false);
    for (const h of windows) b.ink(...o.frame).reveal(h, zSide, zIn, s);
    for (const [a, c] of doors) b.ink(...o.frame).reveal([a, SOLE, c, 2.98], zSide, zIn, s);
  }
  // roof, with a gutter along the eaves
  const R = arch(ROOF),
    ring = (x) => R.map(([z, y]) => [x, y, z]);
  b.ink(...o.roof).loft([ring(-half), ring(half)], { closed: false, flip: true });
  if (lod < 2)
    for (const s of [1, -1])
      b.ink(K.gear, 0x4a4742).box(-half, 3.02, Math.min(s * 1.34, s * 1.4), half, 3.07, Math.max(s * 1.34, s * 1.4), 'y');
  // ends
  for (const s of [1, -1]) {
    const x = s * half,
      P = [[zSide(SOLE), SOLE], [W, 1.12], [W, 2.85], ...ROOF].map(([z, y]) => [z, y]), // prettier-ignore
      L = [...P, ...P.slice(0, -1).reverse().map(([z, y]) => [-z, y])], // prettier-ignore
      f = (q, ink, xx = x, dir = s) => (b.ink(...ink), b.face(dir > 0 ? q.map(([z, y]) => [xx, y, z]).reverse() : q.map(([z, y]) => [xx, y, z]), q.map(([z, y]) => [z, y]).reverse())); // prettier-ignore
    if (lod > 1 || !o.gang) {
      f(L, o.end);
      continue;
    }
    // round the opening of the gangway: left, right and above
    const g = 0.42,
      top = 3.02,
      side = (m) => P.filter(([z]) => z > g).map(([z, y]) => [z * m, y]); // prettier-ignore
    const right = [[g, SOLE], ...side(1), [g, 3.66]], // prettier-ignore
      left = [[-g, 3.66], ...side(-1).reverse(), [-g, SOLE]], // prettier-ignore
      over = [[g, top], [g, 3.66], [0.38, 3.68], [0, 3.71], [-0.38, 3.68], [-g, 3.66], [-g, top]]; // prettier-ignore
    for (const q of [right, left, over]) {
      f(q, o.end);
      f(q, o.inner[0][1], x - s * 0.06, -s);
    }
    f([[g, SOLE], [g, FLOOR], [-g, FLOOR], [-g, SOLE]], o.end); // prettier-ignore
    // bellows, half of the way to the next car, and the plate one walks on
    b.ink(K.gear, 0x23211f, { light: 0.5 });
    // from between the two skins of the wall: in the plane of the inner one they would flicker
    const x0 = Math.min(x - s * 0.04, x + s * 0.42),
      x1 = Math.max(x - s * 0.04, x + s * 0.42);
    for (const m of [1, -1])
      b.box(x0, FLOOR - 0.06, Math.min(m * g, m * (g + 0.13)), x1, top + 0.12, Math.max(m * g, m * (g + 0.13)));
    b.box(x0, top, -g, x1, top + 0.12, g);
    b.ink(K.floor, 0x6b6862, { light: 0.6 }).box(x0, FLOOR - 0.05, -g, x1, FLOOR, g);
  }
}
const ceiling = (b, half, ink) => {
  const C = arch(CEIL);
  b.ink(...ink).loft([C.map(([z, y]) => [-half + 0.06, y, z]), C.map(([z, y]) => [half - 0.06, y, z])], {
    closed: false,
    flip: false,
  });
};
const steps = (b, x0, x1, lod) => {
  if (lod > 1) return;
  for (const s of [1, -1]) {
    const Z = (a, c) => [Math.min(s * a, s * c), Math.max(s * a, s * c)];
    b.ink(K.gear, 0x3b3834);
    for (const [y, a] of [
      [0.4, 1.16],
      [0.68, 1.12],
    ]) {
      // prettier-ignore
      const [z0, z1] = Z(a, 1.42);
      b.box(x0, y, z0, x1, y + 0.035, z1);
    }
    for (const x of [x0 - 0.03, x1]) b.box(x, 0.38, Z(1.14, 1.4)[0], x + 0.03, SOLE, Z(1.14, 1.4)[1]);
    if (lod) continue;
    b.ink(K.steel, 0xcfcac0);
    for (const x of [x0 - 0.05, x1 + 0.05]) b.pipe([[x, 1.05, s * 1.42], [x, 1.1, s * 1.5], [x, 2.3, s * 1.5], [x, 2.35, s * 1.42]], 0.017, 6); // prettier-ignore
  }
};
const lettering = (b, words, style, x, y, h, text, sides = [1, -1]) => {
  const uv = text(words, style),
    l = h * uv[4];
  for (const s of sides) {
    const z = s * (zSide(y) + 0.006),
      q = [[x - (s * l) / 2, y, z], [x + (s * l) / 2, y, z], [x + (s * l) / 2, y + h, z], [x - (s * l) / 2, y + h, z]]; // prettier-ignore
    b.face(q, [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]); // prettier-ignore
  }
};
const cream = 0xe4dcc4,
  mint = 0xbccdb8;

// ---- third class: open windows, benches face to face, fans on the ceiling ----
const BAY = 1.56,
  BAYS = 10,
  HALF = 10.05;
const bays = (n = BAYS, p = BAY) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * p);
function third(lod, text, vinyl = false) {
  const b = new Shape(),
    win = bays().map((x) => [x - 0.52, 1.98, x + 0.52, 2.74]),
    small = [[-8.35, 2.2, -7.95, 2.66]],
    doors = [[8.62, 9.42], [-9.42, -8.62]], // prettier-ignore
    paint = (slot) => [K.paint, 0xffffff, { slot }],
    lo = [K.paint, vinyl ? cream : mint, { light: 0.85 }],
    hi = [K.paint, cream, { light: 0.85 }];
  shell(
    b,
    {
      half: HALF,
      windows: [...win, ...small],
      doors,
      rows: [[SOLE, paint(2)], [1.1, paint(2)], [1.78, paint(3)], [1.84, paint(1)], [2.85, paint(1)], [EAVES]], // prettier-ignore
      inner: [[SOLE, lo], [1.95, hi], [2.85, hi], [EAVES]], // prettier-ignore
      frame: [K.paint, 0xb9b09a, { light: 0.4 }],
      roof: [K.gear, 0x6f6a62],
      end: paint(4),
      gang: true,
    },
    lod,
  );
  belly(b, lod, 4.6);
  for (const x of [7, -7]) bogie(b, x, lod);
  for (const s of [1, -1]) coupler(b, s * HALF, s, lod);
  if (lod > 1) {
    // open windows are dark holes from afar
    b.ink(K.dark, 0x141210, { light: 0 });
    for (const s of [1, -1]) for (const h of win) { const q = [[h[0], h[1], s * 1.405], [h[2], h[1], s * 1.405], [h[2], h[3], s * 1.405], [h[0], h[3], s * 1.405]]; b.face(s > 0 ? q : q.reverse(), [[h[0], 0], [h[2], 0], [h[2], 1], [h[0], 1]]); } // prettier-ignore
    return b;
  }
  for (const [a, c] of doors) steps(b, a, c, lod);
  b.ink(K.floor, 0x7a6a58, { light: 0.8 }).box(-HALF + 0.05, SOLE, -1.33, HALF - 0.05, FLOOR, 1.33, 'xXzZ');
  ceiling(b, HALF, hi);
  // walls across at both ends of the saloon, with a doorway in the middle; behind one of them the lavatory
  for (const x of [-7.86, 7.86])
    for (const s of [1, -1]) {
      b.ink(...hi);
      const z0 = Math.min(s * 0.42, s * 1.33),
        z1 = Math.max(s * 0.42, s * 1.33);
      b.box(x - 0.025, FLOOR, z0, x + 0.025, 3.3, z1, 'yY');
    }
  for (const x of [-7.86, 7.86]) b.ink(...hi).box(x - 0.025, 3.02, -0.42, x + 0.025, 3.42, 0.42, 'Y');
  b.ink(...hi).box(-8.5, FLOOR, 0.5, -8.46, 3.3, 1.33, 'yY');
  b.box(-8.5, FLOOR, 0.46, -7.86, 3.3, 0.5, 'yY');
  // sashes: some let down half way, some shutters pulled up from below
  win.forEach((h, i) => {
    for (const s of [1, -1]) {
      const r = (i * 7 + (s > 0 ? 3 : 0)) % 9,
        z = s * 1.365;
      if (r === 2 || r === 6) {
        b.ink(K.slats, 0xa9a08a, { light: 0.4 });
        const y = r === 2 ? 2.38 : 2.2;
        b.box(h[0], h[1], z - 0.012, h[2], y, z + 0.012, 'xXy');
      } else if (r === 4) {
        b.ink(K.pane, 0xdfe6e0, { more: 60 }).box(h[0], 2.36, z, h[2], h[3], z, 'xXyYz');
        b.ink(K.paint, 0x8d8a80, { light: 0.4 }).box(h[0], 2.33, z - 0.015, h[2], 2.37, z + 0.015, 'xX');
      }
    }
  });
  // the benches
  const seats = [],
    wood = [K.wood, 0xb07b3e, { light: 0.8 }],
    cloth = [K.seat, 0x2f6b4c, { light: 0.8 }],
    top = vinyl ? cloth : wood;
  for (const x of bays())
    for (const s of [1, -1]) {
      const z0 = Math.min(s * 0.33, s * 1.32),
        z1 = Math.max(s * 0.33, s * 1.32);
      for (const f of [1, -1]) {
        // f: the way one looks; the back stands at the edge of the bay
        const back = x - f * (BAY / 2 - 0.03),
          front = x - f * (BAY / 2 - 0.5),
          a = Math.min(back, front),
          c = Math.max(back, front),
          y = FLOOR + 0.42;
        if (lod) {
          b.ink(...top).box(a, FLOOR + 0.3, z0, c, y, z1, 'y');
          continue;
        }
        b.ink(...top);
        // slats run along the bench, so the surface coordinate t goes across it
        b.face([[a, y, z1], [c, y, z1], [c, y, z0], [a, y, z0]], [[z1, a], [z1, c], [z0, c], [z0, a]]); // prettier-ignore
        b.box(a, y - (vinyl ? 0.1 : 0.035), z0, c, y, z1, 'yY');
        b.ink(K.paint, 0x77736a, { light: 0.6 });
        for (const z of [z0 + 0.04, z1 - 0.08]) b.box(x - f * (BAY / 2 - 0.1) - 0.02, FLOOR, z, x - f * (BAY / 2 - 0.1) + 0.02, y - 0.03, z + 0.04, 'yY'), b.box(front - f * 0.05 - 0.02, FLOOR, z, front - f * 0.05 + 0.02, y - 0.03, z + 0.04, 'yY'); // prettier-ignore
        for (const z of [s * 0.58, s * 1.07])
          seats.push({
            hip: [x - f * 0.42, y + 0.09, z],
            f,
            view: sees(win, x - f * 0.42, f, (i) => ![2, 6].includes((i * 7 + (s > 0 ? 3 : 0)) % 9)),
          });
      }
      // one back serves two bays; it leans a little to neither side
      for (const e of x < bays()[BAYS - 1] - 0.1 ? [-1] : [-1, 1]) {
        const p = x + e * (BAY / 2);
        b.ink(...top).box(p - 0.03, FLOOR + 0.42, z0, p + 0.03, FLOOR + 1.02, z1, 'y');
        if (!lod) b.ink(K.steel, 0xb8b2a6, { light: 0.6 }).pipe([[p, FLOOR, s * 0.34], [p, FLOOR + 1.1, s * 0.34], [p, FLOOR + 1.1, s * 0.5]], 0.018, 6); // prettier-ignore
      }
    }
  // racks, lamps and fans
  for (const s of [1, -1]) {
    b.ink(K.mesh, 0x8f8b82, { light: 0.8, more: 5 }).box(
      -7.8,
      2.9,
      Math.min(s * 0.98, s * 1.32),
      7.8,
      2.9,
      Math.max(s * 0.98, s * 1.32),
      'xXzZy',
    );
    if (lod) continue;
    b.ink(K.steel, 0xc6c1b4, { light: 0.8 });
    b.rod([-7.8, 2.92, s * 0.97], [7.8, 2.92, s * 0.97], 0.016, { n: 5 });
    for (const x of bays(BAYS + 1)) b.rod([x, 2.92, s * 0.97], [x, 3.0, s * 1.3], 0.012, { n: 4 });
  }
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 3.12;
    b.ink(K.lamp, 0xf4f8ff, { light: 0.5, seed: 0 }).box(x + 1.2, 3.34, -0.05, x + 1.86, 3.4, 0.05, 'Y');
    if (!lod) fan(b, x, 3.16, 0, 0.27);
  }
  for (const x of [8.95, -8.95]) b.ink(K.lamp, 0xfff0d0, { light: 0.4 }).box(x - 0.12, 3.36, -0.12, x + 0.12, 3.42, 0.12, 'Y');
  if (!lod) {
    // a bell cord's worth of small things: notices by the doors
    b.ink(K.text, 0xf2efe6, { light: 0.8 });
    for (const s of [1, -1]) {
      const uv = text('ห้ามยื่นส่วนใดของร่างกาย\nออกนอกหน้าต่าง', 'notice'),
        h = 0.2,
        l = h * uv[4],
        x = 7.832,
        S = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]; // prettier-ignore
      b.face([[x, 2.4, s * 0.85 - l / 2], [x, 2.4, s * 0.85 + l / 2], [x, 2.4 + h, s * 0.85 + l / 2], [x, 2.4 + h, s * 0.85 - l / 2]], S); // prettier-ignore
    }
  }
  b.ink(K.text, 0xffffff, { slot: 3 });
  lettering(b, vinyl ? 'บชส. ๑๑๓๖' : 'บชส. ๑๐๒๔', 'number', 0, 1.42, 0.2, text);
  lettering(b, '3', 'class', 8.15, 2.3, 0.34, text);
  lettering(b, '3', 'class', -9.75, 2.3, 0.34, text);
  // ventilators in a row on the roof
  b.ink(K.gear, 0x57534c);
  for (let i = 0; i < 6; i++)
    for (const s of [1, -1]) b.box(-7.6 + i * 3.04, 3.55, s * 0.72 - 0.11, -7.2 + i * 3.04, 3.72, s * 0.72 + 0.11, 'y');
  b.seats = seats;
  return b;
}
// a fan in a round wire guard under the ceiling at y; it turns about the upright axis
export function fan(b, x, y, z, r) {
  b.ink(K.gear, 0x4e6a5e, { light: 0.8 }).rod([x, y, z], [x, y + 0.2, z], 0.03, { n: 6 });
  b.rod([x, y - 0.05, z], [x, y + 0.09, z], 0.07, { n: 10, cap: true });
  b.ink(K.blade, 0x9fb7a4, { light: 0.8, seed: Math.round(Math.abs(x * 40)) % 255 });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      P = (q, w, h) => [Math.cos(a + w) * q, h, Math.sin(a + w) * q],
      Q = [P(0.05, -0.3, 0.012), P(r, -0.42, 0.02), P(r, 0.34, -0.02), P(0.05, 0.3, -0.012)];
    b.face(Q.map(([p, h, q]) => [x + p, y - 0.02 + h, z + q]), Q.map(([p, , q]) => [p, q]), [0, 1, 0]); // prettier-ignore
  }
  b.ink(K.steel, 0xaab4ac, { light: 0.8 });
  const n = 14,
    ring = (R, h) =>
      Array.from({ length: n + 1 }, (_, i) => [x + Math.cos((i / n) * 6.2832) * R, y + h, z + Math.sin((i / n) * 6.2832) * R]);
  b.pipe(ring(r + 0.03, 0), 0.006, 3).pipe(ring(r * 0.55, -0.075), 0.004, 3);
  for (let i = 0; i < n; i += 2) b.pipe([ring(0.04, -0.09)[i], ring(r * 0.55, -0.075)[i], ring(r + 0.03, 0)[i]], 0.004, 3);
}

// ---- second class sleeper: two seats face each other by day, berths above each other behind curtains ----
const BERTH = 1.96;
function sleeper(lod, text) {
  const b = new Shape(),
    n = 8,
    win = bays(n, BERTH).map((x) => [x - 0.62, 1.96, x + 0.62, 2.7]),
    doors = [[8.72, 9.45], [-9.45, -8.72]], // prettier-ignore
    paint = (slot) => [K.paint, 0xffffff, { slot }],
    wall = [K.paint, 0xe9e2d0, { light: 0.95 }];
  shell(
    b,
    {
      half: HALF,
      windows: win,
      doors,
      rows: [[SOLE, paint(2)], [1.1, paint(2)], [1.74, paint(3)], [1.8, paint(1)], [2.85, paint(2)], [EAVES]], // prettier-ignore
      inner: [[SOLE, wall], [2.85, wall], [EAVES]], // prettier-ignore
      frame: [K.steel, 0x9b9a96, { light: 0.4 }],
      roof: [K.gear, 0x8d8c88],
      end: paint(4),
      gang: true,
    },
    lod,
  );
  belly(b, lod, 4.6, 1);
  for (const x of [7, -7]) bogie(b, x, lod);
  for (const s of [1, -1]) coupler(b, s * HALF, s, lod);
  // cooling units on the roof
  b.ink(K.slats, 0x9a9994);
  for (const x of [-6.4, 6.4]) b.box(x - 1.3, 3.5, -0.62, x + 1.3, 3.86, 0.62, 'y');
  if (lod > 1) {
    b.ink(K.dark, 0x141618);
    for (const s of [1, -1]) for (const h of win) { const q = [[h[0], h[1], s * 1.405], [h[2], h[1], s * 1.405], [h[2], h[3], s * 1.405], [h[0], h[3], s * 1.405]]; b.face(s > 0 ? q : q.reverse(), [[h[0], 0], [h[2], 0], [h[2], 1], [h[0], 1]]); } // prettier-ignore
    return b;
  }
  for (const [a, c] of doors) {
    steps(b, a, c, lod);
    // closed while it runs; slides back into the wall
    for (const s of [1, -1]) {
      b.ink(K.leaf, 0xdcd6c6, { more: 128 + 38 * Math.sign(a) });
      b.box(a, FLOOR, s * 1.36 - 0.02, c, 2.98, s * 1.36 + 0.02, 'xXyY');
    }
  }
  for (const h of win)
    for (const s of [1, -1]) {
      const z = s * 1.37;
      b.ink(K.pane, 0xcfdcd8, { more: 105 }).box(h[0], h[1], z, h[2], h[3], z, 'xXyYz');
    }
  b.ink(K.floor, 0x5d6670, { light: 0.9 }).box(-HALF + 0.05, SOLE, -1.33, HALF - 0.05, FLOOR, 1.33, 'xXzZ');
  ceiling(b, HALF, wall);
  const end = (n / 2) * BERTH + 0.02;
  for (const x of [-end, end]) {
    b.ink(...wall);
    for (const s of [1, -1])
      b.box(x - 0.025, FLOOR, Math.min(s * 0.36, s * 1.33), x + 0.025, 3.3, Math.max(s * 0.36, s * 1.33), 'yY');
    b.box(x - 0.025, 3.0, -0.36, x + 0.025, 3.42, 0.36, 'Y');
  }
  const seats = [],
    beds = [];
  bays(n, BERTH).forEach((x, i) => {
    for (const s of [1, -1]) {
      const Z = (a, c) => [Math.min(s * a, s * c), Math.max(s * a, s * c)],
        [z0, z1] = Z(0.36, 1.32),
        y = FLOOR + 0.44,
        up = 2.52, // the upper berth
        made = (i * 5 + (s > 0 ? 2 : 0)) % 3 === 0; // made up as a bed
      b.ink(K.paint, 0xd9d0ba, { light: 0.9 });
      for (const e of [-1, 1]) {
        const p = x + e * (BERTH / 2);
        if (e < 0 || i === n - 1) b.box(p - 0.025, FLOOR, z0, p + 0.025, up, z1, 'y');
      }
      if (made) {
        b.ink(K.seat, 0x33508a, { light: 0.9 }).box(
          x - BERTH / 2 + 0.03,
          FLOOR + 0.28,
          z0 + 0.02,
          x + BERTH / 2 - 0.03,
          y,
          z1,
          'y',
        );
        b.ink(K.curtain, 0xe9e7e2, { light: 0.9 }).box(
          x - BERTH / 2 + 0.04,
          y,
          z0 + 0.05,
          x + BERTH / 2 - 0.04,
          y + 0.07,
          z1 - 0.02,
          'y',
        );
        b.ink(K.curtain, 0x8b4a5a, { light: 0.9, seed: 9 }).box(
          x - 0.2,
          y + 0.07,
          z0 + 0.04,
          x + BERTH / 2 - 0.05,
          y + 0.1,
          z1 - 0.02,
          'y',
        );
        if (!lod) b.ink(K.curtain, 0xf2f0ea, { light: 0.9 }).loft([[-0.93, 0.02], [-0.88, 0.1], [-0.72, 0.13], [-0.56, 0.1], [-0.5, 0.02]].map(([dx, h]) => [[x + dx, y + 0.06, s * 0.6], [x + dx, y + 0.07 + h, s * 0.72], [x + dx, y + 0.07 + h, s * 1.05], [x + dx, y + 0.06, s * 1.2]]), { closed: false, flip: s < 0 }); // prettier-ignore
        beds.push({ hip: [x, y + 0.2, s * 0.86], f: 1, bed: true });
      } else {
        for (const f of [1, -1]) {
          const a = x - f * (BERTH / 2 - 0.05),
            c = x - f * (BERTH / 2 - 0.62);
          b.ink(K.seat, 0x33508a, { light: 0.9 }).box(Math.min(a, c), FLOOR + 0.26, z0 + 0.04, Math.max(a, c), y, z1 - 0.02, 'y');
          b.box(Math.min(a, a + f * 0.13), y, z0 + 0.04, Math.max(a, a + f * 0.13), y + 0.66, z1 - 0.02, 'y');
          if (!lod) b.ink(K.curtain, 0xe8e6e0, { light: 0.9 }).box(Math.min(a + f * 0.12, a + f * 0.145), y + 0.45, z0 + 0.2, Math.max(a + f * 0.12, a + f * 0.145), y + 0.66, z1 - 0.18); // prettier-ignore
          seats.push({ hip: [x - f * 0.5, y + 0.1, s * 0.84], f });
        }
        if (!lod) {
          // the folding table under the window
          b.ink(K.wood, 0x9a7550, { light: 0.9 }).box(x - 0.24, y + 0.3, Z(0.86, 1.32)[0], x + 0.24, y + 0.33, Z(0.86, 1.32)[1]);
          b.ink(K.steel, 0xb8b4aa, { light: 0.8 }).rod([x, FLOOR, s * 0.95], [x, y + 0.3, s * 0.95], 0.02, { n: 6 });
        }
      }
      // upper berth with its rail, ladder and curtain on a rod
      b.ink(K.paint, 0xe2dac6, { light: 0.9 }).box(x - BERTH / 2 + 0.03, up - 0.08, z0 + 0.02, x + BERTH / 2 - 0.03, up, z1);
      b.ink(K.curtain, 0xe9e7e2, { light: 0.9 }).box(
        x - BERTH / 2 + 0.05,
        up,
        z0 + 0.06,
        x + BERTH / 2 - 0.05,
        up + 0.08,
        z1,
        'y',
      );
      if (!lod) {
        b.ink(K.steel, 0xc9c4b8, { light: 0.8 }).rod(
          [x - BERTH / 2 + 0.03, 3.13, s * 0.34],
          [x + BERTH / 2 - 0.03, 3.13, s * 0.34],
          0.011,
          { n: 5 },
        );
        for (const g of [0.78, 0.94])
          b.rod([x + g - 0.02, FLOOR + 0.1, s * 0.33], [x + g - 0.02, up + 0.12, s * 0.33], 0.012, { n: 5 });
        for (let q = 0; q < 5; q++) b.rod([x + 0.76, FLOOR + 0.35 + q * 0.26, s * 0.33], [x + 0.92, FLOOR + 0.35 + q * 0.26, s * 0.33], 0.01, { n: 5 }); // prettier-ignore
        b.ink(K.lamp, 0xffe7c0, { light: 0.55, seed: 0 }).box(x - 0.85, 2.28, Z(1.27, 1.32)[0], x - 0.72, 2.36, Z(1.27, 1.32)[1]);
      }
      // curtains: drawn before a bed, pushed aside elsewhere
      const cloth = [K.curtain, 0x2f7a63, { light: 0.9, seed: i * 9 + (s > 0 ? 5 : 0) }];
      b.ink(...cloth);
      const cur = (a, c, y0, y1) => b.sheet([x + a, y0, s * 0.35], [x + c, y0, s * 0.35], [x + c, y1, s * 0.345], [x + a, y1, s * 0.345], [[(a + 5) * 1.7, y0], [(c + 5) * 1.7, y0], [(c + 5) * 1.7, y1], [(a + 5) * 1.7, y1]]); // prettier-ignore
      cur(-0.94, (i * 3 + (s > 0 ? 1 : 0)) % 4 === 0 ? -0.66 : 0.72, up + 0.03, 3.13);
      if (made && i % 2) cur(-0.94, 0.72, FLOOR + 0.35, up - 0.1);
      else cur(-0.94, -0.74, FLOOR + 0.35, up - 0.1);
    }
  });
  for (let i = 0; i < 6; i++)
    b.ink(K.lamp, 0xfff4de, { light: 0.42 }).box(-6.6 + i * 2.6, 3.4, -0.07, -5.9 + i * 2.6, 3.45, 0.07, 'Y');
  for (const x of [9.1, -9.1]) b.ink(K.lamp, 0xfff4de, { light: 0.4 }).box(x - 0.2, 3.38, -0.1, x + 0.2, 3.43, 0.1, 'Y');
  b.ink(K.text, 0xffffff, { slot: 3 });
  lettering(b, 'บนท.ป. ๑๐๔๘', 'number', 0, 1.36, 0.2, text);
  lettering(b, '2', 'class', 8.2, 2.25, 0.34, text);
  b.seats = seats;
  b.beds = beds;
  return b;
}

const full2 = (R) => [
  ...R,
  ...R.slice()
    .reverse()
    .map(([x, y, z]) => [x, y, -z]),
];
// what sits on the flat front of a railcar at x: the coloured band under the panes with its pale line, the door of the gangway, wipers, a lamp
// over the panes, the number, and below the body the buffer beam in yellow and black with the guard that sweeps the rail
function face(b, x, lod) {
  const on = (z0, y0, z1, y1, out = 0.012) => b.box(x - 0.02, y0, z0, x + out, y1, z1, 'x');
  b.ink(K.paint, 0xffffff, { slot: 2 });
  on(-1.2, 1.1, 1.2, 1.74);
  b.ink(K.paint, 0xe9e4d6);
  on(-1.22, 1.74, 1.22, 1.8, 0.016);
  on(-1.2, 1.05, 1.2, 1.1, 0.016);
  // the door: a leaf in its frame, a small pane and a handle
  b.ink(K.gear, 0x34373a);
  for (const s of [1, -1]) b.box(x, 1.06, s * 0.37 - 0.025, x + 0.05, 3.0, s * 0.37 + 0.025, 'x');
  b.box(x, 2.98, -0.395, x + 0.05, 3.03, 0.395, 'x');
  b.ink(K.paint, 0xffffff, { slot: 2 }).box(x, 1.08, -0.345, x + 0.028, 2.98, 0.345, 'x');
  b.ink(K.dark, 0x0d1012).face([[x + 0.03, 1.98, 0.22], [x + 0.03, 1.98, -0.22], [x + 0.03, 2.74, -0.22], [x + 0.03, 2.74, 0.22]], [[0, 0], [1, 0], [1, 0.4], [0, 0.4]]); // prettier-ignore
  b.ink(K.gear, 0xb8b6ae).box(x + 0.028, 1.5, 0.24, x + 0.06, 1.64, 0.27, 'x');
  // lamp and hood over the door
  b.ink(K.gear, 0x2a2c2e).rod([x - 0.32, 3.2, 0], [x + 0.08, 3.2, 0], 0.13, { n: 12 });
  b.ink(K.lamp, 0xfff3d8, { light: 1, seed: x > 0 ? 1 : 2 }).rod([x, 3.2, 0], [x + 0.07, 3.2, 0], 0.11, { n: 12, cap: true });
  // steps, handrails and wipers
  for (const s of [1, -1]) {
    b.ink(K.gear, 0x1b1c1d).rod([x + 0.03, 1.93, s * 0.62], [x + 0.035, 2.5, s * (0.62 + 0.24)], 0.011, { n: 4 });
    b.ink(K.gear, 0xc9c6bc).rod([x + 0.05, 1.14, s * 0.47], [x + 0.05, 1.7, s * 0.47], 0.016, { n: 6 });
    b.ink(K.gear, 0x2a2c2e).rod([x - 0.02, 1.42, s * 0.92], [x + 0.03, 1.42, s * 0.92], 0.135, { n: 14, cap: true });
  }
  // a rain ledge over the panes, rivets along the band
  b.ink(K.gear, 0x24262a);
  for (const z of [-1, 1]) b.box(x - 0.06, 2.84, Math.min(z * 0.42, z * 1.12), x + 0.07, 2.87, Math.max(z * 0.42, z * 1.12), 'x');
  if (!lod) {
    b.ink(K.gear, 0x7d2a30);
    for (const s of [1, -1])
      for (let i = 0; i < 8; i++) for (const y of [1.14, 1.7]) b.rod([x, y, s * (0.44 + i * 0.1)], [x + 0.02, y, s * (0.44 + i * 0.1)], 0.011, { n: 5, r2: 0.006, cap: true }); // prettier-ignore
  }
  // buffer beam: body colour gone, slanting bars
  b.ink(K.gear, 0x26272a).box(x - 0.5, 0.62, -1.18, x + 0.03, 1.0, 1.18);
  b.ink(K.paint, 0xe8b417);
  for (let i = -4; i < 4; i++) {
    const z = i * 0.29 + 0.03;
    if (Math.abs(z + 0.1) > 0.2) b.face([[x + 0.034, 0.64, z + 0.14], [x + 0.034, 0.64, z], [x + 0.034, 0.98, z + 0.1], [x + 0.034, 0.98, z + 0.24]]); // prettier-ignore
  }
  // oil that has run from the coupling
  b.ink(K.gear, 0x120f0d);
  for (const [z, w, h] of [[-0.03, 0.17, 0.3], [0.16, 0.06, 0.2], [-0.22, 0.05, 0.24], [0.62, 0.07, 0.17], [-0.74, 0.08, 0.2]]) b.face([[x + 0.036, 0.63, z + w * 0.5], [x + 0.036, 0.63, z - w * 0.4], [x + 0.036, 0.63 + h * 0.7, z - w], [x + 0.036, 0.63 + h, z], [x + 0.036, 0.63 + h * 0.8, z + w]]); // prettier-ignore
  // the guard: two rails and bars that slant back to just over the sleepers
  b.ink(K.gear, 0x3a3632);
  b.rod([x - 0.02, 0.2, -1.05], [x - 0.02, 0.2, 1.05], 0.035, { n: 6 });
  for (let i = -3; i <= 3; i++) b.rod([x - 0.1, 0.64, i * 0.32], [x - 0.02, 0.2, i * 0.35], 0.024, { n: lod ? 4 : 6 });
}

// ---- diesel railcar: steel sides, seats in rows; cab at the front end ----
function railcar(lod, text, cab) {
  const b = new Shape(),
    win = [-6.3, -4.7, -3.1, -1.5, 1.5, 3.1, 4.7, 6.3].map((x) => [x - 0.58, 1.94, x + 0.58, 2.68]),
    doors = [[-8.6, -7.6], [-0.5 + 8.2, 8.75]], // prettier-ignore
    ribs = [K.ribs, 0xc9cdd0],
    wall = [K.paint, 0xe6e4dc, { light: 0.95 }],
    half = HALF;
  shell(
    b,
    {
      half: cab ? half - 0.55 : half,
      windows: win,
      doors,
      rows: [[SOLE, ribs], [1.1, ribs], [1.62, [K.paint, 0xffffff, { slot: 2 }]], [1.8, [K.paint, 0xffffff, { slot: 3 }]], [1.85, ribs], [2.72, [K.paint, 0xffffff, { slot: 2 }]], [2.85, ribs], [EAVES]], // prettier-ignore
      inner: [[SOLE, wall], [2.85, wall], [EAVES]], // prettier-ignore
      frame: [K.gear, 0x4a4a4a, { light: 0.3 }],
      roof: [K.gear, 0x9b9b98],
      end: ribs,
      gang: true,
    },
    lod,
  );
  belly(b, lod, 5, 1);
  for (const x of [6.9, -6.9]) bogie(b, x, lod);
  for (const s of [1, -1]) coupler(b, s * half, s, lod);
  if (cab) {
    // a raked front over the gangway end: two panes, coloured beak, lamps
    const x0 = half - 0.55,
      // the outline of the end, drawn in by sh; in: how far the brow above the panes has come back at this ring
      ring = (sh, dy) => [[1.38, SOLE + dy], [W, 1.2], [W, 1.85], [1.36, 2.75], [1.29, 3.02], [1.16, 3.25], [0.94, 3.44], [0.66, 3.57], [0.34, 3.67], [0, 3.71]].map(([z, y]) => [z * sh, y > 2 ? 2 + (y - 2) * (1 - dy * 0.85) : y]), // prettier-ignore
      cut = (x, sh, dy, back = 0) => ring(sh, dy).map(([z, y]) => [x - back * Math.max(0, (y - 2.86) / 0.8) ** 1.6, y, z]),
      full = (R) => [...R, ...R.slice(0, -1).reverse().map(([x, y, z]) => [x, y, -z])]; // prettier-ignore
    b.ink(K.paint, 0xffffff, { slot: 2 }).loft(
      [
        full(cut(x0, 1, 0)),
        full(cut(x0 + 0.3, 0.985, 0.02)),
        full(cut(x0 + 0.47, 0.96, 0.05, 0.08)),
        full(cut(x0 + 0.57, 0.93, 0.085, 0.16)),
        full(cut(x0 + 0.62, 0.9, 0.12, 0.26)),
      ],
      { closed: false, flip: true },
    );
    // the flat of the front up to the brow, and the brow itself in strips that lean back
    const R = cut(x0 + 0.62, 0.9, 0.12, 0.26), low = R.filter(([, y]) => y < 2.95), brow = R.slice(low.length - 1); // prettier-ignore
    b.ink(K.paint, 0xffffff, { slot: 3 }).face(full2(low).reverse());
    for (let i = 1; i < brow.length; i++) {
      const [p, q] = [brow[i - 1], brow[i]], m = ([x, y, z]) => [x, y, -z]; // prettier-ignore
      b.face(i < brow.length - 1 ? [m(p), p, q, m(q)].reverse() : [m(p), p, q].reverse());
    }
    b.ink(K.dark, 0x0d1012);
    for (const s of [1, -1]) { const q = [[x0 + 0.63, 1.95, s * 0.08], [x0 + 0.63, 1.95, s * 1.14], [x0 + 0.63, 2.78, s * 1.08], [x0 + 0.63, 2.78, s * 0.08]]; b.face(s > 0 ? q.reverse() : q, [[0, 0], [1, 0], [1, 0.4], [0, 0.4]]); } // prettier-ignore
    if (lod < 2) face(b, x0 + 0.62, lod);
    for (const s of [1, -1]) {
      b.ink(K.lamp, 0xfff3d8, { light: 1, seed: 1 }).rod([x0 + 0.6, 1.42, s * 0.92], [x0 + 0.66, 1.42, s * 0.92], 0.1, {
        n: 12,
        cap: true,
      });
      b.ink(K.lamp, 0xff2a18, { light: 0.8, seed: 2 }).rod([x0 + 0.6, 1.42, s * 0.66], [x0 + 0.655, 1.42, s * 0.66], 0.07, {
        n: 10,
        cap: true,
      });
    }
  }
  if (lod > 1) {
    b.ink(K.dark, 0x141618);
    for (const s of [1, -1]) for (const h of win) { const q = [[h[0], h[1], s * 1.405], [h[2], h[1], s * 1.405], [h[2], h[3], s * 1.405], [h[0], h[3], s * 1.405]]; b.face(s > 0 ? q : q.reverse(), [[h[0], 0], [h[2], 0], [h[2], 1], [h[0], 1]]); } // prettier-ignore
    return b;
  }
  for (const [a, c] of doors)
    for (const s of [1, -1]) {
      b.ink(K.leaf, 0xffffff, { slot: 2, more: 128 + 46 * Math.sign(a) });
      b.box(a, FLOOR, s * 1.36 - 0.02, c, 2.98, s * 1.36 + 0.02, 'xXyY');
    }
  for (const h of win)
    for (const s of [1, -1]) b.ink(K.pane, 0xcfdcd8, { more: 90 }).box(h[0], h[1], s * 1.37, h[2], h[3], s * 1.37, 'xXyYz');
  b.ink(K.floor, 0x59616a, { light: 0.9 }).box(-HALF + 0.05, SOLE, -1.33, HALF - 0.6, FLOOR, 1.33, 'xXzZ');
  ceiling(b, half - (cab ? 0.6 : 0), wall);
  const seats = [];
  for (let i = 0; i < 14; i++) {
    const x = -5.9 + i * 0.9;
    if (Math.abs(x) > 6.6) continue;
    for (const s of [1, -1]) {
      const z0 = Math.min(s * 0.32, s * 1.28),
        z1 = Math.max(s * 0.32, s * 1.28);
      b.ink(K.seat, i % 7 === 3 ? 0x7d3b52 : 0x3c5f8f, { light: 0.95 }).box(
        x - 0.22,
        FLOOR + 0.3,
        z0,
        x + 0.24,
        FLOOR + 0.44,
        z1,
        'y',
      );
      b.put(x - 0.24, FLOOR + 0.4, 0, 0, () => b.box(-0.05, 0, z0, 0.06, 0.72, z1), -0.2);
      if (!lod) {
        b.ink(K.paint, 0x55585c, { light: 0.8 }).box(
          x - 0.1,
          FLOOR,
          (z0 + z1) / 2 - 0.2,
          x + 0.1,
          FLOOR + 0.3,
          (z0 + z1) / 2 + 0.2,
          'yY',
        );
        for (const z of [z0 - 0.02, (z0 + z1) / 2 - 0.02])
          b.ink(K.gear, 0x2f3134, { light: 0.8 }).box(x - 0.2, FLOOR + 0.6, z, x + 0.2, FLOOR + 0.64, z + 0.04);
      }
      for (const z of [s * 0.56, s * 1.04]) seats.push({ hip: [x, FLOOR + 0.54, z], f: 1, view: sees(win, x, 1) });
    }
  }
  for (const s of [1, -1]) {
    b.ink(K.mesh, 0x9b9a96, { light: 0.9, more: 5 }).box(
      -6.8,
      2.86,
      Math.min(s * 0.94, s * 1.32),
      6.8,
      2.86,
      Math.max(s * 0.94, s * 1.32),
      'xXzZy',
    );
    b.ink(K.lamp, 0xf6faff, { light: 0.4 }).box(-6.6, 3.28, s * 0.5 - 0.05, 6.6, 3.33, s * 0.5 + 0.05, 'Y');
  }
  if (cab) b.ink(...wall).box(half - 1.75, FLOOR, -1.33, half - 1.7, 3.4, 1.33, 'yY');
  b.ink(K.text, 0xffffff, { slot: 2 });
  lettering(b, cab ? 'กซข.ป. ๒๕๑๑' : 'กซม.ป. ๒๑๐๖', 'number', 0, 2.2, 0.17, text);
  b.seats = seats;
  return b;
}

// ---- luggage and guard's van ----
function van(lod, text) {
  const b = new Shape(),
    paint = (slot) => [K.paint, 0xffffff, { slot }],
    win = [[-8.3, 2.05, -7.5, 2.7], [7.5, 2.05, 8.3, 2.7]]; // prettier-ignore
  shell(b, { half: HALF, windows: win, doors: [[8.62, 9.42], [-9.42, -8.62]], rows: [[SOLE, paint(2)], [1.1, paint(2)], [1.78, paint(3)], [1.84, paint(1)], [2.85, paint(1)], [EAVES]], inner: [[SOLE, [K.paint, mint, { light: 0.8 }]], [2.85, [K.paint, cream, { light: 0.8 }]], [EAVES]], frame: [K.paint, 0xb9b09a, { light: 0.4 }], roof: [K.gear, 0x6f6a62], end: paint(4), gang: true }, lod); // prettier-ignore
  belly(b, lod, 4.6, 0);
  for (const x of [7, -7]) bogie(b, x, lod);
  for (const s of [1, -1]) coupler(b, s * HALF, s, lod);
  if (lod > 1) return b;
  // two wide sliding doors on rails either side
  for (const s of [1, -1])
    for (const x of [-3.6, 3.6]) {
      const z = s * 1.44;
      b.ink(K.slats, 0xffffff, { slot: 2 }).box(x - 1.15, 1.06, z - 0.025, x + 1.15, 2.92, z + 0.025);
      b.ink(K.gear, 0x3a3733).box(x - 2.5, 2.92, z - 0.05, x + 2.5, 2.98, z + 0.05);
    }
  steps(b, 8.62, 9.42, lod);
  steps(b, -9.42, -8.62, lod);
  b.ink(K.floor, 0x6b5b48, { light: 0.8 }).box(-HALF + 0.05, SOLE, -1.33, HALF - 0.05, FLOOR, 1.33, 'xXzZ');
  ceiling(b, HALF, [K.paint, cream, { light: 0.8 }]);
  for (let i = 0; i < 3; i++) b.ink(K.lamp, 0xfff0d0, { light: 0.4 }).box(-4 + i * 4, 3.36, -0.1, -3.6 + i * 4, 3.42, 0.1, 'Y');
  if (!lod) {
    const boxes = [0xa88455, 0x9a7446, 0xb99463, 0x4d6e8a, 0xcfc8b6];
    for (let i = 0; i < 22; i++) {
      const x = -6.4 + ((i * 1.37) % 12.6),
        s = i % 2 ? 1 : -1,
        h = 0.3 + ((i * 0.37) % 0.5),
        l = 0.25 + ((i * 0.23) % 0.3);
      b.ink(i % 5 === 3 ? K.curtain : K.paint, boxes[i % 5], { light: 0.8 }).box(
        x - l,
        FLOOR,
        s * 0.95 - 0.28,
        x + l,
        FLOOR + h,
        s * 0.95 + 0.28,
        'y',
      );
    }
  }
  b.ink(K.text, 0xffffff, { slot: 3 });
  lettering(b, 'พสต. ๓๐๗', 'number', 0, 1.42, 0.2, text);
  return b;
}

// ---- engines ----
// a box with a cab at both ends: long flat nose, two panes, grilles along the side
function engine(lod, text, old = false) {
  const b = new Shape(),
    H = old ? 7.9 : 9.6, // half its length
    top = old ? 3.62 : 3.78,
    P = (x, w, y0, y1, r) => [[w * 0.97, y0], [w, y0 + 0.25], [w, y1 - r], [w - r * 0.35, y1 - r * 0.3], [w - r, y1]].map(([z, y]) => [x, y, z]), // prettier-ignore
    full = (R) => [...R, ...R.slice().reverse().map(([x, y, z]) => [x, y, -z])], // prettier-ignore
    cabs = old
      ? [[0, 1.38, 0.94, top, 0.5], [0.35, 1.36, 0.94, top - 0.02, 0.5], [0.62, 1.33, 0.94, top - 0.1, 0.55]] // prettier-ignore
      : [[0, 1.4, 0.9, top, 0.42], [0.3, 1.39, 0.9, top - 0.03, 0.42]]; // prettier-ignore
  // hull between the cabs, painted in bands
  const rows = [[0.94, 2], [1.72, 3], [1.82, 1], [2.72, 3], [2.82, 2]], // prettier-ignore
    body = H - (old ? 0.7 : 1.35);
  for (const s of [1, -1]) {
    const R = [...rows.map(([y, slot]) => [y, [K.paint, 0xffffff, { slot }]]), [top - 0.45]];
    b.wall(-body, body, R, () => 1.4, [], s);
  }
  const E = [[1.4, top - 0.45], [1.3, top - 0.16], [1.02, top - 0.03], [0, top + 0.03]]; // prettier-ignore
  const Rr = arch(E);
  b.ink(K.paint, 0xffffff, { slot: 2 }).loft([Rr.map(([z, y]) => [-body, y, z]), Rr.map(([z, y]) => [body, y, z])], {
    closed: false,
    flip: true,
  });
  for (const s of [1, -1]) {
    // the nose: rings from the hull to the front
    const N = old
        ? [[body, 1.4, 0, 0], [H - 0.2, 1.36, 0.02, 0.1], [H, 1.28, 0.05, 0.3]] // prettier-ignore
        : [[body, 1.4, 0, 0], [H - 0.55, 1.39, 0.01, 0.03], [H - 0.1, 1.3, 0.03, 0.62], [H, 1.24, 0.06, 0.95]], // prettier-ignore
      prof = ([x, w, lift, rake]) => {
        // the screen leans back, the buffer beam stands upright
        const q = [[w * 0.98, 0.94 + lift, 0], [w, 1.3, 0], [w, 1.82, 0], [w * 0.985, 2.02, rake * 0.08], [w * 0.95, 2.85, rake * 0.55], [w * 0.9, top - 0.3, rake * 0.8], [w * 0.6, top - 0.04, rake], [0, top + 0.02, rake * 1.05]]; // prettier-ignore
        const R = q.map(([z, y, back]) => [s * (x - back), y, z * s]);
        return [...R, ...R.slice(0, -1).reverse().map(([X, y, z]) => [X, y, -z])]; // prettier-ignore
      },
      rings = N.map(prof),
      F = rings[rings.length - 1],
      n = F.length;
    // bands of colour run round the nose as they do along the side
    const slotOf = (i) => (i <= 1 || i >= n - 3 ? 2 : i === 2 || i === n - 4 ? 3 : i === 3 || i === n - 5 ? 1 : 2);
    for (let i = 0; i + 1 < n; i++) b.ink(K.paint, 0xffffff, { slot: slotOf(i) }).loft(rings.map((r) => [r[i], r[i + 1]]), { closed: false, flip: true }); // prettier-ignore
    // the front itself in strips between equal heights
    for (let i = 0; i < 7; i++) {
      const a = F[i],
        c = F[i + 1],
        d = F[n - 2 - i],
        e = F[n - 1 - i];
      if (i === 6) continue;
      b.ink(i === 3 ? K.dark : K.paint, i === 3 ? 0x0b0e10 : 0xffffff, { slot: i === 3 ? 0 : i === 2 ? 3 : i < 2 ? 4 : 2 });
      b.face([a, e, d, c], i === 3 ? [[0, 0], [1, 0], [1, 1], [0, 1]] : undefined); // prettier-ignore
    }
    b.ink(K.paint, 0xffffff, { slot: 2 }).face([F[6], F[8], F[7]]);
    // post between the panes, lamps, step, plough, buffers' place
    const fx = (y) => {
      for (let i = 0; i < 6; i++)
        if (y >= F[i][1] && y <= F[i + 1][1])
          return F[i][0] + ((F[i + 1][0] - F[i][0]) * (y - F[i][1])) / (F[i + 1][1] - F[i][1]);
      return F[0][0];
    };
    b.ink(K.paint, 0xffffff, { slot: 1 }).face([[fx(2.02) + s * 0.012, 2.02, -0.07 * s], [fx(2.02) + s * 0.012, 2.02, 0.07 * s], [fx(2.84) + s * 0.012, 2.84, 0.06 * s], [fx(2.84) + s * 0.012, 2.84, -0.06 * s]].reverse()); // prettier-ignore
    if (lod < 2) {
      const x = fx(1.5);
      for (const z of [0.86, -0.86]) {
        b.ink(K.gear, 0x2a2a2a).rod([x - s * 0.05, 1.46, z], [x + s * 0.05, 1.46, z], 0.15, { n: 14, cap: true });
        b.ink(K.lamp, 0xfff3d8, { light: 1, seed: s > 0 ? 1 : 2 }).rod([x, 1.46, z], [x + s * 0.06, 1.46, z], 0.11, {
          n: 12,
          cap: true,
        });
        b.ink(K.lamp, 0xff2a18, { light: 0.7, seed: s > 0 ? 2 : 1 }).rod([x, 1.18, z], [x + s * 0.05, 1.18, z], 0.06, {
          n: 10,
          cap: true,
        });
      }
      const tx = fx(top - 0.2);
      b.ink(K.lamp, 0xfff3d8, { light: 1, seed: s > 0 ? 1 : 2 }).box(
        Math.min(tx, tx + s * 0.1),
        top - 0.26,
        -0.2,
        Math.max(tx, tx + s * 0.1),
        top - 0.08,
        0.2,
      );
      b.ink(K.gear, IRON);
      b.box(Math.min(s * (H - 0.35), s * (H + 0.02)), 0.62, -1.25, Math.max(s * (H - 0.35), s * (H + 0.02)), 0.96, 1.25);
      // plough
      b.face([[s * H, 0.62, -1.2 * s], [s * H, 0.62, 1.2 * s], [s * (H + 0.18), 0.16, 1.05 * s], [s * (H + 0.18), 0.16, -1.05 * s]]); // prettier-ignore
      b.face([[s * H, 0.62, -1.2 * s], [s * H, 0.62, 1.2 * s], [s * (H + 0.18), 0.16, 1.05 * s], [s * (H + 0.18), 0.16, -1.05 * s]].reverse()); // prettier-ignore
      if (!lod) {
        b.ink(K.steel, 0xd8d3c4);
        for (const z of [1.1, -1.1]) b.pipe([[s * (H + 0.02), 0.95, z], [s * (H + 0.1), 0.98, z], [s * (H + 0.1), 1.32, z], [s * (H - 0.0), 1.36, z]], 0.016, 5); // prettier-ignore
        b.ink(K.gear, 0x1c1c1c);
        for (const z of [0.55, -0.55]) b.pipe([[fx(1.98) + s * 0.03, 1.98, z], [fx(2.5) + s * 0.04, 2.5, z + 0.3]], 0.01, 4); // prettier-ignore
      }
    }
    coupler(b, s * H, s, lod);
    // cab door and side window
    for (const m of [1, -1]) {
      const z = m * 1.406,
        d0 = s * (body - 0.35),
        q = (x0, x1, y0, y1) => {
          const r = [[Math.min(x0, x1), y0, z], [Math.max(x0, x1), y0, z], [Math.max(x0, x1), y1, z], [Math.min(x0, x1), y1, z]]; // prettier-ignore
          b.face(m > 0 ? r : r.reverse(), [
            [0, 0],
            [1, 0],
            [1, 0.45],
            [0, 0.45],
          ]);
        };
      b.ink(K.dark, 0x0d1012);
      q(d0, d0 - s * 0.95, 2.02, 2.72);
      if (lod < 2) {
        q(d0 - s * 1.35, d0 - s * 1.8, 2.1, 2.72);
        b.ink(K.gear, 0x2b2926);
        const x0 = d0 - s * 1.22,
          x1 = d0 - s * 1.93;
        for (const x of [x0, x1])
          b.box(x - 0.012, 1.0, Math.min(z, z + m * 0.006), x + 0.012, 2.86, Math.max(z, z + m * 0.006), 'yY');
        if (!lod) for (const x of [x0 + s * 0.09, x1 - s * 0.09]) b.ink(K.steel, 0xd8d3c4).pipe([[x, 1.1, m * 1.4], [x, 1.15, m * 1.48], [x, 2.4, m * 1.48], [x, 2.45, m * 1.4]], 0.016, 5); // prettier-ignore
        for (const y of [0.42, 0.7]) b.ink(K.gear, 0x3b3834).box(Math.min(x0, x1), y, Math.min(m * 1.12, m * 1.4), Math.max(x0, x1), y + 0.03, Math.max(m * 1.12, m * 1.4)); // prettier-ignore
      }
    }
  }
  // grilles, doors to the machines, exhaust, fans on the roof
  const L = body - (old ? 1.9 : 2.3);
  for (const m of [1, -1]) {
    const z = m * 1.408,
      f = (x0, x1, y0, y1, ink) => {
        const r = [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]; // prettier-ignore
        b.ink(...ink).face(
          m > 0 ? r : r.reverse(),
          r.map((q) => [q[0], q[1]]),
        );
      };
    const g = [K.slats, 0x5b5852];
    if (old) for (let i = 0; i < 6; i++) f(-L + (i * 2 * L) / 6 + 0.12, -L + ((i + 1) * 2 * L) / 6 - 0.12, 1.98, 2.64, g);
    else {
      f(-L, -L + 2.6, 1.95, 3.2, g);
      f(L - 1.9, L, 1.95, 3.2, g);
      for (let i = 0; i < 4 && lod < 2; i++)
        f(-L + 3.1 + i * 1.35, -L + 4.2 + i * 1.35, 1.02, 1.66, [K.paint, 0xffffff, { slot: 2, seed: i * 20 }]);
      f(-1.2, 0.2, 2.1, 2.62, g);
    }
  }
  b.ink(K.gear, 0x4a4742);
  if (lod < 2) {
    for (const x of old ? [-2.6, 2.2] : [-4.6, -2.6, 3.4]) {
      b.rod([x, top - 0.02, 0], [x, top + 0.14, 0], old ? 0.55 : 0.72, { n: 18 });
      b.ink(K.mesh, 0x3d3a36, { more: 9 }).box(x - 0.7, top + 0.13, -0.7, x + 0.7, top + 0.13, 0.7, 'xXzZy');
      b.ink(K.gear, 0x4a4742);
    }
    b.box(0.4, top - 0.02, -0.5, 1.7, top + 0.2, 0.5, 'y');
    b.ink(K.gear, 0x191817).box(0.8, top + 0.2, -0.12, 1.3, top + 0.24, 0.12, 'y');
    b.ink(K.gear, 0x7d2a22).pipe([[H - 1.9, top, 0.5], [H - 1.5, top + 0.12, 0.5]], 0.05, 6).pipe([[H - 1.9, top, 0.32], [H - 1.6, top + 0.1, 0.32]], 0.05, 6); // prettier-ignore
  }
  // tank between the bogies
  b.ink(K.gear, 0x2b2927);
  const T = old ? 1.6 : 2.3;
  b.loft([-T, -T + 0.12, T - 0.12, T].map((x, i) => [[1.2, 0.94], [1.26, 0.5], [1.05, 0.26], [-1.05, 0.26], [-1.26, 0.5], [-1.2, 0.94]].map(([z, y]) => [x, i % 3 ? y : 0.94 - (0.94 - y) * 0.9, z])), { closed: false, flip: false }); // prettier-ignore
  for (const x of old ? [4.6, -4.6] : [5.9, -5.9]) {
    if (old) bogie(b, x, lod, { base: 1.15, r: 0.48 });
    else {
      bogie(b, x, lod, { base: 1.65, r: 0.48 });
      if (lod < 2)
        for (const z of [0.5, -0.5])
          b.ink(K.wheel, 0x4a443e, { more: 48 }).wheel(x, 0.48, z - 0.065, z + 0.065, 0.48, { n: lod ? 12 : 20 });
      if (lod < 2) for (const z of [0.85, -0.85]) b.ink(K.gear, IRON).box(x - 0.17, 0.3, z - 0.09, x + 0.17, 0.6, z + 0.09);
    }
  }
  b.ink(K.text, 0xffffff, { slot: 1 });
  if (lod < 2) lettering2(b, old ? '4128' : '5217', 'number', 0, 1.18, 0.34, text, 1.412);
  b.half = H;
  return b;
}
function lettering2(b, words, style, x, y, h, text, z) {
  const uv = text(words, style),
    l = h * uv[4];
  for (const s of [1, -1]) b.face([[x - (s * l) / 2, y, s * z], [x + (s * l) / 2, y, s * z], [x + (s * l) / 2, y + h, s * z], [x - (s * l) / 2, y + h, s * z]], [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]); // prettier-ignore
}

// ---- goods wagons ----
function flat(b, half, lod) {
  b.ink(K.gear, 0x4b3a30).box(-half, 0.82, -1.25, half, 1.02, 1.25);
  if (lod < 2) for (const s of [1, -1]) b.box(-half + 1.6, 0.58, s * 1.12 - 0.06, half - 1.6, 0.82, s * 1.12 + 0.06, 'Y');
  for (const x of [half - 2.2, 2.2 - half]) bogie(b, x, lod, { base: 0.88, r: 0.4 });
  for (const s of [1, -1]) coupler(b, s * half, s, lod);
}
function box(b, x0, x1, lod, words, text) {
  // a container: ribbed walls in the colour of the livery slot, doors at one end, castings at the corners
  const y0 = 1.04,
    y1 = 3.62,
    z = 1.2;
  b.ink(K.slats, 0xffffff, { slot: 1 });
  for (const s of [1, -1]) {
    const q = [[x0, y0, s * z], [x1, y0, s * z], [x1, y1, s * z], [x0, y1, s * z]]; // prettier-ignore
    b.face(
      s > 0 ? q : q.reverse(),
      q.map((p) => [p[1], p[0] * 0.3]),
    ); // the ribs stand upright
  }
  b.ink(K.paint, 0xffffff, { slot: 1 }).box(x0, y0, -z, x1, y1, z, 'zZy');
  if (lod) return;
  b.ink(K.gear, 0x6b665e);
  for (const x of [x0, x1 - 0.12]) for (const s of [1, -1]) for (const y of [y0 - 0.02, y1 - 0.08]) b.box(x - 0.01, y, s * z - 0.06, x + 0.13, y + 0.1, s * z + 0.02 * s + 0.04); // prettier-ignore
  b.ink(K.steel, 0xb8b2a6);
  for (const q of [-0.7, -0.35, 0.35, 0.7]) b.rod([x1 + 0.03, y0 + 0.1, q], [x1 + 0.03, y1 - 0.1, q], 0.02, { n: 5 });
  b.ink(K.text, 0xffffff, { slot: 2 });
  lettering2(b, words, 'box', (x0 + x1) / 2, 2.3, 0.62, text, z + 0.008);
}
function wagon(lod, text, kind) {
  const b = new Shape();
  if (kind === 'long' || kind === 'pair') {
    flat(b, 7.1, lod);
    if (kind === 'long') box(b, -6.1, 6.1, lod, 'SIAM NUEA', text);
    else {
      box(b, -6.4, -0.3, lod, 'KHONG', text);
      box(b, 0.3, 6.4, lod, 'CHAO TALE', text);
    }
  } else if (kind === 'tank') {
    flat(b, 6.6, lod);
    const n = lod ? 10 : 18,
      ring = (x, r) =>
        Array.from({ length: n }, (_, i) => [x, 2.2 + Math.cos((i / n) * 6.2832) * r, Math.sin((i / n) * 6.2832) * r]);
    b.ink(K.paint, 0xffffff, { slot: 1 }).loft([ring(-5.9, 0.1), ring(-5.8, 0.75), ring(-5.45, 1.12), ring(5.45, 1.12), ring(5.8, 0.75), ring(5.9, 0.1)], { flip: false }); // prettier-ignore
    b.ink(K.gear, 0x4b3a30);
    for (const x of [-4.4, 4.4]) b.box(x - 0.2, 1.02, -1.0, x + 0.2, 1.4, 1.0, 'y');
    if (lod < 2) {
      b.rod([0, 3.28, 0], [0, 3.52, 0], 0.36, { n: 12, cap: true });
      b.ink(K.mesh, 0x5a564f, { more: 8 }).box(-1.6, 3.42, -0.55, 1.6, 3.42, 0.55, 'xXzZy');
      b.ink(K.steel, 0xb8b2a6).pipe([[0.9, 1.0, 1.24], [0.9, 3.4, 0.62]], 0.018, 5).pipe([[1.25, 1.0, 1.24], [1.25, 3.4, 0.62]], 0.018, 5); // prettier-ignore
      b.ink(K.text, 0xffffff, { slot: 2 });
      lettering2(b, 'น้ำมันไฮดีเซล', 'box', 0, 2.0, 0.42, text, 1.13);
    }
  } else {
    // hopper for stone or cement: sides lean out, load heaped on top
    flat(b, 6.2, lod);
    const S = [[-5.6, 0.95], [5.6, 0.95]]; // prettier-ignore
    b.ink(K.paint, 0xffffff, { slot: 4 });
    b.loft([[[-4.6, 1.1, 0.7], [4.6, 1.1, 0.7], [4.6, 1.1, -0.7], [-4.6, 1.1, -0.7]], [[-5.7, 2.2, 1.3], [5.7, 2.2, 1.3], [5.7, 2.2, -1.3], [-5.7, 2.2, -1.3]], [[-5.7, 3.05, 1.3], [5.7, 3.05, 1.3], [5.7, 3.05, -1.3], [-5.7, 3.05, -1.3]]], { flip: true }); // prettier-ignore
    b.ink(K.concrete, 0x9b9286);
    b.loft([[[-5.6, 2.9, 1.26], [5.6, 2.9, 1.26], [5.6, 2.9, -1.26], [-5.6, 2.9, -1.26]], [[-4.6, 3.25, 0.5], [4.4, 3.3, 0.5], [4.4, 3.3, -0.5], [-4.6, 3.25, -0.5]]], { flip: true }); // prettier-ignore
    b.face([[-4.6, 3.25, 0.5], [4.4, 3.3, 0.5], [4.4, 3.3, -0.5], [-4.6, 3.25, -0.5]]); // prettier-ignore
    if (lod < 2) for (const s of [1, -1]) for (let i = 0; i < 9; i++) b.ink(K.gear, 0x4b3a30).box(-5.3 + i * 1.3, 2.18, s * 1.3 - 0.04, -5.22 + i * 1.3, 3.05, s * 1.3 + 0.04); // prettier-ignore
    void S;
  }
  return b;
}

const plan = (o) => ({ half: HALF, pitch: 20.95, floor: FLOOR, bogies: 7, ...o });
// what there is: how it is made, length over the couplers, where the bogies are, where one can walk [x0, z0, x1, z1], doors [x, both sides]
export const CARS = {
  third: { make: (l, t) => third(l, t), ...plan({ open: true, walk: [[-7.8, -0.3, 7.8, 0.3], [7.8, -0.36, 10.5, 0.36], [-10.5, -0.36, -7.8, 0.36], [8.55, -1.2, 9.5, 1.2], [-9.5, -1.2, -8.55, 1.2]], doors: [9.02, -9.02] }) }, // prettier-ignore
  thirdB: { make: (l, t) => third(l, t, true), ...plan({ open: true, walk: [[-7.8, -0.3, 7.8, 0.3], [7.8, -0.36, 10.5, 0.36], [-10.5, -0.36, -7.8, 0.36], [8.55, -1.2, 9.5, 1.2], [-9.5, -1.2, -8.55, 1.2]], doors: [9.02, -9.02] }) }, // prettier-ignore
  sleeper: { make: (l, t) => sleeper(l, t), ...plan({ walk: [[-7.9, -0.28, 7.9, 0.28], [7.9, -0.32, 10.5, 0.32], [-10.5, -0.32, -7.9, 0.32], [8.6, -1.1, 9.6, 1.1], [-9.6, -1.1, -8.6, 1.1]], doors: [9.08, -9.08] }) }, // prettier-ignore
  railcar: { make: (l, t) => railcar(l, t, true), ...plan({ bogies: 6.9, walk: [[-7.0, -0.28, 7.0, 0.28], [7.0, -0.32, 8.25, 0.32], [-10.5, -0.32, -7.0, 0.32], [7.6, -1.1, 8.8, 1.1], [-8.7, -1.1, -7.5, 1.1]], doors: [8.22, -8.1] }) }, // prettier-ignore
  trailer: { make: (l, t) => railcar(l, t, false), ...plan({ bogies: 6.9, walk: [[-7.0, -0.28, 7.0, 0.28], [7.0, -0.32, 10.5, 0.32], [-10.5, -0.32, -7.0, 0.32], [7.6, -1.1, 8.8, 1.1], [-8.7, -1.1, -7.5, 1.1]], doors: [8.22, -8.1] }) }, // prettier-ignore
  van: { make: (l, t) => van(l, t), ...plan({}) },
  engine: { make: (l, t) => engine(l, t), half: 9.6, pitch: 20.1, bogies: 5.9, floor: 1.3 },
  oldEngine: { make: (l, t) => engine(l, t, true), half: 7.9, pitch: 16.7, bogies: 4.6, floor: 1.3 },
  long: { make: (l, t) => wagon(l, t, 'long'), half: 7.1, pitch: 15, bogies: 4.9, floor: 1.02 },
  pair: { make: (l, t) => wagon(l, t, 'pair'), half: 7.1, pitch: 15, bogies: 4.9, floor: 1.02 },
  tank: { make: (l, t) => wagon(l, t, 'tank'), half: 6.6, pitch: 14, bogies: 4.4, floor: 1.02 },
  hopper: { make: (l, t) => wagon(l, t, 'hopper'), half: 6.2, pitch: 13.2, bogies: 4, floor: 1.02 },
  ...METRO,
};

// The cars of the city's trains: x forward, y up from the top of the rail, z to the right. Four doors on each side that slide into the wall, long benches
// between them, one open room from car to car. Everything is measured from the platforms made by hand round Siam (js/rail/station.js), whose doors must
// meet these: a car every 21.6 m, a door every 5.4 m, the floor 1.05 m above the rail. lod as in cars.js. Runs in Node.
import { Shape } from './shape.js';
import { K } from './kinds.js';
export const FLOOR = 1.05;
const EVEN = K.leg, // smooth, without the dust and the rust of the country's railway
  { min, max, abs } = Math;
// what the two kinds are made of. doors: middles; leaf: half as wide; skirt: how far down the sides reach
const BIG = { half: 10.65, doors: [8.1, 2.7, -2.7, -8.1], leaf: 0.7, w: 1.56, skirt: 0.62, tall: 0 },
  // the monorail rides astride its beam: short cars, two doors, sides that hide the wheels
  MONO = { half: 6.35, doors: [3.2, -3.2], leaf: 0.75, w: 1.55, skirt: -0.75, tall: -0.08 };
const HEAD = 3.02, // of the doors
  SILL = 1.98,
  LINTEL = 2.86,
  THICK = 0.1;
const side = (m) => (y) => {
  const w = m.w;
  if (y < 0.98) return w - 0.02 - min(1, (0.98 - y) / 0.36) * 0.1;
  if (y < 1.5) return w - 0.02 + ((y - 0.98) / 0.52) * 0.02;
  if (y < 2.9) return w - ((y - 1.5) / 1.4) * 0.03;
  return w - 0.03 - ((y - 2.9) / 0.35) * 0.07;
};
const roofOf = (m) => [[m.w - 0.1, 3.25], [m.w - 0.17, 3.42], [m.w - 0.3, 3.55], [m.w - 0.66, 3.74], [0.4, 3.83], [0, 3.85]]; // prettier-ignore
const arch = (P) => [...P, ...P.slice(0, -1).reverse().map(([z, y]) => [-z, y])]; // prettier-ignore
const paint = (slot, light = 0) => [EVEN, 0xffffff, { slot, light }],
  BLACK = [EVEN, 0x101316],
  WHITE = [EVEN, 0xe3e6e3, { light: 0.95 }],
  STEEL = [K.steel, 0xc9cdcf, { light: 0.9 }];
// how far forward the front reaches at height y, z off the middle: upright bumper, raked screen, rounded in plan
const front = (m, y, z) => m.half + 0.02 - 0.5 * abs(z / m.w) ** 2.6 - (y > 1.35 ? 0.1 * (y - 1.35) + 0.12 * (y - 1.35) ** 2 : 0.12 * (1.35 - y)); // prettier-ignore

function running(b, m, lod) {
  const { half } = m;
  if (m === MONO) {
    b.ink(K.gear, 0x2a2d2f).box(-half + 0.3, 0.1, -1.2, half - 0.5, FLOOR - 0.06, 1.2, lod > 1 ? 'yY' : 'Y');
    return;
  }
  b.ink(K.gear, 0x2a2d2f).box(-half + 0.4, 0.62, -1.3, half - 0.7, 1, 1.3, 'Y');
  if (lod > 1) return;
  b.ink(K.gear, 0x3b3f41);
  for (const [x, l] of [[-3.4, 1.6], [-0.9, 1.7], [1.6, 1.6], [3.7, 1.3]]) b.box(x - l / 2, 0.24, -1.34, x + l / 2, 0.64, 1.34, 'Y'); // prettier-ignore
  for (const c of [-7.4, 7.4]) {
    for (const s of [1, -1]) {
      b.ink(K.gear, 0x2b2e30).box(c - 1.75, 0.34, s * 0.98, c + 1.75, 0.62, s * 1.18);
      for (const a of [c - 1.12, c + 1.12]) {
        b.ink(K.wheel, 0x5a5550, { more: 42 }).wheel(a, 0.42, s * 0.75 - 0.07, s * 0.75 + 0.07, 0.42, { n: lod ? 10 : 20 });
        if (!lod) b.ink(K.gear, 0x34383a).box(a - 0.16, 0.26, s * 1.16, a + 0.16, 0.56, s * 1.24);
      }
      // the shoe that takes the current from the third rail
      if (!lod) b.ink(K.gear, 0x8a4a2c).box(c - 0.2, 0.2, s * 1.2, c + 0.2, 0.28, s * 1.42);
    }
    b.ink(K.gear, 0x2b2e30).box(c - 0.3, 0.3, -1, c + 0.3, 0.6, 1);
  }
}
// two leaves in every opening; they go into the wall on the side of the platform (skin.js: seed 1 right, 2 left)
function leaves(b, m, lod) {
  const Z = m.w - THICK / 2 - 0.02,
    far = Math.round((m.leaf - 0.03) * 50);
  for (const x of m.doors)
    for (const s of [1, -1])
      for (const d of [1, -1]) {
        const a = x + (d > 0 ? 0 : -m.leaf),
          c = a + m.leaf,
          more = 128 + d * far,
          seed = s > 0 ? 1 : 2,
          z0 = s * Z - 0.018,
          z1 = s * Z + 0.018,
          w0 = a + 0.13,
          w1 = c - 0.13;
        b.ink(K.leaf, 0xffffff, { slot: 1, more, seed, light: 0.12 });
        b.box(a, FLOOR, z0, c, 1.72, z1, 'xXy');
        b.box(a, 2.86, z0, c, HEAD, z1, 'xXY');
        b.box(a, 1.72, z0, w0, 2.86, z1, 'xyY');
        b.box(w1, 1.72, z0, c, 2.86, z1, 'XyY');
        if (lod) b.ink(K.leaf, 0x1a1f22, { more, seed }).box(w0, 1.72, s * Z, w1, 2.86, s * Z, 'xXyYz');
        else {
          b.ink(K.leaf, 0x17191b, { more, seed });
          b.box(d > 0 ? a : c - 0.022, FLOOR, z0 - 0.004, d > 0 ? a + 0.022 : c, HEAD, z1 + 0.004, 'yY'); // the rubber where they meet
          b.ink(K.slide, 0xb9c6c4, { more, seed }).box(w0, 1.72, s * Z, w1, 2.86, s * Z, 'xXyYz');
        }
      }
}
function nose(b, m, lod) {
  const x0 = m.half - 1.2,
    z = side(m),
    top = roofOf(m),
    wide = (y) => (y <= 3.25 ? z(y) : top.reduce((r, p, i) => (i && y <= p[1] && y >= top[i - 1][1] ? top[i - 1][0] + ((p[0] - top[i - 1][0]) * (y - top[i - 1][1])) / (p[1] - top[i - 1][1]) : r), 0.4)), // prettier-ignore
    H = [m.skirt, 0.98, 1.05, 1.39, 1.43, 1.5, 1.72, 2.1, 2.5, 2.98, 3.25, 3.42, 3.55, 3.74, 3.83].filter((h, i) => lod < 2 || [0, 3, 6, 8, 9, 10, 12, 14].includes(i)), // prettier-ignore
    V = lod < 2 ? [1, 0.93, 0.8, 0.6, 0.3, 0, -0.3, -0.6, -0.8, -0.93, -1] : [1, 0.8, 0.4, -0.4, -0.8, -1],
    at = (y, v) => [front(m, y, v * wide(y)), y, v * wide(y)],
    normal = (y, v) => {
      const Z = v * wide(y),
        e = 0.02,
        dz = (front(m, y, Z + e) - front(m, y, Z - e)) / (2 * e),
        dy = (front(m, y + e, Z) - front(m, y - e, Z)) / (2 * e),
        l = Math.hypot(1, dy, dz);
      return [1 / l, -dy / l, -dz / l];
    };
  for (let r = 0; r + 1 < H.length; r++) {
    const [y0, y1] = [H[r], H[r + 1]],
      y = (y0 + y1) / 2,
      ink = y < 1.05 ? paint(4) : y < 1.39 ? paint(2) : y < 1.43 ? paint(4) : y < 1.5 ? paint(3) : paint(y < 1.8 ? 4 : 1);
    for (let i = 0; i + 1 < V.length; i++) {
      const glass = y > 1.6 && y < 3.4 && max(abs(V[i]), abs(V[i + 1])) < 0.94;
      b.ink(...(glass ? [EVEN, y > 2.98 ? 0x15191c : 0x090b0d, { more: 1 }] : ink));
      const q = [[y0, V[i]], [y0, V[i + 1]], [y1, V[i + 1]], [y1, V[i]]]; // prettier-ignore
      b.face(q.map((p) => at(...p)), q.map(([h, v]) => [v * 1.5, h]), q.map((p) => normal(...p))); // prettier-ignore
    }
    // from the front back to the wall of the car
    for (const s of [1, -1]) {
      const P = [[x0, y0, s * wide(y0)], at(y0, s), at(y1, s), [x0, y1, s * wide(y1)]]; // prettier-ignore
      b.ink(...(y > 1.9 && y < 2.96 ? BLACK : ink));
      b.face(s > 0 ? P : P.reverse());
    }
  }
  const lid = [...V.map((v) => at(3.83, v))];
  b.ink(...paint(1)).face([[x0, 3.85, 0.4], ...lid, [x0, 3.85, -0.4]]); // prettier-ignore
  if (lod > 1) {
    for (const s of [1, -1]) b.ink(K.lamp, 0xfff3d8, { light: 1, seed: 1 }).face([[front(m, 1.25, 1) + 0.05, 1.17, s * 1.0 + 0.2], [front(m, 1.25, 1) + 0.05, 1.17, s * 1.0 - 0.2], [front(m, 1.25, 1) + 0.05, 1.33, s * 1.0 - 0.2], [front(m, 1.25, 1) + 0.05, 1.33, s * 1.0 + 0.2]]); // prettier-ignore
    return;
  }
  // lamps low on the front, white and red; a lit field for the destination; coupler; wipers
  const flat = (y0, y1, z0, z1, off = 0.025) => {
    const P = (y, z) => [front(m, y, z) + off, y, z];
    b.face([P(y0, z1), P(y0, z0), P(y1, z0), P(y1, z1)]);
  };
  for (const s of [1, -1]) {
    const Z = (a, c) => (s > 0 ? [a, c] : [-c, -a]);
    b.ink(K.lamp, 0xfff3d8, { light: 1, seed: 1 });
    flat(1.14, 1.31, ...Z(0.84, 1.2));
    b.ink(K.lamp, 0xff2a18, { light: 0.8, seed: 2 });
    flat(1.16, 1.29, ...Z(0.56, 0.78));
  }
  b.ink(K.lamp, 0xffb040, { light: 0.35, seed: 3 });
  for (let i = 0; i < 9; i++) flat(3.08, 3.24, -0.5 + i * 0.115, -0.5 + i * 0.115 + (i % 4 === 3 ? 0.04 : 0.085), 0.02);
  if (m === BIG) b.ink(K.gear, 0x25282a).box(m.half - 0.2, 0.62, -0.14, m.half + 0.34, 0.86, 0.14);
  if (!lod) for (const s of [0.95, -0.1]) b.ink(K.gear, 0x24282a).rod([front(m, 1.74, s) + 0.05, 1.74, s], [front(m, 2.5, s - 0.5) + 0.05, 2.5, s - 0.5], 0.014, { n: 4 }); // prettier-ignore
}
// a sitting or standing passenger seen from the other platform; whoever is nearer is a person of riders.js. seed: skin.js decides who is there
function figure(b, x, y, z, face, sit, seed) {
  b.put(x, y, z, face, () => {
    const part = (slot, x0, y0, z0, x1, y1, z1, open) => b.ink(K.who, 0xffffff, { light: 0.9, seed, more: slot }).box(x0, y0, z0, x1, y1, z1, open); // prettier-ignore
    const h = sit ? 0.46 : 0.86;
    if (sit) part(2, -0.12, h - 0.06, -0.17, 0.42, h + 0.08, 0.17, 'xy');
    part(2, sit ? 0.32 : -0.09, 0.03, -0.15, sit ? 0.43 : 0.09, h, 0.15, 'yY');
    part(1, -0.12, h, -0.21, 0.11, h + 0.56, 0.21, 'yY');
    part(0, -0.08, h + 0.56, -0.08, 0.1, h + 0.76, 0.08, 'yY');
    part(3, -0.11, h + 0.62, -0.09, 0.03, h + 0.83, 0.09, 'y');
  });
}
function inside(b, m, lod, cab, text) {
  const { half } = m,
    a = -half + 0.02,
    c = cab ? half - 1.75 : half - 0.02,
    w = m.w - THICK - 0.03,
    seats = [];
  b.ink(K.floor, 0xb4b0a6, { light: 0.9, more: 1 }).face([[a, FLOOR, w + 0.1], [c, FLOOR, w + 0.1], [c, FLOOR, -w - 0.1], [a, FLOOR, -w - 0.1]]); // prettier-ignore
  const C = arch([[w - 0.02, 3.04], [w - 0.22, 3.17], [w - 0.5, 3.22], [0, 3.24]]); // prettier-ignore
  b.ink(...WHITE).loft([C.map(([z, y]) => [a, y, z]), C.map(([z, y]) => [c, y, z])], { closed: false, flip: false });
  for (const s of [1, -1]) b.ink(K.lamp, 0xf6faff, { light: 0.5, seed: 0 }).box(a + 0.3, 3.19, s * 0.62 - 0.09, c - 0.3, 3.215, s * 0.62 + 0.09, 'Y'); // prettier-ignore
  if (cab) {
    b.ink(...WHITE).box(c - 0.03, FLOOR, -w - 0.05, c, 3.2, w + 0.05, 'yYX');
    if (!lod) {
      b.ink(EVEN, 0xaab1b3, { light: 0.9 }).box(c - 0.05, FLOOR + 0.05, -0.36, c - 0.03, 2.98, 0.36, 'Xy');
      b.ink(K.gear, 0x23272a, { light: 0.6 }).box(c - 0.06, 1.95, -0.2, c - 0.05, 2.6, 0.2, 'X');
    }
  }
  // benches from door to door
  const D = [...m.doors].sort((p, q) => p - q),
    gaps = [];
  for (let i = 0; i <= D.length; i++) gaps.push([i ? D[i - 1] + m.leaf + 0.22 : a + 0.12, i < D.length ? D[i] - m.leaf - 0.22 : c - 0.1]); // prettier-ignore
  let n = 0;
  for (const [x0, x1] of gaps) {
    const l = x1 - x0,
      count = Math.floor(l / 0.47);
    if (count < 2 || (abs(x0 + x1) / 2 > half - 2.4 && !cab)) continue;
    for (const s of [1, -1]) {
      const Z = (p, q) => [min(s * p, s * q), max(s * p, s * q)],
        [z0, z1] = Z(w - 0.5, w + 0.02);
      b.ink(K.seat, 0xd08a2c, { light: 0.95, slot: 2 }).box(x0, FLOOR + 0.35, z0, x1, FLOOR + 0.45, z1, s > 0 ? 'Z' : 'z');
      const [b0, b1] = Z(w - 0.09, w + 0.02);
      b.box(x0, FLOOR + 0.5, b0, x1, FLOOR + 0.9, b1, s > 0 ? 'Z' : 'z');
      if (!lod) {
        b.ink(EVEN, 0x9aa2a4, { light: 0.7 }).box(x0 + 0.1, FLOOR, Z(w - 0.36, w)[0], x1 - 0.1, FLOOR + 0.35, Z(w - 0.36, w)[1], 'yY'); // prettier-ignore
        b.ink(EVEN, 0xeef0ee, { light: 0.9 });
        for (let i = 1; i < count; i++)
          b.box(x0 + (l * i) / count - 0.008, FLOOR + 0.45, z0, x0 + (l * i) / count + 0.008, FLOOR + 0.456, z1, 'y');
        // a pane at each end, against the wind of the doors, and the bar one holds on to
        for (const x of [x0 - 0.05, x1 + 0.05]) {
          b.ink(K.pane, 0xcfdcd8, { more: 40 }).box(x, FLOOR + 0.5, z0, x, FLOOR + 1.35, z1, 'yYzZX');
          b.ink(...STEEL).pipe([[x, FLOOR + 0.05, s * (w - 0.5)], [x, 2.92, s * (w - 0.5)], [x, 3.14, s * (w - 0.3)]], 0.017, 6); // prettier-ignore
        }
      }
      for (let i = 0; i < count; i++, n++) {
        const x = x0 + (l * (i + 0.5)) / count;
        seats.push({ hip: [x, FLOOR + 0.54, s * (w - 0.3)], f: 0, side: -s, view: 1 - abs(x) / half });
        if (lod) figure(b, x, FLOOR, s * (w - 0.24), (s * Math.PI) / 2, true, (n * 53 + 11) % 251);
      }
    }
  }
  if (lod) {
    D.forEach((x, i) => {
      for (const [k, z] of [[0.45, 0.5], [-0.4, -0.6], [0.9, -0.2]]) figure(b, x + k, FLOOR, z, i * 2.1 + z * 5, false, (n++ * 53 + 11) % 251); // prettier-ignore
    });
    return seats;
  }
  // bars along the ceiling with loops, a post in the middle of every doorway and between
  for (const s of [1, -1]) {
    b.ink(...STEEL).rod([a + 0.4, 2.96, s * 0.72], [c - 0.4, 2.96, s * 0.72], 0.016, { n: 6 });
    for (let x = a + 0.7; x < c - 0.5; x += 0.45) {
      if (abs(x) % 5.4 < 0.05) continue;
      b.ink(EVEN, 0x2c3134, { light: 0.8 }).box(x - 0.012, 2.8, s * 0.72 - 0.004, x + 0.012, 2.96, s * 0.72 + 0.004, 'yY');
      b.ink(EVEN, 0xe2b13c, { light: 0.9 }).pipe([[x, 2.8, s * 0.72], [x - 0.055, 2.7, s * 0.72], [x + 0.055, 2.7, s * 0.72], [x, 2.8, s * 0.72]], 0.009, 4); // prettier-ignore
    }
  }
  for (const x of posts(D)) b.ink(...STEEL).rod([x, FLOOR, 0], [x, 3.23, 0], 0.017, { n: 8 });
  // over the doors the line with its stations, beside them a notice; the lamp that blinks when they close
  const uv = text('ระวังช่องว่างระหว่างรถกับชานชาลา\nMind the gap', 'notice'),
    S = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]; // prettier-ignore
  for (const x of D)
    for (const s of [1, -1]) {
      // leaning in with the ceiling
      const put = (x0, x1, y0, y1, off) => {
        const P = (x, y) => [x, y, s * (w - 0.03 - off - ((y - 3.04) / 0.13) * 0.2)],
          [p, q] = s > 0 ? [x1, x0] : [x0, x1];
        b.face([P(p, y0), P(q, y0), P(q, y1), P(p, y1)]);
      };
      b.ink(EVEN, 0xf4f5f2, { light: 1 });
      put(x - 0.66, x + 0.66, 3.055, 3.155, 0.012);
      b.ink(EVEN, 0xffffff, { light: 1, slot: 2 });
      put(x - 0.6, x + 0.6, 3.1, 3.11, 0.017);
      b.ink(EVEN, 0x30363a, { light: 1 });
      for (let i = 0; i < 12; i++) put(x - 0.58 + i * 0.105, x - 0.565 + i * 0.105, 3.091, 3.119, 0.021);
      const h = 0.13,
        l = (s * h * uv[4]) / 2,
        X = x + 2.7,
        Z = s * (w - 0.006);
      if (X + abs(l) > c) continue;
      b.ink(K.text, 0xf2efe6, { light: 0.9 }).face([[X + l, 1.835, Z], [X - l, 1.835, Z], [X - l, 1.965, Z], [X + l, 1.965, Z]], S); // prettier-ignore
    }
  return seats;
}
function car(m, lod, text, cab) {
  const b = new Shape(),
    { half } = m,
    z = side(m),
    x1 = cab ? half - 1.2 : half,
    D = [...m.doors].sort((p, q) => p - q),
    // one long window between two doors, a small one at the ends
    win = [];
  for (let i = 0; i <= D.length; i++) {
    const p = i ? D[i - 1] + m.leaf + 0.3 : -half + 0.35,
      q = i < D.length ? D[i] - m.leaf - 0.3 : half - (cab ? 1.9 : 0.35);
    if (q - p > 0.5) win.push([p, SILL, q, LINTEL]);
  }
  const holes = [...win, ...D.map((x) => [x - m.leaf, FLOOR - 0.02, x + m.leaf, HEAD])];
  const rows = [[m.skirt, paint(4)], [0.98, paint(4)], [1.05, paint(2)], [1.39, paint(4)], [1.43, paint(3)], [1.5, paint(4)], [1.8, paint(1)], [1.9, BLACK], [2.9, BLACK], [2.95, paint(1)], [3.25]]; // prettier-ignore
  for (const s of [1, -1]) {
    b.wall(-half, x1, rows, z, lod > 1 ? [] : holes, s);
    if (lod > 1) continue;
    const zi = (y) => m.w - THICK - 0.015 - max(0, y - 2.9) * 0.1;
    b.wall(-half + 0.02, cab ? half - 1.75 : half - 0.02, [[FLOOR - 0.02, WHITE], [3.06]], zi, holes, s, false); // prettier-ignore
    for (const h of win) {
      b.ink(EVEN, 0x24292c, { light: 0.5 }).reveal(h, z, zi, s);
      if (!lod) b.ink(K.pane, 0xa9b7b4, { more: 60 }).box(h[0], h[1], s * (m.w - 0.05), h[2], h[3], s * (m.w - 0.05), 'xXyYz');
      else if (h[2] - h[0] > 1) b.ink(K.pane, 0x8d9c9a, { more: 80 }).box(h[0], h[1], s * (m.w - 0.05), h[2], h[3], s * (m.w - 0.05), 'xXyYz'); // prettier-ignore
    }
    for (const x of D) b.ink(EVEN, 0x9aa1a3, { light: 0.4 }).reveal([x - m.leaf, FLOOR - 0.02, x + m.leaf, HEAD], z, zi, s);
  }
  // roof with a gutter, and what cools the air
  const R = arch(roofOf(m)),
    ring = (x) => R.map(([a, y]) => [x, y, a]);
  b.ink(EVEN, 0xb4b9b9).loft([ring(-half), ring(x1)], { closed: false, flip: true });
  for (const [u, l] of m === BIG
    ? [
        [-5.2, 1.7],
        [4.6, 1.7],
      ]
    : [[0, 1.8]]) {
    // prettier-ignore
    b.ink(EVEN, 0xc3c8c8).box(u - l, 3.7, -0.85, u + l, 4.02, 0.85, 'y');
    if (!lod) for (const k of [-0.5, 0.5]) b.ink(K.mesh, 0x4d5254, { more: 6 }).box(u + k * l - 0.55, 4.025, -0.55, u + k * l + 0.55, 4.025, 0.55, 'xXzZy'); // prettier-ignore
  }
  running(b, m, lod);
  // the ends: open from car to car, with a soft tunnel between
  for (const s of cab ? [-1] : [1, -1]) {
    const x = s * half,
      P = [[z(m.skirt), m.skirt], [z(0.98), 0.98], [z(1.5), 1.5], [z(2.9), 2.9], ...roofOf(m)], // prettier-ignore
      f = (q, ink, xx = x, dir = s) => (b.ink(...ink), b.face(dir > 0 ? q.map(([a, y]) => [xx, y, a]).reverse() : q.map(([a, y]) => [xx, y, a]))), // prettier-ignore
      g = 0.72,
      top = 2.96;
    if (lod > 1) {
      f([...P, ...P.slice(0, -1).reverse().map(([a, y]) => [-a, y])], [EVEN, 0x4c5356]); // prettier-ignore
      continue;
    }
    const wall = P.filter(([a]) => a > g),
      up = 3.7;
    for (const q of [[[g, m.skirt], ...wall, [g, up]], [[-g, up], ...wall.map(([a, y]) => [-a, y]).reverse(), [-g, m.skirt]], [[g, top], [g, up], [0.4, 3.83], [0, 3.85], [-0.4, 3.83], [-g, up], [-g, top]]]) f(q, [EVEN, 0x5a6165]); // prettier-ignore
    // from inside
    const t = m.w - 0.15;
    for (const q of [[[g, FLOOR], [t, FLOOR], [t, 3.2], [g, 3.2]], [[-t, FLOOR], [-g, FLOOR], [-g, 3.2], [-t, 3.2]], [[-g, top], [g, top], [g, 3.24], [-g, 3.24]]]) f(q, WHITE, x - s * 0.04, -s); // prettier-ignore
    f([[g, m.skirt], [g, FLOOR], [-g, FLOOR], [-g, m.skirt]], [EVEN, 0x5a6165]); // prettier-ignore
    b.ink(K.gear, 0x2b3033, { light: 0.6 });
    const e0 = min(x - s * 0.06, x + s * 0.16), // stands out a little from the wall
      e1 = max(x - s * 0.06, x + s * 0.16);
    for (const k of [1, -1]) b.box(e0, FLOOR - 0.05, k * g, e1, top + 0.12, k * (g + 0.12));
    b.box(e0, top, -g, e1, top + 0.12, g);
    b.ink(K.floor, 0x8a8780, { light: 0.8, more: 1 }).box(e0, FLOOR - 0.05, -g, e1, FLOOR + 0.004, g);
  }
  if (cab) nose(b, m, lod);
  if (lod > 1) {
    // from afar: lit windows between the doors and in them
    b.ink(K.dark, 0x10151a);
    for (const s of [1, -1])
      for (const [p, y0, q, y1] of [
        ...win,
        ...D.flatMap((x) => [
          [x - 0.57, 1.75, x - 0.1, LINTEL],
          [x + 0.1, 1.75, x + 0.57, LINTEL],
        ]),
      ]) {
        // prettier-ignore
        const Q = [[p, y0, s * (m.w + 0.006)], [q, y0, s * (m.w + 0.006)], [q, y1, s * (m.w - 0.015)], [p, y1, s * (m.w - 0.015)]]; // prettier-ignore
        b.face(s > 0 ? Q : Q.reverse(), (s > 0 ? (a) => a : (a) => a.reverse())([[p, 0], [q, 0], [q, 1], [p, 1]])); // prettier-ignore
      }
    return b;
  }
  leaves(b, m, lod);
  b.seats = inside(b, m, lod, cab, text);
  return b;
}
const posts = (D) => [...D, ...D.slice(1).map((x, i) => (x + D[i]) / 2)];
const plan = (m, cab) => ({
  posts: posts(m.doors),
  half: m.half,
  pitch: m.half * 2 + 0.3,
  bogies: m === BIG ? 7.4 : 4.2,
  floor: FLOOR,
  doors: m.doors,
  slides: true, // its doors open on the side of the platform only
  walk: [
    [-m.half - 0.16, -0.62, cab ? m.half - 1.95 : m.half + 0.16, 0.62],
    [-m.half + 0.15, -0.82, m.half - (cab ? 1.95 : 0.15), 0.82],
    ...m.doors.map((x) => [x - m.leaf + 0.1, -1.4, x + m.leaf - 0.1, 1.4]),
  ],
});
export const METRO = {
  metro: { make: (l, t) => car(BIG, l, t, true), ...plan(BIG, true) },
  metroMid: { make: (l, t) => car(BIG, l, t, false), ...plan(BIG, false) },
  mono: { make: (l, t) => car(MONO, l, t, true), ...plan(MONO, true) },
  monoMid: { make: (l, t) => car(MONO, l, t, false), ...plan(MONO, false) },
};

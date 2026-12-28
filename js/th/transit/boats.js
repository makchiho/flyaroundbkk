// The boats that run to a timetable, y = 0 at the water: x forward, z to the right. make(lod, text) -> Shape. Runs in Node.
import { Shape } from './shape.js';
import { K } from './kinds.js';
import { BOLLARDS, DECK, HIGH } from './rope.js';
import { bollard } from './snacks.js';
import { RAFT } from '../umphang-rafts/raft.js';
const DARK = 0x23211f,
  WOOD = 0x8c5a30;
// where a frame stands at height y: a raked stem has its foot farther back than its head
const along = ([x, , , d, , rake = 0], y) => x - rake * Math.max(0, Math.min(1, (d - y) / d)) ** 1.4;
// Hull through frames [x, half beam at the deck, half beam at the water, height of the deck, depth, how far the foot stays behind the head (a raked stem)]; colours from the livery: above the rubbing strake and below
function hull(
  S,
  F,
  {
    strake = 0.28,
    bottom = [K.paint, 0x7a2f26],
    side = [K.paint, 0xffffff, { slot: 1 }],
    band = [K.paint, 0xffffff, { slot: 2 }],
  } = {},
) {
  const P = (f) => {
    const [, b, w, d, k] = f,
      m = d - strake * Math.min(1, b / 0.4),
      q = [[b, d], [b * 0.995, m], [b + (w - b) * ((m - 0.05) / m), 0.05], [w * 0.92, -0.12], [w * 0.55, k * 0.8], [0, k]]; // prettier-ignore
    return q.map(([z, y]) => [along(f, y), y, z]);
  };
  const R = F.map(P),
    row = (i, ink) => {
      S.ink(...ink);
      S.loft(R.map((r) => [r[i], r[i + 1]]), { closed: false, sharp: 0.5 }); // prettier-ignore
      S.loft(R.map((r) => [r[i], r[i + 1]].map(([x, y, z]) => [x, y, -z])), { closed: false, sharp: 0.5, flip: true }); // prettier-ignore
    };
  row(0, band);
  row(1, side);
  for (const i of [2, 3, 4]) row(i, bottom);
  // stern, and the bow where it does not run to a point: a board across it
  const a = R[0],
    b = R[R.length - 1],
    ring = (r) => [...r.map(([x, y, z]) => [x, y, -z]), ...r.slice(0, -1).reverse()];
  S.ink(...side);
  S.face(ring(a).reverse());
  S.face(ring(b));
}
// how far the side is from the middle at height y of a frame
const beam = ([, b, w, d], y) => w + (b - w) * Math.max(0, Math.min(1, (y - 0.05) / Math.max(0.1, d - 0.3)));
const deck = (S, F, y, ink, inset = 0.05) => {
  S.ink(...ink);
  for (let i = 0; i + 1 < F.length; i++) {
    const [a, b] = [F[i], F[i + 1]],
      p = Math.max(0.01, beam(a, y) - inset),
      q = Math.max(0.01, beam(b, y) - inset);
    const [u, v] = [along(a, y), along(b, y)];
    S.face([[u, y, p], [v, y, q], [v, y, -q], [u, y, -p]], [[u, p], [v, q], [v, -q], [u, -p]]); // prettier-ignore
  }
};
// roof on posts: a slightly arched sheet with a hem of cloth
function awning(S, x0, x1, half, y, up, ink, { n = 6, hem = 0, posts = 2.2, floor = 0.8, post = [K.steel, 0xd8d8d2] } = {}) {
  const row = (x) => Array.from({ length: n + 1 }, (_, i) => { const u = (i / n) * 2 - 1; return [x, y + up * (1 - u * u), -u * half]; }); // prettier-ignore
  S.ink(...ink).loft([row(x0), row(x1)], { closed: false, flip: true, sharp: 0.3 });
  S.ink(K.paint, 0xe9e6dc, { light: 0.5 }).loft([row(x0).map(([x, h, z]) => [x, h - 0.05, z]), row(x1).map(([x, h, z]) => [x, h - 0.05, z])], { closed: false, sharp: 0.3 }); // prettier-ignore
  S.ink(...ink);
  if (hem) for (const s of [1, -1]) { const q = [[x0, y - hem, s * half], [x1, y - hem, s * half], [x1, y, s * half], [x0, y, s * half]]; S.face(s > 0 ? q : q.reverse()); } // prettier-ignore
  if (!posts) return;
  const k = Math.max(1, Math.round((x1 - x0) / posts));
  S.ink(...post);
  for (let i = 0; i <= k; i++) for (const s of [1, -1]) S.rod([x0 + 0.1 + ((x1 - x0 - 0.2) * i) / k, floor, s * (half - 0.1)], [x0 + 0.1 + ((x1 - x0 - 0.2) * i) / k, y, s * (half - 0.1)], 0.028, { n: 6 }); // prettier-ignore
}
const seatRow = (S, x, z0, z1, y, ink, lod, back = 0.42) => {
  S.ink(...ink).box(x - 0.21, y + 0.36, z0, x + 0.21, y + 0.42, z1);
  S.box(x - 0.24, y + 0.42, z0, x - 0.2, y + 0.42 + back, z1);
  if (lod) return;
  S.ink(K.gear, 0x7d7a74, { light: 0.4 });
  for (const z of [z0 + 0.12, z1 - 0.16]) S.box(x - 0.18, y, z, x + 0.18, y + 0.36, z + 0.04, 'yY');
};
const rail = (S, pts, y, h = 0.95) => {
  S.ink(K.steel, 0xe8e6de);
  for (const k of [1, 0.5])
    S.pipe(
      pts.map(([x, z]) => [x, y + h * k, z]),
      k === 1 ? 0.022 : 0.012,
      5,
    );
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(l / 1.5));
    for (let q = 0; q < n; q++) S.rod([a[0] + ((b[0] - a[0]) * q) / n, y, a[1] + ((b[1] - a[1]) * q) / n], [a[0] + ((b[0] - a[0]) * q) / n, y + h, a[1] + ((b[1] - a[1]) * q) / n], 0.016, { n: 4 }); // prettier-ignore
  }
};
const tyres = (S, F, y, every = 3) => {
  S.ink(K.gear, 0x141414);
  for (let x = F[0][0] + 1; x < F[F.length - 1][0] - 3; x += every) {
    const i = F.findIndex((f, k) => k + 1 < F.length && x >= f[0] && x <= F[k + 1][0]),
      t = (x - F[i][0]) / (F[i + 1][0] - F[i][0]),
      b = F[i][1] + (F[i + 1][1] - F[i][1]) * t;
    for (const s of [1, -1])
      S.wheel(x, y, Math.min(s * b, s * (b + 0.14)), Math.max(s * b, s * (b + 0.14)), 0.32, { n: 10, hub: 0.15 });
  }
};
const sign = (S, uv, x, y, z, h, s) => {
  const l = h * uv[4],
    q = [[x - (s * l) / 2, y, z], [x + (s * l) / 2, y, z], [x + (s * l) / 2, y + h, z], [x - (s * l) / 2, y + h, z]]; // prettier-ignore
  S.face(q, [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]); // prettier-ignore
};
// the foam round a moving boat: a strip of water from the bow to far astern, painted by the shader
function wake(S, half, side) {
  S.ink(K.wake, 0xffffff, { light: Math.min(1, (half * 2) / 70), more: Math.round(side * 10) });
  const l = half * 2,
    rows = [-1, 1, l * 0.5, l, l * 1.6, l * 2.6, l * 4.2].map((s) => [s, side + 1.5 + Math.max(0, s) * 0.32]);
  for (let i = 0; i + 1 < rows.length; i++) {
    const [a, w] = rows[i],
      [b, u] = rows[i + 1];
    for (const k of [1, -1]) {
      const q = [[half - a, 0.04, 0], [half - a, 0.04, k * w], [half - b, 0.04, k * u], [half - b, 0.04, 0]], // prettier-ignore
        c = [[a, 0], [a, k * w], [b, k * u], [b, 0]]; // prettier-ignore
      k > 0 ? S.face(q.reverse(), c.reverse()) : S.face(q, c);
    }
  }
}
const lamps = (S, x, y, z) => {
  for (const s of [1, -1])
    S.ink(K.lamp, s > 0 ? 0x30ff70 : 0xff3020, { light: 0.6, seed: 0 }).box(
      x - 0.08,
      y,
      s * z - 0.05,
      x + 0.08,
      y + 0.1,
      s * z + 0.05,
    );
};

// The express of the river: thirty metres long and hardly wider than a bus, low in the water, rows of benches under one long roof
function express(lod, text) {
  const S = new Shape(),
    F = [[-15.2, 1.7, 1.35, 1.15, -0.55], [-13.5, 2.05, 1.7, 1.08, -0.7], [-6, 2.3, 1.95, 1.0, -0.8], [4, 2.3, 1.95, 1.0, -0.8], [9.5, 1.95, 1.5, 1.12, -0.75], [13.2, 1.15, 0.7, 1.45, -0.55], [15.6, 0.22, 0.06, 1.95, -0.1]]; // prettier-ignore
  hull(S, F, { strake: 0.22 });
  deck(S, F, 0.72, [K.wood, WOOD, { light: 0.5 }], 0.1);
  // bulwark inside, cabin sides with open windows
  const side = (y) => 2.12 - Math.max(0, y - 1.6) * 0.05;
  const win = Array.from({ length: 11 }, (_, i) => [-11.2 + i * 1.72, 1.52, -9.72 + i * 1.72, 2.32]);
  for (const s of [1, -1]) {
    S.wall(-11.6, 8.2, [[1.0, [K.paint, 0xffffff, { slot: 1 }]], [1.42, [K.paint, 0xffffff, { slot: 2 }]], [1.52, [K.paint, 0xffffff, { slot: 1 }]], [2.4, [K.paint, 0xffffff, { slot: 2 }]], [2.62]], side, lod > 1 ? [] : win, s); // prettier-ignore
    if (lod < 2) S.wall(-11.6, 8.2, [[0.72, [K.wood, 0xa87a48, { light: 0.6 }]], [1.45, [K.paint, 0xe8e2d0, { light: 0.6 }]], [2.62]], (y) => side(y) - 0.05, win, s, false); // prettier-ignore
    else { S.ink(K.dark, 0x141414); const q = [[-11.2, 1.52, s * 2.13], [8, 1.52, s * 2.13], [8, 2.32, s * 2.1], [-11.2, 2.32, s * 2.1]]; S.face(s > 0 ? q : q.reverse(), [[0, 0], [19, 0], [19, 1], [0, 1]]); } // prettier-ignore
  }
  awning(S, -14.6, 9.2, 2.32, 2.62, 0.3, [K.paint, 0xffffff, { slot: 4 }], { posts: 0, hem: 0.12 });
  // wheelhouse forward, a step higher
  S.ink(K.paint, 0xffffff, { slot: 1 });
  S.box(8.2, 0.9, -1.55, 10.4, 1.75, 1.55, 'Y');
  S.ink(K.dark, 0x10161a).box(8.4, 1.75, -1.4, 10.2, 2.55, 1.4, 'yY');
  S.ink(K.paint, 0xffffff, { slot: 2 }).box(8.0, 2.55, -1.65, 10.7, 2.68, 1.65);
  if (lod < 2) {
    const seats = [],
      ink = [K.seat, 0x2f5f8c, { light: 0.6 }];
    for (let i = 0; i < 17; i++)
      for (const s of [1, -1]) {
        const x = -10.6 + i * 1.08;
        seatRow(S, x, Math.min(s * 0.3, s * 1.95), Math.max(s * 0.3, s * 1.95), 0.72, ink, lod);
        for (const z of [0.68, 1.1, 1.55]) seats.push({ hip: [x, 1.22, s * z], f: 1 });
      }
    S.seats = seats;
    for (let i = 0; i < 6; i++)
      S.ink(K.lamp, 0xf4f8ff, { light: 0.4, seed: 0 }).box(-10 + i * 3.2, 2.72, -0.06, -9 + i * 3.2, 2.77, 0.06);
    // life rings on the roof edge, the open platform at the stern with its chain posts
    S.ink(K.paint, 0xe0632a);
    for (const x of [-12.6, -2, 5])
      for (const s of [1, -1]) S.wheel(x, 1.25, s > 0 ? 2.2 : -2.28, s > 0 ? 2.28 : -2.2, 0.3, { n: 12, hub: 0.17 });
    rail(
      S,
      [
        [-11.6, 2.05],
        [-13.2, 2.0],
      ],
      0.72,
      1.0,
    );
    rail(
      S,
      [
        [-11.6, -2.05],
        [-13.2, -2.0],
      ],
      0.72,
      1.0,
    );
    S.ink(K.steel, 0xd8d8d2);
    for (const s of [1, -1]) for (const x of [-14.5, -13.2]) S.rod([x, 0.72, s * 1.75], [x, 2.65, s * 1.75], 0.03, { n: 6 });
    tyres(S, F, 0.72, 5);
    S.ink(K.text, 0xffffff, { slot: 2 });
    const uv = text('เรือด่วน', 'box');
    for (const s of [1, -1]) sign(S, uv, 11.2, 1.02, s * 1.72, 0.28, s);
  }
  lamps(S, 10.2, 2.7, 1.5);
  wake(S, 15.2, 2.1);
  return S;
}
// The ferry that only goes across: broad and open, everybody stands under a roof on posts
function cross(lod) {
  const S = new Shape(),
    F = [[-7, 1.9, 1.6, 0.95, -0.5], [-5.6, 2.35, 2.05, 0.9, -0.65], [3, 2.4, 2.05, 0.9, -0.65], [5.6, 1.75, 1.3, 1.05, -0.5], [7.4, 0.5, 0.2, 1.4, -0.15]]; // prettier-ignore
  hull(S, F, { strake: 0.3 });
  deck(S, F, 0.7, [K.wood, 0x8a6238, { light: 0.35 }], 0.08);
  awning(S, -6.6, 5.2, 2.4, 2.75, 0.34, [K.paint, 0xffffff, { slot: 4 }], { hem: 0.3, floor: 0.7 });
  if (lod < 2) {
    const seats = [];
    for (const s of [1, -1]) {
      // bench along the side, facing in
      S.ink(K.wood, 0x9f7440, { light: 0.4 });
      S.box(-5.2, 1.1, Math.min(s * 1.75, s * 2.15), 3.2, 1.15, Math.max(s * 1.75, s * 2.15));
      S.box(-5.2, 1.15, Math.min(s * 2.16, s * 2.2), 3.2, 1.55, Math.max(s * 2.16, s * 2.2));
      for (let i = 0; i < 9; i++) seats.push({ hip: [-4.7 + i * 0.9, 1.25, s * 1.88], f: 0, side: -s });
      S.ink(K.gear, 0x6b675f);
      for (let x = -5; x < 3.3; x += 1.6) S.box(x, 0.7, Math.min(s * 1.8, s * 2.1), x + 0.05, 1.1, Math.max(s * 1.8, s * 2.1));
    }
    S.seats = seats;
    tyres(S, F, 0.62, 2.4);
    S.ink(K.paint, 0x55604f, { light: 0.4 }).box(-4.2, 0.7, -0.45, -2.6, 1.35, 0.45, 'y'); // over the engine
    S.ink(K.steel, 0xb8b4a8).rod([4.2, 0.7, 0], [4.2, 1.6, 0], 0.03, { n: 6 });
    S.ink(K.gear, DARK).wheel(4.22, 1.6, -0.02, 0.02, 0.001, { n: 4 });
    S.put(4.28, 1.62, 0, Math.PI / 2, () => S.wheel(0, 0, -0.02, 0.02, 0.32, { n: 14, hub: 0.27 }));
    // a stool behind the wheel and whoever steers
    S.ink(K.wood, 0x7a5432).box(3.62, 1.1, -0.2, 4.0, 1.15, 0.2);
    S.ink(K.gear, 0x3a3a38).box(3.76, 0.7, -0.05, 3.86, 1.1, 0.05, 'yY');
    seats.push({ hip: [3.84, 1.25, 0], f: 1, crew: true });
    S.ink(K.paint, 0xe0632a);
    for (const x of [-3, 1.4])
      for (const s of [1, -1]) S.wheel(x, 2.35, s > 0 ? 2.28 : -2.34, s > 0 ? 2.34 : -2.28, 0.28, { n: 12, hub: 0.16 });
    S.ink(K.lamp, 0xfff0cc, { light: 0.6, seed: 0 }).box(-1, 2.92, -0.05, 0.2, 2.97, 0.05);
  }
  lamps(S, 4.8, 2.8, 2.2);
  wake(S, 7.2, 2.2);
  return S;
}
// The car ferry to the islands: an open deck for forty cars, the ramp at the bow, saloons and bridge above
function car(lod, text) {
  const S = new Shape(),
    F = [[-30, 6.6, 6.0, 2.6, -1.6], [-27, 7.3, 6.9, 2.6, -2.1], [16, 7.3, 6.9, 2.6, -2.1], [24, 6.6, 5.6, 2.8, -1.8], [29, 5.0, 3.6, 3.1, -0.9], [30.5, 4.6, 3.0, 3.2, -0.3]]; // prettier-ignore
  hull(S, F, {
    strake: 0.5,
    bottom: [K.paint, 0x8a3028],
    side: [K.paint, 0xffffff, { slot: 2 }],
    band: [K.paint, 0xffffff, { slot: 1 }],
  });
  deck(S, F, 1.75, [K.floor, 0x6f726c], 0.25);
  // bulwarks round the car deck, open in the upper half
  const w = (y) => 7.28 - Math.max(0, y - 2.6) * 0.02,
    holes = Array.from({ length: 11 }, (_, i) => [-25.4 + i * 3.6, 3.7, -23 + i * 3.6, 5.2]);
  for (const s of [1, -1]) {
    S.wall(-29, 15.5, [[2.6, [K.paint, 0xffffff, { slot: 1 }]], [5.9]], w, holes, s); // prettier-ignore
    S.wall(-29, 15.5, [[1.75, [K.paint, 0xb9bdb4, { light: 0.4 }]], [5.9]], (y) => w(y) - 0.12, holes, s, false); // prettier-ignore
    if (lod < 2) for (const h of holes) S.ink(K.paint, 0xd8d8d0).reveal(h, w, (y) => w(y) - 0.12, s);
    // sloping cheeks down to the bow
    const q = [[15.5, 2.6, s * 7.28], [24, 2.8, s * 6.6], [24, 3.6, s * 6.6], [15.5, 5.9, s * 7.2]]; // prettier-ignore
    S.ink(K.paint, 0xffffff, { slot: 1 }).face(s > 0 ? q : q.reverse());
  }
  // the upper deck: saloon with a row of windows, open deck behind and before it
  S.ink(K.paint, 0xe5e5de, { light: 0.4 }).box(-29.5, 5.9, -7.3, 17, 6.15, 7.3);
  const sal = [K.paint, 0xffffff, { slot: 1 }],
    win = Array.from({ length: 12 }, (_, i) => [-15.4 + i * 1.95, 7.05, -13.9 + i * 1.95, 7.95]);
  for (const s of [1, -1]) {
    S.wall(-16, 8.6, [[6.15, sal], [8.5]], () => 6.1, lod > 1 ? [] : win, s); // prettier-ignore
    S.ink(K.dark, 0x141a1e);
    for (const h of win) { const z = s * 6.02, q = [[h[0], h[1], z], [h[2], h[1], z], [h[2], h[3], z], [h[0], h[3], z]]; S.face(s > 0 ? q : q.reverse(), [[h[0], 0], [h[2], 0], [h[2], 1], [h[0], 1]]); } // prettier-ignore
  }
  S.ink(...sal).box(-16, 6.15, -6.1, 8.6, 8.5, 6.1, 'zZyY');
  S.ink(K.paint, 0xffffff, { slot: 1 }).box(-28.6, 8.5, -6.9, 9.4, 8.66, 6.9);
  // the after end of the saloon: windows, and a sliding door in the middle
  if (lod < 2) {
    const pane = (z0, y0, z1, y1) => S.face([[-16.04, y0, z0], [-16.04, y0, z1], [-16.04, y1, z1], [-16.04, y1, z0]], [[z0, 0], [z1, 0], [z1, 1], [z0, 1]]); // prettier-ignore
    S.ink(K.dark, 0x141a1e);
    for (const z of [-5.4, -3.6, 1.8, 3.6]) pane(z, 7.05, z + 1.5, 7.95);
    pane(-0.85, 6.25, -0.04, 8.1);
    pane(0.04, 6.25, 0.85, 8.1);
    S.ink(K.paint, 0xd0392b).box(-16.09, 8.16, -0.7, -16.03, 8.36, 0.7);
  }
  // bridge
  S.ink(...sal).box(9.4, 6.15, -5.2, 14.6, 7.3, 5.2, 'y');
  S.ink(...sal)
    .box(9.8, 8.66, -4.4, 13.8, 9.5, 4.4, 'y')
    .box(9.8, 7.3, -4.4, 13.8, 8.66, 4.4, 'yY');
  S.ink(K.dark, 0x10161a).box(10.0, 9.5, -4.2, 13.6, 10.4, 4.2, 'yY');
  S.ink(K.paint, 0xffffff, { slot: 2 }).box(9.4, 10.4, -4.8, 14.4, 10.6, 4.8);
  // funnels with their band, mast
  for (const s of [1, -1]) {
    S.ink(K.paint, 0xffffff, { slot: 2 }).box(-22, 8.66, s * 5 - 0.8, -19.4, 11.4, s * 5 + 0.8, 'y');
    S.ink(K.paint, 0xffffff, { slot: 3 }).box(-22.04, 10.1, s * 5 - 0.84, -19.36, 10.7, s * 5 + 0.84, 'yY');
  }
  S.ink(K.steel, 0xe8e6de).rod([11, 10.6, 0], [11, 14.2, 0], 0.09, { n: 6 }).rod([11, 13, -1.2], [11, 13, 1.2], 0.04, { n: 5 });
  // the ramp at the bow, raised while it sails
  S.ink(K.flap, 0x5d625f, { more: 128 - Math.round((1.12 + 0.13) / 0.02) });
  const from = S.at;
  S.put(30.3, 2.0, 0, 0, () => S.box(0, -0.12, -3.3, 6.4, 0.12, 3.3), 1.12);
  for (let i = from; i < S.at; i++) {
    S.s[i * 2] = S.p[i * 3] - 30.3;
    S.s[i * 2 + 1] = S.p[i * 3 + 1] - 2.0;
  }
  S.ink(K.gear, 0x5d625f);
  for (const s of [1, -1])
    S.box(28.6, 3.0, s * 4.1 - 0.25, 29.4, 7.6, s * 4.1 + 0.25, 'y').rod([29, 7.5, s * 4.1], [33.1, 7.6, s * 3.2], 0.05, {
      n: 5,
    });
  if (lod < 2) {
    // what it carries: a deck of cars, plain ones
    const col = [0xd9dadb, 0x2d3036, 0x8d9296, 0xf0f0ee, 0x7c2a2a, 0x3d5a78];
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 4; j++) {
        if ((i * 3 + j * 5) % 7 === 0) continue;
        const x = -22 + i * 5.4,
          z = -4.7 + j * 3.1;
        S.ink(K.paint, col[(i * 2 + j) % 6]).box(x - 2.1, 2.05, z - 0.85, x + 2.1, 2.65, z + 0.85);
        S.ink(K.dark, 0x12161a).loft([[2.65, 1.5, 0.8], [3.2, 1.05, 0.68]].map(([y, a, c]) => [[x + a, y, z + c], [x + a, y, z - c], [x - a, y, z - c], [x - a, y, z + c]]), { sharp: 0.99 }); // prettier-ignore
        S.ink(K.paint, col[(i * 2 + j) % 6]).face([[x - 1.05, 3.21, z + 0.68], [x + 1.05, 3.21, z + 0.68], [x + 1.05, 3.21, z - 0.68], [x - 1.05, 3.21, z - 0.68]]); // prettier-ignore
        S.ink(K.gear, 0x161616);
        for (const a of [1.3, -1.3])
          for (const c of [0.78, -0.78]) S.wheel(x + a, 2.05, z + c - 0.1, z + c + 0.1, 0.32, { n: 8 });
      }
    const seats = [];
    for (let i = 0; i < 10; i++)
      for (const s of [1, -1]) {
        // facing the stern, the wake and the shore one leaves: forward there is only the wall of the saloon
        const x = -27.2 + i * 1.05;
        S.put(x, 0, 0, Math.PI, () => seatRow(S, 0, Math.min(s * 1.2, s * 5.6), Math.max(s * 1.2, s * 5.6), 6.15, [K.wood, 0xa87a48, { light: 0.2 }], lod)); // prettier-ignore
        for (const z of [1.7, 2.6, 3.5, 4.4, 5.2]) seats.push({ hip: [x, 6.65, s * z], f: -1, view: i < 1 && z > 4 ? 4 : 0.4 });
      }
    S.seats = seats;
    rail(
      S,
      [
        [-29.3, -7.1],
        [-29.3, 7.1],
      ],
      6.15,
    );
    for (const s of [1, -1]) rail(S, [[-29.3, s * 7.1], [9, s * 7.1], [16.8, s * 7.1]], 6.15); // prettier-ignore
    rail(
      S,
      [
        [16.8, -7.1],
        [16.8, 7.1],
      ],
      6.15,
    );
    for (let i = 0; i < 9; i++)
      for (const s of [1, -1])
        S.ink(K.steel, 0xe0ded6).rod([-28.4 + i * 1.5, 6.15, s * 6.7], [-28.4 + i * 1.5, 8.5, s * 6.7], 0.05, { n: 6 });
    S.ink(K.paint, 0xe0632a);
    for (const x of [-10, -2, 6])
      for (const s of [1, -1]) S.wheel(x, 6.75, s > 0 ? 6.12 : -6.2, s > 0 ? 6.2 : -6.12, 0.36, { n: 12, hub: 0.2 });
    // rafts in their white drums
    S.ink(K.paint, 0xf2f1ec);
    for (const x of [-14, -12, 2, 4])
      for (const s of [1, -1]) S.rod([x - 0.7, 9.0, s * 6.2], [x + 0.7, 9.0, s * 6.2], 0.34, { n: 10, cap: true });
    for (let i = 0; i < 8; i++)
      S.ink(K.lamp, 0xf4f8ff, { light: 0.5, seed: 0 }).box(-26 + i * 5.4, 5.8, -0.6, -24.8 + i * 5.4, 5.86, 0.6);
    S.ink(K.text, 0xffffff, { slot: 2 });
    const uv = text('CHAO TALE', 'box');
    for (const s of [1, -1]) sign(S, uv, -4, 2.95, s * 7.31, 0.6, s);
  }
  lamps(S, 13.2, 9.2, 4.45);
  wake(S, 30, 6.9);
  return S;
}
// The passenger ship to the islands: a sharp white hull, two decks of windows, sun deck on top
function ferry(lod, text) {
  const S = new Shape(),
    F = [[-16, 3.1, 2.9, 1.9, -1.0], [-14, 3.4, 3.1, 1.9, -1.2], [2, 3.4, 3.1, 2.0, -1.3], [9, 2.7, 2.1, 2.3, -1.2], [14, 1.3, 0.7, 2.9, -0.9], [17, 0.12, 0.05, 3.4, -0.3]]; // prettier-ignore
  hull(S, F, { strake: 0.35, side: [K.paint, 0xffffff, { slot: 1 }], bottom: [K.paint, 0x27476b] });
  deck(S, F, 1.85, [K.floor, 0x8b9190], 0.06);
  const white = [K.paint, 0xffffff, { slot: 1 }],
    band = [K.paint, 0xffffff, { slot: 2 }],
    win = Array.from({ length: 11 }, (_, i) => [-12.4 + i * 1.75, 2.75, -11 + i * 1.75, 3.6]);
  for (const s of [1, -1]) {
    S.wall(-13, 7.4, [[1.85, white], [2.35, band], [2.55, white], [4.2]], () => 2.95, lod > 1 ? [] : win, s); // prettier-ignore
    S.ink(K.dark, 0x12181c);
    for (const h of win) { const z = s * 2.88, q = [[h[0], h[1], z], [h[2], h[1], z], [h[2], h[3], z], [h[0], h[3], z]]; S.face(s > 0 ? q : q.reverse(), [[h[0], 0], [h[2], 0], [h[2], 1], [h[0], 1]]); } // prettier-ignore
  }
  S.ink(...white).box(-13, 1.85, -2.95, 7.4, 4.2, 2.95, 'zZyYX');
  // front of the saloon leans back
  S.face([[8.9, 2.1, 2.2], [8.9, 2.1, -2.2], [7.4, 4.2, -2.95], [7.4, 4.2, 2.95]]); // prettier-ignore
  for (const s of [1, -1]) { const q = [[7.4, 1.85, s * 2.95], [8.9, 2.1, s * 2.2], [7.4, 4.2, s * 2.95]]; S.face(s > 0 ? q : q.reverse()); } // prettier-ignore
  S.box(-15.4, 4.2, -3.1, 7.6, 4.32, 3.1);
  // wheelhouse and the roof of the upper deck
  S.ink(...white).box(3.6, 4.32, -2.0, 7.0, 5.1, 2.0, 'y');
  S.ink(K.dark, 0x10161a).loft([[5.1, 7.0, 1.95], [6.0, 6.3, 1.8]].map(([y, x, z]) => [[x, y, z], [x, y, -z], [3.6, y, -z], [3.6, y, z]]), { sharp: 0.99 }); // prettier-ignore
  S.ink(...band).box(3.3, 6.0, -2.1, 6.8, 6.14, 2.1);
  awning(S, -14.6, 3.3, 2.9, 6.3, 0.2, [K.paint, 0xffffff, { slot: 1 }], { posts: 2.6, floor: 4.32 });
  if (lod < 2) {
    const seats = [];
    for (let i = 0; i < 14; i++)
      for (const s of [1, -1]) {
        const x = -13.6 + i * 1.12;
        seatRow(S, x, Math.min(s * 0.4, s * 2.5), Math.max(s * 0.4, s * 2.5), 4.32, [K.seat, 0x2d6f8f, { light: 0.25 }], lod);
        for (const z of [0.8, 1.45, 2.1]) seats.push({ hip: [x, 4.82, s * z], f: 1 });
      }
    S.seats = seats;
    for (const s of [1, -1]) {
      rail(S, [[-15.2, s * 2.95], [3.3, s * 2.95]], 4.32); // prettier-ignore
      rail(S, [[8.9, s * 2.3], [13.8, s * 1.15], [16.4, s * 0.15]], 2.6, 0.85); // prettier-ignore
    }
    rail(S, [[-15.2, -2.95], [-15.2, 2.95]], 4.32); // prettier-ignore
    S.ink(K.paint, 0xe0632a);
    for (const x of [-9, -1])
      for (const s of [1, -1]) S.wheel(x, 4.85, s > 0 ? 3.0 : -3.08, s > 0 ? 3.08 : -3.0, 0.32, { n: 12, hub: 0.18 });
    S.ink(K.steel, 0xe8e6de).rod([4.6, 6.14, 0], [4.6, 8.6, 0], 0.05, { n: 6 });
    S.ink(K.text, 0xffffff, { slot: 2 });
    const uv = text('KHLUEN KHAO', 'box');
    for (const s of [1, -1]) sign(S, uv, -3.5, 3.72, s * 2.96, 0.36, s);
  }
  lamps(S, 5.6, 6.2, 1.9);
  wake(S, 16.5, 3.1);
  return S;
}
// Three big engines at the back, benches along the sides, a canopy: how one gets to the small islands
function speed(lod) {
  const S = new Shape(),
    F = [[-5.6, 1.5, 1.35, 1.05, -0.35], [-4, 1.62, 1.45, 1.05, -0.45], [1.5, 1.6, 1.35, 1.15, -0.5], [4.2, 1.15, 0.75, 1.35, -0.4], [6.2, 0.12, 0.04, 1.6, -0.05]]; // prettier-ignore
  hull(S, F, { strake: 0.2, bottom: [K.paint, 0xe9e9e6] });
  deck(S, F, 0.55, [K.floor, 0xb9beb9], 0.12);
  // sides seen from within
  S.ink(K.paint, 0xe6e6e0);
  for (const s of [1, -1]) for (let i = 0; i + 1 < F.length; i++) { const a = F[i], b = F[i + 1], q = [[a[0], 0.55, s * (beam(a, 0.55) - 0.1)], [b[0], 0.55, s * Math.max(0.01, beam(b, 0.55) - 0.1)], [b[0], b[3], s * Math.max(0.01, b[1] - 0.03)], [a[0], a[3], s * (a[1] - 0.03)]]; S.face(s > 0 ? q.reverse() : q); } // prettier-ignore
  awning(S, -4.6, 2.9, 1.55, 2.45, 0.14, [K.curtain, 0xffffff, { slot: 2 }], { posts: 2.5, floor: 1.05 });
  for (const z of [-0.72, 0, 0.72]) {
    S.ink(K.paint, 0x26292e).loft([[0.95, 0.3, 0.2], [1.5, 0.34, 0.22], [1.72, 0.2, 0.14]].map(([y, a, c]) => [[-5.9 + a, y, z + c], [-5.9 + a, y, z - c], [-6.05 - a, y, z - c], [-6.05 - a, y, z + c]]), { sharp: 0.6 }); // prettier-ignore
    S.ink(K.gear, 0x3a3d42).box(-6.05, -0.5, z - 0.05, -5.82, 0.95, z + 0.05, 'Y');
  }
  if (lod < 2) {
    const seats = [];
    for (const s of [1, -1]) {
      S.ink(K.seat, 0xdfe3e2).box(-4.4, 0.55, Math.min(s * 0.95, s * 1.42), 2.6, 0.98, Math.max(s * 0.95, s * 1.42), 'y');
      for (let i = 0; i < 9; i++) seats.push({ hip: [-4 + i * 0.75, 1.08, s * 1.12], f: 0, side: -s });
    }
    S.ink(K.seat, 0xdfe3e2).box(-3.6, 0.55, -0.35, 0.2, 0.98, 0.35, 'y');
    S.ink(K.paint, 0xf0f0ec).box(1.4, 0.55, -0.45, 1.9, 1.5, 0.45, 'y');
    S.seats = seats;
    S.ink(K.steel, 0xd8d8d2).pipe([[2.9, 1.25, 1.35], [4.4, 1.75, 0.95], [5.8, 1.95, 0.2], [5.8, 1.95, -0.2], [4.4, 1.75, -0.95], [2.9, 1.25, -1.35]], 0.02, 5); // prettier-ignore
  }
  lamps(S, 2.6, 2.6, 1.3);
  wake(S, 6, 1.4);
  return S;
}
// The motor of an old pickup on a frame, with all that hangs on it: block and sump, the cover of its valves, air filter, manifold and pipe, belt and fan,
// a radiator before them, battery and fuel behind the steersman
function motor(S, lod) {
  const n = lod ? 7 : 12, X = -5.35; // prettier-ignore
  S.ink(K.gear, 0x2c2f32).box(-5.78, 0.98, -0.21, -4.9, 1.03, -0.15).box(-5.78, 0.98, 0.15, -4.9, 1.03, 0.21).box(-5.72, 0.98, -0.2, -5.66, 1.03, 0.2).box(-5.04, 0.98, -0.2, -4.98, 1.03, 0.2); // prettier-ignore
  S.ink(K.gear, 0x25282a).box(-5.62, 1.0, -0.11, -5.1, 1.1, 0.11); // sump
  S.ink(K.gear, 0x565c5e).box(-5.66, 1.1, -0.14, -5.06, 1.3, 0.14); // block
  S.ink(K.gear, 0x7b8183).box(-5.64, 1.3, -0.12, -5.08, 1.37, 0.12); // head
  S.ink(K.paint, 0x8c3a2a).box(-5.6, 1.37, -0.085, -5.12, 1.44, 0.085); // cover of the valves
  S.ink(K.gear, 0x33373a).rod([-5.86, 1.18, 0], [-5.66, 1.2, 0], 0.13, { n }); // bell of the clutch
  S.ink(K.gear, 0x1d1f21).rod([-5.32, 1.46, 0.17], [-5.32, 1.55, 0.17], 0.12, { n, cap: true }); // air filter
  S.ink(K.steel, 0x9a9d9e).rod([-5.32, 1.36, 0.17], [-5.32, 1.46, 0.17], 0.035, { n: 5 });
  // radiator, fan and belt
  S.ink(K.gear, 0x3b3f42).box(-4.96, 1.03, -0.2, -4.9, 1.42, 0.2).ink(K.steel, 0xa9adae).box(-4.97, 1.42, -0.18, -4.89, 1.46, 0.18); // prettier-ignore
  S.ink(K.paint, 0xc9a02a).rod([-5.0, 1.22, 0], [-4.98, 1.22, 0], 0.13, { n, cap: true });
  S.ink(K.gear, 0x141414).rod([-5.06, 1.1, 0], [-5.03, 1.1, 0], 0.08, { n, cap: true }).rod([-5.06, 1.28, 0.14], [-5.03, 1.28, 0.14], 0.05, { n, cap: true }); // prettier-ignore
  // manifold, and the pipe with its rust that goes up and back over the water
  S.ink(K.gear, 0x6b4434);
  if (!lod) for (let i = 0; i < 4; i++) S.pipe([[-5.58 + i * 0.14, 1.33, -0.12], [-5.58 + i * 0.14, 1.3, -0.2], [X - 0.02, 1.25, -0.22]], 0.018, 5); // prettier-ignore
  S.pipe([[X, 1.26, -0.22], [-5.6, 1.28, -0.25], [-5.72, 1.4, -0.26], [-5.78, 1.86, -0.27]], 0.032, lod ? 4 : 7);
  if (lod) return;
  // hoses and leads, a battery in its tray, a can of fuel
  S.ink(K.gear, 0x161616).pipe([[-5.1, 1.36, 0.06], [-5.02, 1.44, 0.07], [-4.95, 1.4, 0.08]], 0.02, 5).pipe([[-5.1, 1.13, -0.08], [-5.0, 1.06, -0.1], [-4.95, 1.08, -0.1]], 0.02, 5); // prettier-ignore
  S.ink(K.gear, 0x16181a).box(-5.22, 0.72, 0.3, -4.94, 0.92, 0.48).ink(K.paint, 0xb8402c).box(-5.18, 0.92, 0.33, -5.13, 0.94, 0.38).pipe([[-5.15, 0.94, 0.35], [-5.2, 1.08, 0.3], [-5.3, 1.18, 0.15]], 0.01, 4); // prettier-ignore
  S.ink(K.paint, 0x2f5f9a).box(-5.24, 0.72, -0.5, -4.98, 1.06, -0.32).ink(K.gear, 0x16181a).rod([-5.17, 1.06, -0.41], [-5.17, 1.1, -0.41], 0.03, { n: 6, cap: true }); // prettier-ignore
}
// A long-tail: a slim wooden hull with a high stem, cloth over the benches, and at the stern the motor of a car on a pole, with its long shaft in the water
function tail(lod) {
  const S = new Shape(),
    F = [[-5.6, 0.72, 0.6, 0.72, -0.12], [-4, 0.92, 0.76, 0.64, -0.24], [0, 1, 0.82, 0.62, -0.28], [3, 0.86, 0.66, 0.74, -0.24], [4.9, 0.46, 0.3, 1.1, -0.14, 0.35], [6.1, 0.1, 0.05, 1.62, -0.04, 1.3]]; // prettier-ignore
  hull(S, F, { strake: 0.14, bottom: [K.wood, 0x5a3a24], side: [K.wood, WOOD], band: [K.paint, 0xffffff, { slot: 1 }] });
  deck(S, F, 0.16, [K.wood, 0x9a7448], 0.08);
  // sides seen from within
  S.ink(K.wood, 0x9a6b3e);
  for (const s of [1, -1]) for (let i = 0; i + 1 < F.length; i++) { const a = F[i], b = F[i + 1], q = [[along(a, 0.16), 0.16, s * Math.max(0.01, beam(a, 0.16) - 0.06)], [along(b, 0.16), 0.16, s * Math.max(0.01, beam(b, 0.16) - 0.06)], [b[0], b[3], s * Math.max(0.01, b[1] - 0.03)], [a[0], a[3], s * (a[1] - 0.03)]]; S.face(s > 0 ? q.reverse() : q); } // prettier-ignore
  // the stem goes on upwards, with cloths tied round it for luck
  S.ink(K.wood, 0x6e4526).pipe([[4.92, 0.1, 0], [5.3, 0.45, 0], [5.68, 0.9, 0], [6.1, 1.5, 0], [6.75, 2.1, 0], [7.05, 2.6, 0]], 0.075, lod ? 4 : 7); // prettier-ignore
  [0xd8433b, 0xf0c23a, 0x2f8f5b].forEach((c, i) => S.ink(K.curtain, c).rod([6.28 + i * 0.14, 1.66 + i * 0.13, 0], [6.4 + i * 0.14, 1.77 + i * 0.13, 0], 0.13, { n: lod ? 5 : 8 })); // prettier-ignore
  awning(S, -3.5, 2.9, 0.98, 2.12, 0.16, [K.curtain, 0xffffff, { slot: 2 }], { posts: 2.1, floor: 0.6, hem: 0.1, post: [K.wood, 0x7a5030], n: lod ? 4 : 6 }); // prettier-ignore
  // the motor on its pole: shaft and propeller behind, the bar one steers with before it
  S.ink(K.gear, 0x3a3d42).rod([-5.35, 0.66, 0], [-5.35, 1.02, 0], 0.06, { n: 6 });
  if (lod > 1) S.ink(K.gear, 0x4c5154).box(-5.75, 1.02, -0.17, -4.98, 1.46, 0.17);
  else motor(S, lod);
  S.ink(K.steel, 0xb9bcbd).rod([-5.7, 1.14, 0], [-9.3, -0.22, 0], 0.035, { n: 5 });
  S.rod([-4.95, 1.2, 0.05], [-3.85, 1.26, 0.2], 0.022, { n: 5 });
  if (lod < 2) {
    const seats = [{ hip: [-4.3, 0.65, -0.3], f: 1, side: 0, crew: true }]; // who steers is the first
    for (let i = 0; i < 6; i++) {
      const x = -3 + i * 0.98;
      S.ink(K.wood, 0xa87a48).box(x - 0.18, 0.5, -0.86, x + 0.18, 0.55, 0.86);
      if (!lod) S.ink(K.wood, 0x7a5030).box(x - 0.03, 0.16, -0.7, x + 0.03, 0.5, -0.6, 'yY').box(x - 0.03, 0.16, 0.6, x + 0.03, 0.5, 0.7, 'yY'); // prettier-ignore
      for (const s of [1, -1]) seats.push({ hip: [x, 0.65, s * 0.5], f: 1, side: 0 });
    }
    S.ink(K.wood, 0xa87a48).box(-4.5, 0.5, -0.7, -4.1, 0.55, 0.7);
    S.seats = seats;
    // jackets under the cloth, an anchor stone and a coil of rope in the bow
    if (!lod) for (const x of [-2.4, -0.4, 1.6]) S.ink(K.curtain, 0xe2711d).box(x, 1.98, -0.5, x + 0.5, 2.06, 0.5); // prettier-ignore
    S.ink(K.gear, 0xb79a5f).wheel(4.1, 0.24, 0, 0.14, 0.24, { n: 9, hub: 0.1 });
  }
  wake(S, 4.8, 0.9);
  return S;
}
// A pontoon with its roof: where the boats lie. z towards the land; the boat lies at z = 0
export function pier(o) {
  const S = new Shape(),
    L = o.long ?? 11,
    D = 6;
  S.stop(-L, -0.6, 0.1, L, 0.62, D);
  for (const x of [-L - 0.35, L + 0.35]) for (const z of [0.6, D - 0.6]) S.pole(x, z, 0.24, -2, 3);
  S.ink(K.gear, 0x4a4f4c).box(-L, -0.5, 0.15, L, 0.62, D, 'Y');
  S.ink(K.wood, 0x8a6a48).face([[-L, 0.62, D], [L, 0.62, D], [L, 0.62, 0.15], [-L, 0.62, 0.15]], [[D, -L], [D, L], [0, L], [0, -L]]); // prettier-ignore
  S.ink(K.concrete, 0xd8b13a).box(-L, 0.4, 0.1, L, 0.64, 0.18);
  S.put(0, 0, D / 2 + 0.6, 0, () =>
    awning(S, -L + 2, L - 2, 2.3, 3.4, 0.5, [K.paint, o.colour ?? 0x2f6a55], {
      posts: 4,
      floor: 0.62,
      post: [K.gear, 0x44584f],
      hem: 0.18,
    }),
  );
  for (const x of [-L * 0.45, L * 0.45]) S.shine(x, 3.1, D / 2 + 0.6, 1).ink(K.lamp, 0xf4f8ff, { light: 0.6, seed: 3 }).box(x - 0.6, 3.14, D / 2 + 0.55, x + 0.6, 3.2, D / 2 + 0.65); // prettier-ignore
  for (const x of [-L + 3.2, 0.4, L - 4.4]) {
    S.stop(x, 0.62, D - 1.6, x + 2.2, 1.09, D - 1.1);
    S.ink(K.wood, 0xa87a48).box(x, 1.04, D - 1.6, x + 2.2, 1.09, D - 1.1);
    S.ink(K.gear, 0x3a3a38)
      .box(x + 0.1, 0.62, D - 1.55, x + 0.16, 1.04, D - 1.15, 'yY')
      .box(x + 2.04, 0.62, D - 1.55, x + 2.1, 1.04, D - 1.15, 'yY');
  }
  // bollards at the edge, for the rope of the boats (rope.js)
  for (const x of BOLLARDS) (S.pole(x, 0.42, 0.12, DECK, DECK + HIGH + 0.05), S.put(x, DECK, 0.42, 0, () => bollard(S)));
  // piles it slides up and down on, tyres, and the gangway ashore
  for (const x of [-L - 0.35, L + 0.35])
    for (const z of [0.6, D - 0.6]) S.ink(K.concrete, 0x8f8a7e).rod([x, -5, z], [x, 3.0, z], 0.22, { n: 8, cap: true });
  S.ink(K.gear, 0x141414);
  for (let x = -L + 1; x < L; x += 2.2) S.wheel(x, 0.25, -0.04, 0.12, 0.34, { n: 10, hub: 0.16 });
  // ashore over a gangway, or over a jetty where the water is shallow
  const long_ = o.jetty > 15,
    g = long_ ? 9 : o.jetty,
    up = long_ ? Math.max(2, o.up) : o.up;
  if (long_) jetty(S, D + g, D + o.jetty, up, o.up, 2.2);
  S.deck([[-1.3, 0.66, D - 0.4], [1.3, 0.66, D - 0.4], [1.3, up, D + g], [-1.3, up, D + g]], 2); // prettier-ignore
  S.ink(K.floor, 0x7f837d).face([[-1.3, 0.66, D - 0.2], [1.3, 0.66, D - 0.2], [1.3, up, D + g], [-1.3, up, D + g]].reverse()); // prettier-ignore
  S.ink(K.gear, 0x5a615c);
  for (const s of [1, -1]) {
    S.pipe([[s * 1.3, 1.6, D - 0.2], [s * 1.3, up + 0.95, D + g]], 0.03, 5).pipe([[s * 1.3, 0.55, D - 0.2], [s * 1.3, up - 0.1, D + g]], 0.07, 5); // prettier-ignore
    for (let i = 0; i <= 5; i++) S.rod([s * 1.3, 0.62 + ((up - 0.62) * i) / 5, D + (g * i) / 5], [s * 1.3, 1.57 + ((up - 0.62) * i) / 5, D + (g * i) / 5], 0.022, { n: 4 }); // prettier-ignore
  }
  const uv = o.uv,
    w = 3.2,
    h = w / uv[4];
  for (const f of [1, -1]) {
    S.put(0, 2.62, f > 0 ? D - 0.1 : 1.15, f > 0 ? 0 : Math.PI, () => {
      // written on both sides, or it would read backwards from under the roof and from the land
      S.ink(K.gear, 0x44584f).box(-w / 2 - 0.05, -0.05, -0.03, w / 2 + 0.05, h + 0.05, 0.03);
      S.ink(K.text, 0xffffff, { more: 1 });
      for (const k of [1, -1]) S.face([[(-k * w) / 2, 0, k * 0.04], [(k * w) / 2, 0, k * 0.04], [(k * w) / 2, h, k * 0.04], [(-k * w) / 2, h, k * 0.04]], [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]); // prettier-ignore
    });
  }
  S.ink(K.lamp, 0xfff2d8, { light: 0.7, seed: 3 });
  for (const x of [-5, 0, 5]) S.box(x - 0.5, 3.52, D / 2 + 0.5, x + 0.5, 3.58, D / 2 + 0.6);
  return S;
}
// a deck on piles from z0 to z1, up metres above the water, going over into land of height `ground`; w: half its width
function jetty(S, z0, z1, up, ground, w) {
  const n = Math.max(1, Math.round((z1 - z0) / 7)),
    y = (z) => up + (ground + 0.05 - up) * Math.max(0, Math.min(1, (z - (z1 - 14)) / 14));
  for (let i = 0; i < n; i++) {
    const a = z0 + ((z1 - z0) * i) / n,
      b = z0 + ((z1 - z0) * (i + 1)) / n;
    S.deck([[-w, y(a), a], [w, y(a), a], [w, y(b), b], [-w, y(b), b]]); // prettier-ignore
    S.ink(K.concrete, 0xb4ada0, { seed: i });
    S.face([[-w, y(b), b], [w, y(b), b], [w, y(a), a], [-w, y(a), a]], [[-w, b], [w, b], [w, a], [-w, a]]); // prettier-ignore
    for (const k of [1, -1]) {
      const q = [[k * w, y(a) - 0.4, a], [k * w, y(b) - 0.4, b], [k * w, y(b), b], [k * w, y(a), a]]; // prettier-ignore
      S.face(k > 0 ? q.reverse() : q);
      if (i < n - 1 || n === 1) S.rod([k * (w - 0.35), -6, a], [k * (w - 0.35), y(a) - 0.3, a], 0.2, { n: 7 });
      S.ink(K.steel, 0xd4d0c4).rod([k * (w - 0.08), y(a) + 0.95, a], [k * (w - 0.08), y(b) + 0.95, b], 0.03, { n: 5 });
      S.rod([k * (w - 0.08), y(a), a], [k * (w - 0.08), y(a) + 0.95, a], 0.03, { n: 5 }).ink(K.concrete, 0xb4ada0, { seed: i });
    }
    S.box(-w, y(a) - 0.85, a - 0.25, w, y(a) - 0.3, a + 0.25);
    if (i % 4 === 1) {
      S.ink(K.gear, 0x59636a).rod([w - 0.1, y(a), a], [w - 0.1, y(a) + 4.2, a], 0.05, { n: 6 });
      S.ink(K.lamp, 0xfff2d8, { light: 0.6, seed: 3 }).box(w - 0.9, y(a) + 4.16, a - 0.09, w - 0.05, y(a) + 4.26, a + 0.09);
    }
  }
}
// Where a car ferry lets down its ramp: z = 0 at the outer end, towards the land z = o.jetty
export function slip(o) {
  const S = new Shape(),
    w = 5,
    y0 = 1.02,
    n = Math.max(2, Math.round(o.jetty / 8)),
    y = (z) => y0 + (o.up + 0.05 - y0) * Math.min(1, Math.max(0, z / o.jetty));
  for (let i = 0; i < n; i++) {
    const a = (o.jetty * i) / n,
      b = (o.jetty * (i + 1)) / n;
    S.deck([[-w, y(a), a], [w, y(a), a], [w, y(b), b], [-w, y(b), b]]); // prettier-ignore
    S.ink(K.concrete, 0xa59f93, { seed: i });
    S.face([[-w, y(b), b], [w, y(b), b], [w, y(a), a], [-w, y(a), a]], [[-w, b], [w, b], [w, a], [-w, a]]); // prettier-ignore
    for (const k of [1, -1]) {
      const q = [[k * w, y(a) - 0.7, a], [k * w, y(b) - 0.7, b], [k * w, y(b), b], [k * w, y(a), a]]; // prettier-ignore
      S.face(k > 0 ? q.reverse() : q);
      S.rod([k * (w - 0.6), -6, a + 0.4], [k * (w - 0.6), y(a) - 0.5, a + 0.4], 0.32, { n: 8 });
      S.ink(K.paint, i % 2 ? 0xd8b13a : 0xe8e6de).box(
        k * (w - 0.2) - 0.15,
        y(a),
        a,
        k * (w - 0.2) + 0.15,
        y(a) + 0.35,
        b - 0.05,
        'Y',
      );
      S.ink(K.concrete, 0xa59f93, { seed: i });
    }
    S.box(-w, y(a) - 1.2, a, w, y(a) - 0.6, a + 0.6);
  }
  S.face([[-w, y0 - 0.7, 0], [w, y0 - 0.7, 0], [w, y0, 0], [-w, y0, 0]].reverse()); // prettier-ignore
  // dolphins that keep the bow in its place, with tyres
  for (const k of [1, -1])
    for (const z of [-3, -14, -25]) {
      for (const d of [-0.5, 0.5]) S.ink(K.concrete, 0x8f8a7e).rod([k * 8.6, -7, z + d], [k * 8.6, 3.2, z + d], 0.3, { n: 8 });
      S.box(k * 8.6 - 0.7, 3.1, z - 1.1, k * 8.6 + 0.7, 3.8, z + 1.1);
      S.ink(K.gear, 0x141414);
      for (const h of [1.1, 2.1]) S.box(k * 8.1 - 0.16, h - 0.4, z - 0.8, k * 8.1 + 0.16, h + 0.4, z + 0.8);
    }
  // a roof for those on foot, and the name over the way ashore
  S.put(0, y(o.jetty) - 0.62, o.jetty + 4, 0, () => {
    awning(S, w + 0.6, w + 13, 2.6, 3.6, 0.5, [K.paint, 0x2f6a78], { posts: 4, floor: 0.6, post: [K.gear, 0x44584f], hem: 0.2 });
    S.stop(w + 0.6, 0, -2.6, w + 13, 0.68, 2.6);
    S.ink(K.floor, 0x8b8d86).box(w + 0.6, 0, -2.6, w + 13, 0.68, 2.6, 'Y');
    for (const x of [w + 2, w + 6, w + 10])
      S.ink(K.wood, 0xa87a48)
        .box(x, 1.08, -0.3, x + 2.4, 1.13, 0.2)
        .box(x, 1.13, 0.2, x + 2.4, 1.5, 0.25);
    for (const k of [1, -1]) S.ink(K.gear, 0x59636a).box(k * (w + 0.2) - 0.12, 0.2, -0.12, k * (w + 0.2) + 0.12, 5.6, 0.12, 'Y');
    const uv = o.uv,
      l = 3.6,
      h = l / uv[4];
    for (const f of [1, -1])
      S.put(0, 5.3 - h, f * 0.14, f > 0 ? 0 : Math.PI, () => {
        S.ink(K.text, 0xffffff, { more: 1 }).face([[-l / 2, 0, 0], [l / 2, 0, 0], [l / 2, h, 0], [-l / 2, h, 0]], [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]); // prettier-ignore
      });
    S.ink(K.gear, 0x59636a).box(-w - 0.2, 5.4, -0.12, w + 0.2, 5.6, 0.12);
  });
  return S;
}
// long: how the boat lies at its pier; walk: [x0, z0, x1, z1, y]; door: where one steps aboard; draft
export const BOATS = {
  raft: RAFT,
  express: { make: express, half: 15.4, pitch: 31, side: 2.5, floor: 0.72, door: [-13.8, 1.9], walk: [[-14.6, -1.7, -11.6, 1.7, 0.72], [-11.6, -0.26, 8, 0.26, 0.72]] }, // prettier-ignore
  cross: { make: cross, half: 7.2, pitch: 14.6, side: 2.6, floor: 0.7, door: [3.6, 2.1], walk: [[-6.2, -1.7, 4, 1.7, 0.7]] }, // prettier-ignore
  car: { make: car, half: 30, pitch: 62, side: 7.6, floor: 6.15, door: [-20, 5], enter: [-24, 6.55], walk: [[-29, -1, -16.3, 1, 6.15], [-29, -6.9, -28.2, 6.9, 6.15], [-29, 6.2, 16.5, 6.9, 6.15], [-29, -6.9, 16.5, -6.2, 6.15], [14.7, -6.9, 16.6, 6.9, 6.15]] }, // prettier-ignore
  ferry: { make: ferry, half: 16.5, pitch: 33, side: 3.6, floor: 4.32, door: [-14.6, 2.4], walk: [[-15, -2.7, -14.2, 2.7, 4.32], [-15, -0.35, 3, 0.35, 4.32]] }, // prettier-ignore
  tail: { make: tail, half: 5.8, pitch: 13, side: 1, floor: 0.16, door: [3.2, 0.7], walk: [[-3.6, -0.14, 3.9, 0.14, 0.16]] }, // prettier-ignore
  speed: { make: speed, half: 6, pitch: 13, side: 1.9, floor: 0.55, door: [3.2, 1.0], walk: [[-4.4, -0.9, 3.4, 0.9, 0.55]] }, // prettier-ignore
};

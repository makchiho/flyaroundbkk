// Ko Nang Yuan off Ko Tao: three islands of granite joined by sand. Outlines, footbridges, pier, stair, viewpoint and the places of the houses: the open
// map (OpenStreetMap, Overture); the hills: the open heights (rock.js). Boulders, huts, signs and boats are made up.
import { buoys, fleet, kayak, palms, parasol, shack, walkway } from '../andaman.js';
import { bench } from '../kit/parts.js';
import { COPY } from '../kit/mats.js';
import { granite } from '../granite.js';
import { HUTS, place } from './place.js';
import { BRIDGE, EAST, HEAD, NORTH, PIER, SOUTH, STAIR, TOP, WEST_BRIDGE } from './map.js';
export { place };
const { sin, cos, max, min, abs, hypot, round, floor, PI, sign } = Math;
const hash = (i, j) => {
  const s = sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - floor(s);
};
/** round which points the snorkellers swim */
const CORALS = [[52, 214], [68, 228], [80, 216], [46, 240], [70, 244]]; // prettier-ignore
/** the top of the pile at the viewpoint, metres over the sea */
const HIGH = 47.4;
const pow = (v, e) => sign(v) * abs(v) ** e;
/** a boulder as the weather leaves it: a block with all its edges gone. a, b, h: half axes */
export function boulder(g, a, h, b, seed, colour = COPY, fine = [22, 13]) {
  const k = 0.62 + 0.3 * hash(seed, 1), n = g.level === 2 ? 1 : g.level ? 0.6 : 0.36, p = seed * 1.7; // prettier-ignore
  g.ink('rock', colour, { q: 0, age: 0.5 });
  g.sheet((u, v) => {
    const t = u * 2 * PI, f = (v - 0.5) * PI, r = 1 + 0.07 * sin(3 * t + p) * cos(f) + 0.05 * sin(5 * f + 2 * t + p * 2) * cos(f) + 0.06 * sin(2 * t - p) * cos(f); // prettier-ignore
    return [a * r * pow(cos(f), k) * pow(sin(t), k), h * r * pow(sin(f), k * 0.95), b * r * pow(cos(f), k) * pow(cos(t), k)];
  }, round(fine[0] * n), round(fine[1] * n), { wrap: true }); // prettier-ignore
}
/** a line in steps of about `every` metres */
const even = (L, every) => {
  const o = [];
  L.forEach((a, i) => {
    const b = L[i + 1];
    if (!b) return void o.push(a);
    const n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / every));
    for (let k = 0; k < n; k++) o.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  });
  return o;
};
const ease = (Q) => Q.map((p, i) => [p[0], (Q[max(0, i - 1)][1] + 2 * p[1] + Q[min(Q.length - 1, i + 1)][1]) / 4, p[2]]);
/** a hut on posts with a veranda to +z, w by d, under a roof of palm leaves */
function hut(P, g, w, d, seed) {
  const wall = [0x8a6a48, 0x9a7a52, 0x7a6248][seed % 3], y = 0.55, h = 2.5; // prettier-ignore
  g.ink('concrete', undefined, { age: 0.6 });
  for (const x of [-w / 2 + 0.3, w / 2 - 0.3]) for (const z of [-d / 2 + 0.3, 0, d / 2 + 1.5]) g.box(x, -3, z, 0.24, 3 + y, 0.24);
  g.ink('teak', 0x8a7252, { q: 1, age: 0.6 }).box(0, y - 0.12, 0.9, w, 0.16, d + 1.8, { under: true });
  g.ink('teak', wall, { age: 0.5 }).box(0, y, 0, w - 0.3, h, d - 0.2);
  g.ink('teak', 0x4a3522).box(-w * 0.14, y, d / 2 - 0.08, 0.95, 2.05, 0.08);
  g.ink('glass', 0x2a3a3c).box(w * 0.22, y + 0.95, d / 2 - 0.08, 1.2, 0.95, 0.06);
  g.ink('teak', 0x6a5238, { age: 0.6 });
  for (const s of [-1, 1]) {
    g.box(s * (w / 2 - 0.1), y, d / 2 + 1.7, 0.12, h - 0.1, 0.12);
    g.beam([s * (w / 2 - 0.1), y + 0.85, d / 2], [s * (w / 2 - 0.1), y + 0.85, d / 2 + 1.7], 0.075, 0.08);
  }
  g.beam([-w / 2, y + 0.85, d / 2 + 1.7], [-w * 0.32, y + 0.85, d / 2 + 1.7], 0.075, 0.08).beam(
    [w * 0.05, y + 0.85, d / 2 + 1.7],
    [w / 2, y + 0.85, d / 2 + 1.7],
    0.075,
    0.08,
  );
  for (let i = 0; i < 4; i++) g.box(-w * 0.14, y - 0.3 - i * 0.2, d / 2 + 1.95 + i * 0.28, 1.1, 0.12, 0.3, { under: true });
  // the roof: a ridge along x, low eaves in front
  const e = y + h - 0.25, r = y + h + 1.7, X = w / 2 + 0.6, a = -d / 2 - 0.6, b = d / 2 + 2.2, m = 0.4; // prettier-ignore
  g.ink('thatch').quad([-X, e, b], [X, e, b], [X, r, m], [-X, r, m]).quad([X, e, a], [-X, e, a], [-X, r, m], [X, r, m]);
  g.quad([X, e - 0.08, b], [-X, e - 0.08, b], [-X, r - 0.12, m], [X, r - 0.12, m]).quad(
    [-X, e - 0.08, a],
    [X, e - 0.08, a],
    [X, r - 0.12, m],
    [-X, r - 0.12, m],
  );
  g.ink('teak', wall, { age: 0.5 }).both((g) =>
    g.tri([w / 2 - 0.2, e, d / 2 - 0.1], [w / 2 - 0.2, e, -d / 2 + 0.1], [w / 2 - 0.2, r - 0.3, m]),
  );
}
export function* build(P) {
  P.skin({ main: granite() });
  if (P.flat) P.part('sea', { solid: false }, (g) => g.ink('water', 0x35a79c).flat([[-700, -1000], [500, -1000], [500, 700], [-700, 700]], 0)); // prettier-ignore
  const G = P.ground;
  // ---- the rocks at the foot of the islands: five shapes, laid out along the shores of the open map ----
  const heaps = Array.from({ length: 5 }, () => []),
    way = [...even(BRIDGE, 3), ...even(WEST_BRIDGE, 3), ...even(PIER, 3), [60, 163.6], [70, 158], [54, 143]],
    sandy = (x, z) => (x < 100 && x > -42 && z > 118 && z < 262 && !(x > 60 && z > 165)) || (hypot(x + 72, z + 6) < 24) || (hypot(x + 30, z - 262) < 30); // prettier-ignore
  let n = 0;
  yield;
  const shoreRocks = (L, every, far) => {
    for (const [x0, z0] of even([...L, L[0]], every)) {
      const i = n++, a = hash(i, 2) * 2 * PI, o = 5.5 * hash(i, 3), x = x0 + cos(a) * o, z = z0 + sin(a) * o, big = hash(i, 4) ** 2.4; // prettier-ignore
      if (sandy(x, z)) continue;
      const r = (0.8 + 3.4 * big) * far;
      if (way.some((q) => hypot(q[0] - x, q[1] - z) < r * 1.2 + 1.4)) continue;
      heaps[i % 5].push([
        x,
        max(-1.2, G(x, z)) + r * 0.18,
        z,
        hash(i, 5) * 360,
        [r * (0.9 + 0.5 * hash(i, 6)), r * (0.7 + 0.4 * hash(i, 7)), r],
        [0xb09c84, 0xa6937e, 0xb8a48c][i % 3],
      ]);
    }
  };
  shoreRocks(SOUTH, 5.5, 1);
  shoreRocks(EAST, 5.5, 1);
  // and on the bare band under the viewpoint
  for (let i = 0; i < 34; i++) {
    const t = 16 + 104 * hash(i, 11), x = TOP.x + 0.05 * t + (hash(i, 12) - 0.5) * (22 + 0.3 * t), z = TOP.z - t, r = 0.7 + 2.6 * hash(i, 13) ** 2; // prettier-ignore
    if ([...even(STAIR, 3), ...way].every((q) => hypot(q[0] - x, q[1] - z) > r * 1.2 + 1.6))
      heaps[i % 5].push([
        x,
        G(x, z) + r * 0.12,
        z,
        hash(i, 14) * 360,
        [r * 1.25, r * 0.85, r],
        [0xb09c84, 0xa6937e, 0xb8a48c][i % 3],
      ]);
  }
  const met = heaps.map((h) => h.length); // so many of each are met on foot; the rest lies round the northern island
  shoreRocks(NORTH, 11, 1.5);
  heaps.forEach((rows, k) =>
    P.copies('boulders ' + k, { near: 60, far: 1500, close: 14, solid: met[k] }, (g) => boulder(g, 1, 0.8, 1, k + 3), rows),
  );
  // ---- the pile of boulders on the southern island: the largest ones carry those who look ----
  const PILE = [[0, 0, 5.2, 4.4, 3.2, 0, 2], [-6.4, 2.6, 3.6, 3, 2.9, 1.3, 40], [6.6, 1.4, 3.4, 3.2, 2.6, 0.5, 110], [1.6, 6.6, 4.4, 3.6, 3.2, 2.2, 70], [-4.6, 8, 3, 3, 2.6, 1.6, 10], [8.4, 7.2, 2.6, 3, 2.2, -0.6, 60], [-9.6, -2.4, 2.4, 2, 1.6, -2.2, 20], [5.4, -5.4, 2.2, 1.8, 1.4, -2.6, 80], [-3.4, -6.4, 2.4, 1.8, 1.5, -3.2, 130]]; // prettier-ignore
  P.part('pile', { near: 260, close: 40 }, (g) => {
    PILE.forEach(([x, z, a, b, h, up, t], i) =>
      g.at(TOP.x + x, HIGH + up - h, TOP.z + z, t, 1, (g) => {
        boulder(g, a, h, b, i === 0 ? 20 : i + 8, [0xb8a48c, 0xac9880, 0xb4a088][i % 3], [34, 22]);
      }),
    );
  });
  yield;
  // ---- the ways ----
  const lay = (L, w, every, low, over = 0.12) => {
    const Q = even(L, every);
    return ease(Q.map(([x, z], i) => {
      const a = Q[max(0, i - 1)], b = Q[min(Q.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = (-(b[1] - a[1]) / l) * w, v = ((b[0] - a[0]) / l) * w; // prettier-ignore
      return [x, max(low, over + max(G(x, z), G(x + u, z + v), G(x - u, z - v))), z];
    })); // prettier-ignore
  };
  const shore = lay(BRIDGE, 0.8, 3.2, 2.3, 0.35), west = lay(WEST_BRIDGE, 0.8, 3.2, 2.3, 0.35); // prettier-ignore
  shore[0][1] = west[0][1] = G(shore[0][0], shore[0][2]) + 0.12; // both begin on the sand
  const on = {
    w: 1.7,
    mat: 'teak',
    colour: 0x9a8260,
    rail: 'rope',
    piles: 3.2,
    down: (x, z) => G(x, z) - 0.6,
  };
  P.part('footbridge', { near: 150, close: 0 }, (g) => walkway(g, shore.slice(0, 40), on));
  P.part('footbridge, south', { near: 150, close: 0 }, (g) => walkway(g, shore.slice(39), on));
  P.part('footbridge, west', { near: 150, close: 0 }, (g) => walkway(g, west, on));
  const near = shore.reduce((a, q) =>
      hypot(q[0] - STAIR[0][0], q[2] - STAIR[0][1]) < hypot(a[0] - STAIR[0][0], a[2] - STAIR[0][1]) ? q : a,
    ),
    up = lay(STAIR, 0.8, 3, 2.3);
  up[0] = [near[0], near[1], near[2]];
  // its end runs up over the back of the pile
  up.splice(
    up.length - 1,
    1,
    [TOP.x - 7.6, HIGH - 3.1, TOP.z - 4.6],
    [TOP.x - 5.4, HIGH - 1.7, TOP.z - 3.6],
    [TOP.x - 3.2, HIGH - 0.05, TOP.z - 1.6],
  );
  for (let i = 0; i + 1 < up.length; i += 24)
    P.part('stair ' + i, { near: 90, close: 0 }, (g) =>
      walkway(g, up.slice(i, i + 25), {
        w: 1.6,
        mat: 'slabs',
        colour: 0x8f8472,
        rail: 'rope',
        pile: 0,
        thick: 0.6,
        age: 0.7,
      }),
    );
  P.part('pier', { near: 220, close: 0 }, (g) => {
    const o = {
      w: 2.6,
      mat: 'teak',
      colour: 0x9a8260,
      rail: 'rope',
      piles: 3.6,
      down: () => -7,
    };
    walkway(g, [[97.4, G(97.4, 149.8) + 0.1, 149.8], ...PIER.map(([x, z]) => [x, 1.9, z])], o);
    walkway(
      g,
      HEAD.map(([x, z]) => [x, 1.9, z]),
      { ...o, w: 5, rail: 0 },
    );
    g.at(178.6, 1.9, 201.6, 20, 1, (g) => {
      g.ink('teak', 0x5a4028, { age: 0.6 }).both((g) => g.box(1.5, 0, 0, 0.14, 2.9, 0.14));
      for (const [z, t] of [[0.09, 0], [-0.09, 180]]) g.at(0, 1.7, z, t, 1, (g) => P.sign(g, ['เกาะนางยวน', 'KO NANG YUAN'], 3, 1.05, { back: 0x3a2a1a, ink: 0xf2dc9a })); // prettier-ignore
    });
  });
  yield;
  // ---- the eastern island: huts on the slope, restaurant, diving school and bar behind the sand ----
  P.part('beach front', { near: 150, close: 24 }, (g) => {
    const put = (x, z, t, f) => g.at(x, G(x, z), z, t, 1, f);
    put(43.5, 124, 14, (g) =>
      shack(P, g, 'food', {
        w: 11,
        d: 8,
        sign: ['ร้านอาหารริมหาด', 'BEACH RESTAURANT'],
        seed: 4,
        roof: true,
      }),
    );
    put(66, 126, 6, (g) =>
      shack(P, g, 'trip', {
        w: 8,
        d: 6,
        sign: ['โรงเรียนดำน้ำ', 'DIVE SCHOOL'],
        seed: 11,
        roof: true,
      }),
    );
    put(85, 126, -5, (g) =>
      shack(P, g, 'shop', {
        w: 9,
        d: 6,
        sign: ['ของฝากจากเกาะ', 'ISLAND SHOP'],
        seed: 15,
        roof: true,
      }),
    );
    put(4, 141, -28, (g) =>
      shack(P, g, 'bar', {
        w: 6,
        d: 4.4,
        sign: ['บาร์สองทะเล', 'TWO SEAS BAR'],
        seed: 21,
        roof: true,
      }),
    );
    for (const [x, z, t] of [
      [30, 143, 20],
      [22, 146, 20],
      [92, 146, 60],
    ])
      put(x, z, t, (g) => bench(g, 1.8, 'teak', 0x7a5c3e));
    // the two boards everybody passes
    put(-24, 268, 185, (g) => {
      g.ink('teak', 0x5a4028, { age: 0.6 }).both((g) => g.box(1.3, -0.4, 0, 0.14, 2.6, 0.14));
      g.at(0, 1.05, 0.09, 0, 1, (g) =>
        P.sign(g, ['ทางขึ้นจุดชมวิว', 'VIEWPOINT  15 min'], 2.6, 0.95, {
          back: 0x3a2a1a,
          ink: 0xf2dc9a,
        }),
      );
    });
  });
  for (const [name, L] of [['huts', HUTS.slice(0, 9)], ['huts by the bridge', HUTS.slice(9)]])
    P.part(name, { near: 150, close: 24 }, (g) => L.forEach(([x, z, t], i) => g.at(x, G(x, z) + 0.5, z, t, 1, (g) => hut(P, g, 5.4, 4.6, i)))); // prettier-ignore
  const shade = [];
  for (let i = 0; i < 9; i++)
    shade.push([
      8 + i * 7.2,
      G(8 + i * 7.2, 149 - i * 1.3),
      149 - i * 1.3,
      190 + 10 * hash(i, 9),
      1,
      [0xf0e6d2, 0x3f9fa8, 0xf0e6d2, 0xe8a94a][i % 4],
    ]);
  P.copies(
    'parasols',
    { near: 60, far: 700, close: 0, solid: true },
    parasol,
    shade.filter(([x, , z]) => G(x, z) > 0.4),
  );
  palms(
    P,
    [
      [-12, 128],
      [2, 126],
      [20, 138],
      [34, 136],
    ],
    8,
    { seed: 7 },
  );
  palms(
    P,
    [
      [50, 134],
      [76, 130],
      [104, 126],
    ],
    9,
    { seed: 9 },
  );
  // ---- boats ----
  const SPEED = [[146, 224, 110], [130, 212, 100], [204, 140, 20]], TOURS = [[250, 90, 20, 0x2f6fae], [330, 170, 60, 0xf2f0e8], [-190, 210, 340, 0x2f9a62]]; // prettier-ignore
  // each on its rope: from the bow down to an anchor in the sand
  P.part('anchors', { near: 90, close: 0, solid: false }, (g) => {
    if (!g.level) return;
    for (const [rows, bow, h, out] of [
      [SPEED, 4.9, 1.2, 8],
      [TOURS, 8.4, 2, 13],
    ])
      for (const [x, z, a] of rows) {
        const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180), at = (d) => [x + s * d, z + c * d], [ex, ez] = at(bow + out), bed = P.ground(ex, ez); // prettier-ignore
        g.ink('plain', 0xc8bc98, { age: 0.6 }).tube(Array.from({ length: 9 }, (_, i) => { const t = i / 8, [px, pz] = at(bow + out * t); return [px, h + (bed + 0.1 - h) * (1 - (1 - t) ** 1.7), pz, 0.018]; }), 4, { caps: false }); // prettier-ignore
        g.ink('iron', 0x3a3430, { age: 0.9 }).at(ex, bed, ez, a, 1, (g) => { g.tube([[0, 0.12, -0.5, 0.03], [0, 0.05, 0.4, 0.035]], 5); for (const m of [-1, 1]) g.tube([[0, 0.05, 0.4, 0.03], [m * 0.28, 0.1, 0.28, 0.028], [m * 0.42, 0.26, 0.05, 0.02]], 5); }); // prettier-ignore
      }
  });
  fleet(P, 'longtails', 'longtail', [[26, 186, 20, 0x2f7fb8], [40, 192, 14, 0xd8452f], [54, 188, 25, 0x2f9a62], [118, 214, 60, 0xe8b02c], [-74, 150, 200, 0xd8452f], [-84, 172, 190, 0x2f7fb8]], { near: 90 }); // prettier-ignore
  fleet(P, 'speedboats', 'speedboat', SPEED, { near: 110 });
  fleet(P, 'tour boats', 'tourboat', TOURS, { near: 130 });
  buoys(
    P,
    'swimming, east',
    [
      // round the corals, the boats stay outside
      [4, 214],
      [24, 204],
      [64, 200],
      [92, 206],
      [98, 228],
      [84, 250],
      [44, 268],
      [18, 270],
    ],
    4,
  );
  buoys(
    P,
    'swimming, west',
    [
      [-62, 252],
      [-76, 210],
      [-74, 140],
      [-88, 70],
    ],
    4,
  );
  P.copies('kayaks', { near: 60, far: 400, close: 0 }, kayak, Array.from({ length: 7 }, (_, i) => [-26 + i * 1.5, G(-26 + i * 1.5, 128 - i) + 0.1, 128 - i, 40, 1, [0xe8b02c, 0xd8452f, 0x2f7fb8][i % 3]])); // prettier-ignore
  // ---- who is there ----
  const day = [8, 18];
  P.crowd(TOP.x - 1.6, TOP.z + 1.4, 3, 0.9, {
    y: HIGH,
    turn: 180,
    snap: { share: 0.7, hours: day },
    hours: day,
  });
  P.crowd(TOP.x + 2.6, TOP.z + 1.2, 2, 0.7, {
    y: HIGH,
    turn: 200,
    snap: { share: 0.5, hours: day },
    hours: day,
  });
  P.walk(
    up.filter((_, i) => i % 2 === 0 || i === up.length - 1),
    { width: 0.5, perMetre: 0.06, hours: day },
  );
  P.walk(
    shore.filter((_, i) => i % 3 === 0 || i === shore.length - 1),
    { width: 0.6, perMetre: 0.05, hours: day },
  );
  P.walk([[-30, 255], [-24, 225], [-20, 190], [-19, 172], [-21, 140], [-26, 100], [-34, 74], [-50, 36], [-66, 8]].map(([x, z]) => [x, undefined, z]), { width: 5, perMetre: 0.13, hours: [7, 19] }); // prettier-ignore
  P.walk([[-18, 170], [6, 152], [42, 139], [61, 137], [95, 140], [100, 158]].map(([x, z]) => [x, undefined, z]), { width: 2, perMetre: 0.16, hours: [7, 20] }); // prettier-ignore
  P.walk(
    [
      [103, 1.9, 165],
      [113, 1.9, 180],
      [176, 1.9, 203],
    ],
    { width: 1.4, perMetre: 0.12, hours: [7, 19] },
  );
  P.crowd(44, 134, 6, 3, { hours: [7, 21] });
  P.crowd(5, 147, 5, 2.4, { hours: [10, 21] });
  P.crowd(66, 134, 6, 2.6, { hours: [7, 18] });
  for (const [x, z] of [
    [43, 131],
    [66, 132],
    [85, 132],
    [5, 146],
  ])
    P.lamp(x, G(x, z) + 2.5, z, 0.5, 0xffd49a);
  for (const [x, z] of [
    [64, 112],
    [95, 70],
    [133, 71],
    [24, 116],
  ])
    P.lamp(x, G(x, z) + 2.8, z, 0.3, 0xffd49a, { spark: false });
  // faces in the water over the corals of the eastern bay, all day long
  P.here((P) => {
    if (typeof document === 'undefined' || !document.baseURI) return;
    import('../beach/life.js')
      .then((m) =>
        m.set(
          'nang-yuan corals',
          CORALS.map(([x, z]) => {
            const [E, N] = P.site.toCountry(x, z);
            return { as: 'swim', E, N, y: 0, a: 0 };
          }),
        ),
      ) // prettier-ignore
      .catch((e) => console.error('corals', e.message));
  });
  P.sound('water', -20, 0.5, 190, { r: 90 });
  P.sound('birds', 0, 45, 380, { r: 110 });
  P.point({ id: 'three', name: 'All three at once', local: 'จุดชมวิวเกาะนางยวน', x: TOP.x, y: HIGH, z: TOP.z, r: 6, kind: 'view', about: 'The sand runs from the foot of this rock to the other two islands, green water on one side and blue on the other.' }); // prettier-ignore
  P.point({ id: 'bar', name: 'The sand between the seas', local: 'สันทรายเชื่อมเกาะ', x: -20, z: 190, r: 10, kind: 'beach', about: 'At high tide the waves of both sides meet here.' }); // prettier-ignore
  P.point({ id: 'pier', name: 'Boats to Ko Tao', local: 'ท่าเรือเกาะนางยวน', x: 178, y: 1.9, z: 203, r: 6, kind: 'boat', about: 'Longtails and speedboats go over to Mae Hat all day. Bottles and cans stay on the boat: the island asks its guests to bring none.' }); // prettier-ignore
  P.point({ id: 'corals', name: 'The Japanese gardens', local: 'สวนญี่ปุ่น', x: 62, y: 0, z: 222, r: 14, kind: 'view', about: 'Three to eight metres of clear water over corals. Look, do not touch: a head the size of a football is older than most who swim above it.' }); // prettier-ignore
}

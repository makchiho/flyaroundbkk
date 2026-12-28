// Wat Phanan Choeng. Outlines, bearing, wall, gates and the roofed quay: the open map (OpenStreetMap through Overture). The image, 19 m high with its crown and
// 14 m from knee to knee, the two halls before the great one, the hundreds of niches in its walls, the shrine of two storeys with a court: Wikipedia and
// ayutthaya-history.com. That the great image looks east, as the halls before it do, is taken from the plan; heights of the roofs are worked out.
import { square } from '../kit/outline.js';
import { altar as throne, frame, hall, offerings, sala, wall as plain } from '../kit/halls.js';
import { bargeboard, roof } from '../kit/roof.js';
import { buddha } from '../kit/figures.js';
import { bench, lampPost, lantern, precinct } from '../kit/parts.js';
import { COPY } from '../kit/mats.js';
import { flags } from '../ayutthaya/ways.js';
import { alms } from '../ayutthaya/alms.js';
import { apron, asleep, parked, ragged, sellers, shoes, waiting } from '../ayutthaya/fore.js';
import { bread, drape, lives } from './day.js';
import { feed, quay } from './quay.js';
export { place } from './place.js';
const { sin, cos, PI, hypot, abs } = Math;
const F = 1.1, X = 14.6, Z = 20.6, SIDE = 11.4, NAVE = 10, TOP = 20.6; // the great hall: floor, half width and length, height of the outer walls, half width and height of the nave // prettier-ignore
const BIG = [-4.4, -5, -90], IMAGE = -7.6; // where the hall stands, its front to the east (-x); the image in it
const inBig = (x, y, z) => [BIG[0] - z, y, BIG[1] + x]; // from the hall to the place
const TILES = { field: 0xc2602a, border: 'green', age: 0.22 }, W = ['wash', undefined, { age: 0.12, glow: 0.15 }], IN = ['paint', 0x7a1c18, { age: 0.15 }]; // prettier-ignore
const WALKS = [[[3.8, 47], [3.8, 14.6], [-30, 14.6]], [[-30, 14.6], [-55.5, 14.6], [-55.5, -21], [22, -21], [22, 14.6], [3.8, 14.6]], [[-99, -4], [-58, -4]], [[-55.5, -4.6], [-26, -4.6]], [[3.8, 21.6], [-46, 21.6]]]; // prettier-ignore

/** the great hall: a nave as high as the image, on both sides an aisle under a slope of its own */
function* great(g) {
  g.ink('wash', undefined, { age: 0.4 }).courses(square(2 * X + 0.8, 2 * Z + 0.6), [[0.3, 0], [0.3, 0.3], [0, 0.45], [0, F - 0.22], [0.16, F - 0.1], [0.16, F]], { lid: false }); // prettier-ignore
  g.ink('marble', 0x84807a, { age: 0.2 }).flat(square(2 * X + 1, 2 * Z + 0.8), F);
  hall(g, { style: 'central', w: 2 * NAVE, l: 41.6, floor: F, wall: TOP, bays: 8, porch: [1, 0], aisles: 0, open: true, steps: g.level ? 10 : 0, columns: { r: 0.62, kind: g.level ? 'redent' : 'square', mat: 'stencil', colour: 0x7a1814, o: { glow: 0.12 } }, floorMat: ['marble', 0x84807a, { age: 0.2 }], beam: ['lacquer', 0x7a1f14], roof: { laps: 3, front: 2, back: 1, h: 11.4, ...TILES }, altar: false }); // prettier-ignore
  yield;
  g.push().move(0, F, 0);
  for (const s of [1, -1]) {
    g.at(s * X, 0, 0, s * 90, 1, (g) => plain(g, 2 * Z, SIDE, 0.7, Array.from({ length: g.level ? 6 : 0 }, (_, i) => ({ x: (i - 2.5) * 6.4, y: 7.6, w: 1.5, h: 2.4 })), { mat: W[0], colour: W[1], o: W[2], inside: IN })); // prettier-ignore
    g.at(0, 0, s * Z, s > 0 ? 0 : 180, 1, (g) => {
      // three doors towards the east, none behind the image
      const holes = s > 0 ? [{ x: 0, y: 0, w: 4.2, h: 7.4 }, { x: -6.6, y: 0, w: 2.4, h: 4.8 }, { x: 6.6, y: 0, w: 2.4, h: 4.8 }] : []; // prettier-ignore
      plain(g, 2 * NAVE - 0.2, TOP - 0.6, 0.7, holes, { mat: W[0], colour: W[1], o: W[2], inside: IN });
      for (const q of holes) g.at(q.x, 0, 0, 0, 1, (g) => frame(g, q.w, q.h, { crown: 'spire', leaves: 'open', t: 0.7, sill: false }));
      for (const e of [-1, 1]) {
        g.at((e * (X + NAVE)) / 2, 0, 0, 0, 1, (g) => plain(g, X - NAVE + 0.4, SIDE, 0.7, [], { mat: W[0], colour: W[1], o: W[2], inside: IN })); // prettier-ignore
        const P = [[NAVE - 0.2, SIDE], [X, SIDE], [NAVE - 0.2, SIDE + 5.6]].map(([x, y]) => [x * e, y]); // prettier-ignore
        g.ink(...W).plate(e > 0 ? P : P.reverse(), -0.3, 0.6);
      }
    });
  }
  g.pop();
  yield;
  const lap = [NAVE - 0.3, F + SIDE + 6.4, X + 1.5, F + SIDE - 0.5], len = hypot(lap[2] - lap[0], lap[1] - lap[3]), z = Z + 1.1; // prettier-ignore
  g.both((g) => {
    g.ink('tile', TILES.field, { p: 0.46, q: 0, age: 0.25, glow: 0.12 });
    g.quad([lap[2], lap[3], z], [lap[2], lap[3], -z], [lap[0], lap[1], -z], [lap[0], lap[1], z], { U: [[-z, 0], [z, 0], [z, len], [-z, len]], s: [0, 0, 0, len] }); // prettier-ignore
    g.ink('teak', 0x7a1f14, { age: 0.1 }).quad([lap[2], lap[3] - 0.12, -z], [lap[2], lap[3] - 0.12, z], [lap[0], lap[1] - 0.12, z], [lap[0], lap[1] - 0.12, -z], { ao: 0.45 }); // prettier-ignore
    g.ink('wash', undefined, { age: 0.3 }).quad([lap[2], lap[3] - 0.3, z], [lap[2], lap[3] - 0.3, -z], [lap[2], lap[3] + 0.02, -z], [lap[2], lap[3] + 0.02, z]); // prettier-ignore
    // the wall of the nave over the slope
    g.ink(...W).quad([NAVE, lap[1] - 0.2, Z], [NAVE, lap[1] - 0.2, -Z], [NAVE, F + TOP, -Z], [NAVE, F + TOP, Z]);
    g.ink(...IN).quad([NAVE - 0.1, lap[1] - 0.2, -Z], [NAVE - 0.1, lap[1] - 0.2, Z], [NAVE - 0.1, F + TOP, Z], [NAVE - 0.1, F + TOP, -Z]); // prettier-ignore
  });
  for (const a of [0, 180]) g.at(0, 0, 0, a, 1, (g) => g.at(0, 0, z, 0, 1, (g) => g.both((g) => bargeboard(g, lap, 0.55, { comb: 0.8 })))); // prettier-ignore
}
/** what stands before the image: a long table, candles, incense, bowls of marigolds */
function altar(g) {
  g.ink('lacquer', 0x6a1410, { age: 0.15 }).box(0, F, 6.4, 9, 1, 1.3).ink('gold', undefined, { age: 0.2, glow: 0.4 }).box(0, F + 1, 6.4, 9.2, 0.08, 1.45, { under: true }); // prettier-ignore
  if (!g.fine) return;
  for (const x of [-1.6, 1.6]) g.at(x, F + 1.08, 6.4, 0, 1, (g) => {
    g.ink('gold', undefined, { age: 0.2 }).round([[0.16, 0], [0.07, 0.05], [0.07, 0.14], [0.3, 0.25], [0.32, 0.29], [0.18, 0.27]], 16);
    for (let i = 0; i < 9; i++) g.ink('petal', i % 3 ? 0xf0a020 : 0xf6c93a).ball((i < 6 ? 0.18 : 0.08) * sin(i * 1.05), i < 6 ? 0.32 : 0.42, (i < 6 ? 0.18 : 0.08) * cos(i * 1.05), 0.09);
  }); // prettier-ignore
}
/** the cloth let down from the lap of the image over the heads of those who stand before it; 0 is where it leaves the lap */
function cloth(g) {
  g.ink('cloth', 0xd9801c, { age: 0.1, glow: 0.12 });
  g.sheet((u, v) => {
    // out over the table in a long bow, then over raised hands, its end hanging
    const e = Math.max(0, v - 0.9) / 0.1, w = 2.6 + 1.5 * v, z = 13.6 * Math.min(1, v / 0.9) + 0.25 * e; // prettier-ignore
    const y = -3.1 * sin(Math.min(1, v / 0.9) * PI * 0.5) ** 0.7 - 0.55 * sin(Math.min(1, v / 0.9) * PI) - 0.9 * e, rib = 0.09 * sin(u * 24 + v * 5) * (0.4 + v) + 0.22 * sin(v * 15 + u * 4) * v * (1 - e); // prettier-ignore
    return [(u - 0.5) * w, y + rib - 0.5 * (u * 2 - 1) ** 2 * v, z];
  }, 26, 26, { thick: 0.03 }); // prettier-ignore
}
/** a roof as the Chinese build it: tiles in a hollow curve, corners and ridge that sweep up. w along the ridge, d deep, h high */
function swept(g, w, d, h, y, { tile = 0x2f7a4a, sweep = 0.9 } = {}) {
  const f = (u, v, s, o = 0) => { const x = (u * 2 - 1) * (w / 2 + 0.25 * (1 - v)), k = abs(u * 2 - 1) ** 5; return [x * s, y + h * v ** 1.45 + sweep * k * (1 - v * 0.55) + o, (s * d * (1 - v)) / 2]; }; // prettier-ignore
  for (const s of [1, -1]) {
    g.ink('pantile', tile, { age: 0.25, glow: 0.2 }).sheet((u, v) => f(u, v, s), 22, 8);
    if (g.fine) g.ink('lacquer', 0x9a2018, { age: 0.1 }).sheet((u, v) => f(1 - u, v, s, -0.14), 22, 6);
    // the edge of the eaves
    g.ink('gold', undefined, { age: 0.25 }).tube(Array.from({ length: 13 }, (_, i) => [...f(i / 12, 0, s, -0.03), 0.07]), 5);
  }
  g.ink('wash', 0xe6dcc4, { age: 0.3 }).tube(Array.from({ length: 17 }, (_, i) => [...f(i / 16, 1, 1, 0.1), 0.17]), 7);
  // gables
  for (const e of [-1, 1]) {
    const L = Array.from({ length: 9 }, (_, i) => { const v = i / 8, p = f(0.965, v, 1, -0.1); return [p[2], p[1]]; }), P = [...L, ...L.slice(0, -1).reverse().map(([a, b]) => [-a, b])]; // prettier-ignore
    g.at(e * (w / 2 - 0.75), 0, 0, e * 90, 1, (g) => g.ink('paint', 0xc83a28, { age: 0.2 }).plate(P, -0.1, 0.2));
  }
}
/** the shrine of the princess: two storeys, red columns, dragons on the ridge; before it a court with a gate */
function* shrine(g) {
  const red = () => g.ink('lacquer', 0xb02418, { age: 0.12, glow: 0.2 }), H1 = 4, H2 = 3.4; // prettier-ignore
  g.ink('granite', 0xb8b0a4, { age: 0.4 }).box(0, -0.3, 0, 15.4, 0.8, 13.6).box(0, -0.3, 7.2, 5, 0.55, 0.8, {});
  for (const [y, h, b, d] of [[0.5, H1, 13, 9.4], [0.5 + H1 + 1.2, H2, 11.4, 7.6]]) {
    for (const [a, len, off] of [[0, b, d / 2 - 1], [180, b, d / 2], [90, d - 1, b / 2], [-90, d - 1, b / 2]]) // prettier-ignore
      g.at(0, y, a % 180 ? -0.5 : 0, a, 1, (g) => g.at(0, 0, a ? off - (a === 180 ? 0 : 0) : off, 0, 1, (g) => {
        const holes = a === 0 ? [{ x: 0, y: y > 2 ? 0.7 : 0, w: 2.6, h: y > 2 ? 1.9 : 2.9 }, { x: -b * 0.32, y: 0.8, w: 1.5, h: 1.6 }, { x: b * 0.32, y: 0.8, w: 1.5, h: 1.6 }] : a === 180 ? [] : [{ x: 0, y: 0.9, w: 1.5, h: 1.5 }];
        plain(g, len, h, 0.35, holes, { mat: 'paint', colour: 0xded6c4, o: { age: 0.35 }, inside: ['paint', 0xa02a20, { age: 0.1 }] });
        // shutters with a round window of lattice
        if (g.fine) for (const q of holes) for (const e of [-1, 1]) g.ink('lacquer', 0x1f6a48, { age: 0.15 }).box(q.x + e * (q.w * 0.75 + 0.04), q.y, 0.05, q.w * 0.46, q.h, 0.07, { under: true }).ink('gold').box(q.x + e * (q.w * 0.75 + 0.04), q.y + q.h * 0.3, 0.09, q.w * 0.26, q.h * 0.42, 0.03, { under: true });
      })); // prettier-ignore
    red();
    for (const i of [-2, -1, 1, 2]) for (const e of [1, -1]) g.push().move(i * b * 0.235, y - (y > 2 ? 0.6 : 0), e * (d / 2 + 0.9)).round([[0.3, 0], [0.24, 0.16], [0.22, h + (y > 2 ? 0.7 : 0)]], 12).pop(); // prettier-ignore
    g.box(0, y + h - 0.45, d / 2 + 0.9, b + 0.6, 0.42, 0.26, { under: true }).box(0, y + h - 0.45, -d / 2 - 0.9, b + 0.6, 0.42, 0.26, { under: true }); // prettier-ignore
    if (g.fine) for (let i = 0; i < 9; i++) g.ink(i % 2 ? 'gold' : 'lacquer', i % 2 ? undefined : 0x1f6a8a, { age: 0.1 }).box((i - 4) * b * 0.118, y + h - 0.42, d / 2 + 1.05, b * 0.1, 0.34, 0.06, { under: true }); // prettier-ignore
    if (y > 2) swept(g, b + 4, d + 4.4, 3.1, y + h - 0.1, { sweep: 1.1 });
    else {
      swept(g, b + 3.6, d + 4.6, 1.9, y + h - 0.1, { sweep: 0.8 });
      g.ink('teak', 0x5a3018, { age: 0.2 }).box(0, y + h + 0.5, 0, 12, 0.3, 8.4, { under: true });
      red();
      for (const s of [1, -1]) for (let i = -8; i <= 8; i++) g.box(i * 0.74, y + h + 0.8, s * 5, 0.08, 0.85, 0.08);
      for (const s of [1, -1]) g.box(0, y + h + 1.62, s * 5, 12.2, 0.1, 0.16, { under: true });
    }
    yield;
  }
  // two dragons on the ridge with the pearl between them
  const top = 0.5 + H1 + 1.2 + H2 + 3.15;
  g.ink('gold', undefined, { age: 0.1, glow: 0.6 }).ball(0, top + 0.62, 0, 0.32, 0.32, 0.32, 14);
  for (const e of [-1, 1]) {
    g.ink('scales', 0x3a8a6a, { age: 0.1, glow: 0.5 }).tube([[5.4, 0.9, 0.02], [4.7, 0.2, 0.16], [4, 0.7, 0.2], [3.2, 0.25, 0.23], [2.4, 0.75, 0.22], [1.7, 0.4, 0.2], [1.2, 0.85, 0.2], [0.85, 0.72, 0.1]].map(([x, y, r]) => [e * x, top + y, 0, r]), 9, { smooth: 2 }); // prettier-ignore
    if (g.fine) g.ink('gold').tube([[e * 1.3, top + 1, 0.06, 0.05], [e * 1.65, top + 1.4, 0.16, 0.02]], 5).tube([[e * 1.3, top + 1, -0.06, 0.05], [e * 1.65, top + 1.4, -0.16, 0.02]], 5); // prettier-ignore
  }
  // inside, seen through the open door
  if (g.fine) {
    g.ink('lacquer', 0x8a1a14, { age: 0.1 }).box(0, 0.5, -2, 4, 1.1, 1.4);
    g.ink('gold', undefined, { glow: 0.8 }).box(0, 1.6, -2.4, 1.1, 1.5, 0.3).ball(0, 2.5, -2, 0.34, 0.5, 0.3, 10);
  }
}
/** before the gate in the west, where the street comes, and before the one towards the river */
function forecourts(P) {
  apron(P, [-84, 20], [-84, -38.6], { out: 7, seed: 21, gaps: [[22, 26], [30, 40]] });
  apron(P, [34, 36.6], [-39, 38.4], { out: 3.4, seed: 22, gaps: [[28, 32.4]], grass: 0.7 });
  sellers(P, [[-70.4, -8.8, -90, 'flowers'], [-70.4, -12.2, -90, 'incense'], [-70.4, 1.8, -90, 'flowers'], [-70.4, 5.2, -90, 'drinks']], { to: [[-82, -3], [-98, -4.2], [-100.6, -13], [-101, -42]] });
  parked(P, [-80.6, 3.4], 0, 9, 4);
  waiting(P, [[-80.4, -12.6, -78, 0x2a7a4a]]);
  // beside it one that can be driven, and at the landing of the long-tails a boat
  P.here((P) => {
    if (typeof document === 'undefined' || !document.baseURI) return;
    import('../airport/rank.js').then((m) => m.rank(P, { cars: [{ id: 'frog', x: -80.6, z: -16.2, y: P.ground(-80.6, -16.2) + 0.03, turn: -84 }, { id: 'longtail', x: -65.1, z: 54.5, y: -2.08, turn: 74.4 }] })).catch((e) => console.warn('tuk-tuk', e.message)); // prettier-ignore
  });
  asleep(P, [[-74.4, 11.2, 40], [-74.6, -17.6, 200]]);
  P.walk([[-98.6, -4], [-82, -4], [-58, -4.4]], { width: 2, perMetre: 0.16, hours: [6.2, 20] });
  P.crowd(-76.5, -7.6, 4, 1.5, { hours: [7, 19] });
  P.crowd(-75.5, 0.6, 3, 1.2, { hours: [7, 19] });
  // nobody goes up into the great hall with shoes on
  shoes(P, [[-28.3, 0.06, -9.6, -90, 11], [-28.3, 0.06, -3, -90, 9]]);
}
export function build(P) {
  P.flood(0xffc88c, 0.9, 24, 1.8);
  P.part('ground', { near: 260, solid: false }, (g) => {
    P.paving(g, [[-66, -38], [33, -39.6], [31.4, 17.6], [-65.6, 18.8]], { mat: 'slabs', colour: 0xb6ab9a, ink: { age: 0.5 }, lift: 0.04, cell: 12 }); // prettier-ignore
    P.paving(g, [...ragged([-84, 20.4], [-84, -39], 0.9, 5), [-66, -38.6], [-65.6, 20]], { mat: 'concrete', colour: 0xa9a498, ink: { age: 0.6 }, lift: 0.04, cell: 12 }); // prettier-ignore
    P.paving(g, [[-64, 20.4], [34, 19.4], ...ragged([34, 36.6], [-40, 38.4], 0.9, 6), [-62, 34]], { mat: 'slabs', colour: 0xa99c8a, ink: { age: 0.65 }, lift: 0.05, cell: 10 }); // prettier-ignore
  });
  flags(P, 'flagstones', WALKS, 2.6, { seed: 3, wear: 0 });
  // each by itself: only the one close by is drawn in full
  const o = { h: 1.7, t: 0.45, coping: 'tile', tile: 0xb0562c, posts: 5, ink: { age: 0.35 } };
  P.part('wall', { near: 160 }, (g) => {
    precinct(P, g, [[6, 18.7], [32.1, 18.4], [34.1, -40.7], [-67.7, -38.4], [-66.9, -6.2]], o); // prettier-ignore
  });
  P.part('wall by the shrine', { near: 160 }, (g) => {
    precinct(P, g, [[-66.8, -1.4], [-66.4, 19.7], [1.6, 18.8]], o); // prettier-ignore
  });
  for (const [name, x, z, a, w] of [['gate to the river', 3.8, 18.8, 0, 3.6], ['gate to the street', -66.9, -3.8, -90, 4]]) // prettier-ignore
    P.part(name, { near: 180, close: 9 }, (g) =>
      g.at(x, 0, z, a, 1, (g) => {
        g.ink('wash', undefined, { age: 0.25 }).both((g) => g.box(w / 2 + 0.4, -0.3, 0, 0.8, 4.3, 1.4)).box(0, 3.5, 0, w + 1.6, 0.5, 1.2, { under: true }); // prettier-ignore
        g.at(0, 0, 0, 90, 1, (g) => roof(g, { style: 'central', w: 3.4, l: w + 3, y: 4, h: 2.2, laps: 2, front: 1, back: 1, ...TILES }));
        g.at(0, 0, 0, 0, 1, (g) => roof(g, { style: 'central', w: w * 0.8, l: 3.8, y: 4.5, h: 2.2, laps: 1, front: 0, back: 0, ...TILES })); // prettier-ignore
      }));
  // ---- the great hall and its image ----
  P.part('great hall', { near: 420, close: 34 }, function* (g) {
    g.push().move(BIG[0], 0, BIG[1]).turn(BIG[2]); // prettier-ignore
    yield* great(g);
    g.pop();
  });
  P.part('great image', { near: 130, close: 24 }, function* (g) {
    g.push().move(BIG[0], 0, BIG[1]).turn(BIG[2]); // prettier-ignore
    if (g.level) {
      g.push().move(0, F, IMAGE).ink('gold', undefined, { age: 0.3, glow: 0.4 }).courses(square(16.4, 12), [[0.3, 0], [0.3, 0.35], [0, 0.6], [0, 1], [0.35, 1.35], [0.35, 1.6]]).pop(); // prettier-ignore
      yield;
      g.at(0, F + 1.6, IMAGE, 0, 1, (g) => buddha(g, 15.6, { pose: 'earth', skin: 'gold', manner: 'khmer', flame: 1.5, o: { glow: 0.75, age: 0.12 } })); // prettier-ignore
      yield;
      altar(g);
    }
    g.pop();
  });
  // what is laid before the images is small and fine: a thing of its own, drawn to the last petal only from close by
  P.copies('offerings', { near: 22, close: 3.6, far: 60, cast: false }, (g) => offerings(g, 1.9), [...[-3.2, 0, 3.2].map((x) => [...inBig(x, F + 1.08, 6.4), BIG[2]]), [-46, 1.6, 27.6, 0]]); // prettier-ignore
  P.moves('saffron cloth', { at: inBig(0, F + 6, IMAGE + 4.4), far: 90, cast: false }, (g) => g.at(0, 0, 0, BIG[2], 1, cloth), (o, t) => {
    // a breath of wind through the three doors
    o.rotation.x = 0.012 * sin(t * 0.7) + 0.006 * sin(t * 1.9);
    o.scale.set(1, 1 + 0.03 * sin(t * 1.3 + 1), 1 + 0.012 * sin(t * 0.9));
  }); // prettier-ignore
  drape(P, inBig, F, IMAGE, BIG[2]);
  // niches in both walls, hundreds of them, a gilded image in each
  const niches = [];
  for (const s of [-1, 1]) for (let r = 0; r < 5; r++) for (let i = 0; i < 30; i++) niches.push([...inBig(s * (X - 0.73), F + 1.3 + r * 1.2, (i - 14.5) * 1.3), s > 0 ? 180 : 0]); // prettier-ignore
  P.copies('niche', { near: 14, close: 4, far: 70 }, (g) => {
    g.ink('plain', 0x2a0c08, { age: 0.2 }).quad([-0.42, 0, 0.02], [0.42, 0, 0.02], [0.42, 0.72, 0.02], [-0.42, 0.72, 0.02], { ao: 0.5 }).tri([-0.42, 0.72, 0.02], [0.42, 0.72, 0.02], [0, 1.04, 0.02]); // prettier-ignore
    g.ink('gold', undefined, { age: 0.2, glow: 0.7 }).box(0, 0, 0.1, 0.62, 0.1, 0.2);
    if (g.fine) for (const e of [-1, 1]) g.quad([e * 0.44 - 0.03, 0, 0.05], [e * 0.44 + 0.03, 0, 0.05], [e * 0.44 + 0.03, 0.74, 0.05], [e * 0.44 - 0.03, 0.74, 0.05]); // prettier-ignore
    g.tube([[-0.24, 0.15, 0.12, 0.06], [0, 0.15, 0.17, 0.075], [0.24, 0.15, 0.12, 0.06]], 5).round([[0.15, 0.12], [0.17, 0.36], [0.06, 0.48], [0.085, 0.56], [0.075, 0.64], [0.02, 0.7], [0, 0.8]], g.fine ? 9 : 5); // prettier-ignore
  }, niches); // prettier-ignore
  // lanterns in two rows down the nave, and light on the face
  const hang = [-1, 1].flatMap((s) => [16, 11, 6, 1].map((z, i) => [s * 7.6, F + 9.4 + (i % 2) * 1.2, z])).filter(([, , z]) => z > 0); // prettier-ignore
  P.copies('lantern', { near: 40, far: 160 }, (g) => lantern(g.ink('cloth', COPY), 1.1, COPY), hang.map((q, i) => [...inBig(...q), 0, 1, [0xe04028, 0xf0b040][i % 2]])); // prettier-ignore
  for (const q of hang) P.lamp(...inBig(...q), 0.8, 0xffb060, { spark: false });
  for (const [x, y, z, s] of [[-5, 14, 2, 1.3], [5, 14, 2, 1.3], [0, 7, 3, 0.7]]) P.lamp(...inBig(x, F + y, z), s, 0xffd090, { spark: false }); // prettier-ignore
  // ---- the ordination hall and the vihara before it, side by side; long halls in the south ----
  [4.6, -14.2].forEach((z, i) =>
    P.part(`hall ${i}`, { near: 260, close: 17 }, (g) => // (a phone takes six tenths: it must reach to where one arrives)
      g.at(-41.8, 0, z, -90, 1, (g) => hall(g, { style: 'central', w: 11, l: 21.8, floor: 1, wall: 5.4, bays: 6, porch: [1, 1], aisles: 2, front: 2, back: 0, steps: 4, altar: false, walls: W, roof: { ...TILES, front: 2, back: 1 } })))); // prettier-ignore
  // their altars by themselves: every candle of them is there only for who stands before it
  [4.6, -14.2].forEach((z, i) => P.part(`altar ${i}`, { near: 30, close: 4.5 }, (g) => g.at(-41.8, 1, z, -90, 1, (g) => g.at(0, 0, -4.7, 0, 1, (g) => throne(g, 4.62, 3.35))))); // prettier-ignore
  for (const [name, x, l] of [['long hall west', -42, 46], ['long hall east', 8.4, 46]]) // prettier-ignore
    P.part(name, { near: 200, close: 10 }, (g) => {
      g.at(x, 0, -31.2, 90, 1, (g) => hall(g, { style: 'central', w: 11.6, l, floor: 0.5, wall: 4.2, bays: 11, porch: [0, 0], aisles: 0, open: true, steps: 0, altar: false, columns: { r: 0.26, kind: 'square' }, floorMat: ['tiles', 0x9a6a52, { age: 0.3 }], roof: { ...TILES, laps: 2, front: 1, back: 1, h: 4.6 } })); // prettier-ignore
    });
  // ---- towards the river: the shrine, a sala, the quay ----
  P.part('shrine', { near: 240, close: 24 }, function* (g) {
    g.push().move(-46, 0, 29.2);
    yield* shrine(g);
    g.pop();
  });
  P.part('sala', { near: 150, close: 18 }, (g) => g.at(-24.4, 0, 30.4, 0, 1, (g) => sala(g, { w: 10.6, l: 11.4, bays: 3, floor: 0.45, steps: 3, roof: { ...TILES } }))); // prettier-ignore
  for (const [name, x, z, w, l, a] of [['small hall', 16, 26, 4.6, 9, 90], ['small hall by the quay', 28, 28, 7, 10.6, 90]]) // prettier-ignore
    P.part(name, { near: 150, close: 18 }, (g) => void g.at(x, 0, z, a, 1, (g) => sala(g, { w, l, bays: 3, floor: 0.4, steps: 0, wall: 3, roof: { ...TILES } }))); // prettier-ignore
  P.copies('red lantern', { near: 50, far: 260 }, (g) => lantern(g, 0.62, 0xd8301c), [-4.6, -1.6, 1.6, 4.6].map((x) => [-46 + x, 3.7, 29.2 + 5.9]).concat([-9, -3, 3, 9].map((x) => [3.8 + x * 0.32, 3.1, 19.6]))); // prettier-ignore
  for (const x of [-49, -43]) P.lamp(x, 3.6, 35.6, 0.8, 0xff7a40);
  quay(P);
  forecourts(P);
  feed(P);
  bread(P);
  lives(P, inBig, F);
  // before breakfast the monks go out by the gate of the river, and others pass those who kneel in the court
  alms(P, [[-5, 0.1, 12.6, 0]]);
  P.file([3.8, 0.12, 15.4], [3.8, 0.12, 45], 7, { hours: [5.6, 7.1], who: 'monk', gap: 1.7, pace: 0.7 });
  // ---- trees, lamps, people ----
  for (const [k, x, z, h] of [['bodhi', -61, 14, 13], ['bodhi', 27, 10, 12], ['frangipani', 28, -14, 5], ['frangipani', 28, -4, 5.4], ['frangipani', -60, -14, 5], ['mango', -76, 12, 9], ['mango', -76, -16, 9], ['rain', -76, -32, 13], ['frangipani', -8, 24, 5], ['coconut', 40, 44, 11], ['coconut', 64, 46, 12], ['coconut', -34, 42, 11]]) P.tree(k, x, z, h); // prettier-ignore
  const posts = [[-58, 17], [-30, 17], [-8, 17], [14, 17], [24, -22], [-28, -22], [-72, -6.5], [-72, -0.7], [6.4, 30], [6.4, 41], [-60, 38]]; // prettier-ignore
  P.copies('lamp post', { near: 60, far: 400 }, (g) => lampPost(g, 3.2), posts.map(([x, z]) => [x, P.ground(x, z), z])); // prettier-ignore
  for (const [x, z] of posts) P.lamp(x, P.ground(x, z) + 3.2, z, 0.6);
  P.part('incense', { near: 90, close: 10 }, (g) => {
    for (const [x, z] of [[-29, -4.7], [-46, 37.4]]) g.at(x, 0, z, 0, 1, (g) => {
      g.ink('bronze', undefined, { age: 0.35 }).round([[0.42, 0], [0.5, 0.1], [0.3, 0.26], [0.34, 0.4], [0.66, 0.74], [0.7, 0.92], [0.62, 0.9], [0.5, 0.8], [0, 0.78]], 20);
      g.ink('plain', 0xb03a24); if (g.fine) for (let i = 0; i < 26; i++) { const r = 0.4 * ((i * 0.618) % 1) ** 0.5, a = i * 2.4; g.tube([[r * cos(a), 0.78, r * sin(a), 0.006], [r * cos(a) * 1.15, 1.16 + 0.1 * sin(i * 3), r * sin(a) * 1.15, 0.005]], 3); }
    }); // prettier-ignore
    for (const [x, z, a] of [[12, 14.6, 180], [-20, 14.8, 180], [20, 2, -90]]) g.at(x, 0, z + 1.4, a, 1, (g) => bench(g));
  });
  P.smoke([[-29, 1.2, -4.7, 0.8, 2], [-46, 1.2, 37.4, 0.9, 2], [...inBig(0, F + 1.4, 6.4), 0.3, 2]]);
  P.crowd(...[0, 2].map((i) => inBig(0, 0, 14)[i]), 22, 5.4, { y: F, turn: 90, hall: true });
  // the ways of the court belong to the monks at daybreak: nobody walks between them and those who kneel
  const after = [7.15, 5.55]; // prettier-ignore
  P.crowd(3.8, 27, 5, 4, { hours: after });
  P.walk([[3.8, 46], [3.8, 14.6], [-28.6, 14.6], [-28.6, -4.6], [-55.5, -4.6]], { width: 2, perMetre: 0.12, hours: after });
  P.sound('chant', ...inBig(0, 4, 6), { r: 34, gain: 0.6 });
  P.sound('bell', -46, 5, 30, { r: 60, gain: 0.4, every: 50 });
  P.point({ id: 'great-image', name: 'The great image', local: 'หลวงพ่อโต', x: inBig(0, 0, 9)[0], y: F, z: inBig(0, 0, 9)[2], r: 6, kind: 'shrine', about: 'Gilded, 19 metres high. It was here before the city was. On feast days a long saffron cloth is let down from its lap over the heads of all who stand below.' }); // prettier-ignore
  P.point({ id: 'soi-dok-mak', name: 'Shrine of Soi Dok Mak', local: 'ศาลเจ้าแม่สร้อยดอกหมาก', x: -46, y: 0, z: 38, r: 4, kind: 'shrine', about: 'A princess came from China to marry and was kept waiting on her boat. She held her breath until she died; the temple stands where she was burnt, so the story goes.' }); // prettier-ignore
}

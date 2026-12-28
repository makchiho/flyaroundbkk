// Maya Bay on Ko Phi Phi Leh. Outline of the island, beaches, boardwalk, steps, pier and huts from the open map; heights after the survey from
// space, set right by eye (its picture of this island lies a hundred metres too far west). The bay was closed from June 2018 to January 2022.
import { karst, rocks, stone } from '../karst.js';
import { sand, foam, fleet, buoys, walkway, shack, palms, speedboat } from '../andaman.js';
import { prints, litter } from '../andaman-sand.js';
import { taxi } from '../andaman-life.js';
import { bench } from '../kit/parts.js';
import { scatter, inside } from '../kit/grounds.js';
import { place, EAST, WEST, BEACH, FLOOR } from './place.js';
export { place };
const WALK = [[0, 3.5, 461], [14, 3.5, 435], [9, 3.5, 426], [5, 3.5, 371], [25, 3.5, 323], [23, 3.4, 268], [9, 2.4, 222]],
  LOOP = [[23, 3.4, 268], [-12, 3.4, 276], [-48, 3.4, 283], [-66, 2.3, 252]]; // prettier-ignore
export function* build(P) {
  stone(P);
  if (P.flat) P.part('sea', { solid: false }, (g) => g.ink('water', 0x35a79c).flat([[-1400, -1500], [1400, -1500], [1400, 1400], [-1400, 1400]], 0)); // prettier-ignore
  const big = {
    tile: 220,
    cells: [22, 4.4, 2.2],
    near: 420,
    close: 40,
    trees: 10,
    tall: [7, 15],
    notch: 3.4,
    foot: -5,
    crags: 1,
  };
  const east = yield* karst(P, 'east', {
    ...big, plan: EAST, h: 195, seed: 52, lean: 0.07, shoulder: 0.42, round: 0.42, hollow: 1.2,
    peaks: [[20, -900, 195, 260], [10, -1020, 180, 200], [-20, -740, 160, 220], [-190, -580, 146, 210], [-270, -470, 120, 180], [-380, -390, 82, 120], [90, -1240, 92, 180], [220, -1100, 74, 130], [310, -780, 90, 160], [230, -370, 128, 200], [140, -290, 140, 220], [350, -215, 178, 260], [480, -300, 120, 200], [470, -90, 128, 230], [330, 10, 118, 220], [190, 70, 112, 190], [320, 190, 86, 150], [160, 180, 74, 90], [300, 420, 62, 90], [20, -190, 104, 130]],
    fine: [[84, 130, 24]],
  }); // prettier-ignore
  const west = yield* karst(P, 'west', {
    ...big, plan: WEST, h: 134, seed: 57, lean: 0.07, shoulder: 0.5, round: 0.42, hollow: 1.2,
    peaks: [[-165, 372, 134, 190], [-240, 455, 116, 170], [-225, 560, 92, 150], [-300, 260, 98, 170], [-390, 180, 78, 140], [-260, 90, 84, 130], [-135, 720, 52, 90]],
    // the cave of the swifts' nests on the outer side
    cuts: [{ pts: [[-476, 3, 156, 6], [-452, 5, 160, 9], [-428, 6, 166, 6]], rough: 1.4 }],
    fine: [[-128, 240, 24]],
  }); // prettier-ignore
  const [samah] = yield* rocks(P, 'ko sa ma', [{ plan: [[57, 564], [28, 588], [17, 631], [33, 649], [107, 664], [119, 649], [140, 651], [158, 611], [138, 569], [89, 546], [68, 546]], h: 58, seed: 61, lean: 0.05, notch: 3.4, trees: 8, tall: [5, 9], peaks: [[90, 605, 58, 70]] }], { near: 420, close: 40, cells: [12, 3, 1.8] }); // prettier-ignore
  const beach = sand(P, 'sand', BEACH, { y: 1.76, soft: 34, colour: 0xf4ecda, cell: 3, land: true });
  const land = (x, z) => Math.max(beach(x, z), east.f(x, 0, z), west.f(x, 0, z));
  foam(P, 'surf', land, [-220, -140, 110, 270], { cell: 3, wide: 1.4, sand: beach });
  sharks(P, beach);
  // feet have come over the sand from the boardwalk to the rope and along it; the trees and the last tide have left something too
  prints(P, 'footprints', [[[-48, 262], [-28, 226], [-12, 192]], [[-44, 262], [-6, 216], [6, 180]], [[-30, 240], [2, 205], [30, 160]], [[-12, 190], [12, 174], [36, 148], [52, 124]], [[-58, 216], [-34, 204], [-10, 190]], [[1, 209], [-3, 200], [-9, 191]], [[20, 214], [5, 204], [-14, 208], [-34, 214]], [[2, 206], [14, 190], [24, 168]]], { y: beach, colour: 0xbcad90 }); // prettier-ignore
  litter(P, 'leaves', [[-96, 252], [-60, 252], [-12, 228], [34, 200], [66, 170], [82, 124]], { y: beach, w: 9, n: 4 });
  litter(P, 'tide', [[-112, 224], [-72, 207], [-34, 190], [-6, 175], [14, 158], [42, 124], [64, 98]], { y: beach, w: 2.4, n: 3, leaves: 0.25, seed: 4 }); // prettier-ignore
  litter(P, 'more', [[-40, 236], [0, 208], [44, 170]], { y: beach, w: 12, n: 8, leaves: 0.4, seed: 7 });
  // the low shore at the back, broken rock
  const shore = yield* rocks(P, 'shore', [[48, 478, 3], [66, 473, 2.6], [92, 466, 3.2], [118, 459, 2.8], [146, 450, 3.4], [168, 438, 3]].map(([x, z, h], i) => ({ plan: Array.from({ length: 9 }, (_, k) => [x + (9 + 5 * Math.sin(i * 3 + k * 2)) * Math.cos(k * 0.698) * 1.3, z + (5 + 2 * Math.cos(i * 5 + k * 3)) * Math.sin(k * 0.698)]), h: h * 0.9, seed: 70 + i, notch: 0, rough: 1, lean: -0.12, hollow: 0, trees: 5, tall: [3, 6] })), { near: 160, close: 26, cells: [3, 1, 0.5] }); // prettier-ignore
  foam(P, 'surf behind', (x, z) => Math.max(samah.f(x, 0, z), west.f(x, 0, z), east.f(x, 0, z), ...shore.map((F) => F.f(x, 0, z))), [-60, 420, 280, 680], { cell: 3, wide: 1.2 }); // prettier-ignore
  // ---- the way in from behind: floating pier, stair, boardwalk ----
  P.part('pier', { near: 200 }, (g) => {
    walkway(g, [[-1, 3.5, 459], [5, 2.2, 467], [13, 0.75, 479]], { w: 2.6, mat: 'teak', colour: 0x8a7a62, rail: 'steel', down: () => -3, piles: 4 });
    // cubes of plastic, held by posts; the deck rides on the tide
    const deck = (x, z, w, d, turn) =>
      g.at(x, 0, z, turn, 1, (g) => {
        g.ink('plain', 0x4f7f9c).box(0, -0.25, 0, w, 0.55, d);
        g.ink('teak', 0xa89a80, { q: 1, age: 0.5 }).box(0, 0.3, 0, w, 0.3, d);
        if (g.fine) g.ink('metal', 0xb8b8b0).both((g) => { for (let k = -1; k <= 1; k++) g.tube([[w / 2 + 0.12, -4, k * (d / 2 - 1), 0.13], [w / 2 + 0.12, 2.6, k * (d / 2 - 1), 0.13]], 7); }); // prettier-ignore
      }); // prettier-ignore
    deck(22, 494, 3.2, 34, 31);
    deck(44, 516, 4.2, 44, 62);
    deck(12, 516, 4.2, 30, 100);
    g.at(1, 3.4, 455, 20, 1, (g) => {
      g.ink('teak', 0x6a4a30).both((g) => g.box(1.6, 0, 0, 0.14, 2.4, 0.14));
      g.push().move(0, 1.2, 0.1);
      P.sign(g, ['อ่าวโละซะมะ', 'LOH SAMAH BAY', 'Hat Noppharat Thara–Mu Ko Phi Phi National Park'], 3.2, 1.15, { back: 0x4a3018, ink: 0xf2dc9a });
      g.pop();
    });
  }); // prettier-ignore
  // in squares of 50 m, so that only what is in view is drawn, and only what is at hand finely
  const square = (x, z) => Math.floor(x / 50) + ' ' + Math.floor(z / 50), squares = new Set(); // prettier-ignore
  for (const L of [WALK, LOOP]) L.slice(1).forEach(([x, , z], i) => { const [a, , b] = L[i], n = Math.ceil(Math.hypot(x - a, z - b)); for (let k = 0; k <= n; k++) squares.add(square(a + ((x - a) * k) / n, b + ((z - b) * k) / n)); }); // prettier-ignore
  for (const q of squares)
    P.part('boardwalk ' + q, { near: 160 }, (g) => {
      const on = { w: 2, mat: 'teak', colour: 0x9a8a70, rail: 'rope', down: () => 2.8, piles: 2.4, pile: 0.16, only: (x, z) => square(x, z) === q };
      walkway(g, WALK, on);
      walkway(g, LOOP, on);
    });
  P.part('huts', { near: 170 }, (g) => {
    const at = (x, z, a, kind, sign, w = 6) => g.at(x, 3.3, z, a, 1, (g) => shack(P, g, kind, { w, d: 4.4, sign, seed: Math.round(x + z), roof: true }));
    at(15, 377, -90, 'trip', ['ห้องน้ำ', 'TOILETS'], 7);
    at(15, 389, -90, 'trip', ['ห้องน้ำ', 'TOILETS'], 7);
    at(-10, 401, 90, 'bar', ['น้ำผลไม้ปั่น', 'FRUIT SHAKES'], 6);
    at(-44, 267, 0, 'trip', ['ที่ทำการอุทยาน', 'PARK RANGERS'], 6);
    for (const [x, z, a] of [[-62, 259, 180], [-1, 318, 60], [-8, 392, 90], [-4, 396, 90]]) g.at(x, x < -50 ? 2 : 3.3, z, a, 1, (g) => bench(g, 1.8, 'teak'));
    // the name of the bay, where everybody stops for a picture
    g.at(-66, 1.9, 247, 168, 1, (g) => {
      g.ink('rock', 0xa8a294).loft([[1, -0.4], [1.04, 0.3], [0.9, 1.1], [0.7, 1.3]], [[2.1, 0.5], [-1.9, 0.55], [-2.2, -0.4], [2.0, -0.5]]);
      g.push().move(0, 0.25, 0.6);
      P.sign(g, ['อ่าวมาหยา', 'MAYA BAY'], 2.9, 0.85, { back: 0x3a2a1c, ink: 0xffffff });
      g.pop();
    });
    // posts with a rope along the water: feet only, no swimming
    const L = [[-104, 226], [-70, 213], [-33, 196], [-8, 182], [14, 165], [38, 138], [60, 110], [76, 94]], y = (x, z) => beach(x, z); // prettier-ignore
    g.ink('teak', 0x8a7a60);
    if (g.fine) for (const [x, z] of L) g.box(x, y(x, z) - 0.3, z, 0.1, 1.3, 0.1);
    g.ink('rope').tube(L.flatMap(([x, z], i) => { const n = L[i + 1]; return n ? [[x, y(x, z) + 0.9, z, 0.02], [(x + n[0]) / 2, (y(x, z) + y(...n)) / 2 + 0.55, (z + n[1]) / 2, 0.02]] : [[x, y(x, z) + 0.9, z, 0.02]]; }), 4); // prettier-ignore
  }); // prettier-ignore
  // ---- boats: at the pier behind, and as far as they may come from the sea ----
  fleet(P, 'speedboats', 'speedboat', [[30, 484, 211], [6, 526, 10], [-250, -70, 100]], { near: 110 }); // prettier-ignore
  fleet(P, 'longtails', 'longtail', [[14, 527, 190], [22, 532, 185], [-258, -140, 110], [160, -560, 20], [180, -640, 190], [190, -500, 90]]); // prettier-ignore
  fleet(
    P,
    'tour boats',
    'tourboat',
    [
      [-330, -110, 70],
    ],
    { near: 200, far: 2600 },
  );
  buoys(
    P,
    'line',
    [
      [-206, 40],
      [-120, 10],
      [-30, -40],
      [14, -98],
    ],
    5,
    0xe8641e,
  );
  // ---- wood on the flat ground, palms at its edge ----
  const free = (x, z) => ![...WALK, ...LOOP].some(([a, , b], i, L) => { const n = L[i + 1]; if (!n) return false; const t = Math.max(0, Math.min(1, ((x - a) * (n[0] - a) + (z - b) * (n[2] - b)) / ((n[0] - a) ** 2 + (n[2] - b) ** 2 || 1))); return Math.hypot(x - a - (n[0] - a) * t, z - b - (n[2] - b) * t) < 4; }) && Math.hypot(x - 17, z - 383) > 14 && Math.hypot(x + 12, z - 401) > 8 && Math.hypot(x + 44, z - 266) > 8; // prettier-ignore
  const open = (x, z) => free(x, z) && east.f(x, 6, z) < 0 && west.f(x, 6, z) < 0,
    byBeach = (x, z) => [[6, 0], [-6, 0], [0, 6], [0, -6], [0, 0]].some(([a, b]) => inside(BEACH, x + a, z + b)); // prettier-ignore
  // high crowns of a beach wood close over the boardwalk, sea hibiscus and screw pines stand in their shade and along the sand
  scatter(P, FLOOR, 8, (x, z, r, dice) => P.tree(['fig', 'angsana', 'jungle2', 'jungle1', 'tamarind', 'coconut'][Math.floor(r * 6)], x, z, 9 + 7 * dice(), { y: 3.1, lamp: 0, roots: true }), { seed: 5, keep: (x, z) => open(x, z) && !byBeach(x, z) }); // prettier-ignore
  scatter(P, FLOOR, 6.5, (x, z, r, dice) => P.tree(byBeach(x, z) ? (r < 0.5 ? 'pandan' : 'hibiscus') : ['hibiscus', 'young', 'young', 'pandan'][Math.floor(r * 4)], x, z, 2.2 + 2.6 * dice(), { y: 3.1, lamp: 0, roots: true }), { seed: 8, keep: (x, z) => open(x, z) && !inside(BEACH, x, z) }); // prettier-ignore
  palms(
    P,
    [
      [-104, 250],
      [-70, 254],
      [-10, 232],
      [40, 203],
      [72, 172],
      [86, 120],
    ],
    9,
    { y: beach, h: [7, 13], seed: 6 },
  );
  // ---- life ----
  // Nobody sleeps on this island. At half past six the first boat comes round to the back; by nine the pier is full, at five all have gone.
  const planks = (x, z) => (z > 479 ? 0.6 : z > 467 ? 0.75 + ((479 - z) / 12) * 1.45 : z > 459 ? 2.2 + ((467 - z) / 8) * 1.3 : 3.5),
    way = [[60, 522.6], [44, 516], [31, 508], [13.6, 480], [5, 467], [-0.5, 459.5], [14, 435], [9, 426], [8, 412]], // prettier-ignore
    come = { model: (g) => speedboat(g, 10, 0x2f7fb8), land: planks, up: way, stay: 90 };
  taxi(P, 'first boat', { ...come, at: [69.4, 522.6], turn: 262, sea: [560, 640], off: 45, seed: 4, hours: [6.5, 16.5] });
  taxi(P, 'next boat', { ...come, at: [47, 502.5], turn: 332, sea: [600, 610], back: 14, off: 190, seed: 7, hours: [7.6, 16.5], up: way.slice(1) }); // prettier-ignore
  const late = [[38, 530, 330, 1, 0xd8452f, 8.2], [48, 535, 335, 1, 0x2f7fb8, 8.6], [102, 512, 74, 1, 0x2f9a62, 9], [122, 520, 60, 1, 0xe8a020, 9.4]], // prettier-ignore
    day = P.copies('day boats', { near: 90, far: 1600, close: 0 }, speedboat, late.map(([x, z, a, s, c]) => [x, -30, z, a, s, c])); // prettier-ignore
  P.tick?.((dt, eye, time, hour) => {
    if (Math.hypot(eye.x - 60, eye.z - 510) > 1700) return;
    late.forEach(([x, z, a, , , from], i) => {
      const there = hour >= from && hour < 16.2 + i * 0.1;
      day.set?.(i, [x, there ? 0.05 * Math.sin(time * 1.1 + i * 2) : -30, z, a + 1.5 * Math.sin(time * 0.31 + i)]);
    });
  });
  const by = { who: 'beach', hours: [8.4, 16.4] };
  P.crowd(-1, 408, 6, 4, { y: 3.4, ...by });
  P.crowd(38, 513, 4, 2, { y: 0.62, ...by });
  P.walk(WALK, { width: 1.3, perMetre: 0.02, who: 'beach', hours: [6.8, 8.4] });
  P.walk(WALK, { width: 1.3, perMetre: 0.12, ...by });
  P.walk(LOOP, { width: 1.3, perMetre: 0.09, ...by });
  // on the sand: the first two of the morning have it to themselves; later they stand along the rope with their phones
  P.crowd(-24, 201, 2, 0.8, { y: beach(-24, 201), turn: 160, who: 'beach', hours: [6.8, 8.4], snap: { share: 0.5 } });
  for (const [x, z, n] of [[-92, 226, 4], [-60, 213, 5], [-36, 201, 6], [-10, 187, 4], [18, 167, 6], [44, 139, 4], [68, 112, 3]]) P.crowd(x, z, n, 2.4, { y: beach(x, z), ...by, snap: { share: 0.4 } }); // prettier-ignore
  P.walk([[-90, beach(-90, 236), 236], [-20, beach(-20, 212), 212], [40, beach(40, 174), 174], [74, beach(74, 116), 116]], { width: 6, perMetre: 0.1, ...by }); // prettier-ignore
  P.crowd(-45, 262.4, 2, 1.2, { y: 3.3, turn: 180, hours: [6, 18], who: 'guard' }); // the rangers
  P.lamp(10, 6, 381, 0.35);
  P.lamp(-4, 6, 401, 0.35);
  P.lamp(6, 5, 465, 0.4);
  P.sound('water', -20, 0.5, 190, { r: 90 });
  P.sound('water', 20, 0.5, 490, { r: 60 });
  P.sound('birds', 10, 14, 340, { r: 110 });
  P.point({ id: 'bay', name: 'Maya Beach', local: 'หาดมาหยา', x: 0, y: 1.9, z: 205, r: 7, kind: 'beach', about: 'Two hundred and fifty metres of coral sand. In 2018 as many as five thousand people a day stood here; then nobody until January 2022. Young blacktip sharks swim again in water that hardly covers them.' }); // prettier-ignore
  P.point({ id: 'pier', name: 'Loh Samah pier', local: 'ท่าเรืออ่าวโละซะมะ', x: 30, y: 0.7, z: 505, r: 6, kind: 'boat', about: 'A floating pier at the back of the island: since the bay opened again no boat may come in from the front.' }); // prettier-ignore
  P.point({ id: 'walk', name: 'Boardwalk', local: 'ทางเดินไม้', x: 24, y: 3.5, z: 300, r: 4, kind: 'view', about: 'Planks keep the feet of the visitors off the roots.' }); // prettier-ignore
}

// Young blacktip sharks have come back to the shallows: they patrol the edge of the sand in water one could stand in, bronze above, white below,
// the tip of every fin black. The tail beats by itself (a second set of copies), the harder the faster they turn.
function sharks(P, sand) {
  const DEEP = [-0.5, -0.8, -1.1];
  // where the water is so deep, from one end of the beach to the other
  const lines = DEEP.map((deep) => Array.from({ length: 23 }, (_, i) => {
    const t = i / 22, x = -96 + 158 * t, z = 224 - 118 * t * (0.45 + 0.55 * t); // on the dry sand
    let a = 0;
    while (a < 60 && sand(x - 0.45 * a, z - 0.89 * a) > deep) a += 0.5;
    return [x - 0.45 * a, z - 0.89 * a];
  })); // prettier-ignore
  const spot = (L, u) => { const s = Math.max(0, Math.min(21.999, u * 22)), i = Math.floor(s), f = s - i; return [L[i][0] + (L[i + 1][0] - L[i][0]) * f, L[i][1] + (L[i + 1][1] - L[i][1]) * f]; }; // prettier-ignore
  const BACK = 0x3d382c, PALE = 0xd9d4c4, TIP = 0x15140f; // prettier-ignore
  // half width and heights of the body, from the snout (z .5) to the root of the tail (z -.22), for one a metre long
  const R = [[0.5, 0.012, 0.012, 0.008], [0.47, 0.034, 0.024, 0.014], [0.4, 0.052, 0.042, 0.032], [0.28, 0.066, 0.064, 0.05], [0.14, 0.07, 0.072, 0.056], [0, 0.06, 0.062, 0.048], [-0.12, 0.044, 0.046, 0.034], [-0.22, 0.03, 0.03, 0.024]]; // prettier-ignore
  const T = [[0, 0.03, 0.03, 0.024], [-0.08, 0.02, 0.021, 0.017], [-0.16, 0.011, 0.014, 0.011]];
  const skin = (g, S) => {
    const n = S.length - 1,
      ring = (a) => (u, v) => {
        const i = Math.min(n - 1, Math.floor(u * n)), f = u * n - i, [z, w, up, dn] = S[i].map((q, k) => q + (S[i + 1][k] - q) * f), b = a + v * Math.PI; // prettier-ignore
        return [w * Math.cos(b), Math.sin(b) * (Math.sin(b) > 0 ? up : dn), z];
      };
    g.ink('plain', BACK).sheet(ring(0), n * 2, 6);
    g.ink('plain', PALE).sheet(ring(Math.PI), n * 2, 5);
  };
  // a fin with a black tip: root front, root back, tip, seen from both sides
  const fin = (g, a, b, c, tip = 0.3) => {
    const to = (p) => p.map((v, k) => c[k] + (v - c[k]) * tip), p = to(a), q = to(b); // prettier-ignore
    for (const [A, B, C, D] of [[a, b, q, p], [b, a, p, q]]) g.ink('plain', BACK).quad(A, B, C, D);
    g.ink('plain', TIP).tri(p, q, c).tri(q, p, c);
  };
  const o = { near: 45, far: 260, close: 0, cast: false },
    N = 8,
    rows = Array.from({ length: N }, (_, i) => [0, -30, 170 - i, 0, 0.95 + 0.09 * ((i * 5) % 8)]);
  const body = P.copies('sharks', o, (g) => {
    skin(g, R);
    fin(g, [0, 0.055, 0.16], [0, 0.05, 0.02], [0, 0.185, 0.015], 0.36);
    fin(g, [0, 0.03, -0.17], [0, 0.026, -0.22], [0, 0.07, -0.235]);
    for (const s of [-1, 1]) fin(g, [s * 0.055, -0.02, 0.24], [s * 0.055, -0.022, 0.13], [s * 0.22, -0.06, 0.08], 0.2);
  }, rows); // prettier-ignore
  const tail = P.copies('shark tails', o, (g) => {
    skin(g, T);
    fin(g, [0, 0.014, -0.13], [0, -0.004, -0.175], [0, 0.155, -0.29], 0.25);
    fin(g, [0, 0.002, -0.14], [0, -0.004, -0.18], [0, -0.075, -0.215], 0.35);
  }, rows); // prettier-ignore
  const where = (i, time) => {
    // two wander together, the others alone; each turns before the rocks at the end of the sand
    const s = time * (0.019 + 0.0026 * (i >> 1)) + (i >> 1) * 1.7 + (i % 2) * 0.055, [x, z] = spot(lines[i % 3], 0.5 + 0.47 * Math.sin(s)), w = Math.sin(time * 0.17 + i * 2.1); // prettier-ignore
    return [x + 1.1 * w * 0.45, z + 1.1 * w * 0.89];
  };
  P.tick?.((dt, eye, time) => {
    if (Math.hypot(eye.x + 10, eye.z - 170) > 260) return;
    for (let i = 0; i < N; i++) {
      const [x, z] = where(i, time), [X, Z] = where(i, time + 0.4), k = rows[i][4], beat = Math.sin(time * 5.2 + i * 1.9), // prettier-ignore
        a = (Math.atan2(X - x, Z - z) * 180) / Math.PI + 3.5 * beat, b = (a * Math.PI) / 180, y = Math.max(DEEP[i % 3] + 0.12, -0.2 - 0.05 * (i % 3)); // prettier-ignore
      body.set?.(i, [x, y, z, a, k]);
      tail.set?.(i, [x - Math.sin(b) * 0.22 * k, y, z - Math.cos(b) * 0.22 * k, a + 17 * Math.sin(time * 5.2 + i * 1.9 - 1.1), k]);
    }
  });
}

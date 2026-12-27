// Maya Bay on Ko Phi Phi Leh. Outline of the island, beaches, boardwalk, steps, pier and huts from the open map; heights after the survey from
// space, set right by eye (its picture of this island lies a hundred metres too far west). The bay was closed from June 2018 to January 2022.
import { karst, rocks, stone } from '../karst.js';
import { sand, foam, fleet, buoys, walkway, shack, palms } from '../andaman.js';
import { bench } from '../kit/parts.js';
import { scatter } from '../kit/grounds.js';
import { place, EAST, WEST, BEACH, FLOOR } from './place.js';
export { place };
const WALK = [[0, 3.5, 461], [14, 3.5, 435], [9, 3.5, 426], [5, 3.5, 371], [25, 3.5, 323], [23, 3.4, 268], [9, 2.4, 222]],
  LOOP = [[23, 3.4, 268], [-12, 3.4, 276], [-48, 3.4, 283], [-66, 2.3, 252]]; // prettier-ignore
export function* build(P) {
  stone(P);
  if (P.flat) P.part('sea', { solid: false }, (g) => g.ink('water', 0x35a79c).flat([[-1400, -1500], [1400, -1500], [1400, 1400], [-1400, 1400]], 0)); // prettier-ignore
  // young blacktip sharks have come back to the shallows
  const fish = P.copies('sharks', { near: 50, far: 260, close: 0 }, (g) => {
    g.ink('plain', 0x8a8474).ball(0, 0, 0, 0.11, 0.1, 0.55, 9);
    g.tri([0, 0.06, 0.12], [0, 0.06, -0.14], [0, 0.3, -0.1]).tri([0, 0.06, -0.14], [0, 0.06, 0.12], [0, 0.3, -0.1]);
    g.ink('plain', 0x1c1c1e).tri([0.004, 0.24, -0.05], [0.004, 0.24, -0.12], [0, 0.31, -0.1]).tri([-0.004, 0.24, -0.12], [-0.004, 0.24, -0.05], [0, 0.31, -0.1]);
    g.ink('plain', 0x8a8474).both((g) => g.tri([0.06, 0, 0.2], [0.38, -0.05, 0.02], [0.06, 0, 0.02]).tri([0.06, 0, 0.02], [0.38, -0.05, 0.02], [0.06, 0, 0.2]));
    g.tri([0, 0, -0.45], [0, 0.26, -0.78], [0, -0.1, -0.68]).tri([0, -0.1, -0.68], [0, 0.26, -0.78], [0, 0, -0.45]);
  }, Array.from({ length: 5 }, (_, i) => [-20 + i * 9, -0.2, 160 - i * 9, 0])); // prettier-ignore
  P.tick?.((dt, eye, time) => {
    if (Math.hypot(eye.x, eye.z - 150) > 200) return;
    for (let i = 0; i < 5; i++) {
      // to and fro along the beach, a few metres out
      const s = time * (0.05 + 0.007 * i) + i * 1.3, u = 0.5 + 0.42 * Math.sin(s), v = 0.42 * Math.cos(s), x = -110 + 190 * u, z = 214 - 126 * u * (0.45 + 0.55 * u) - 9 - 3 * Math.sin(time * 0.21 + i * 2); // prettier-ignore
      fish.set?.(i, [x, -0.21, z, v > 0 ? 122 + 6 * Math.sin(time * 5 + i) : -58 + 6 * Math.sin(time * 5 + i)]);
    }
  });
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
  // the low shore at the back, broken rock
  const shore = yield* rocks(P, 'shore', [[24, 484, 3.4], [44, 480, 3], [66, 473, 2.6], [92, 466, 3.2], [118, 459, 2.8], [146, 450, 3.4], [168, 438, 3], [-6, 484, 4]].map(([x, z, h], i) => ({ plan: Array.from({ length: 9 }, (_, k) => [x + (9 + 5 * Math.sin(i * 3 + k * 2)) * Math.cos(k * 0.698) * 1.3, z + (5 + 2 * Math.cos(i * 5 + k * 3)) * Math.sin(k * 0.698)]), h, seed: 70 + i, notch: 0.8, rough: 0.8, trees: 5, tall: [3, 6] })), { near: 160, close: 26, cells: [3, 1, 0.5] }); // prettier-ignore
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
  P.part('boardwalk', { near: 160 }, (g) => {
    const on = { w: 2, mat: 'teak', colour: 0x9a8a70, rail: 'rope', down: () => 2.8, piles: 2.4, pile: 0.16 };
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
  fleet(P, 'speedboats', 'speedboat', [[30, 484, 211], [54, 505, 150], [62, 510, 155], [38, 530, 330], [48, 535, 335], [6, 526, 10], [84, 520, 80], [-250, -70, 100], [-244, -112, 80]], { near: 110 }); // prettier-ignore
  fleet(P, 'longtails', 'longtail', [[14, 527, 190], [22, 532, 185], [72, 528, 130], [100, 500, 40], [120, 520, 60], [-258, -140, 110], [160, -560, 20], [180, -640, 190], [190, -500, 90]]); // prettier-ignore
  fleet(
    P,
    'tour boats',
    'tourboat',
    [
      [-330, -110, 70],
      [170, 540, 100],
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
  const free = (x, z) => ![...WALK, ...LOOP].some(([a, , b], i, L) => { const n = L[i + 1]; if (!n) return false; const t = Math.max(0, Math.min(1, ((x - a) * (n[0] - a) + (z - b) * (n[2] - b)) / ((n[0] - a) ** 2 + (n[2] - b) ** 2 || 1))); return Math.hypot(x - a - (n[0] - a) * t, z - b - (n[2] - b) * t) < 4; }) && Math.hypot(x - 17, z - 383) > 14 && Math.hypot(x + 12, z - 401) > 8 && Math.hypot(x + 44, z - 266) > 8 && beach(x, z) < 1.2; // prettier-ignore
  scatter(P, FLOOR, 8, (x, z, r) => P.tree(['fig', 'angsana', 'tamarind', 'coconut', 'mango', 'shrub'][Math.floor(r * 6)], x, z, 6 + 8 * ((r * 7) % 1), { y: 3.1, lamp: 0 }), { seed: 5, keep: (x, z) => free(x, z) && east.f(x, 6, z) < 0 && west.f(x, 6, z) < 0 }); // prettier-ignore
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
  // (those on the sand: `guests` in place.js)
  P.crowd(38, 512, 8, 5, { y: 0.62, who: 'beach' });
  P.crowd(-1, 408, 6, 4, { y: 3.4, who: 'beach' });
  P.walk(WALK, { width: 1.4, perMetre: 0.13, who: 'beach' });
  P.walk(LOOP, { width: 1.4, perMetre: 0.1, who: 'beach' });
  P.walk(
    [
      [-90, 1.8, 236],
      [-20, 1.8, 212],
      [40, 1.8, 174],
      [74, 1.8, 112],
    ],
    { width: 6, perMetre: 0.1, who: 'beach' },
  );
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

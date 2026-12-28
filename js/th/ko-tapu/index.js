// Khao Phing Kan, the two hills that lean against each other, and Ko Tapu, "nail island", in Phang Nga Bay. Outlines, beaches, paths, caves and
// stalls from the open map; 20 m of height, 4 m across at the water and 8 m at the top for Ko Tapu, tides and the ban on boats since 1998 from
// Wikipedia; the heights of the two hills (66 and 52 m) are judged by eye from their width, the survey from space does not know them.
import { karst, stone } from '../karst.js';
import { sand, foam, fleet, buoys, walkway, stalls } from '../andaman.js';
export { place } from './place.js';
const EAST = [[-31.6, 49.5], [-6.5, 69.2], [14.2, 78.9], [33.4, 81.1], [45.3, 78.4], [55.9, 63.5], [59.3, 43.3], [64.9, 38.3], [68.2, 24.5], [70.5, 13.9], [76.9, 8], [78, -15.5], [86.4, -31.2], [100.7, -37], [98.1, -42], [104, -46.6], [103, -57], [86.8, -66.4], [96.7, -76.6], [85.9, -89.6], [73.1, -101.5], [63.2, -108.7], [50.7, -112.5], [40.3, -109.1], [29.5, -131.2], [13.1, -122], [-0.4, -131.8], [-15.1, -126.9], [-36.8, -129.7], [-45, -112.4], [-40.3, -90.8], [-57.5, -77.9], [-52.1, -61.1], [-59.2, -42.8], [-54.9, -28.7], [-54.6, -17.4], [-52.8, -8.2], [-54.6, 3.9], [-52.7, 19], [-52.1, 23.8], [-49.5, 29.8], [-44.7, 38.9]]; // prettier-ignore
const WEST = [[-78.1, 49.2], [-80.5, 47.1], [-81.6, 41.5], [-80.6, 33.3], [-78.9, 29.1], [-77.8, 24.4], [-77.9, 19.7], [-81.4, 14], [-84.8, 12.5], [-91, 9.7], [-96, 4.9], [-96.5, -0.1], [-101, -11], [-109.6, -14.4], [-122.5, -16.7], [-131.6, -15.1], [-141.4, -17.8], [-151.4, -17.2], [-154.8, -10.5], [-159.7, 2.3], [-158, 17.5], [-152.8, 26.7], [-150.6, 32.7], [-151.9, 49.7], [-155.8, 62.1], [-156.4, 76.2], [-163.3, 83.8], [-182.9, 88], [-193.4, 92.7], [-197.9, 98.2], [-195.7, 105.5], [-187.9, 115], [-172.7, 118], [-166.1, 116.3], [-152.9, 125], [-153.6, 131.2], [-145.2, 134.9], [-137.6, 132.3], [-128.2, 125.2], [-114.2, 126.8], [-100.6, 130.6], [-82.8, 127], [-67.3, 120.9], [-64.6, 106.1], [-44.3, 100.4], [-44.5, 86.4], [-55, 68.5], [-63.5, 59.4]]; // prettier-ignore
const BEACH = [[-90, -4], [-70, -9], [-58, -20], [-50, -6], [-47, 24], [-45, 36], [-54, 44], [-62, 52], [-84, 50], [-90, 26], [-84, 14], [-94, 6]], // prettier-ignore
  WESTERN = [[-186, 80], [-184, 58], [-176, 46], [-162, 36], [-154, 40], [-154, 78], [-166, 84]]; // prettier-ignore
// the way up to the view of Ko Tapu and on round the foot of the western hill
const WAY = [[-86, 2.0, 7], [-91.4, 3.6, 3.5], [-97.5, 6.2, -6.2], [-101.6, 7.0, -10.5], [-108, 7.0, -16.4], [-122.9, 5.6, -19.4], [-136, 4.6, -18.6], [-146, 4.2, -20], [-154.5, 4.0, -16], [-160.2, 3.7, -6], [-163, 3.3, 5], [-161.8, 2.9, 20], [-160.6, 1.7, 33]]; // prettier-ignore
const NAIL = [-79.5, -90.5];
export function* build(P) {
  stone(P);
  if (P.flat) P.part('sea', { solid: false }, (g) => g.ink('water', 0x2f8f86).flat([[-900, -900], [900, -900], [900, 900], [-900, 900]], 0)); // prettier-ignore
  const east = yield* karst(P, 'east', { plan: EAST, h: 66, seed: 3, shoulder: 0.55, peaks: [[8, -62, 66, 80], [28, 28, 54, 62], [-22, -98, 50, 48], [70, -40, 48, 45]] }); // prettier-ignore
  const west = yield* karst(P, 'west', {
    plan: WEST, h: 52, seed: 8, shoulder: 0.55, peaks: [[-108, 78, 52, 62], [-124, 12, 40, 48], [-168, 102, 36, 40], [-75, 105, 42, 36]],
    // the cleft where one rock leans against the other, and the flat face beside it
    gashes: [{ a: [-70, 24.5], b: [-92, 20], w: 5, h: 19, y: 1.5 }],
    planes: [{ at: [-79, 6, 38], n: [0.8, 0.5, -0.25], r: 19 }],
    // room for people on the way round the hill, and the little cave behind the landing
    cuts: [{ pts: WAY.map(([x, y, z]) => [x, y + 1.7, z, 1.9]), rough: 0.35 }, { pts: [[-74, 2.4, 47, 1.9], [-84, 2.7, 53, 2.3], [-90, 2.9, 58, 1.4]], rough: 0.7 }],
  }); // prettier-ignore
  const nail = yield* karst(P, 'tapu', {
    plan: Array.from({ length: 16 }, (_, i) => [NAIL[0] + 4.7 * Math.cos(i * 0.3927), NAIL[1] + 4.1 * Math.sin(i * 0.3927)]),
    h: 20, seed: 5, lean: 0, notch: 0, ledges: 0.35, rough: 0.8, hollow: 0.2, hung: 1.3, drip: 0.5, shoulder: 0.88, round: 1, foot: -5, tile: 24, cells: [2, 0.6, 0.3], near: 500, close: 70, trees: 1.5, tall: [1.5, 2.6],
    profile: [[-5, 0.4], [-1.5, 1.4], [0.4, 2.5], [2, 2.45], [4.5, 1.6], [8, 0.5], [12, -0.5], [16, -0.9], [19, -0.5], [22, 1.2]],
  }); // prettier-ignore
  // the small bare rock in the north
  const north = yield* karst(P, 'north', { plan: [[-14, -159], [-4, -163], [5, -165.7], [9.7, -168.2], [8.9, -170.5], [2, -173], [-5, -174], [-8.3, -172], [-14, -165]], h: 5, seed: 4, notch: 0.8, shoulder: 0.35, round: 1.6, rough: 1.5, peaks: [[-5, -169, 7, 9], [6, -167, 4.6, 6]], trees: 0, near: 160, tile: 24 }); // prettier-ignore
  const beach = sand(P, 'sand', BEACH, { y: 1.9, soft: 22, land: true }),
    second = sand(P, 'western sand', WESTERN, { y: 1.7, soft: 22, land: true });
  const land = (x, z) => Math.max(east.f(x, 0, z), west.f(x, 0, z), nail.f(x, 0, z), north.f(x, 0, z), beach(x, z), second(x, z));
  foam(P, 'foam', land, [-215, -185, 115, 145], { sand: (x, z) => Math.max(beach(x, z), second(x, z)) });
  // ---- what people have put there ----
  P.part('way', { near: 160 }, (g) =>
    walkway(g, WAY, { w: 1.7, colour: 0xb8b2a4, down: (x, z) => Math.max(-2.5, second(x, z), beach(x, z)), piles: 2.6 }),
  );
  P.part('stalls', { near: 170 }, (g) => {
    stalls(g, [[-73, 48.2], [-72.8, 42], [-69, 37.6], [-62.8, 36]], 1.9, { colour: 0x4a7f9c, face: -1, seed: 2 });
    stalls(g, [[-67.2, 53.4], [-64, 49.4], [-56, 48.6]], 1.9, { colour: 0xa8563a, face: 1, seed: 5 });
    // ticket office of the national park
    g.at(-54.8, 2, 34, -14, 1, (g) => {
      g.ink('teak', 0x7a5232, { age: 0.4 }).box(0, 0, 0, 7, 2.6, 3);
      g.ink('door', 0x3a2618).box(-1.8, 0, 1.52, 1, 2.05, 0.05);
      g.ink('glass').box(1.2, 1, 1.52, 2.4, 1, 0.04);
      g.ink('tile', 0x5f7a4a, { p: 0 });
      g.quad([-4.1, 2.45, 2.3], [4.1, 2.45, 2.3], [3.4, 4.1, 0], [-3.4, 4.1, 0]).quad([4.1, 2.45, -2.3], [-4.1, 2.45, -2.3], [-3.4, 4.1, 0], [3.4, 4.1, 0]); // prettier-ignore
      g.quad([4.1, 2.45, 2.3], [4.1, 2.45, -2.3], [3.4, 4.1, 0], [3.4, 4.1, 0]).quad([-4.1, 2.45, -2.3], [-4.1, 2.45, 2.3], [-3.4, 4.1, 0], [-3.4, 4.1, 0]); // prettier-ignore
    });
    // the sign everybody is photographed with: beside the rock for whoever arrives, never before its foot
    g.at(-64, P.ground(-64, 0) - 0.05, 0, 8, 1, (g) => {
      g.ink('teak', 0x5a3c22, { age: 0.4 }).both((g) => g.box(1.55, 0, 0, 0.16, 2.2, 0.16));
      g.push().move(0, 0.95, 0.1);
      P.sign(g, ['เขาพิงกัน', 'KHAO PHING KAN', 'Ao Phang Nga National Park'], 3.1, 1.15, { back: 0x4a3018, ink: 0xf2dc9a });
      g.pop();
    });
    // the cabin on the western beach
    g.at(-166, 1.8, 62, 60, 1, (g) => {
      g.ink('teak', 0x86603c, { age: 0.5 }).box(0, 0.6, 0, 5, 2.4, 3.4, { under: true });
      g.each([[-2.2, 0, -1.4], [2.2, 0, -1.4], [-2.2, 0, 1.4], [2.2, 0, 1.4]], (g) => g.box(0, -0.3, 0, 0.2, 0.9, 0.2));
      g.ink('thatch').both((g) => g.quad([3.2, 2.8, 2.4], [3.2, 2.8, -2.4], [0, 4.5, -2.4], [0, 4.5, 2.4])).plate([[-2.5, 2.9], [2.5, 2.9], [0, 4.4]], 1.7, 0.1).plate([[-2.5, 2.9], [2.5, 2.9], [0, 4.4]], -1.7, 0.1); // prettier-ignore
    });
  }); // prettier-ignore
  // ---- boats ----
  // they come in south of the hills, stern to the sea, bow on the sand
  fleet(P, 'longtails', 'longtail', [[-52, 60, 318], [-47.5, 57, 322], [-43, 53, 316], [-39, 60, 330], [-57, 67, 326], [-20, 104, 60], [6, 118, 100], [-152, -64, 40], [-30, -190, 200]]); // prettier-ignore
  fleet(
    P,
    'speedboats',
    'speedboat',
    [
      [-34, 66, 312],
      [-28, 74, 318],
      [-46, 72, 325],
      [18, 104, 250],
      [-196, 40, 80],
    ],
    { near: 110 },
  );
  fleet(
    P,
    'tour boats',
    'tourboat',
    [
      [52, 128, 120],
      [-72, 172, 60],
    ],
    { near: 200, far: 2600 },
  );
  // no boat nearer to the nail than this
  buoys(P, 'buoys', Array.from({ length: 13 }, (_, i) => {
      // each drifts on its rope a little otherwise
      const a = i * 0.4 + 2.2 + 0.11 * Math.sin(i * 5.3), r = 21 + 1.6 * Math.sin(i * 3.1 + 1); // prettier-ignore
      return [NAIL[0] + r * Math.cos(a), NAIL[1] + r * Math.sin(a)];
    }), 2.4); // prettier-ignore
  // ---- life ----
  for (const [x, z, h, k] of [
    [-59, 12, 9, 'tamarind'],
    [-57, 27, 8, 'fig'],
    [-62, 8, 6, 'shrub'],
    [-80, 9, 7, 'mango'],
    [-157, 64, 9, 'tamarind'],
    [-158, 50, 8, 'fig'],
    [-163, 78, 7, 'tamarind'],
  ])
    // prettier-ignore
    P.tree(k, x, z, h, { y: Math.max(beach(x, z), second(x, z)) - 0.1, roots: true });
  // the way from where one arrives to the rock stays free: they stand left and right of it
  P.crowd(-82, -1, 10, 4.5, { y: 1.9, turn: 185, who: 'tourist' });
  P.crowd(-62, -3, 6, 3, { y: 1.9, turn: 170, who: 'tourist' });
  P.crowd(-60, 27, 14, 5, { y: 1.95, who: 'tourist' });
  P.crowd(-70, 44, 6, 3, { y: 1.95, who: 'tourist' });
  P.crowd(-101, -9.5, 4, 0.7, { y: 6.9, turn: 170, who: 'tourist' });
  P.crowd(-172, 62, 5, 5, { y: 1.7, who: 'beach' });
  P.walk([[-54, 1.9, 40], [-66, 1.95, 31], [-68, 1.95, 14], [-74, 1.9, 0]], { width: 3, perMetre: 0.2, who: 'tourist' }); // prettier-ignore
  P.lamp(-66, 4.2, 44, 0.35);
  P.lamp(-56, 4.4, 37, 0.35);
  P.sound('water', -72, 0.5, -14, { r: 60 });
  P.sound('water', -46, 0.5, 52, { r: 50 });
  P.sound('birds', -110, 40, 60, { r: 120 });
  P.point({ id: 'tapu', name: 'Ko Tapu', local: 'เขาตาปู', x: -101.6, y: 7, z: -10.5, r: 3, kind: 'view', about: 'Tapu means nail. The rock is about twenty metres high, eight across at the top and only four at the water, where every tide takes a little more. A film of 1974 made it famous; it was filmed as the lair of a villain.' }); // prettier-ignore
  P.point({ id: 'leaning', name: 'The leaning rock', local: 'เขาพิงกัน', x: -70, y: 2, z: 27, r: 4, kind: 'view', about: 'A slab of the hill has broken off, slid down and come to rest against the other half. The name of the island says just that: hills leaning on each other.' }); // prettier-ignore
  P.point({ id: 'stalls', name: 'Stalls on the beach', local: 'แผงขายของที่ระลึก', x: -67, y: 2, z: 43, r: 4, kind: 'shop', about: 'Hats, sarongs, cold coconuts. The sellers come over from Ko Panyee with the first boat and leave with the last.' }); // prettier-ignore
  P.point({ id: 'landing', name: 'Landing', local: 'ท่าเรือเขาพิงกัน', x: -50, y: 1, z: 50, r: 5, kind: 'boat', about: 'Boats from the mainland run their bows up on the sand here. The tide rises and falls two to three metres.' }); // prettier-ignore
}

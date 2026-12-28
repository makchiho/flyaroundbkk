// Railay and Phra Nang near Krabi: outlines of cliffs, beaches, ways, caves and piers from the open map; heights of the rocks are a little above
// what the survey from space has, which rounds off everything steep (about 130 m for the headland of Phra Nang and 115 m for the western one).
import { karst, rocks, stone } from '../karst.js';
import { sand, foam, fleet, lane, palms, walkway, kayak, bulbs, keepers } from '../andaman.js';
import { wares, backs } from '../andaman-wares.js';
import { taxi, bathers, climbers, paddlers, guests, country, lounge } from '../andaman-life.js';
import { spiritHouse, lampPost, bench } from '../kit/parts.js';
import { boat } from '../kit/town.js';
import { place, outlines, BEACH, CAVE } from './place.js';
export { place };
const { PHRANANG, WAND, NORTH } = outlines;
const BARS = [[11, -138], [15, -95], [13, -42]]; // prettier-ignore
const STREET = [[8, -160], [90, -163], [184, -232], [268, -249]],
  DOWN = [[268, -249], [269, -148], [261, -79], [367, -28]],
  PIER = [[367, 3.3, -28], [420, 3.3, -6.7], [651, 3.3, 86]]; // prettier-ignore
export function* build(P) {
  stone(P);
  if (P.flat) P.part('sea', { solid: false }, (g) => g.ink('water', 0x2f8f86).flat([[-1200, -1200], [1200, -1200], [1200, 1200], [-1200, 1200]], 0)); // prettier-ignore
  const big = { tile: 160, cells: [20, 3.2, 2], near: 380, close: 40, trees: 10, tall: [7, 14], crags: 0.6 };
  const head = yield* karst(P, 'phra nang', {
    ...big, plan: PHRANANG, h: 130, seed: 21, lean: 0.03, shoulder: 0.66, round: 0.35, notch: 2.4, tide: 2.2, foot: -3, hollow: 1.25,
    peaks: [[330, 600, 132, 130], [385, 680, 128, 110], [470, 450, 86, 110], [560, 330, 84, 110], [640, 480, 80, 110], [560, 790, 100, 130], [420, 780, 112, 100]],
    cuts: [
      // the cave of Phra Nang and the long roof of rock before it
      { pts: [[222, 5, 566, 5], [246, 6, 590, 11], [251, 7, 612, 12], [240, 7, 650, 9], [226, 5, 676, 5]], rough: 1.6 },
      { pts: [[250, 5, 600, 8], [272, 6, 606, 7], [288, 7, 616, 4]], rough: 1 },
      // the hidden lagoon: a shaft open to the sky
      { pts: [[512, -1, 578, 27], [513, 50, 577, 33], [515, 110, 574, 46]], rough: 2.4 },
    ],
    hangs: [[243, 20, 583, 2.6, 6.5], [247, 22, 592, 1.8, 9], [243, 20, 600, 3, 5.4], [240, 21, 610, 1.6, 10], [244, 21, 619, 2.4, 7], [236, 19, 632, 2, 8], [233, 18, 645, 2.5, 6]].map(([x, y, z, r, e]) => ({ pts: [[x + 3, y + 4, z, r * 1.6], [x, (y + e) / 2 + 1, z, r * 0.8], [x - 0.3, e, z + 0.3, 0.25]], rough: 0.9 })),
    fine: [[236, 610, 30]],
  }); // prettier-ignore
  const wand = yield* karst(P, 'thaiwand', {
    ...big, plan: WAND, h: 115, seed: 33, lean: 0.02, shoulder: 0.7, round: 0.35, notch: 2.4, tide: 2, foot: -3, hollow: 1.2, scallop: 0.9, fine: [[-135, 300, 30]],
    peaks: [[-215, 135, 104, 90], [-67, 222, 118, 120], [30, 330, 98, 100], [120, 390, 78, 90]],
    cuts: [{ pts: [[-262, 38, 190, 5], [-240, 40, 176, 7], [-214, 38, 150, 5]], rough: 1.2 }],
  }); // prettier-ignore
  const north = yield* karst(P, 'north', {
    ...big, plan: NORTH, h: 104, seed: 12, lean: 0.03, shoulder: 0.72, round: 0.4, notch: 0, foot: 2,
    peaks: [[-200, -610, 92, 80], [-105, -570, 106, 90], [40, -590, 92, 90], [170, -510, 100, 90], [270, -410, 84, 70]],
  }); // prettier-ignore
  yield* karst(P, 'rang nok', { ...big, trees: 8, plan: [[-436, 697], [-396, 746], [-371, 747], [-330, 723], [-297, 626], [-280, 601], [-284, 589], [-309, 570], [-324, 569], [-427, 647], [-443, 678]], h: 68, seed: 41, lean: 0.04, notch: 3.4, peaks: [[-367, 685, 68, 90], [-310, 600, 50, 50]] }); // prettier-ignore
  yield* karst(P, 'rang nai', { ...big, trees: 8, plan: [[-271, 615], [-192, 616], [-141, 597], [-143, 550], [-175, 531], [-184, 533], [-203, 517], [-226, 517], [-270, 561], [-294, 574], [-280, 587]], h: 58, seed: 43, lean: 0.03, notch: 3.4, peaks: [[-195, 580, 58, 70], [-250, 585, 46, 50]] }); // prettier-ignore
  const islets = yield* rocks(P, 'islets', [
    { plan: [[262, 806], [270, 822], [276, 828], [292, 828], [310, 827], [311, 814], [300, 804], [280, 803]], h: 17, seed: 3, notch: 2.6, trees: 6 },
    { plan: [[184, 822], [177, 829], [167, 836], [186, 843], [191, 831]], h: 9, seed: 4, notch: 1.8, trees: 6 },
    { plan: [[207, 774], [197, 779], [194, 788], [203, 793], [213, 785]], h: 13, seed: 5, notch: 2, trees: 6 },
    { plan: [[204, 763], [210, 776], [223, 770], [212, 759]], h: 9, seed: 6, notch: 1.5 },
    { plan: [[236, 793], [208, 810], [205, 822], [246, 837], [250, 812]], h: 26, seed: 7, notch: 3, trees: 6 },
    { plan: [[201, 1059], [185, 1068], [177, 1087], [207, 1113], [226, 1110], [231, 1101], [227, 1084], [214, 1065]], h: 30, seed: 8, notch: 3.4, trees: 6 },
  ].map((r) => ({ lean: 0.02, tall: [3, 6], ...r })), { cells: [6, 1.8, 0.8] }); // prettier-ignore
  const west = sand(P, 'railay west', BEACH, { y: 1.95, soft: 26, cell: 3, land: true }),
    south = sand(P, 'phra nang beach', CAVE, { y: 1.95, soft: 22, cell: 3, land: true });
  const land = (x, z) => Math.max(west(x, z), south(x, z), head.f(x, 0, z), wand.f(x, 0, z), ...islets.map((F) => F.f(x, 0, z)));
  foam(P, 'surf west', land, [-320, -480, 10, 330], { cell: 3, wide: 1.6, sand: west });
  foam(P, 'surf south', land, [-190, 330, 320, 850], { cell: 3, wide: 1.4, sand: south });
  // ---- from beach to beach ----
  P.part('way', { near: 200, solid: false }, (g) => {
    P.path(g, STREET, 3.6, { mat: 'slabs', smooth: 2 });
    P.path(g, DOWN, 2.6, { mat: 'concrete', smooth: 2 });
    P.path(g, [[336, 47], [323, 104], [317, 168], [324, 231], [364, 283], [361, 314], [336, 346], [318, 362], [310, 394], [262, 455], [246, 500], [250, 548], [244, 575]], 2, { mat: 'concrete', smooth: 2 }); // prettier-ignore
  });
  const shops = lane(P, 'street', STREET, { off: 3.2, seed: 4, skip: [[0, 8]] });
  backs(P, shops);
  keepers(P, shops, { every: 2 });
  // bars of palm leaves behind the sand, their fronts to the sunset, and low tables before them
  const bars = lane(P, 'beach bars', BARS, { off: 3, sides: [-1], seed: 17, w: [7, 10], d: 5.5, gap: 5, fill: 0.92, piece: 120 });
  keepers(P, bars);
  wares(P, [...shops, ...bars]);
  bulbs(P, 'bar bulbs', [BARS], { zig: 1.3, every: 8, h: 3.1 });
  lounge(P, 'lounge', [-128, -122, -108, -102, -84, -78, -60, -54].map((z, i) => [6 - 2.4 * (i % 2), z]), { look: [-400, -90], hours: [16.8, 23.5] });
  lane(P, 'east', DOWN, {
    off: 3,
    seed: 9,
    sides: [-1],
    fill: 0.5,
    skip: [
      [0, 14],
      [165, 330],
    ],
  });
  P.part('pier', { near: 260 }, (g) => {
    walkway(g, PIER, { w: 3, piles: 6, pile: 0.4, down: () => -3.5, colour: 0xb0aca0 });
    // roof at its end, where the boats for the mainland land
    g.at(651, 3.3, 86, 68, 1, (g) => {
      g.ink('concrete', 0xa8a498, { age: 0.6 }).box(0, -0.4, 5, 8, 0.4, 12, { under: true });
      if (g.fine) for (const x of [-3.5, 0, 3.5]) for (const z of [0, 5, 10]) g.box(x, -7, z, 0.4, 6.7, 0.4);
      g.ink('metal', 0xd0d0c8).each(
        [
          [-3.4, 0, 0],
          [3.4, 0, 0],
          [-3.4, 0, 10],
          [3.4, 0, 10],
        ],
        (g) => g.box(0, 0, 0, 0.16, 3, 0.16),
      );
      g.ink('iron', 0x2f6a8a, { p: 1, age: 0.4 }).both((g) =>
        g.quad([4.4, 2.9, 11.4], [4.4, 2.9, -1.4], [0, 4.5, -1.4], [0, 4.5, 11.4]),
      );
      g.push().move(0, 2.3, -1.2).turn(180);
      P.sign(g, ['ท่าเรือไร่เลย์ตะวันออก', 'RAILAY EAST PIER'], 4.4, 0.8, { back: 0x1f5a7a });
      g.pop();
    });
    g.at(4, 2.2, -152, -90, 1, (g) => {
      g.ink('teak', 0x5a3c22, { age: 0.4 }).both((g) => g.box(1.5, 0, 0, 0.14, 2.3, 0.14));
      g.push().move(0, 1.1, 0.1);
      P.sign(g, ['หาดไร่เลย์ตะวันตก', 'RAILAY WEST BEACH'], 3, 0.95, { back: 0x3a2a1a, ink: 0xf2dc9a });
      g.pop();
    });
  });
  // ---- the cave of the princess: a small shrine with flowers and cloth, under the dripstone ----
  P.part('shrine', { near: 120 }, (g) => {
    g.at(258, 1.95, 601, -80, 1, (g) => {
      g.ink('rock', 0x9a9284).courses([[2.6, 1.5], [-2.6, 1.5], [-2.6, -1.5], [2.6, -1.5]], [[0.2, -1], [0.1, 0.4], [0, 0.55]]);
      g.at(0, 0.55, -0.2, 0, 1, (g) => spiritHouse(g, 2.3));
      for (let i = 0; i < 9; i++) {
        const x = -2.2 + i * 0.55; // prettier-ignore
        g.ink('gold').round([[0.09, 0], [0.12, 0.12], [0.1, 0.16]].map(([r, y]) => [r, y + 0.55]).map(([r, y]) => [r, y]), 8);
        g.push().move(x, 0.55, 1.05);
        g.ink('plain', [0xe8a020, 0xf0ece0, 0xd84a7a][i % 3]).ball(0, 0.16, 0, 0.13, 0.11, 0.13, 7);
        g.pop();
      }
    });
  }); // prettier-ignore
  // the water of the hidden lagoon
  P.part('lagoon', { near: 200, solid: false }, (g) => g.ink('water', 0x2a5a4c).ring([[540, 578], [512, 606], [486, 578], [512, 549]], [[512, 578]], 0.6)); // prettier-ignore
  // ---- boats ----
  const tail = [];
  for (let i = 0; i < 26; i++) {
    const z = -330 + i * 13.5 + 4 * Math.sin(i * 2.3), x = (z < -181 ? -37 - ((-181 - z) * 46) / 97 : z < -97 ? -19 - ((-97 - z) * 18) / 84 : -16) - 15 - 7 * Math.abs(Math.sin(i * 1.7)) - (i % 5 === 0 ? 14 : 0); // prettier-ignore
    if (i % 9 === 4) continue;
    tail.push([x, z, 78 + 14 * Math.sin(i * 1.3) + (z < -181 ? 25 : 0)]);
  }
  for (let i = 0; i < 7; i++) tail.push([70 + i * 13 - 9 * (i % 2), 522 + i * 8 + 12 * (i % 2), 150 + 12 * Math.sin(i * 2)]);
  tail.push([640, 104, 160], [630, 98, 155], [664, 66, 330], [560, 72, 250]);
  fleet(P, 'longtails', 'longtail', tail, { near: 80 });
  fleet(
    P,
    'speedboats',
    'speedboat',
    [
      [-84, -78, 60],
      [-58, 22, 95],
      [666, 100, 170],
      [118, 588, 140],
    ],
    { near: 110 },
  );
  // the boats that come and go while one watches: two for the western beach, one for Phra Nang
  const row = { seed: 1, land, stay: 84 };
  taxi(P, 'taxi 1', { ...row, at: [-44, -154], turn: 90, sea: [-880, -330], colour: 0x2f7fb8, up: [[-2, -156], [9, -160], [60, -162]] }); // prettier-ignore
  taxi(P, 'taxi 2', { ...row, seed: 2, off: 250, at: [-44, -33], turn: 90, sea: [-900, -120], colour: 0xd8452f, up: [[2, -44], [4, -100], [10, -158]] }); // prettier-ignore
  taxi(P, 'taxi 3', { ...row, seed: 3, off: 120, at: [18, 532], turn: 152, sea: [-90, 1290], colour: 0x2f9a62, back: 24, up: [[62, 490], [130, 522], [190, 560]] }); // prettier-ignore
  paddlers(P, 'paddlers', [[-20, 560], [40, 590], [110, 625], [140, 680], [90, 730], [10, 730], [-60, 690], [-80, 620], [-60, 570]], { n: 2 }); // prettier-ignore
  yield* climbers(P, 'thaiwand', wand.f, [[-141, 298, 15], [-134, 314, 17], [-127, 331, 14]], { turn: 114, ground: south, top: 15 }); // prettier-ignore
  kitchens(P, land);
  P.copies('kayaks', { near: 60, far: 500, close: 0 }, kayak, Array.from({ length: 14 }, (_, i) => [2 + (i % 2) * 0.4, 2.05, 6 + i * 1.1, 92 + 4 * Math.sin(i * 3), 1, [0xe8a020, 0xd8452f, 0x2f9a62][i % 3]])); // prettier-ignore
  // ---- green, life, light ----
  palms(
    P,
    [
      [4, 40],
      [15, -95],
      [0, -170],
      [-34, -268],
      [-160, -450],
    ],
    10,
    { y: west, h: [9, 15], seed: 5 },
  );
  palms(
    P,
    [
      [205, 548],
      [150, 517],
      [90, 487],
      [-50, 424],
      [-92, 385],
    ],
    12,
    { y: south, h: [7, 12], seed: 8 },
  );
  palms(
    P,
    [
      [-60, 424],
      [30, 462],
      [130, 512],
      [215, 545],
    ],
    11,
    { y: south, h: [7, 11], seed: 3, kind: 'tamarind' },
  );
  // mangroves on the mud of the eastern side
  for (let i = 0; i < 70; i++) {
    const a = i / 70, j = Math.sin(i * 12.9) * 9, k = Math.cos(i * 7.7) * 9; // prettier-ignore
    P.tree(i % 3 ? 'shrub' : 'mango', 392 + a * 150 + j, -45 - a * 175 + k, 3 + 2 * Math.abs(Math.sin(i * 5)), { lamp: 0 });
  }
  bathers(P, west, -14, -140, 12, 9);
  bathers(P, west, -4, -40, 8, 8);
  bathers(P, west, -46, -190, 6, 6);
  bathers(P, south, 222, 584, 12, 8);
  P.crowd(246, 603, 4, 2, { y: 2, turn: 90 });
  bathers(P, south, 120, 520, 8, 8);
  P.walk(
    [
      [-10, west(-10, 30), 30],
      [4, west(4, -90), -90],
      [-22, west(-22, -200), -200],
      [-90, west(-90, -320), -320],
    ],
    { width: 7, perMetre: 0.06, who: 'beach' },
  );
  P.walk(
    [
      [-20, south(-20, 448), 448],
      [80, south(80, 496), 496],
      [180, south(180, 560), 560],
      [232, south(232, 600), 600],
    ],
    { width: 6, perMetre: 0.07, who: 'beach' },
  );
  P.walk(STREET, { width: 3, perMetre: 0.1 });
  P.walk(DOWN, { width: 2, perMetre: 0.06 });
  P.walk(PIER, { width: 2, perMetre: 0.03 });
  P.part('lamps', { near: 120 }, (g) => {
    for (const [x, , z] of [PIER[0], PIER[1], [500, 0, 25.4], [575, 0, 55.6]]) g.at(x, 3.3, z + 1.3, 0, 1, (g) => lampPost(g, 3.2, { style: 'arm', colour: 0x6a7070 })); // prettier-ignore
    for (const [x, z, a] of [
      [8, -120, -90],
      [7, -60, -90],
      [-6, -190, -80],
    ])
      g.at(x, west(x, z), z, a, 1, (g) => bench(g, 1.8, 'teak'));
  });
  for (const [x, , z] of [PIER[0], PIER[1], [500, 0, 25.4], [575, 0, 55.6], PIER[2]]) P.lamp(x, 6.4, z + 1.3, 0.5);
  bulbs(P, 'bulbs', [STREET], { zig: 1.9, every: 8, h: 3.3 });
  P.sound('water', -26, 0.5, -110, { r: 90 });
  P.sound('water', 150, 0.5, 556, { r: 80 });
  P.sound('birds', 60, 40, 300, { r: 160 });
  P.point({ id: 'west', name: 'Railay West', local: 'หาดไร่เลย์ตะวันตก', x: -8, y: 2, z: -130, r: 6, kind: 'beach', about: 'Boats run up on the sand here because there is no pier. In the evening the sun goes down between the cliffs, straight out over the bay.' }); // prettier-ignore
  P.point({ id: 'cave', name: 'Phra Nang Cave', local: 'ถ้ำพระนาง', x: 249, y: 2, z: 602, r: 6, kind: 'shrine', about: 'Fishermen ask the lady of the cave for a safe voyage and a good catch, and bring flowers, cloth and carved wood when she has helped.' }); // prettier-ignore
  P.point({ id: 'thaiwand', name: 'Thaiwand Wall', local: 'ผาไทยแวนด์', x: -150, y: 2, z: 285, r: 8, kind: 'view', about: 'Grey where the rain runs, orange where it never gets to: this is how one reads limestone. Climbers from everywhere have learnt their trade on it.' }); // prettier-ignore
  P.point({ id: 'street', name: 'The way across', local: 'ทางเดินไร่เลย์', x: 184, y: 4, z: -230, r: 5, kind: 'food', about: 'Ten minutes on foot from the bathing beach to the mangroves. No cars: everything one eats, drinks or sleeps on here has come by boat.' }); // prettier-ignore
  P.point({ id: 'pier', name: 'Railay East pier', local: 'ท่าเรือไร่เลย์ตะวันออก', x: 645, y: 3.3, z: 84, r: 5, kind: 'boat', about: 'Long, because the bay falls dry far out at low tide.' }); // prettier-ignore
}
// Kitchens that come by water: long-tails with a stove, a grill and a board, moored with the bow to the sand; one eats standing in the shallows
function kitchens(P, land) {
  const board = [
      ['ผัดไทย ข้าวผัด', 'PAD THAI  FRIED RICE'],
      ['ข้าวโพดปิ้ง ไก่ย่าง', 'GRILLED CORN  CHICKEN'],
    ],
    spots = [
      [186, 602, 152, 0xe8b02c],
      [172, 594, 148, 0xe0708a],
    ].map(([x, z, a, c]) => {
      const u = [Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180)];
      let d = 0;
      while (d < 30 && land(x + u[0] * (d + 5), z + u[1] * (d + 5)) < -0.3) d += 0.5;
      return [x + u[0] * d, z + u[1] * d, a, c];
    });
  P.part('kitchens', { near: 120 }, (g) =>
    spots.forEach(([x, z, a, c], i) =>
      g.at(x, 0.02, z, a, 1, (g) => {
        boat(g, 11, { kind: 'longtail', colour: c, wood: 0x7a4f2e });
        if (!g.fine) return;
        // counters over both sides, a stove with its wok, a grill
        g.ink('steel');
        for (const s of [-1, 1]) g.box(s * 0.86, 0.72, 0.1, 0.5, 0.05, 3.2, { under: true });
        g.ink('metal', 0x2a2c30).box(0.86, 0.77, 0.9, 0.42, 0.14, 0.5);
        g.round([[0.05, 0.93], [0.2, 0.97], [0.27, 1.05]].map(([r, y]) => [r, y]), 12); // prettier-ignore
        g.ink('metal', 0x3a3c40).box(-0.86, 0.77, 0.7, 0.4, 0.16, 1);
        g.ink('plain', 0xd8501e).box(-0.86, 0.93, 0.7, 0.34, 0.02, 0.94);
        for (let k = 0; k < 6; k++) g.ink('plain', k % 2 ? 0xe8b830 : 0xa85a2a).ball(-0.86, 0.98, 0.32 + k * 0.15, 0.13, 0.035, 0.045, 7); // prettier-ignore
        // fruit, bottles and tubs
        for (let k = 0; k < 9; k++) g.ink('plain', [0xe89a20, 0x6fae3a, 0xd83a2a][k % 3]).ball(0.72 + 0.14 * (k % 3), 0.83, -0.2 - 0.14 * Math.floor(k / 3), 0.075, 0.07, 0.075, 7); // prettier-ignore
        for (let k = 0; k < 6; k++) g.ink('glaze', [0xd8352a, 0x3a8a3a, 0xe8a828][k % 3]).push().move(-0.98 + 0.16 * (k % 2), 0.77, -0.2 - 0.17 * k).round([[0.035, 0], [0.035, 0.16], [0.012, 0.2], [0.012, 0.25]], 7).pop(); // prettier-ignore
        g.ink('plain', 0xd84a3a).box(0, 0.32, -1.6, 0.7, 0.42, 0.5);
        g.ink('plain', 0xf4f4f0).box(0, 0.74, -1.6, 0.74, 0.05, 0.54);
        g.push().move(0.99, 1.62, -1.35).turn(90);
        P.sign(g, board[i], 1.7, 0.5, { back: [0x1f5a3a, 0x8a2a1f][i], ink: 0xfff2c8 });
        g.pop();
      }),
    ),
  );
  guests(P, [spots[0][0], spots[0][1]], [9.5, 19], (folk, say) =>
    spots.forEach(([x, z, a], i) => {
      const at = (r, f) => {
        const s = Math.sin((a * Math.PI) / 180), c = Math.cos((a * Math.PI) / 180); // prettier-ignore
        return [x + c * r + s * f, z - s * r + c * f];
      };
      const [cx, cz] = at(0.2, 0.75);
      say({ id: `railay kitchen ${i}`, ...country(P, cx, 0.12, cz, a + 90), role: 'cook', act: 'cook', hat: 'ngob',
        goods: [{ th: 'ผัดไทย', en: 'pad thai', baht: 80 }, { th: 'ข้าวโพดปิ้ง', en: 'grilled corn', baht: 40 }, { th: 'น้ำมะพร้าว', en: 'coconut water', baht: 60 }] }); // prettier-ignore
      for (let k = 0; k < 2 + i; k++) {
        const [px, pz] = at(1.75 + 0.35 * (k % 2), 0.2 + k * 0.85);
        say({
          id: `railay guest ${i} ${k}`,
          ...country(P, px, Math.max(land(px, pz), -0.75), pz, a - 90),
          role: 'beach',
          act: k % 2 ? 'eat' : null,
        });
      }
    }),
  );
}

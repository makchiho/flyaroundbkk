// A halt on road 1095 between Mae Taeng and Pai, 1360 m up. The bend, the knoll and the drop behind it are the land of the game; what stands there is
// made up of what such halts have, and no particular shop is meant. Beside it, east, a small village of the hills in the season of the maize.
import { bench, lampPost, lantern, pot } from '../kit/parts.js';
import { stall, stilt } from '../kit/houses.js';
import { roof } from '../kit/roof.js';
import { dice } from '../kit/ruins.js';
import { caneLantern, lanternStrings } from '../lanna/index.js';
import { swing } from './swing.js';
import { place } from './place.js';
export { place };
const { PI, sin, cos } = Math;
const Y = 3, // the knoll
  V = 6.4, // the village
  WOOD = 0x6e5238,
  CANE = 0xb09a60;
const HUTS = [[-32, 46.4, 184, 0], [-22, 47.4, 178, 1], [31, 43, 166, 2], [37, 34, 130, 0]]; // prettier-ignore
const HOUSES = [[150, -46, 10, 5, 6.5], [167, -49, -6, 5.6, 7], [185, -46, 4, 5, 6.4], [202, -44, -12, 5.4, 7], [204, -25, -95, 5, 6.4]]; // prettier-ignore
const RACKS = [[158, -30, 90], [176, -31, 84], [192, -29, 96]]; // prettier-ignore
export function build(P) {
  P.flood(0xffcf90, 0.8, 8);
  P.part('knoll', { near: 160, solid: false }, (g) => {
    P.paving(g, [[-84, 19.6], [-59, 22], [-54, 25.4], [-46, 27], [-20, 24.6], [8, 20.4], [33, 17], [41, 20], [40, 27], [31, 31], [8, 32.5], [-18, 36], [-40, 37.6], [-53, 36], [-60, 30], [-72, 26.6]], { mat: 'gravel', colour: 0xa08a6c, lift: 0.04 }); // prettier-ignore
  });
  // ---- coffee: a counter under thatch, and huts on the edge ----
  P.part('coffee', { near: 120, close: 26 }, (g) => g.at(-7, Y, 35.6, 0, 1, (g) => counter(P, g)));
  HUTS.forEach(([x, z, a, k], i) => P.part('hut ' + (i + 1), { near: 110 }, (g) => g.at(x, Y, z, a + 180, 1, (g) => hut(g, k))));
  // ---- the terrace over the valley ----
  P.part('terrace', { near: 120 }, (g) => {
    g.ink('teak', 0x8a7050, { age: 0.6, q: 1 }).box(0, Y + 0.3, 52, 22, 0.12, 8, { under: true });
    g.ink('teak', WOOD, { age: 0.6 });
    for (let i = 0; i <= 5; i++) for (const z of [48.6, 52, 55.6]) g.box(-10.4 + i * 4.16, Y - 9, z, 0.2, 9.3, 0.2, { no: 'Y' });
    const rail = (a, b) => { g.beam([a[0], Y + 1.4, a[1]], [b[0], Y + 1.4, b[1]], 0.08, 0.08).beam([a[0], Y + 0.9, a[1]], [b[0], Y + 0.9, b[1]], 0.05, 0.05); }; // prettier-ignore
    g.ink('bamboo', CANE, { age: 0.5 });
    (rail([-11, 48.2], [-11, 56]), rail([-11, 56], [11, 56]), rail([11, 56], [11, 48.2]));
    for (let i = 0; i <= 10; i++) g.box(-11 + i * 2.2, Y + 0.4, 56, 0.09, 1.05, 0.09);
    g.both((g) => { for (const z of [48.2, 50.8, 53.4]) g.box(11, Y + 0.4, z, 0.09, 1.05, 0.09); }); // prettier-ignore
    g.ink('teak', 0x8a7050, { age: 0.6 }).box(0, Y, 47.7, 4, 0.2, 0.7);
    for (const [x, a] of [[-8, 0], [-4.4, 0], [4.4, 0], [8, 0]]) g.at(x, Y + 0.42, 53.6, a, 1, table); // prettier-ignore
  });
  P.bump({ walls: [[-11, 48.2, -11, 56, Y, Y + 1.5], [-11, 56, 11, 56, Y, Y + 1.5], [11, 56, 11, 48.2, Y, Y + 1.5]] }); // prettier-ignore
  // ---- the swing ----
  P.part('swing frame', { near: 160 }, (g) => {
    g.ink('teak', 0x5e452e, { age: 0.55 });
    for (const x of [19.4, 24.6]) for (const s of [1, -1]) g.tube([[x - (x > 22 ? -0.4 : 0.4), Y - 3, 50 + s * 1.7, 0.16], [x, Y + 5.6, 50, 0.12]], 8); // prettier-ignore
    g.tube([[18.6, Y + 5.5, 50, 0.14], [25.4, Y + 5.5, 50, 0.14]], 8); // prettier-ignore
    // a creeper with its flowers along the beam, some of it hanging down
    g.solid(false).ink('leaf', 0x4f6e30).tube(Array.from({ length: 15 }, (_, i) => [18.7 + i * 0.47, Y + 5.58 + 0.05 * sin(i * 2.3), 50 + 0.05 * cos(i * 1.7), 0.17 + 0.05 * sin(i * 3.1)]), 7); // prettier-ignore
    for (const [x, l] of [[18.8, 1.5], [19.9, 0.7], [21.3, 0.5], [22.9, 0.6], [24.2, 0.9], [25.3, 1.8]]) g.ink('leaf', 0x58782f).tube([[x, Y + 5.6, 50.1, 0.13], [x + 0.06, Y + 5.6 - l * 0.6, 50.15, 0.09], [x, Y + 5.6 - l, 50.12, 0.02]], 6); // prettier-ignore
    if (g.fine) for (let i = 0; i < 46; i++) g.ink('plain', i % 5 ? 0xc2467e : 0xf0e4ea).ball(18.7 + i * 0.147, Y + 5.6 + 0.19 * sin(i * 2.1), 50 + 0.19 * cos(i * 2.1), 0.06, 0.05, 0.06, 5); // prettier-ignore
  });
  const plank = P.moves('swing', { at: [22, Y + 5.45, 50], far: 300 }, (g) => {
    g.ink('cloth', 0xcdbb92).both((g) => g.beam([1.1, 0, 0], [0.75, -4.7, 0], 0.045, 0.045));
    g.ink('teak', 0x8a6844, { age: 0.4 }).box(0, -4.76, 0, 1.8, 0.08, 0.5, { under: true });
  }, (o, t) => { o.rotation.x = 0.24 * sin((t * 1.44) % (2 * PI)) * (0.7 + 0.3 * sin((t * 0.11) % (2 * PI))); }); // prettier-ignore
  const OFF = [22, 47.2], floor = P.ground(...OFF); // prettier-ignore
  P.here((Q) => swing(Q, plank, { at: [22, Y + 5.45, 50], l: 4.68, off: OFF, floor }));
  // ---- by the road ----
  P.part('by the road', { near: 100 }, (g) => {
    g.at(-52, Y, 25.4, 252, 1, (g) => {
      g.ink('teak', 0x5a3a22, { age: 0.5 }).both((g) => g.box(0.9, 0, 0, 0.14, 1.9, 0.14));
      P.sign(g.move(0, 0.9, 0.08), ['จุดชมวิว', 'VIEW & COFFEE'], 2, 0.8, { back: 0x3a4a30, ink: 0xf4e8c8 });
    });
    g.at(12, Y, 24.5, 186, 1, (g) => {
      g.ink('teak', 0x5a3a22, { age: 0.5 }).both((g) => g.box(1.7, 0, 0, 0.18, 2.5, 0.18));
      P.sign(g.move(0, 1.05, 0.1), ['โค้งนี้มีวิว', 'THE BEND WITH A VIEW · 1360 m'], 3.6, 1.2, { back: 0x3a4a30, ink: 0xf4e8c8 });
    });
    [[-22, 33, 178, 'fruit', 0xc87a2a], [-26, 33.4, 182, 'veg', 0x4a7a4a], [20, 28, 174, 'cloth', 0x8a2f4a]].forEach(([x, z, a, goods, colour], i) => g.at(x, Y, z, a, 1, (g) => stall(g, 2.3, { goods, cover: 'awning', colour, seed: i + 2 }))); // prettier-ignore
    for (const [x, z, a] of [[-46, 41, 180], [-14, 45, 180], [36, 28, 200]]) g.at(x, Y, z, a, 1, (g) => bench(g, 1.8, 'teak', 0x7a5a3c)); // prettier-ignore
    for (let i = 0; i < 9; i++) { const x = -12 + i * 2.9; if (i === 0 || i > 3) g.at(x, Y, 37.6, i * 60, 1, (g) => pot(g, 0.6, [0x5a7a34, 0xc85a7a, 0xd8a83a][i % 3])); } // prettier-ignore
  });
  // ---- the village ----
  P.part('village ground', { near: 160, solid: false }, (g) => {
    // the yard between the houses, trodden bare
    P.paving(g, [[143, -33], [150, -40], [163, -42], [181, -41], [197, -38], [199, -29], [193, -23], [178, -20], [160, -22], [147, -26]], { mat: 'mud', colour: 0x8a6240, lift: 0.04 }); // prettier-ignore
    P.path(g, [[118, 1], [128, -8], [138, -20], [146, -30]], 3.2, { mat: 'mud', colour: 0x9a6c44, lift: 0.05, smooth: 4, step: 2 }); // prettier-ignore
  });
  HOUSES.forEach(([x, z, a, w, l], i) =>
    P.part('house ' + (i + 1), { near: 130, close: 24 }, (g) =>
      g.at(x, V, z, a, 1, (g) => {
        // prettier-ignore
        stilt(g, { style: 'plain', w, l, h: 1.35, wallH: 2.1, veranda: 2, colour: [0x7a5c40, 0x6a4e36, 0x84664a][i % 3], roofMat: i % 3 === 1 ? 'iron' : 'thatch', roofColour: i % 3 === 1 ? 0xa8a49a : 0x8a7650, age: 0.7, seed: i * 3 + 1 });
        // maize under the eaves, in bunches
        maize(g, 3, w - 0.6, 3.25, l / 2 + 1.2, i);
      }),
    ),
  );
  P.copies('maize rack', { near: 70, far: 600, solid: true }, rack, RACKS.map(([x, z, a]) => [x, V, z, a])); // prettier-ignore
  P.part('maize on mats', { near: 60, solid: false }, (g) => {
    const d = dice(5);
    for (const [x, z, a] of [
      [150, -31, 8],
      [167, -27, -5],
      [184, -36, 4],
    ])
      g.at(x, V + 0.06, z, a, 1, (g) => {
        // prettier-ignore
        g.ink('bamboo', 0xc0a868, { age: 0.4 }).box(0, 0, 0, 3.6, 0.03, 2.6);
        g.ink('gravel', 0xe0a52c, { age: 0.1 }).box(0, 0.03, 0, 3.2, 0.05, 2.2, { top: 0.94 });
        if (g.fine) for (let i = 0; i < 34; i++) cob(g, (d() - 0.5) * 3, 0.1, (d() - 0.5) * 2, d() * 360, 1);
      });
  });
  P.part('things of the village', { near: 70 }, (g) => {
    g.at(178, V, -24, 30, 1, (g) => {
      // a mortar for rice with its long foot lever
      g.ink('teak', 0x6a4c32, { age: 0.6 }).round([[0.3, 0], [0.26, 0.3], [0.34, 0.62], [0.27, 0.62], [0.12, 0.35]], 12); // prettier-ignore
      g.beam([0, 0.95, 0], [0, 0.45, 2.9], 0.14, 0.14)
        .beam([0, 0.95, 0], [0, 0.4, 0], 0.1, 0.1)
        .both((g) => g.box(0.28, 0, 1.7, 0.12, 0.95, 0.12));
      g.beam([-0.34, 0.7, 1.7], [0.34, 0.7, 1.7], 0.07, 0.07);
    });
    for (const [x, z, s] of [[146, -26, 1], [147.1, -26.6, 2], [196, -36, 3], [161, -42, 4]]) g.at(x, V, z, s * 70, 1, (g) => g.ink('bamboo', 0xa88e50, { age: 0.5 }).round([[0.24, 0], [0.4, 0.62], [0.36, 0.62], [0.2, 0.08]], 12)); // prettier-ignore
    // firewood
    const d = dice(8);
    for (const [x, z] of [[157, -45], [193, -46]]) for (let i = 0; i < 26; i++) g.ink('teak', 0x7a6248 + ((d() * 4) | 0) * 0x050404, { age: 0.6 }).push().move(x + (i % 7) * 0.2 - 0.6, V + 0.1 + ((i / 7) | 0) * 0.17, z + d() * 0.1).turn(90).tube([[-0.5, 0, 0, 0.085], [0.5, 0, 0, 0.08]], 6).pop(); // prettier-ignore
  });
  for (const [x, y, z, s] of [[-7, Y + 2.2, 36, 0.8], [22, Y + 5, 50, 0.4], [10, Y + 2.8, 27, 0.5]]) P.lamp(x, y, z, s, 0xffc67e); // prettier-ignore
  P.part('post by the road', { near: 90 }, (g) => g.at(10, Y, 27, 0, 1, (g) => lampPost(g, 2.8, { colour: 0x3a3428 })));
  P.copies('lantern under a roof', { near: 30, far: 160, solid: false }, (g) => lantern(g, 0.42, 0xf6e2b4), [[-7, Y + 2.5, 36], [22, Y + 5.35, 50], ...HUTS.map(([x, z]) => [x, Y + 2.3, z])]); // prettier-ignore
  // strings of lanterns along the terrace, on four canes
  const ends = [-10.2, 0, 10.2], strings = [48.7, 55.3].flatMap((z) => [0, 1].map((i) => [[ends[i], Y + 3.3, z], [ends[i + 1], Y + 3.3, z]])); // prettier-ignore
  const cords = lanternStrings(P, 'lanterns of the terrace', strings, { every: 1.7, sag: 0.45, d: 0.3, colours: [0xf6e2b4, 0xf0c878, 0xf6e2b4, 0xe89a6a], far: 200 }); // prettier-ignore
  P.part('canes of the terrace', { near: 90, solid: false }, (g) => {
    cords(g);
    for (const z of [48.7, 55.3]) for (const x of ends) g.ink('bamboo', 0x9a8448, { age: 0.4 }).tube([[x, Y + 0.3, z, 0.035], [x, Y + 3.36, z, 0.022]], 6); // prettier-ignore
  });
  for (const z of [48.7, 55.3]) for (const x of [-7.6, -2.6, 2.6, 7.6]) P.lamp(x, Y + 2.6, z, 0.28, 0xffc67e, { spark: false });
  // and in the village, before the houses and by the racks
  const canes = [[152, -38.5, 160], [165, -39.5, 180], [172, -26, 20], [183, -38.5, 190], [189, -25, 0], [198, -34, 240]]; // prettier-ignore
  P.copies('lantern on a cane', { near: 30, far: 200, solid: false }, (g) => caneLantern(g, 2, 0.38), canes.map(([x, z, a]) => [x, V, z, a])); // prettier-ignore
  for (const [x, z] of canes) P.lamp(x, V + 1.7, z, 0.5, 0xffbe78, { spark: false });
  for (const [x, z] of HUTS) P.lamp(x, Y + 2, z, 0.4, 0xffb866);
  // prettier-ignore
  for (const [kind, x, z, h, wide] of [
    ['teak', -56, 50, 17], ['jungle2', -50, 56, 19], ['angsana', 44, 46, 13, 5], ['shower', -44, 30, 8], ['trumpet', 16, 21.5, 8], ['banana', 142, -52, 4.6], ['banana', 144.5, -53, 4], ['banana', 194, -53, 4.4], ['mango', 158, -56, 10],
    ['bamboo', 212, -54, 12], ['young', 176, -58, 18], ['bamboo', 134, -46, 11], ['banana', 211, -34, 4.2],
  ]) P.tree(kind, x, z, h, wide ? { wide } : {});
  const stools = [-8, -4.4, 4.4, 8].flatMap((x) => [[x - 0.95, Y + 0.87, 53.6, 90], [x + 0.95, Y + 0.87, 53.6, -90]]); // prettier-ignore
  P.seat(stools.filter((_, i) => i % 3));
  P.chairs(stools);
  P.crowd(-7, 38.6, 4, 1.6, { turn: 180 });
  P.crowd(4, 27, 5, 4);
  P.crowd(19, 44, 3, 1.4, { turn: 20 });
  P.crowd(168, -34, 5, 5);
  P.crowd(190, -33, 3, 3);
  P.walk([[-40, 34], [-10, 32], [10, 28], [30, 24]], { width: 3, perMetre: 0.05 }); // prettier-ignore
  P.sound('birds', 0, 8, 60, { r: 90 });
  P.sound('market', -8, Y + 1, 34, { r: 30, gain: 0.5 });
  P.smoke([[-8.9, Y + 1.6, 36.8, 0.7, 0], [166, V + 0.3, -36, 0.9, 1], [203, V + 0.3, -34, 0.7, 1]]); // prettier-ignore
  P.point({ id: 'coffee', name: 'Coffee from this hill', local: 'กาแฟดอย', x: -7, z: 38, y: Y, r: 4, kind: 'food', about: { en: 'Coffee came to these hills to take the place of the poppy. It grows in the shade under the trees, and what is roasted here was picked in sight of the counter.', th: 'กาแฟมาแทนฝิ่นบนดอยเหล่านี้ ปลูกใต้ร่มไม้ใหญ่ เก็บจากดอยที่เห็นอยู่ตรงหน้า' } }); // prettier-ignore
  P.point({ id: 'swing', name: 'The swing', local: 'ชิงช้า', x: 22, z: 46.6, y: Y, r: 4, kind: 'view', about: { en: 'Two posts, two ropes, a plank and then nothing for a long way down. On cold mornings the valley is full to the brim with mist.', th: 'เสาสองต้น เชือกสองเส้น ไม้หนึ่งแผ่น เช้าที่หนาวหมอกจะเต็มหุบเขา' } }); // prettier-ignore
  P.point({ id: 'maize', name: 'Maize hung to dry', local: 'ข้าวโพดตากแห้ง', x: 167, z: -33, y: V, r: 6, kind: 'view', about: { en: 'After the rains the maize comes in from the slopes. The best cobs are tied by their husks and hung in the sun: seed for next year, the rest for hens and pigs.', th: 'หมดฝนก็เก็บข้าวโพดจากไร่ ฝักดีที่สุดมัดเปลือกแขวนตากไว้ทำพันธุ์ปีหน้า ที่เหลือเลี้ยงไก่เลี้ยงหมู' } }); // prettier-ignore
}
/** one cob with its husk drawn back; lying on its side */
function cob(g, x, y, z, a, s) {
  return g.at(x, y, z, a, s, (g) => g.ink('gravel', 0xe2a226, { age: 0.1 }).push().tilt(90).round([[0.012, 0], [0.027, 0.03], [0.026, 0.12], [0.008, 0.18]], 6).pop()); // prettier-ignore
}
/** bunches of maize on a pole w wide at height y */
function maize(g, rows, w, y, z, seed) {
  const n = Math.round(w / 0.24), d = dice(seed + 11); // prettier-ignore
  g.solid(false)
    .ink('teak', 0xa58c54, { age: 0.35 })
    .beam([-w / 2, y, z], [w / 2, y, z], 0.05, 0.05);
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * w, h = 0.3 + 0.12 * d(), c = [0xe6a828, 0xdc9420, 0xeebc48, 0xb8521e][(d() * 3.3) | 0]; // prettier-ignore
    if (!g.fine) { g.ink('gravel', c).box(x, y - h, z, 0.2, h, 0.12); continue; } // prettier-ignore
    g.ink('thatch', 0xd8c48c, { age: 0.2 }).round([[0.07, y - 0.12], [0.025, y], [0.05, y + 0.06]].map(([r, q]) => [r, q]), 6, {}); // prettier-ignore
    g.ink('gravel', c, { age: 0.1 });
    for (let k = 0; k < rows; k++) g.at(x, y - 0.08, z, (k * 360) / rows + d() * 50, 1, (g) => g.tube([[0, 0, 0.02, 0.022], [0, -h * 0.5, 0.06, 0.032], [0, -h, 0.05, 0.01]], 5)); // prettier-ignore
  }
  return g.solid(true);
}
/** a rack of poles 6 m long, three rows of maize one over the other under a strip of thatch */
function rack(g) {
  g.ink('teak', WOOD, { age: 0.7 });
  for (const z of [-3, 0, 3]) g.tube([[0, 0, z, 0.07], [0, 2.7, z, 0.055]], 6); // prettier-ignore
  g.push().turn(90);
  for (const [i, y] of [0.95, 1.6, 2.25].entries()) maize(g, 3, 6.1, y, 0, i * 7);
  g.pop();
  g.ink('thatch', 0x8f7a52, { age: 0.6 }).both((g) => g.quad([0.8, 2.45, 3.4], [0.8, 2.45, -3.4], [0, 2.95, -3.4], [0, 2.95, 3.4]).quad([0, 2.89, 3.4], [0, 2.89, -3.4], [0.8, 2.39, -3.4], [0.8, 2.39, 3.4])); // prettier-ignore
  return g;
}
/** a low table with two stools */
function table(g) {
  g.ink('teak', 0x8a6844, { age: 0.4, q: 1 }).box(0, 0.66, 0, 0.8, 0.05, 0.8, { under: true });
  g.ink('teak', WOOD, { age: 0.5 }).box(0, 0, 0, 0.12, 0.66, 0.12);
  g.both((g) => g.at(0.95, 0, 0, 0, 1, (g) => g.ink('teak', 0x7a5a3a, { age: 0.5 }).round([[0.18, 0], [0.16, 0.4], [0.2, 0.45], [0, 0.45]], 10))); // prettier-ignore
  if (g.fine) g.ink('glaze', 0xe8e0d0).both((g) => g.push().move(0.22, 0.71, 0.1).round([[0.03, 0], [0.045, 0.08], [0.038, 0.08], [0.02, 0.02]], 8).pop()); // prettier-ignore
  return g;
}
/** a hut of bamboo on the edge: open to the valley (+z), a floor to sit on, thatch */
function hut(g, k) {
  g.ink('teak', WOOD, { age: 0.6 });
  for (const x of [-1.6, 1.6]) for (const z of [-1.5, 1.5]) g.box(x, -1.4, z, 0.14, 3.9, 0.14);
  g.ink('bamboo', CANE, { age: 0.45, q: 1 }).box(0, 0.45, 0, 3.7, 0.12, 3.5, { under: true });
  g.ink('bamboo', 0xa88e52, { age: 0.5 }).box(0, 0.57, -1.5, 3.2, [1.7, 0.9, 1.7][k], 0.06).both((g) => g.box(1.6, 0.57, 0, 0.06, 0.75, 3)); // prettier-ignore
  g.ink('teak', WOOD, { age: 0.5 }).beam([-1.6, 1.32, 1.5], [1.6, 1.32, 1.5], 0.07, 0.07).box(0, 0, -2, 1, 0.24, 0.5);
  g.ink('teak', 0x8a6844, { age: 0.4 }).box(0, 0.85, 0.2, 1, 0.05, 0.7, { under: true }).box(0, 0.57, 0.2, 0.6, 0.28, 0.4);
  g.ink('cloth', [0xb0402e, 0x2f5a78, 0xd0962e][k], { age: 0.2 }).both((g) =>
    g.box(0.95, 0.57, 0.2, 0.6, 0.12, 0.6, { top: 0.9 }),
  );
  roof(g, { style: 'plain', mat: 'thatch', field: 0x94805a, w: 4.7, l: 4.6, y: 2.45, h: 1.7, gable: 'bamboo', ground: CANE });
  return g;
}
/** the counter: machine, cups, jars, a board without a name of anybody; its front is +z */
function counter(P, g) {
  g.ink('teak', WOOD, { age: 0.55 });
  for (const x of [-3, 0, 3]) for (const z of [-1.8, 1.8]) g.box(x, 0, z, 0.16, 2.6, 0.16);
  g.ink('teak', 0x8a6844, { age: 0.45, q: 1 }).box(0, 0, 1.2, 5.6, 0.98, 0.5).box(0, 0.98, 1.2, 5.9, 0.07, 0.75, { under: true });
  g.ink('bamboo', 0xa88e52, { age: 0.5 }).box(0, 0, -1.75, 5.9, 2.4, 0.08);
  roof(g.push().turn(90), { style: 'plain', mat: 'thatch', field: 0x94805a, w: 5.4, l: 7.6, y: 2.6, h: 1.9, gable: 'bamboo', ground: CANE }); // prettier-ignore
  g.pop();
  g.ink('steel', 0xb8b4ac, { age: 0.2 }).box(-1.9, 1.05, 1.15, 0.8, 0.46, 0.5).box(-1.9, 1.51, 1.15, 0.86, 0.05, 0.54); // the machine
  if (g.fine) {
    g.ink('metal', 0x2a2624).both((g) => g.beam([0.2, 1.2, 1.4], [0.2, 1.18, 1.62], 0.04, 0.04));
    for (let i = 0; i < 6; i++) g.ink('glaze', [0xe8e0d0, 0x5a7a72, 0xb0603a][i % 3]).push().move(-0.9 + i * 0.16, 1.05, 1.2).round([[0.03, 0], [0.05, 0.09], [0.04, 0.09], [0.02, 0.02]], 8).pop(); // prettier-ignore
    for (let i = 0; i < 5; i++) g.ink('glass', 0x6a4a2c).push().move(0.6 + i * 0.28, 1.05, 1.1).round([[0.09, 0], [0.09, 0.22], [0.06, 0.27], [0, 0.29]], 10).pop(); // prettier-ignore
  }
  g.push().move(0, 2.05, 1.95);
  P.sign(g, ['กาแฟดอย', 'HILL COFFEE'], 2.6, 0.55, { back: 0x3a2a1c, ink: 0xf0dcb0 });
  g.move(0, -0.8, -3.92).turn(180); // and one for those who come from the road
  P.sign(g, ['กาแฟดอย', 'HILL COFFEE'], 3.4, 0.9, { back: 0x3a2a1c, ink: 0xf0dcb0 });
  g.pop();
  return g;
}

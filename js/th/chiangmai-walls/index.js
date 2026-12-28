// The four corner forts of the old town of Chiang Mai and its other four gates; Tha Phae Gate is a place of its own. Outlines from the open map (the
// fort of Ku Hueang, which it lacks, worked out from the bend of the moat round it); heights worked out: walls built up again 3.6 m, ruins 3 to 5 m.
import { bench, lampPost } from '../kit/parts.js';
import { stall } from '../kit/houses.js';
import { circle, hedge } from '../lanna/index.js';
import { fountains, gateTower, litter, remains, townWall } from '../lanna/walls.js';
import { COPY } from '../kit/mats.js';
export { place } from './place.js';
const { atan2, hypot, PI } = Math;
// prettier-ignore
const SI_PHUM = [[694.9, -745.8], [694.7, -742], [747.9, -739.7], [748.8, -736.9], [748.4, -716.7], [749.6, -686.7], [754.3, -686.6], [756.5, -737.5], [763, -739.6], [764.3, -742.3], [759.5, -751.1], [737.4, -751.8], [728.5, -745]],
  KATAM = [[664.7, 767.5], [664.1, 764.5], [662.1, 762.4], [656, 777.8], [646.4, 789.3], [640.2, 793.4], [634.5, 795], [631.3, 795.2], [631.6, 799], [639.8, 798.9], [649.3, 796.4], [651, 802.4], [658.1, 803.3], [663.4, 799], [664.9, 790.4], [664.6, 789.1], [660.1, 787.5]],
  // the long wall to the east, the fort itself, the shorter wall to the south
  HUA_LIN_WALL = [[-534.4, -785.4], [-761.1, -792.5], [-820.1, -795.7], [-821, -786.8], [-801.7, -789.1], [-534.7, -782.5]],
  HUA_LIN = [[-820.1, -795.7], [-826.1, -793.6], [-829.5, -797.4], [-833.1, -798.4], [-839.3, -796.9], [-842.5, -789.3], [-837.5, -783.8], [-842.4, -775], [-845.2, -760.3], [-847, -721], [-842.7, -721], [-838, -769.7], [-834.5, -775.7], [-827.8, -782.9], [-821, -786.8]];
// the round fort of Ku Hueang with the walls that run off along the two arms of the moat
const KU_HUEANG = [[-896.5, 700], [-892.6, 700.2], [-894.4, 733], [-890, 742], [-880, 752], [-868, 758], [-850, 760], [-850, 764], [-879, 763.6], [-884, 764.6], ...circle(10.6, 9, -896, 753.4, 20, -120), [-903.4, 742], [-899, 734]]; // prettier-ignore
const MEAN = (L) => [0, 1].map((k) => L.reduce((s, p) => s + p[k], 0) / L.length);
// draws f in a frame that stands at the middle of a wall from a to b, its outer side towards the moat (to the right of the way from a to b)
const along = (g, a, b, y, f) => g.at((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, (atan2(b[0] - a[0], b[1] - a[1]) * 180) / PI - 90, 1, (g) => f(g, hypot(b[0] - a[0], b[1] - a[1]))); // prettier-ignore

export function build(P) {
  P.flood(0xffb060, 1.2, 8);
  // ---- the corners ----
  const fort = (name, line, y, h, o) => P.part(name, { near: 220, close: 22 }, (g) => { const [x, z] = MEAN(line); g.at(x, y, z, 0, 1, (g) => remains(g, line.map((p) => [p[0] - x, p[1] - z]), h, o)); }); // prettier-ignore
  fort('Si Phum', SI_PHUM, -2, 4.6, { seed: 3, teeth: 0.62 });
  fort('Katam', KATAM, -3, 3.4, { seed: 5, teeth: 0.45, o: { q: 0.5 } });
  fort('Ku Hueang', KU_HUEANG, -1.8, 4.9, { seed: 8, teeth: 0.85, o: { q: 0.2, age: 0.6 } });
  fort('Hua Lin', HUA_LIN, 3.3, 3.8, { seed: 11, teeth: 0.6 });
  fort('Hua Lin wall', HUA_LIN_WALL, 3.3, 2.1, { seed: 13, teeth: 0.3, o: { q: 0.55 } });
  P.part('fallen bricks', { near: 80 }, (g) => litter(g, [[742, -2, -733, 2.6, 1], [744, -2, -708, 2, 2], [706, -2, -739, 2, 3], [650, -3, 779, 2.4, 4], [636, -3, 789, 2, 5], [-888, -1.8, 738, 2, 6], [-829, 3.3, -776, 2.2, 7], [-700, 3.3, -784, 2.4, 8]])); // prettier-ignore

  // ---- the gates: two stretches of wall and the road between them, each stretch closed by a low tower at the road ----
  // each from its far end to the road; a wall drawn the other way round shows its other side to the moat
  const flip = (g, a, b, t, y) => along(g, b, a, y, (g, l) => (g.at(2.5, 0, 0, 0, 1, (g) => townWall(g, l - 5, 3.6, t, { ends: [false, true], tooth: 0.95 })), g.at(-l / 2 + 2.4, 0, 0, 0, 1, (g) => gateTower(g, 4.8, t + 0.7, 4.7)))); // prettier-ignore
  const pair = (name, list) => P.part(name, { near: 240, close: 20 }, (g) => list.forEach(([a, b, t, y, turned]) => (turned ? flip(g, a, b, t, y) : along(g, a, b, y, (g, l) => (g.at(-2.5, 0, 0, 0, 1, (g) => townWall(g, l - 5, 3.6, t, { ends: [true, false], tooth: 0.95 })), g.at(l / 2 - 2.4, 0, 0, 0, 1, (g) => gateTower(g, 4.8, t + 0.7, 4.7))))))); // prettier-ignore
  pair('Chang Phueak Gate', [[[67.9, -764.9], [27, -765.9], 5.2, 0.5, 0], [[-58.2, -768], [-4.6, -766.6], 5.6, 0.9, 1]]); // prettier-ignore
  pair('Suan Dok Gate', [[[-877, 18.4], [-874.9, -25.8], 5.4, 1.4, 1], [[-873.5, -65.8], [-874.4, -48.4], 5.4, 1.7, 0]]); // prettier-ignore
  pair('Chiang Mai Gate', [[[229, 788.1], [252, 788.5], 4.4, -2.4, 0], [[309.7, 789.8], [269.2, 787.9], 4.6, -2.4, 1]]); // prettier-ignore
  pair('Suan Prung Gate', [[[-555.2, 767.3], [-528.3, 767.7], 5.1, -1.9, 0], [[-478.7, 769.7], [-505.6, 768.8], 5.4, -1.9, 1]]); // prettier-ignore

  // ---- greenery along the feet of the walls, seats, lamps ----
  P.part('beds', { near: 90 }, (g) => {
    const row = (a, b, y) => hedge(g, [[...a, y + 0.27], [...b, y + 0.27]], 0.7, 0.55, 0x4a6a2c, 0.4); // prettier-ignore
    row([30, -761.6], [66, -760.6], 0.5);
    row([-56, -763.4], [-7, -762.2], 0.9);
    row([232, 784.6], [250, 784.8], -2.4);
    row([272, 784.4], [307, 785.8], -2.4);
    row([-553, 763.4], [-531, 763.8], -1.9);
    row([-503, 764.6], [-481, 765.2], -1.9);
    row([-870.6, -23], [-872.4, 15], 1.4);
    for (const [x, z, y, a] of [[735, -734.6, -2, 0], [743.6, -722, -2, -90], [646, 781, -3, -40], [-884, 736, -1.8, 40], [-822, -778, 3.3, 30], [-800, -780, 3.3, 5]]) g.at(x, y, z, a, 1, (g) => bench(g, 1.7)); // prettier-ignore
  });
  // the night market by Chiang Mai Gate sets up along the inner side
  P.part('market at Chiang Mai Gate', { near: 90 }, (g) => {
    ['food', 'food', 'fruit', 'food', 'fruit', 'flowers', 'food', 'veg'].forEach((k, i) => g.at(274 + i * 4.6, -2.4, 781.8 + i * 0.2, 180, 1, (g) => g.nook((g) => stall(g, 2.1, { goods: k, seed: i, colour: i % 3 ? 0xd84a3a : 0x3a7ac0 }), 26))); // prettier-ignore
  });
  // bulbs on a wire over the stalls and over the tables on the other side of the way, where people sit on low stools and eat
  const bulbs = Array.from({ length: 8 }, (_, i) => [274 + i * 4.6, 0.02, 781.2 + i * 0.2]).concat([[289, 0.1, 773], [294, 0.1, 773], [299, 0.1, 773]]); // prettier-ignore
  for (const [x, y, z] of bulbs) P.lamp(x, y, z, 0.32, 0xffd9a0);
  const TABLES = [[288.5, 774.4, 5], [291.8, 771.9, -8], [295, 774.5, 12], [298.2, 772, 0], [300.2, 775, -6]], stools = TABLES.flatMap(([x, z], i) => [0, 1, 2, 3].map((k) => { const a = ((k * 90 + 45 + i * 13) * PI) / 180; return [x + Math.sin(a) * 0.82, -2.4, z + Math.cos(a) * 0.82, k * 90, 1, [0xc8322a, 0x2a62b0, 0xc8322a, 0x2f8a4a][(i + k) % 4]]; })); // prettier-ignore
  P.copies('stools', { near: 45, far: 120 }, (g) => { g.ink('plain', COPY).round([[0.17, 0], [0.13, 0.4], [0.15, 0.42], [0, 0.42]], g.sides(10, 5)); }, stools); // prettier-ignore
  P.part('floor of the market', { near: 90, solid: false }, (g) => P.paving(g, [[285.8, 764], [303.4, 764.4], [303.4, 776.4], [285.8, 776]], { mat: 'concrete', colour: 0xa8a298, ink: { age: 0.6 }, lift: 0.04, kerb: 0.06 })); // prettier-ignore
  P.part('tables at the market', { near: 70 }, (g) => {
    for (const [x, z, a] of TABLES)
      g.at(x, -2.4, z, a, 1, (g) => {
        g.ink('steel', 0xb8bcc0, { age: 0.3 }).box(0, 0.66, 0, 1.1, 0.03, 0.75);
        for (const s of [-1, 1]) for (const t of [-1, 1]) g.box(s * 0.48, 0, t * 0.3, 0.035, 0.66, 0.035);
        if (!g.fine) return;
        // bowls, a jug of water, the rack with chilli, sugar, fish sauce and vinegar
        for (const [u, v] of [[-0.3, 0.18], [0.28, 0.2], [-0.26, -0.2], [0.3, -0.16]]) g.at(u, 0.69, v, 0, 1, (g) => g.ink('china', 0xf0f0ea).round([[0.04, 0], [0.09, 0.055], [0.08, 0.055], [0, 0.03]], 9).ink('plain', 0xb8622a).ball(0, 0.038, 0, 0.055, 0.016, 0.055, 6)); // prettier-ignore
        for (const [u, c] of [[-0.07, 0xb02a1c], [0, 0xe8e0d0], [0.07, 0x6a3a1c]]) g.ink('plain', c).at(u, 0.69, 0, 0, 1, (g) => g.round([[0.028, 0], [0.028, 0.09], [0, 0.1]], 6)); // prettier-ignore
      });
    // the wires the bulbs hang from
    g.ink('plain', 0x1c1c1c);
    for (const L of [[[271, 0.5, 781.1], [289, 0.12, 781.9], [309, 0.5, 782.8]], [[286, 0.6, 772.8], [294, 0.22, 773], [303, 0.6, 773]]]) g.tube(L.map((p) => [...p, 0.012]), 4, { smooth: 4 }); // prettier-ignore
    for (const x of [286, 303]) g.ink('teak', 0x5a4a3a).box(x, -2.4, 772.9, 0.08, 3.05, 0.08);
  });
  const posts = [[736, -2, -733.4], [742.4, -2, -712], [644, -3, 782], [-886, -1.8, 733], [-866, -1.8, 752], [-824, 3.3, -777], [-790, 3.3, -781], [34, 0.5, -759], [-12, 0.9, -760.6], [-869, 1.4, -14], [-867, 1.7, -56], [246, -2.4, 783], [276, -2.4, 783], [-534, -1.9, 762], [-499, -1.9, 763]]; // prettier-ignore
  for (const [x, y, z] of posts) P.lamp(x, y + 3.6, z, 0.55, 0xffcf96);
  P.copies('lamp posts', { near: 60, far: 400 }, (g) => lampPost(g, 3.6, { style: 'lantern', colour: 0x2e2a26 }), posts); // prettier-ignore
  // light on the brick from the bank of the moat
  for (const [x, y, z] of [[756, -1, -753], [766, -1, -744], [668, -2, 797], [660, -2, 805], [-908, -1, 756], [-899, -1, 766], [-838, 4, -801], [-848, 4, -780], [48, 1.4, -770], [-32, 1.8, -772], [-881, 2.4, -4], [-878, 2.6, -57], [241, -1.6, 792], [290, -1.6, 793], [-541, -1, 772], [-492, -1, 773]]) P.lamp(x, y, z, 0.4, 0xffa850, { spark: false }); // prettier-ignore

  // ---- trees: flowering ones along the inner bank, big ones by the forts ----
  const flowers = ['trumpet', 'shower', 'flame', 'trumpet', 'angsana'];
  [[728, -731], [716, -731.6], [702, -731], [738.6, -700], [739, -688], [640, 778], [652, 768], [-880, 728], [-886, 712], [-862, 747], [-846, 750], [-816, -776], [-784, -778], [-764, -778], [-744, -777], [-724, -777], [-704, -776], [-684, -776], [-664, -776], [-644, -775], [-624, -775], [-604, -775], [-584, -774], [-564, -774], [-831, -760], [-834, -742], [44, -757.4], [58, -757], [-22, -759], [-40, -759.6], [-866.6, -6], [-867.4, 10], [-866, -62], [236, 781.4], [-548, 760.6], [-488, 762]].forEach(([x, z], i) => P.tree(flowers[(i * 3) % 5], x, z, 7.5 + ((i * 7) % 5) * 0.6, { wide: 4 })); // prettier-ignore
  P.tree('fig', 741.6, -728, 13, { wide: 5 });
  P.tree('fig', -874, 742, 14, { wide: 5 });
  P.tree('rain', 646, 772, 14, { wide: 5 });
  P.tree('rain', -822, -768, 14, { wide: 5 });

  // ---- the fountains of the moat ----
  fountains(P, [[708.8, -3.3, 286.3], [733.9, -2.3, -95.5], [738, -2.3, -151.8], [743.9, -2.6, -242.5], [-878.5, 1.3, -286.5], [-893, -0.2, 120], [180, -0.9, -777], [-180, 1.4, -787], [470, -1.6, -768], [-30, -2.7, 795], [380, -3.1, 806], [-400, -2.4, 787], [694, -3.6, 480], [768, -2.9, -600]]); // prettier-ignore

  life(P);
}

// guests at the market's tables: x, height of the seat, z, the way they look
const STOOLS = [[288.5, 774.4, 0], [291.8, 771.9, 1], [295, 774.5, 2], [298.2, 772, 3], [300.2, 775, 4]].flatMap(([x, z, i]) => [0, 1, 2, 3].map((k) => { const d = k * 90 + 45 + i * 13, a = (d * PI) / 180; return [x + Math.sin(a) * 0.82, -1.98, z + Math.cos(a) * 0.82, d + 180, 0.42, (i + k * 2) % 5 !== 1]; })); // prettier-ignore
const TABLES_SEATS = STOOLS.filter((q) => q[5]).map((q) => q.slice(0, 4));
// old trees over the three swept yards beside Ratchadamnoen Road: a rain tree and a mango each
const YARDS = [[466.8, 45.4], [480.2, 44.5], [-251.5, -4.3], [-233.0, -4.8], [-88.8, 3.4], [-72.3, 2.7]]; // prettier-ignore
function life(P) {
  YARDS.forEach(([x, z], i) => P.tree(i % 2 ? 'mango' : 'rain2', x, z, i % 2 ? 7 : 9, { lamp: 4, wide: i % 2 ? 4 : 5 }));
  P.crowd(292, 779.2, 8, 2.4);
  P.crowd(278, 779, 6, 3);
  P.seat(TABLES_SEATS);
  P.chairs(STOOLS.map((q) => q.slice(0, 5)));
  P.crowd(732, -731, 3, 2);
  P.crowd(-862, -40, 3, 2);
  P.crowd(40, -757, 3, 2);
  P.walk([[262, 776], [284, 778.6], [308, 780]], { width: 2.4, perMetre: 0.2 }); // prettier-ignore
  P.walk([[-810, -779], [-700, -779], [-560, -776]], { width: 1.6, perMetre: 0.03 }); // prettier-ignore
  P.sound('market', 290, 0, 781, { r: 34 });
  P.sound('birds', 735, 4, -725, { r: 40 });
  P.sound('birds', -876, 4, 742, { r: 40 });
  const about = (id, name, local, x, z, en, th) => P.point({ id, name, local, x, z, r: 6, kind: 'view', about: { en, th } }); // prettier-ignore
  about('si-phum', 'Chaeng Si Phum', 'แจ่งศรีภูมิ', 740, -730, 'The north-eastern corner, “glory of the land”. The chronicles say that the building of the wall began here in 1296.', 'มุมตะวันออกเฉียงเหนือ “ศรีแห่งแผ่นดิน” ตำนานเล่าว่าการก่อกำแพงเมืองเริ่มจากที่นี่ใน พ.ศ. 1839'); // prettier-ignore
  about('katam', 'Chaeng Katam', 'แจ่งก๊ะต๊ำ', 644, 784, 'The south-eastern corner, the lowest of the town. The water gathered here in a pond with many fish, and katam is a trap to catch them.', 'มุมตะวันออกเฉียงใต้ เป็นที่ต่ำที่สุดของเมือง น้ำไหลมารวมเป็นหนองมีปลาชุม ก๊ะต๊ำคือเครื่องมือดักปลา'); // prettier-ignore
  about('ku-hueang', 'Chaeng Ku Hueang', 'แจ่งกู่เฮือง', -884, 742, 'The south-western corner, called after the ku, the grave tower, of a man named Hueang. Its round fort is the best kept of the four.', 'มุมตะวันตกเฉียงใต้ เรียกตามกู่บรรจุกระดูกของชายชื่อเฮือง ป้อมกลมที่นี่เหลือสมบูรณ์ที่สุดในสี่แจ่ง'); // prettier-ignore
  about('hua-lin', 'Chaeng Hua Lin', 'แจ่งหัวลิน', -826, -774, 'The north-western corner, the highest of the town. Water from Doi Suthep came in here through channels of wood, the lin.', 'มุมตะวันตกเฉียงเหนือ เป็นที่สูงที่สุดของเมือง น้ำจากดอยสุเทพไหลเข้าเมืองตรงนี้ตามรางไม้ที่เรียกว่าลิน'); // prettier-ignore
  about('chang-phueak', 'Chang Phueak Gate', 'ประตูช้างเผือก', 14, -756, 'The northern gate, first called Hua Wiang, the head of the town. Its later name comes from the monument of two white elephants on the road beyond.', 'ประตูด้านเหนือ เดิมชื่อประตูหัวเวียง ชื่อปัจจุบันมาจากอนุสาวรีย์ช้างเผือกสองเชือกริมถนนนอกประตู'); // prettier-ignore
  about('suan-dok', 'Suan Dok Gate', 'ประตูสวนดอก', -864, -36, 'The western gate, on the way to what was once a garden of flowers and is now Wat Suan Dok.', 'ประตูด้านตะวันตก ทางไปสวนดอกไม้เดิมซึ่งปัจจุบันคือวัดสวนดอก'); // prettier-ignore
  about('chiang-mai-gate', 'Chiang Mai Gate', 'ประตูเชียงใหม่', 262, 780, 'The southern gate, where the road from Lamphun came in. In the evening people come here to eat.', 'ประตูด้านใต้ เป็นทางเข้าของถนนจากลำพูน ตกเย็นผู้คนมาหาของกินกันที่นี่'); // prettier-ignore
  about('suan-prung', 'Suan Prung Gate', 'ประตูสวนปรุง', -516, 762, 'The second gate in the south wall. The dead were carried out through it, for none was to be burnt inside the walls.', 'ประตูที่สองของกำแพงด้านใต้ ใช้นำศพออกไปนอกเมือง เพราะห้ามเผาศพภายในกำแพง'); // prettier-ignore
}

// The Three Friends in Cheow Lan lake, Khao Sok, and a village of rafts under the great wall. Where the rocks, the island and the raft stage stand
// is from the open map; what the rocks and the rafts look like from open pictures on Commons ("Three Friends Mountain", "Rajjaprabha Dam
// Reservoir", "Floating Huts"), the height of the rocks from the long-tail boats before them. How the rocks stand to each other, the height of the
// tower on the island and the plan of the rafts are judged by eye; the name of the rafts is invented.
import { karst, stone } from '../karst.js';
import { foam, fleet, kayak } from '../andaman.js';
import { paddlers, guests, country } from '../andaman-life.js';
import { village, hutsFor, WALK } from './rafts.js';
import { snag, tour } from './water.js';
import { place, at, TURN } from './place.js';
export { place };
const { sin, cos, PI } = Math;
// an outline round x, z: half as wide as w, l, turned by a, never a true oval
const lump = (x, z, w, l, a, seed) =>
  Array.from({ length: 18 }, (_, i) => {
    const t = (i / 18) * 2 * PI, k = 1 + 0.1 * sin(t * 3 + seed) + 0.07 * sin(t * 5 + seed * 2.3), p = (a * PI) / 180, u = (w / 2) * k * cos(t), v = (l / 2) * k * sin(t); // prettier-ignore
    return [x + u * cos(p) + v * sin(p), z - u * sin(p) + v * cos(p)];
  });
const SMALL = { foot: -5, tile: 24, cells: [1.8, 0.6, 0.3], near: 420, close: 60, notch: 0.35, tide: 0.4, ledges: 0.7, drip: 0.5, trees: 1.7, tall: [1.6, 3.4], hung: 1.6, green: 0.6 }; // prettier-ignore
export function* build(P) {
  stone(P);
  if (P.flat) P.part('lake', { solid: false }, (g) => g.ink('water', 0x1f6f5c).flat([[-900, -900], [900, -900], [900, 900], [-900, 900]], 0)); // prettier-ignore
  // ---- the friends: seen from the lake in the north-west the ragged one stands on the left, the broad one on the right ----
  // Pillars this small are given their form by hand: a foot from the outline, and through it blades of rock (adds), read off the pictures
  const ragged = yield* karst(P, 'ragged', { ...SMALL, plan: lump(20, -19, 15.5, 12.5, 45, 1), h: 17, seed: 4, lean: 0, rough: 1.1, hollow: 0.5, ledges: 0.6, shoulder: 0.95, round: 0.4, trees: 7, green: 0.35, hung: 2.8,
    profile: [[-5, -1.4], [0, -0.2], [2.5, 0.9], [6, 2.2], [8.5, 3.8], [10, 5.4], [11.2, 7.6], [12.5, 10.5], [20, 15]],
    adds: [{ pts: [[22, 1, -21, 4], [22.8, 7, -21.8, 2.9], [23.1, 10.4, -22.1, 1.5], [22.6, 12.4, -21.6, 1.15], [23.2, 14.2, -22.2, 1.35], [23, 15.8, -22, 0.7], [23.3, 17, -22.2, 0.2]], rough: 1.1 }, { pts: [[18, 1, -17, 3.8], [17, 7, -16.2, 2.7], [16.8, 10.2, -16, 1.3], [17.1, 12.4, -16.3, 0.8], [17, 13.9, -16.2, 0.2]], rough: 1.1 }, { pts: [[20, 1, -19, 4], [20.2, 7.5, -19.2, 3], [20.3, 10.6, -19.2, 0.7]], rough: 1.2 }] }); // prettier-ignore
  const pointed = yield* karst(P, 'pointed', { ...SMALL, plan: lump(3, -3.5, 12, 10.5, 45, 2.4), h: 20, seed: 11, lean: 0, rough: 0.95, hollow: 0.6, ledges: 0.5, shoulder: 0.95, round: 0.5, trees: 1.5, tall: [1.6, 3],
    profile: [[-5, -0.8], [0, -0.3], [4, 0.2], [8, 1], [11, 2], [13.5, 3.2], [15.5, 4.8], [17.5, 6.6], [22, 10]],
    adds: [{ pts: [[3, 1, -3.5, 4.6], [3, 7, -3.4, 4.2], [3.3, 12, -3.7, 3.1], [3, 15.4, -3.4, 2.1], [3.3, 18, -3.7, 1.2], [3, 20, -3.4, 0.7], [3.2, 21.3, -3.6, 0.2]], rough: 1.2 }] }); // prettier-ignore
  const small = yield* karst(P, 'small', { ...SMALL, plan: lump(4.5, 15.5, 10.5, 9.5, 20, 3.9), h: 14.5, seed: 7, lean: 0, rough: 0.95, hollow: 0.6, ledges: 0.5, shoulder: 0.95, round: 0.5, trees: 1.2, green: 0.9,
    profile: [[-5, -0.3], [0, 0.1], [2, -0.2], [6, 0.2], [9, 1.2], [11.5, 2.6], [13.5, 4.4], [16, 7]],
    adds: [{ pts: [[4.5, 1, 15.5, 4], [4.6, 8, 15.4, 3.5], [4.4, 11.5, 15.6, 2.3], [4.6, 14, 15.4, 0.9], [4.5, 15.2, 15.5, 0.2]], rough: 1.1 }] }); // prettier-ignore
  const broad = yield* karst(P, 'broad', { ...SMALL, plan: lump(-15.5, 14.5, 14.5, 12.5, 45, 5.2), h: 21, seed: 9, lean: 0, rough: 0.85, hollow: 0.7, ledges: 0.4, shoulder: 0.95, round: 0.5, trees: 1.2, tall: [1.8, 3.6], green: 0.9,
    profile: [[-5, 0], [0, 0.4], [2, -0.2], [7, -0.6], [12, -0.2], [16, 0.9], [18.5, 2.4], [20.5, 4.4], [23, 7]],
    adds: [{ pts: [[-15.5, 1, 14.5, 5], [-15.5, 13, 14.5, 5.3], [-15.2, 17, 14.2, 4], [-14.6, 19.6, 13.8, 2], [-14.4, 21.6, 13.6, 0.5]], rough: 1.2 }, { pts: [[-18, 6, 16.5, 3.4], [-18.2, 15, 16.8, 3], [-18.4, 18.6, 17, 1.4]], rough: 1.2 }] }); // prettier-ignore
  // the tower on the island behind them
  yield* karst(P, 'tower', { plan: lump(-20, 172, 30, 26, 20, 0.7), h: 66, foot: 4, seed: 6, lean: 0.04, notch: 0, rough: 1.1, ledges: 1.1, shoulder: 0.84, round: 0.7, tile: 48, trees: 2.6, tall: [3, 6.5], hung: 3,
    profile: [[0, 0], [20, 0.4], [40, 1], [52, 2.4], [60, 4.6], [66, 7.5]] }); // prettier-ignore
  // the wall over the rafts: where the great cliff comes down to its wood
  yield* karst(P, 'wall', { plan: [[199, -190], [205, -150], [196, -112], [203, -84], [194, -52], [199, -22], [191, 6], [198, 34], [214, 58], [262, 52], [262, -196]], h: 104, foot: 4, seed: 15, lean: 0.07, notch: 0, rough: 1.05, hollow: 1.3, ledges: 1.2, crags: 0.3, shoulder: 0.78, round: 0.5, cells: [6, 2.2, 1.15], near: 240, close: 24, trees: 7.5, tall: [4, 9], keep: (x) => x < 236 }); // prettier-ignore
  // and the bastion north of them, two hundred metres straight out of the water
  yield* karst(P, 'bastion', { plan: [[198, -128], [189, -152], [193, -178], [188, -204], [197, -232], [214, -256], [268, -262], [268, -128]], h: 214, foot: -5, seed: 21, lean: 0.05, notch: 1.6, tide: 0.6, rough: 1.2, hollow: 1.5, ledges: 1.3, crags: 0.7, shoulder: 0.8, round: 0.6, tile: 96, cells: [14, 4.8, 2.4], near: 300, close: 26, trees: 10, tall: [5, 10], hung: 7, keep: (x) => x < 236 }); // prettier-ignore
  // the next headland, across a bay
  yield* karst(P, 'headland', { plan: [[112, -640], [100, -580], [104, -512], [134, -472], [172, -450], [202, -420], [262, -410], [276, -470], [270, -640]], h: 262, foot: -5, seed: 27, lean: 0.06, notch: 1.6, tide: 0.6, rough: 1.25, hollow: 1.5, ledges: 1.4, crags: 0.8, shoulder: 0.78, round: 0.7, tile: 128, cells: [18, 7, 2.2], near: 280, close: 24, trees: 13, tall: [6, 11], hung: 12, keep: (x, z) => x < 240 && z > -620 }); // prettier-ignore
  // the great wall south of them, which the rocks stand before when one comes over the lake
  yield* karst(P, 'great wall', { plan: [[232, 46], [222, 74], [227, 100], [216, 124], [227, 152], [219, 176], [241, 198], [262, 212], [284, 236], [296, 266], [318, 300], [298, 334], [290, 380], [306, 430], [400, 430], [400, 46]], h: 268, foot: 0, seed: 33, lean: 0.12, notch: 0, rough: 1.25, hollow: 1.5, ledges: 1.6, crags: 0.8, shoulder: 0.75, round: 0.6, tile: 128, cells: [18, 7, 2.2], near: 240, close: 24, trees: 12, tall: [6, 11], hung: 12, keep: (x, z) => x < 372 }); // prettier-ignore
  // the few tall trees that have found room on top
  for (const [x, z, y, h, k] of [[-18, 12.6, 19.4, 6.2, 'mango'], [-12.6, 15, 19.2, 7.4, 'fig'], [6.4, -0.6, 11.5, 4.2, 'mango'], [23.6, -16, 6.6, 3.6, 'shower']]) // prettier-ignore
    if (broad.f(x, y - 1, z) > 0 || pointed.f(x, y - 1, z) > -0.6 || ragged.f(x, y - 1, z) > -0.6) P.tree(k, x, z, h, { y: y - 0.4, wide: 0, lamp: 0, roots: true }); // prettier-ignore
  foam(P, 'ring', (x, z) => Math.max(...[ragged, pointed, small, broad].map((F) => F.f(x, 0, z))), [-32, -36, 36, 32], { wide: 0.5, y: 0.06, near: 90 }); // prettier-ignore
  // ---- the rafts ----
  yield* village(P);
  // ---- what the lake has drowned: trees that have stood in it since 1987 ----
  const SNAGS = [[-52, -8, 9], [-58, 0, 6], [-47, 6, 7.5], [64, 58, 8], [58, 66, 5.5], [70, 50, 6.5], [96, 58, 7], [150, -128, 9], [158, -140, 7], [143, -136, 5], [-90, 190, 8], [-98, 214, 6.5], [-86, 226, 9.5], [40, -120, 6], [-140, -60, 8]]; // prettier-ignore
  for (let k = 0; k < 3; k++)
    P.copies(`drowned tree ${k}`, { near: 160, close: 26, far: 1500 }, snag(k), SNAGS.filter((_, i) => i % 3 === k).map(([x, z, h], i) => [x, 0, z, i * 137 + k * 50, h / 8])); // prettier-ignore
  P.bump({ posts: SNAGS.map(([x, z, h]) => [x, z, 0.25, -3, h * 0.7]) });
  // ---- boats ----
  const lie = (x, z, a, c) => [...at(x, z), TURN + a, c];
  fleet(P, 'long-tails', 'longtail', [lie(13.2, 14, 4, 0x8a3a24), lie(16.4, 14.4, -5, 0x2a6a5a), lie(-13.4, 15, 176, 0x2a5a8a), lie(46, 6, 93, 0x9a5a24)], { near: 90, far: 1100 }); // prettier-ignore
  P.copies('kayaks at the raft', { near: 60, far: 400, close: 0, rock: 90 }, kayak, [[-31, 7.2, 90, 0xf0b020], [-27, 7.4, 86, 0xe8641e], [28, 7.3, 92, 0x2f9a62], [32.4, 7.2, 88, 0xf0b020]].map(([x, z, a, c]) => { const [X, Z] = at(x, z); return [X, 0.02, Z, TURN + a, 1, c]; })); // prettier-ignore
  paddlers(P, 'kayak', [[96, -20], [58, -34], [28, -44], [-6, -26], [-34, -6], [-38, 30], [-6, 38], [22, 34], [30, 6], [60, 6], [92, 0]], { n: 2, pace: 0.9 }); // prettier-ignore
  tour(P);
  // ---- to be found ----
  P.point({ id: 'three-friends', name: 'The Three Friends', local: 'เขาสามเกลอ', x: 3, z: -3, y: 0, r: 34, kind: 'view', about: { en: 'Hin Sam Kloe, three rocks that were the tops of a ridge until the water came. Every boat on the lake slows down here for a picture. Look again: there is a fourth, who hides behind the others.', th: 'หินสามเกลอเคยเป็นยอดเขาก่อนน้ำจะท่วม เรือทุกลำชะลอให้ถ่ายรูปที่นี่ มองดีๆ มีก้อนที่สี่แอบอยู่ข้างหลังเพื่อน' } }); // prettier-ignore
  const [hx, hz] = at(...hutsFor()[4]);
  P.point({ id: 'raft-bed', name: 'A bed on the water', local: 'ที่นอนกลางน้ำ', x: hx, z: hz, y: WALK, r: 3, kind: 'door', about: { en: 'A mattress, a net, a fan that stops when the generator does at ten. Then the gibbons have the lake to themselves until six, when the mist comes over the water.', th: 'ฟูกหนึ่งหลัง มุ้งหนึ่งผืน พัดลมหยุดพร้อมเครื่องปั่นไฟตอนสี่ทุ่ม เหลือแต่เสียงชะนี กับหมอกบนผิวน้ำตอนหกโมงเช้า' } }); // prettier-ignore
  P.sound('water', ...((q) => [q[0], 0.3, q[1]])(at(0, 5)), { r: 55 });
  P.sound('birds', 150, 12, -40, { r: 130 });
  P.sound('birds', -5, 14, 130, { r: 90 });
  void [guests, country];
}

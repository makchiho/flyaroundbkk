// The old steel bridge at Tha Pai, on foot across the river Pai. Line and length (191 m) from the open map, banks and river from the land of the game.
// How many spans it has and how high they are is not measured but judged. Where its steel came from is disputed, so the words here do not say.
import { bench, lampPost, pot } from '../kit/parts.js';
import { stall } from '../kit/houses.js';
import { truss } from '../kit/town.js';
import { dice } from '../kit/ruins.js';
import { place } from './place.js';
export { place };
const { PI, sin, cos } = Math;
const X = 0.9, // the middle of the deck
  Y = 0.95, // its planks
  END = 95.6,
  N = 6,
  L = (2 * END) / N,
  WATER = -3.5, // the river, below the banks
  STEEL = 0x55645c; // green-grey paint, much of it gone
const heads = Array.from({ length: N }, (_, i) => END - i * L);
export function build(P) {
  P.flood(0xffd9a0, 0.8, 9);
  P.copies('span', { near: 90, far: 1500 }, span, heads.map((z) => [X, Y, z, 0])); // prettier-ignore
  P.copies('planks', { near: 45, far: 500 }, planks, Array.from({ length: N * 4 }, (_, i) => [X, Y, END - (i * L) / 4, i & 1 ? 180 : 0, 1]).map(([x, y, z, a]) => [x, y, a ? z - L / 4 : z, a])); // prettier-ignore
  P.part('deck', { near: 1e4 }, (g) =>
    g.ink('teak', 0x6b5d4c, { age: 0.85, q: 1 }).box(X, Y - 0.16, 0, 4.2, 0.1, 2 * END, { under: true }),
  );
  P.bump({ walls: [1, -1].map((s) => [X + s * 1.95, END, X + s * 1.95, -END, Y - 0.4, Y + 1.25]) });
  P.copies('pier', { near: 60, far: 1500, solid: true }, pier, heads.slice(1).map((z) => [X, Y - 0.75, z, 0])); // prettier-ignore
  P.part('bridgeheads', { near: 120 }, (g) => {
    for (const s of [1, -1]) {
      g.ink('concrete', 0x948f82, { age: 0.8 }).box(X, -5, s * (END + 0.6), 5.6, Y + 4.7, 1.4);
      g.both(() => 0);
      for (const k of [1, -1])
        g.box(X + k * 2.7, -1, s * (END + 2.2), 0.45, Y + 2, 4.4).box(X + k * 2.7, Y + 1, s * (END + 4.4), 0.7, 0.55, 0.7, {
          top: 0.8,
        });
    }
    // stones that keep the bank
    const r = dice(9);
    g.ink('rock', 0x8a857a, { age: 0.5, q: 0.3 });
    for (let i = 0; i < 22; i++) {
      const x = -9 + r() * 12, z = 58 + r() * 5, s = 0.4 + r() * 0.7; // prettier-ignore
      g.at(x, P.ground(x, z) - 0.1, z, r() * 360, 1, (g) => g.ball(0, 0, 0, s, s * 0.6, s * 0.8, 7));
    }
  });
  P.part('squares', { near: 110, solid: false }, (g) => {
    for (const s of [1, -1]) {
      const a = s > 0 ? [[-10, 95.9], [3.6, 95.9], [3.6, 117], [-10, 117]] : [[-8, -115], [3.6, -115], [3.6, -95.9], [-8, -95.9]]; // prettier-ignore
      P.paving(g, a, { mat: 'bricks', colour: 0x9a5f48, lift: 0.13, kerb: 0.1 });
      // towards the main road the ground falls away: a wall down to it, and a hedge between that and the pavement
      g.ink('concrete', 0x948f82, { age: 0.6 }).box(3.6, -1.6, s * (s > 0 ? 106.45 : 105.45), 0.24, 2.6, s > 0 ? 21.1 : 19.1);
    }
    // where one leaves the car, beside the road from Chiang Mai
    P.paving(g, [[1.4, -133], [2.6, -124], [-1, -118.4], [3.6, -115.2], [-9, -115.2], [-9, -117.4], [-24.4, -118], [-24.4, -129.6], [-9, -131.4]], { mat: 'gravel', colour: 0x9a866c, lift: 0.07 }); // prettier-ignore
    // trodden down to the sand
    P.path(g, [[-9, 102], [-13, 90], [-14, 74], [-13, 64], [-12, 55]], 1.2, { mat: 'mud', colour: 0x86684a, lift: 0.08, smooth: 4 }); // prettier-ignore
  });
  for (const s of [1, -1])
    for (let i = 0; i < 17; i++) P.tree('shrub', 4.45, s * (97.6 + i * 1.12), 0.95 + 0.25 * ((i * 7) % 3), { wide: 0.8 + 0.12 * ((i * 5) % 4) }); // prettier-ignore
  P.part('at the bridge', { near: 90 }, (g) => {
    // logs one parks against, and the board that says so
    g.ink('teak', 0x6a5038, { age: 0.6 });
    for (const z of [-120.6, -123.8, -127]) g.beam([-23.2, 0.98, z - 1.2], [-23.2, 0.98, z + 1.2], 0.26, 0.26);
    g.at(-2.4, Y - 0.1, -119.6, 200, 1, (g) => {
      g.ink('teak', 0x5a3a22, { age: 0.4 }).both((g) => g.box(0.8, 0, 0, 0.12, 1.8, 0.12));
      P.sign(g.move(0, 0.9, 0.08), ['ที่จอดรถ', 'PARKING'], 1.8, 0.7, { back: 0x24506e, ink: 0xffffff });
    });
    g.at(-6.6, Y, 99.2, 0, 1, (g) => {
      g.ink('laterite', undefined, { age: 0.4 }).box(0, 0, 0, 3.6, 0.35, 0.8);
      g.ink('teak', 0x5a3a22, { age: 0.4 }).both((g) => g.box(1.4, 0.35, 0, 0.16, 1.9, 0.16));
      P.sign(g.move(0, 0.75, 0.1), ['สะพานประวัติศาสตร์ท่าปาย', 'OLD BRIDGE OF THA PAI'], 3, 1.05, { back: 0x4a2f1c, ink: 0xf2e2ba });
    });
    for (const [x, z, a] of [[-8.6, 106, 90], [-8.6, 111, 90], [-6.8, -108, 90]]) g.at(x, Y, z, a, 1, (g) => bench(g, 1.7, 'teak', 0x7a5a3c)); // prettier-ignore
    for (const [x, z, k] of [[-9, 99, 1], [-9, 115.8, 2], [2.6, 116, 3], [-7, -99, 4], [2.6, -114, 5]]) g.at(x, Y, z, k * 50, 1, (g) => pot(g, 0.75, k & 1 ? 0x4a7a34 : 0x6a8a3c)); // prettier-ignore
    [[-5.6, 114.6, 170, 'fruit', 0xb8542a], [-2.2, 115, 184, 'cloth', 0x2f6a7a], [-6, -113.4, 10, 'food', 0x3a6a3a]].forEach(([x, z, a, goods, colour], i) => g.at(x, Y, z, a, 1, (g) => stall(g, 2.1, { goods, colour, seed: i }))); // prettier-ignore
  });
  const posts = [[-3.2, 98.6], [-9.4, 108.6], [-3.2, -98.6], [-7.4, -112]]; // prettier-ignore
  P.copies('lamp post', { near: 40, far: 400, solid: true }, (g) => lampPost(g, 3.4, { style: 'globe', colour: 0x2c332e }), posts.map(([x, z]) => [x, Y, z])); // prettier-ignore
  for (const [x, z] of posts) P.lamp(x, Y + 3.1, z, 0.5, 0xffdca8);
  // on the upright in the middle of every span, left and right
  const arms = heads.flatMap((z) => [1, -1].map((s) => [X + s * 2.2, Y + 2.9, z - 0.15 - (L - 0.3) / 2, s > 0 ? 180 : 0]));
  P.copies('lamp of the bridge', { near: 40, far: 400, solid: false }, bridgeLamp, arms);
  for (const [x, y, z, a] of arms) P.lamp(x + (a ? -0.55 : 0.55), y - 0.25, z, 0.42, 0xffd9a0, { spark: false });
  // three rafts of bamboo drawn up on the sand, and one that comes down the river
  P.part('rafts', { near: 80, solid: false }, (g) => [[-17, 6, 74], [-21, 9, 80], [-25, 13, 70]].forEach(([x, z, a], i) => g.at(x, P.ground(x, z) + 0.16, z, a, 1, (g) => raft(g, i)))); // prettier-ignore
  P.moves('raft', { at: [-20, WATER, -46], far: 500 }, (g) => raft(g, 5, true), (o, t) => {
    const u = ((t * 0.9) % 150) / 150;
    o.position.set(-78 + u * 150, WATER + 0.05 + 0.03 * sin((t * 1.4) % (2 * PI)), -43 + 5 * sin(u * 5) - u * 6);
    o.rotation.set(0.015 * sin((t * 1.1) % (2 * PI)), 1.57 + 0.12 * cos(u * 5), 0.02 * cos((t * 0.9) % (2 * PI)));
  }); // prettier-ignore
  // prettier-ignore
  for (const [kind, x, z, h] of [
    ['bamboo', -16, 72, 12], ['bamboo', -28, 68, 13], ['rain', -20, 96, 16], ['flame', -14, 112, 9], ['bamboo', -22, -84, 12], ['bamboo', -40, -86, 13], ['rain', -14, -137, 16],
    ['fig', -36, 84, 14], ['mango', -15, 122, 10], ['banana', -13, -98, 4], ['banana', -15, -96, 4.6], ['trumpet', -11, -119, 8],
  ]) P.tree(kind, x, z, h);
  P.crowd(-5, 105, 4, 2.5);
  P.crowd(-3, -106, 3, 2);
  P.crowd(X, 8, 3, 1.1, { y: Y });
  P.crowd(X, -46, 2, 0.8, { y: Y, turn: -90 });
  P.walk([[X, Y, 112], [X, Y, 40], [X, Y, -20], [X, Y, -108]], { width: 1.8, perMetre: 0.05 }); // prettier-ignore
  P.sound('water', X, WATER, -45, { r: 80 });
  P.sound('birds', -20, 5, 80, { r: 70 });
  P.point({ id: 'middle', name: 'Over the river', local: 'กลางสะพาน', x: X, y: Y, z: -40, r: 5, kind: 'view', about: { en: 'The Pai comes from the hills by the border, passes the town and goes west into Burma, where it meets the Salween. In the dry months it is shallow enough for rafts of bamboo.', th: 'แม่น้ำปายไหลจากเทือกเขาชายแดน ผ่านตัวเมือง แล้วไหลไปบรรจบแม่น้ำสาละวินในพม่า หน้าแล้งน้ำตื้นพอให้แพไม้ไผ่ล่อง' } }); // prettier-ignore
  P.point({ id: 'war', name: 'The road of the war', local: 'เส้นทางสงคราม', x: -6.6, y: Y, z: 101, r: 3, kind: 'view', about: { en: 'A road from Chiang Mai through these mountains to Burma was begun in the last war, with the labour of a great many villagers. The first bridge here was of wood. The road you came on follows much of the same way.', th: 'ถนนจากเชียงใหม่ผ่านภูเขาไปพม่าเริ่มสร้างในสงครามโลกครั้งที่สองด้วยแรงชาวบ้านจำนวนมาก สะพานแรกตรงนี้เป็นไม้' } }); // prettier-ignore
}
/** one span with its foot at z = 0, running to z = -L */
function span(g) {
  g.push().move(0, -0.2, 0);
  truss(g, L - 0.3, 4.5, { kind: 'arch', h: 4.9, bow: 0.52, deck: '', colour: STEEL, panels: 8, age: 0.62 });
  g.ink('metal', STEEL, { age: 0.7 }).both((g) => g.box(0.9, -0.5, -L / 2, 0.2, 0.42, L - 0.3));
  if (g.fine)
    g.both((g) => {
      for (const y of [0.55, 0.9, 1.25]) g.beam([2.05, y, 0], [2.05, y, -L], 0.045, 0.045);
    });
  return g.pop();
}
/** a quarter of a span of planks: laid across, and two tracks along on top where the wheels ran */
function planks(g) {
  const l = L / 4, r = dice(6); // prettier-ignore
  g.solid(false);
  if (!g.fine) return g.ink('teak', 0x6b5d4c, { age: 0.85 }).box(0, -0.06, -l / 2, 4.1, 0.06, l);
  const n = 32;
  for (let i = 0; i < n; i++) g.ink('teak', 0x64574a + ((r() * 5) | 0) * 0x040403, { age: 0.6 + 0.4 * r(), q: 1 }).box((r() - 0.5) * 0.06, -0.06, -((i + 0.5) * l) / n, 4.1 + r() * 0.08, 0.045 + 0.014 * r(), l / n - 0.016); // prettier-ignore
  for (const s of [1, -1])
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 2; i++) g.ink('teak', 0x7a6a56 + ((r() * 4) | 0) * 0x040403, { age: 0.5 + 0.35 * r() }).box(s * (0.72 + k * 0.25), 0, -((i + 0.5) * l) / 2, 0.235, 0.035 + 0.012 * r(), l / 2 - 0.02); // prettier-ignore
  return g;
}
/** two round legs of concrete on a footing in the bed, with a beam over them */
function pier(g) {
  g.ink('concrete', 0x969184, { age: 0.8 });
  g.box(0, -0.9, 0, 5.4, 0.9, 1.3, { under: true });
  g.both((g) => g.push().move(1.7, -11, 0).round([[0.62, 0], [0.62, 3.6], [0.5, 3.8], [0.47, 10.1]], 14).pop()); // prettier-ignore
  g.box(0, -5.2, 0, 3.4, 0.5, 0.5, { under: true });
  return g.ink('metal', STEEL, { age: 0.7 }).both((g) => g.box(2.2, 0, 0, 0.5, 0.35, 0.9));
}
/** a bulb under a shade of enamel on an arm of pipe that reaches out towards +x */
function bridgeLamp(g) {
  g.ink('metal', 0x2c332e, { age: 0.4 }).box(0, -0.12, 0, 0.05, 0.24, 0.12);
  g.tube([[0, 0, 0, 0.018], [0.3, 0.12, 0, 0.018], [0.5, 0.1, 0, 0.018], [0.55, -0.02, 0, 0.018]], g.sides(6, 4), { smooth: g.fine ? 2 : 0 }); // prettier-ignore
  g.push().move(0.55, -0.16, 0);
  g.ink('paint', 0x2f5a48, { age: 0.3 }).round([[0.2, 0], [0.17, 0.05], [0.06, 0.11], [0.03, 0.16], [0, 0.17]], g.sides(16, 8)); // prettier-ignore
  g.ink('lamp', 0xffe6bc).ball(0, -0.02, 0, 0.09, 0.1, 0.09, g.sides(12, 6));
  return g.pop();
}
/** a raft of bamboo, 8 m long, with a bench; someone poles it */
function raft(g, seed, seats) {
  const r = dice(seed + 2);
  for (let i = 0; i < 11; i++) g.ink('teak', 0xb8a468 + ((r() * 4) | 0) * 0x050504, { age: 0.5 }).tube([[(i - 5) * 0.14, 0.02, -4 + r() * 0.3, 0.06], [(i - 5) * 0.14, 0, 0, 0.065], [(i - 5) * 0.13, 0.1, 4 + r() * 0.3, 0.05]], 7, { smooth: 3 }); // prettier-ignore
  g.ink('teak', 0x8a7444, { age: 0.5 });
  for (const z of [-3, 0, 3]) g.beam([-0.8, 0.09, z], [0.8, 0.09, z], 0.07, 0.07);
  if (seats || seed & 1) {
    g.box(0, 0.36, -0.6, 1.1, 0.06, 0.5, { under: true }).both((g) => g.box(0.45, 0.08, -0.6, 0.07, 0.3, 0.4));
    g.tube([[0.6, 0.1, 2.4, 0.025], [1.1, 0.12, -1.6, 0.02]], 5); // prettier-ignore
  }
  return g;
}
void cos;

// The hot springs in the wood south of Tha Pai: five pools down a little valley, each cooler than the last. The spring and the footpath round it are on
// the open map, the slope is the land of the game; the outlines of the pools are not mapped and are drawn here to suit the valley.
import { bench, lampPost } from '../kit/parts.js';
import { shed } from '../kit/houses.js';
import { roof } from '../kit/roof.js';
import { dice } from '../kit/ruins.js';
import { caneLantern } from '../lanna/index.js';
import { place } from './place.js';
export { place };
const { PI, sin, cos, hypot } = Math;
// x, z, height of the ground, radius, degrees, colour of the water, how much it steams
const POOLS = [
  [27, -13, 2.6, 3.4, 80, 0x4f8f86, 1],
  [0, 0, 0, 3.8, 68, 0x4a8a7c, 0.9],
  [-22, -30, -1.7, 4.4, 45, 0x457f6c, 0.6],
  [-44, -45, -3.2, 5.6, 38, 0x3f7560, 0.42],
  [-68, -62, -4.4, 7, 34, 0x3b6a54, 0.28],
]; // prettier-ignore
const LIFT = 0.16; // of the water over the ground of its pool
const edge = ([x, z, , r], i, k = 1, n = 22) => Array.from({ length: n }, (_, j) => { const a = (j / n) * 2 * PI, q = r * k * (1 + 0.14 * sin(a * 2 + i * 1.7) + 0.08 * sin(a * 3 + i * 2.9)); return [x + cos(a) * q * 1.12, z + sin(a) * q * 0.92]; }); // prettier-ignore
// flat stones to sit on at the two pools one may bathe in, the feet in the water; where they lie there is no boulder. Pool, and the way there from its
// middle in radians; `taken`: somebody sits there
const RIM = [[3, 0.5, 1], [3, 0.85, 1], [3, -1.9, 1], [3, -0.6], [3, 2.4], [4, 0.2, 1], [4, 0.5, 1], [4, 2.2, 1], [4, -1.2, 1], [4, 1.2], [4, -2.1]].map(([i, w, taken]) => {
  const [x, z, y, r] = POOLS[i], a = PI / 2 - w, q = r * (1 + 0.14 * sin(a * 2 + i * 1.7) + 0.08 * sin(a * 3 + i * 2.9)); // the edge, as above
  const u = cos(a) * q * 1.12, v = sin(a) * q * 0.92, k = 1 - 0.16 / hypot(u, v); // prettier-ignore
  return { i, taken, row: [x + u * k, y + 0.36, z + v * k, (Math.atan2(-u, -v) * 180) / PI] };
}); // prettier-ignore
const WALK = [[-104, -50], [-86, -48], [-72, -46], [-58, -36], [-46, -31], [-32, -20], [-16, -9], [-5, 7], [8, 7], [18, -1], [27, -4.5]]; // prettier-ignore
export function build(P) {
  P.flood(0xffd6a0, 0.7, 7);
  POOLS.forEach((p, i) =>
    P.part('pool ' + (i + 1), { near: 90, close: 22, solid: false }, (g) => {
      const [x, z, y, r] = p, d = dice(i + 3); // prettier-ignore
      // the crust that hot water leaves round itself: pale, then rust, then green
      for (const [k, c, l, m] of [
        [1.42, 0x8a7350, 0.06, 0.3],
        [1.22, 0xa88a60, 0.09, 0.24],
        [1.12, 0xc9bd9c, 0.12, 0.1],
      ]) {
        // prettier-ignore
        const e = edge(p, i, 1, 64).map(([a, b], j) => { const q = 1 + (k - 1) * (1 + m * sin(j * 0.2945 + i) + m * 0.8 * sin(j * 0.687 + k * 9)); return [x + (a - x) * q, z + (b - z) * q]; }); // prettier-ignore
        P.paving(g, e, { mat: 'mud', colour: c, lift: l, cell: 1.5 });
      }
      P.basin(g, edge(p, i), y + LIFT, { rim: 0.3, high: 0.1, deep: 0.5, mat: 'rock', ink: { age: 0.3 }, colour: p[5], calm: 0.5 }); // prettier-ignore
      const E = edge(p, i, 1.05, g.fine ? 30 : 12);
      for (const { row } of RIM.filter((q) => q.i === i)) g.ink('rock', 0x8d877a, { age: 0.5, q: 0.2 }).at(row[0], y - 0.1, row[2], row[3], 1, (g) => g.box(0, 0, -0.12, 0.62, 0.46, 0.62, { top: 0.9 })); // prettier-ignore
      E.forEach(([a, b], j) => {
        if (RIM.some((q) => q.i === i && hypot(q.row[0] - a, q.row[2] - b) < 1.35)) return;
        const s = (r * 0.055 + 0.13) * (0.7 + d() * 0.9) * (g.fine ? 1 : 1.9);
        g.ink('rock', [0x8d877a, 0x7a7568, 0x9c9484, 0x6d6a5c][(d() * 4) | 0], { age: 0.4, q: 0.25 * d() });
        g.at(a, y + 0.03, b, d() * 360, 1, (g) => g.ball(0, s * 0.35, 0, s * 1.25, s * 0.8, s, 8));
        void j;
      });
    }),
  );
  // what runs from pool to pool, over stones
  const RUNS = POOLS.slice(1).map((b, i) => {
    const a = POOLS[i], l = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], s = a[3] * 0.9, e = l - b[3] * 0.9; // prettier-ignore
    return Array.from({ length: 6 }, (_, k) => { const t = s + ((e - s) * k) / 5, w = k % 5 ? 1.3 * sin(k * 2.2 + i) : 0; return [a[0] + u[0] * t - u[1] * w, a[1] + u[1] * t + u[0] * w]; }); // prettier-ignore
  });
  RUNS.push([[-74, -66], [-82, -70], [-92, -71], [-108, -78]]); // prettier-ignore
  P.part('stream', { near: 80, solid: false }, (g) => {
    const d = dice(17);
    for (const line of RUNS) {
      P.path(g, line, 1.75, { mat: 'mud', colour: 0x87704e, lift: 0.13, step: 1, smooth: 4 });
      P.path(g, line, 1.05, { mat: 'water', colour: 0x5a8a78, lift: 0.18, step: 1, smooth: 4 });
      if (!g.fine) continue;
      for (let k = 0; k < line.length - 1; k++)
        for (let j = 0; j < 5; j++) {
          const t = d(), s = 0.12 + d() * 0.24, o = (d() < 0.5 ? -1 : 1) * (0.55 + d() * 0.6); // prettier-ignore
          const x = line[k][0] + (line[k + 1][0] - line[k][0]) * t + o * 0.6, z = line[k][1] + (line[k + 1][1] - line[k][1]) * t + o; // prettier-ignore
          g.ink('rock', [0x8d877a, 0x7a7568, 0x9c9484][(d() * 3) | 0], { age: 0.5, q: 0.3 }).at(x, P.ground(x, z), z, d() * 360, 1, (g) => g.ball(0, s * 0.3, 0, s * 1.2, s * 0.75, s, 7)); // prettier-ignore
        }
    }
  });
  P.part('ways', { near: 90, solid: false }, (g) => {
    P.path(g, WALK, 1.9, { mat: 'slabs', colour: 0xa39a86, lift: 0.16, step: 1, smooth: 4, ink: { age: 0.6 } }); // prettier-ignore
    P.paving(g, [[-104, -58], [-84, -58], [-84, -41], [-104, -41]], { mat: 'sand', colour: 0xb09a74, lift: 0.04 }); // prettier-ignore
  });
  // boards that say how hot it is
  P.part('boards', { near: 70 }, (g) => {
    POOLS.forEach(([x, z, y, r, hot], i) =>
      g.at(x - r * 0.5, y, z + r * 1.32 + 0.4, [0, 0, 20, 25, 30][i], 1, (g) => {
        g.ink('teak', 0x5e4028, { age: 0.6 }).both((g) => g.box(0.62, 0, 0, 0.1, 1.45, 0.1));
        const no = hot > 42;
        P.sign(g.move(0, 0.65, 0.06), [`${hot} °C`, no ? 'ห้ามลงแช่ · NO BATHING' : 'ลงแช่ได้ · BATHING'], 1.4, 0.72, { back: no ? 0x7a2418 : 0x23503a, ink: 0xf4ead0 }); // prettier-ignore
      }),
    );
    g.at(-86.5, -2.4, -44, 75, 1, (g) => {
      g.ink('teak', 0x5e4028, { age: 0.5 }).both((g) => g.box(1.5, 0, 0, 0.16, 2.1, 0.16));
      P.sign(g.move(0, 0.85, 0.09), ['โป่งน้ำร้อนท่าปาย', 'THA PAI HOT SPRINGS'], 3, 1.05, { back: 0x4a2f1c, ink: 0xf2e2ba });
    });
  });
  // baskets of eggs hang in the hottest water
  P.part('eggs', { near: 40, solid: false }, (g) => {
    const [x, z, y] = POOLS[0];
    for (let i = 0; i < 4; i++)
      g.at(x - 2 + i * 1.35, y, z + 2.6 + 0.35 * sin(i * 2), i * 40, 1, (g) => {
        g.ink('teak', 0x9a8250, { age: 0.35 }).tube([[0, 0.1, 0.9, 0.022], [0, 1.0, 0.2, 0.02], [0, 1.15, -0.45, 0.014]], 5); // prettier-ignore
        g.beam([0, 1.12, -0.42], [0, 0.42, -0.42], 0.008, 0.008);
        g.ink('bamboo', 0xb59a58).round([[0.09, 0.2], [0.17, 0.42], [0.15, 0.42], [0.08, 0.24]], 10); // prettier-ignore
        if (g.fine)
          for (let k = 0; k < 6; k++)
            g.ink('plain', 0xe8cba4).ball(0.075 * sin(k * 1.05), 0.36, 0.075 * cos(k * 1.05), 0.03, 0.04, 0.03, 6);
      });
  });
  // where one changes, and an open roof to sit under
  P.part('sala', { near: 110 }, (g) =>
    g.at(-95, -2.4, -52, 90, 1, (g) => {
      g.ink('teak', 0x6b4a30, { age: 0.5, q: 1 }).box(0, 0, 0, 5.2, 0.42, 6.4);
      for (const x of [-2.3, 2.3])
        for (const z of [-2.9, 0, 2.9]) g.ink('teak', 0x5a3c26, { age: 0.5 }).box(x, 0.42, z, 0.18, 2.5, 0.18);
      roof(g, { style: 'plain', mat: 'shingle', field: 0x6a5a4a, w: 7, l: 8.2, y: 2.9, h: 2.1, gable: 'teak', ground: 0x5a3c26 }); // prettier-ignore
      g.both((g) => g.at(1.9, 0.42, -1.4, 90, 1, (g) => bench(g, 2, 'teak', 0x7a5a3c)));
    }),
  );
  P.roof(-96, -43.4, 180, 3, 7, 0);
  P.part('changing rooms', { near: 80 }, (g) =>
    g.at(-96, -2.4, -43.4, 180, 1, (g) => {
      shed(g, 3, 7, { h: 2.4, posts: 3.5, colour: 0x5a6a4c });
      g.ink('bamboo', 0xa89058, { age: 0.6 }).box(0, 0.15, 0, 0.08, 1.9, 6.4);
      for (let i = 0; i <= 4; i++) g.both((g) => g.box(0.65, 0.15, -3.2 + i * 1.6, 1.3, 1.9, 0.07));
    }),
  );
  const posts = WALK.filter((_, i) => i % 2 === 1).map(([x, z]) => [x + 1.2, z + 1.2]);
  P.copies('lamp post', { near: 35, far: 260, solid: true }, (g) => lampPost(g, 2.4, { style: 'globe', colour: 0x3a3428 }), posts.map(([x, z]) => [x, P.ground(x, z), z])); // prettier-ignore
  for (const [x, z] of posts) P.lamp(x, P.ground(x, z) + 2.2, z, 0.35, 0xffcf90);
  // whoever bathes after dark does it by paper lanterns
  const canes = POOLS.slice(2).flatMap(([x, z, , r], i) => [35, 150, 265].map((a) => { const w = ((a + i * 25) * PI) / 180, X = x + sin(w) * r * 1.5, Z = z + cos(w) * r * 1.3; return [X, P.ground(X, Z), Z, a + i * 25 + 180]; })); // prettier-ignore
  P.copies('lantern on a cane', { near: 30, far: 160, solid: false }, (g) => caneLantern(g), canes);
  for (const [x, y, z] of canes) P.lamp(x, y + 1.4, z, 0.3, 0xffb870, { spark: false });
  // prettier-ignore
  for (const [kind, x, z, h, wide] of [
    ['angsana', 12, -20, 19, 5], ['yang', 36, -4, 21], ['angsana', 14, 14, 18, 5], ['bamboo', -8, -18, 11], ['jungle1', -12, 12, 22], ['rain', -34, -14, 18, 7], ['angsana', -30, -44, 19, 5], ['bamboo', -56, -56, 12],
    ['teak', -58, -26, 21], ['fig', -82, -78, 17], ['bamboo', -80, -36, 11], ['angsana', -108, -40, 18, 5], ['jungle1', 38, -24, 20], ['banana', -34, -52, 4.4], ['banana', -36, -54, 3.8], ['shrub', 6, -7, 1.6], ['shrub', -14, -36, 1.8], ['shrub', -52, -52, 1.7],
    ['yang', 48, -16, 22], ['angsana', 50, 6, 19, 5], ['jungle1', 30, 12, 20], ['angsana', 22, -34, 18, 5], ['teak', 4, -40, 21], ['angsana', -8, 24, 19, 5], ['jungle1', -32, 4, 21], ['yang', -46, -14, 20], ['angsana', -20, -58, 19, 5], ['jungle1', -40, -66, 22], ['angsana', 38, -44, 18, 5], ['teak', 58, -36, 21], ['bamboo', 34, 4, 11], ['jungle1', -66, -90, 21], ['angsana', -50, -84, 19, 5], ['yang', 14, 32, 21], ['jungle1', 44, 22, 20], ['angsana', -28, 20, 18, 5], ['bamboo', -14, -50, 12],
  ]) P.tree(kind, x, z, h, wide ? { wide } : {});
  // feet in the warm water
  P.seat(RIM.filter((q) => q.taken).map((q) => q.row));
  P.chairs(RIM.map((q) => q.row));
  // a bench in the steam of the hottest pool
  const [bx, bz, ba] = [20.9, -15.4, 68], by = P.ground(bx, bz); // prettier-ignore
  P.part('bench by the hot pool', { near: 50 }, (g) => g.at(bx, by, bz, ba, 1, (g) => bench(g, 1.8, 'teak', 0x7a5a3c)));
  P.chairs([-0.45, 0.45].map((k) => [bx + k * cos((ba * PI) / 180), by + 0.45, bz - k * sin((ba * PI) / 180), ba]));
  P.crowd(26, -5.5, 4, 1.8, { turn: 180 });
  P.crowd(-88, -53, 4, 2.6); // on the sand before the pavilion, not in its floor
  P.crowd(-56, -38, 3, 1.5);
  P.walk(WALK, { width: 1.2, perMetre: 0.05 });
  P.sound('water', -10, 0, -14, { r: 45 });
  P.sound('birds', -40, 6, -30, { r: 90 });
  P.smoke(POOLS.flatMap(([x, z, y, r, , , s], i) => Array.from({ length: 9 }, (_, k) => { const a = k * 2.4 + i, q = r * 0.82 * Math.sqrt(k / 9); return [x + q * cos(a), y + LIFT, z + q * sin(a), s, k % 3 ? 1 : 0]; }))); // prettier-ignore
  P.point({ id: 'eggs', name: 'Eggs in a basket', local: 'ต้มไข่', x: 26, z: -7.5, r: 4, kind: 'food', about: { en: 'Up here the water would scald you, and an egg on a stick of bamboo is done in about a quarter of an hour. Lower down it is only as hot as a bath.', th: 'น้ำตรงนี้ร้อนพอจะต้มไข่ แต่ร้อนเกินกว่าจะลงแช่ ลงไปบ่อล่าง ๆ จึงอุ่นกำลังดี' } }); // prettier-ignore
  P.point({ id: 'bath', name: 'The bathing pool', local: 'บ่อแช่', x: -60, z: -53, r: 5, kind: 'view', about: { en: 'Rain that sank into the hills long ago comes back warm from deep down. Early in the cool season the steam stands between the trees until the sun gets in.', th: 'น้ำฝนที่ซึมลงใต้ภูเขานานมาแล้วกลับขึ้นมาอุ่น เช้าหน้าหนาวไอน้ำลอยอยู่ระหว่างต้นไม้จนแดดส่องถึง' } }); // prettier-ignore
}

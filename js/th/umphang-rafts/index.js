// A camp of rafts on the Mae Klong below Umphang, Tak. The river, its bends and its fall are those of the land data; people do go down it on rafts of
// bamboo to Thi Lo Su. This camp and its two landings are made up. The raft one rides belongs to js/th/transit (route `umphang`); its canes: bars.js.
import { shed } from '../kit/houses.js';
import { bench } from '../kit/parts.js';
import { dice } from '../kit/ruins.js';
import { COPY } from '../kit/mats.js';
import { bush } from '../thi-lo-su/green.js';
import { boulder } from '../erawan-falls/rock.js';
import { BAGS, bars } from './bars.js';
import { DOWN, RIVER, UP } from './river.js';
export { place } from './place.js';
const { sin, cos, PI, hypot, max } = Math;
const FIRE = [2.5, 6], HUT = [9.5, -8]; // prettier-ignore
// rafts at the bank above the landing: x, z, turn of their bow; two are drawn up on the sand
const LYING = [[-19.4, -8.6, 176, 0], [-19.1, -19.2, 157, 0], [-12.6, -9.5, 171, 0.52], [-11.9, -17.6, 158, 0.55]]; // prettier-ignore
const TENTS = [[7, 14.5, 215, 0xc8582a], [11.5, 9.5, 240, 0x3f7a5a], [13.2, 3.4, 262, 0x2f6a9a], [2, 17.2, 190, 0xd0a02c]]; // prettier-ignore
const SEATS = [[0.2, 7.2], [0.9, 4.1], [3.4, 3.4], [5, 5], [4.6, 7.8]].map(([x, z]) => [x, z, (Math.atan2(FIRE[0] - x, FIRE[1] - z) * 180) / PI]); // prettier-ignore
export function build(P) {
  // ---- rafts ----
  const h = (x, z, up) => (up ? P.ground(x, z) - 0.02 : 0);
  P.copies('rafts', { near: 90, close: 18, far: 420, solid: true }, raft, LYING.map(([x, z, t, up]) => [x, h(x, z, up), z, t])); // prettier-ignore
  P.part('mooring', { near: 70, solid: false }, (g) => {
    if (!g.fine) return;
    // each on a rope to a stake in the sand; the landing has two of them
    for (const [x, z, X, Z] of [[-18.6, -5, -14.6, -4], [-19.4, -14.8, -14.4, -14], [-18.3, -23, -13.6, -21]]) { const y = P.ground(X, Z); stake(g, X, y, Z); g.ink('rope', 0xb9a06a).tube([[x, 0.3, z, 0.016], [(x + X) / 2, (0.3 + y + 0.5) / 2 - 0.18, (z + Z) / 2, 0.016], [X, y + 0.5, Z, 0.016]], 5); } // prettier-ignore
    for (const [q, d] of [[UP, 5.2], [DOWN, 5]]) for (const s of [-1, 1]) { const [x, z] = beside(q, -3.4, s * d); stake(g, x, P.ground(x, z), z); } // prettier-ignore
  });
  // ---- the landing: a plank from the sand to the raft ----
  P.part('planks', { near: 90, solid: true }, (g) => {
    for (const q of [UP, DOWN]) {
      const w = level(q), [a, c] = beside(q, -1.15, -2.2), [b, d] = beside(q, -4.2, -2.2), y = P.ground(b, d) + 0.05; // prettier-ignore
      g.ink('teak', 0x8a6f4c, { age: 0.8 });
      for (const s of [-0.17, 0.17]) { const k = ((d - c) * s) / 3.05, m = ((a - b) * s) / 3.05; g.beam([b + k, y, d + m], [a + k, w + 0.3, c + m], 0.3, 0.05); } // prettier-ignore
    }
  });
  // ---- fire, kettle, logs to sit on ----
  const [fx, fz] = FIRE, fy = P.ground(fx, fz); // prettier-ignore
  P.part('fire', { near: 60, close: 14 }, (g) => {
    g.at(fx, fy, fz, 0, 1, (g) => fire(g));
  });
  P.smoke([[fx, fy + 0.35, fz, 0.6, 1], [HUT[0] - 1.2, P.ground(...HUT) + 1.25, HUT[1] + 0.8, 0.35, 0]]); // prettier-ignore
  P.lamp(fx, fy + 0.6, fz, 0.75, 0xff8a3a);
  P.copies('seats of logs', { near: 50, far: 160, solid: true }, (g) => {
    g.ink('bark', 0x6b5640, { age: 0.5 }).round([[0.24, 0], [0.22, 0.05], [0.21, 0.42]]); // prettier-ignore
    g.ink('teak', 0xb08a58, { age: 0.4 }).round([[0.21, 0.42], [0, 0.43]]);
  }, SEATS.map(([x, z, t]) => [x, P.ground(x, z), z, t])); // prettier-ignore
  P.seat(SEATS.slice(0, 3).map(([x, z, t]) => [x, P.ground(x, z) + 0.45, z, t]));
  P.chairs(SEATS.map(([x, z, t]) => [x, P.ground(x, z) + 0.43, z, t, 0.43]));
  // ---- tents ----
  P.copies('tents', { near: 60, close: 14, far: 420, solid: true }, tent, TENTS.map(([x, z, t, c]) => [x, P.ground(x, z), z, t, 1, c])); // prettier-ignore
  // ---- the kitchen of bamboo under leaves ----
  P.roof(HUT[0], HUT[1], -20, 5, 4, P.ground(...HUT) + 2.5);
  P.part('kitchen', { near: 90, close: 16 }, (g) => g.at(HUT[0], P.ground(...HUT), HUT[1], -70, 1, kitchen));
  P.lamp(HUT[0], P.ground(...HUT) + 2.2, HUT[1], 0.35);
  P.part('table', { near: 60, close: 14 }, (g) => g.at(3.4, P.ground(3.4, -9), -9, 12, 1, (g) => {
    g.ink('bamboo', 0xa89257, { age: 0.4 }).box(0, 0.7, 0, 0.8, 0.05, 2.8, { under: true });
    for (const x of [-0.32, 0.32]) for (const z of [-1.2, 1.2]) g.box(x, 0, z, 0.07, 0.7, 0.07);
    for (const s of [-1, 1]) g.at(s * 0.85, 0, 0, 90, 1, (g) => bench(g, 2.6, 'bamboo', 0x9a8450));
  })); // prettier-ignore
  // ---- signs ----
  P.part('boards', { near: 90 }, (g) => {
    board(P, g, -10.2, -2.6, 38, ['ล่องแพแม่กลอง', 'RAFT ON THE MAE KLONG'], 2);
    board(P, g, ...beside(DOWN, -7.2, 3.4), 75, ['หาดแพล่าง', 'LOWER SANDBANK'], 1.7);
  });
  P.part('lower bench', { near: 60 }, (g) => { const [x, z] = beside(DOWN, -7.4, -4.6); g.at(x, P.ground(x, z), z, 97, 1, (g) => bench(g, 2.2, 'bamboo', 0x9a8450)); }); // prettier-ignore
  // ---- stones at the water's edge, and what grows there ----
  const r = dice(41), few = P.small ? 2 : 1, stones = [], green = []; // prettier-ignore
  for (let i = 12; i < RIVER.length - 14; i++)
    for (const s of [-1, 1]) {
      const [x, z, w] = RIVER[i], [a, b] = [RIVER[i - 1], RIVER[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l; // prettier-ignore
      for (let k = 0; k < 4; k++) {
        const t = (r() - 0.5) * 11, d = w / 2 + (r() - 0.25) * 1.7, X = x + u * t - v * s * d, Z = z + v * t + u * s * d, R = 0.25 + 0.8 * r() ** 3; // prettier-ignore
        // nothing where rafts lie or people stand, and the way of the raft stays free
        if (landing(X, Z) || d - R < 4.4) continue;
        if (k < 2) stones.push([X, RIVER[i][3] + (d > w / 2 ? max(0, P.ground(X, Z) - RIVER[i][3]) : 0) - R * 0.2, Z, r() * 360, R]); // prettier-ignore
        else if (k % few === 0) { const D = w / 2 + 1.2 + r() * 4, G = [x + u * t - v * s * D, z + v * t + u * s * D]; if (!landing(...G)) green.push([G[0], P.ground(...G) - 0.1, G[1], r() * 360, 0.9 + 1.4 * r()]); } // prettier-ignore
      }
    }
  P.copies('stones', { near: 45, close: 0, far: 240, solid: true }, (g) => boulder(g, 0, 0, 0, 1, 3, 0x8b8677), stones);
  P.copies('bushes', { near: 30, close: 8, far: 260, cast: false }, bush, green);
  // bamboo that leans over the river, and big trees round the camp
  const t = dice(9), KIND = ['bamboo', 'jungle1', 'bamboo', 'yang', 'fig', 'jungle2']; // prettier-ignore
  for (let i = 0; i < 26; i++) { const a = -0.95 + (i / 25) * 3.0, R = 25 + 13 * t(), x = 2 + R * cos(a), z = 2 + R * 1.05 * sin(a); if (x > -4) P.tree(KIND[i % 6], x, z, 11 + 9 * t()); } // prettier-ignore
  for (const [x, z, k] of [[16.5, -12, 'yang'], [-2, 25.5, 'bamboo'], [18.5, 14, 'jungle1'], [80, 318, 'bamboo'], [81, 330, 'jungle2'], [92, 342, 'bamboo'], [90, 305, 'bamboo']]) P.tree(k, x, z, 12 + 5 * t()); // prettier-ignore
  // ---- people ----
  P.crowd(-10.6, 7.6, 3, 1.4, { turn: 280, snap: { share: 0.4 } });
  P.crowd(3.4, -6.2, 2, 0.9);
  P.crowd(...beside(DOWN, -8.4, 0.4), 3, 1, { turn: 90 });
  // ---- to hear ----
  for (const i of [13, 22, 32, 43]) P.sound('water', RIVER[i][0], RIVER[i][3], RIVER[i][1], { r: 38, gain: 0.7 });
  for (const [x, z, y] of [
    [14, -14, 9],
    [-40, 20, 12],
    [60, 210, 12],
    [84, 326, 9],
  ])
    P.sound('birds', x, y, z, { r: 70 });
  // ---- to find ----
  P.point({ id: 'raft', name: 'The raft', local: 'แพไม้ไผ่', x: UP.land[0] - 1.8, z: UP.land[1], r: 5, kind: 'view', about: { en: 'One raft goes down two bends of the river to the lower sandbank in five minutes, and is poled back again. Step aboard while it lies here.', th: 'แพล่องลงไปสองคุ้งน้ำถึงหาดล่าง ใช้เวลาห้านาที แล้วถ่อกลับขึ้นมา ขึ้นแพได้ตอนที่จอดอยู่ตรงนี้' } }); // prettier-ignore
  P.point({ id: 'fire', name: 'The fire', local: 'กองไฟ', x: fx, z: fz, r: 4, kind: 'view', about: { en: 'Rice is cooked here in joints of green bamboo, and the tea tastes of smoke.', th: 'ที่นี่หุงข้าวในกระบอกไม้ไผ่ ชาก็หอมควันไฟ' } }); // prettier-ignore
}
const level = (q) => RIVER[q.at][3];
// a point at a landing: out metres from the middle of the raft towards the river, along metres to the right of who looks at the water
const beside = (q, out, along) => { const c = cos(q.out), s = sin(q.out); return [q.mid[0] + c * out + s * along, q.mid[1] - s * out + c * along]; }; // prettier-ignore
const landing = (x, z) => (x > -21 && x < 3 && z > -27 && z < 26) || (x > 90 && x < 107 && z > 309 && z < 340);
const stake = (g, x, y, z) => g.ink('bark', 0x7d6a4e, { age: 0.6 }).tube([[x, y - 0.4, z, 0.055], [x + 0.04, y + 0.68, z, 0.05]], 7, { caps: true }); // prettier-ignore
// the same canes as the raft that is under way: there x is forward, here +z is
function raft(g) {
  const { canes, lash } = bars(2 - g.level), at = ([x, y, z]) => [-z, y, x]; // prettier-ignore
  for (const [colour, a, b, r] of canes) g.ink('bamboo', colour, { age: 0.45 }).tube([[...at(a), r], [...at(b), r * 0.86]], g.close ? 8 : g.fine ? 5 : 4, { caps: g.fine }); // prettier-ignore
  g.ink('rope', 0x5b4a2c);
  for (const q of lash) { const [x, y, z] = at(q); g.box(x, y - 0.02, z, 0.09, 0.08, 0.12); } // prettier-ignore
  if (g.close) for (const [colour, x, y, z, r, h] of BAGS.slice(0, 1)) g.at(-z, y, x, 0, 1, (g) => g.ink('cloth', colour).round([[r * 0.9, 0], [r, 0.05], [r, h * 0.85], [r * 0.4, h], [r * 0.45, h + 0.1], [0, h + 0.1]])); // prettier-ignore
}
// stones in a ring, wood that burns, a kettle from a pole, rice in joints of bamboo leaning at the embers
function fire(g) {
  const n = 9;
  for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI; g.ink('rock', i & 1 ? 0x77726a : 0x8a857a).ball(0.55 * sin(a), 0.07, 0.55 * cos(a), 0.15, 0.12, 0.14, g.close ? 9 : 6); } // prettier-ignore
  g.solid(false)
    .ink('mud', 0x2c2623)
    .round([
      [0.46, 0],
      [0.2, 0.06],
      [0, 0.07],
    ]);
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.3; g.ink('bark', 0x3a2c22, { age: 0.9 }).tube([[0.5 * sin(a), 0.06, 0.5 * cos(a), 0.045], [0.06 * sin(a), 0.24, 0.06 * cos(a), 0.035]], 6, { caps: true }); } // prettier-ignore
  g.ink('lamp', 0xff5a14).ball(0, 0.09, 0, 0.24, 0.06, 0.24, 10);
  // tongues of fire
  for (let i = 0; i < 7; i++) { const a = i * 0.9, q = 0.13 * (i ? 1 : 0), H = 0.3 + 0.16 * ((i * 0.618) % 1); g.ink('lamp', i & 1 ? 0xffa02c : 0xff7418).tube([[q * sin(a), 0.1, q * cos(a), 0.05], [q * 1.2 * sin(a + 0.4), 0.1 + H * 0.5, q * 1.2 * cos(a + 0.4), 0.042], [q * 0.6 * sin(a), 0.1 + H, q * 0.6 * cos(a), 0.003]], 6); } // prettier-ignore
  for (const s of [-1, 1]) g.ink('bamboo', 0x8f9450, { age: 0.3 }).tube([[s * 0.85, 0, 0, 0.03], [s * 0.85, 1.05, 0, 0.027]], 7); // prettier-ignore
  g.tube(
    [
      [-1, 1.0, 0, 0.027],
      [1, 1.02, 0, 0.024],
    ],
    7,
    { caps: true },
  );
  g.ink('metal', 0x2c2b2a).tube([[0, 1, 0, 0.006], [0, 0.82, 0, 0.006]], 4).at(0, 0.56, 0, 0, 1, (g) => g.round([[0.1, 0], [0.13, 0.05], [0.12, 0.14], [0.05, 0.19], [0, 0.2]]).tube([[0.11, 0.08, 0, 0.022], [0.21, 0.17, 0, 0.014]], 6)); // prettier-ignore
  for (let i = 0; i < 4; i++) { const a = 2.5 + i * 0.22; g.ink('bamboo', 0x7f8f45, { age: 0.2 }).tube([[0.78 * sin(a), 0, 0.78 * cos(a), 0.035], [0.36 * sin(a), 0.5, 0.36 * cos(a), 0.034]], 8, { caps: true }); } // prettier-ignore
}
// a dome with its fly, the door to +z
function tent(g) {
  const n = [8, 14, 24][g.level], m = [3, 5, 9][g.level], at = (a, b, k = 1) => [1.2 * k * cos(b) ** 0.8 * sin(a), 1.28 * k * sin(b), 1.35 * k * cos(b) ** 0.8 * cos(a)]; // prettier-ignore
  g.ink('cloth', COPY, { p: 0, age: 0.2 }).sheet((u, v) => at(u * 2 * PI, v * (PI / 2) * 0.999), n, m, { wrap: true });
  if (!g.fine) return;
  const A = Array.from({ length: 11 }, (_, i) => -0.46 + (i / 10) * 0.92), arch = (i) => 0.02 + 0.8 * sin((i / 10) * PI) ** 0.6; // prettier-ignore
  g.ink('cloth', 0x23282c, { p: 0 });
  for (let i = 0; i < 10; i++) g.quad(at(A[i], 0.02, 1.012), at(A[i + 1], 0.02, 1.012), at(A[i + 1], arch(i + 1), 1.012), at(A[i], arch(i), 1.012)); // prettier-ignore
  g.solid(false).ink('rope', 0xe0a030);
  if (g.close) for (const a of [0.8, 2.4, -0.8, -2.4]) g.tube([[...at(a, 0.75, 1.01), 0.006], [2 * sin(a), 0.02, 2 * cos(a), 0.006]], 4); // prettier-ignore
}
// posts and a floor of bamboo, a roof of leaves, a shelf with pots and the hearth
function kitchen(g) {
  shed(g, 4, 5, { h: 2.3, posts: 2.5, mat: 'thatch', colour: 0x8a7850 });
  g.ink('bamboo', 0xa89257, { age: 0.45 }).box(-1.55, 0.78, 0, 0.7, 0.05, 3.8, { under: true });
  for (const z of [-1.8, 0, 1.8]) for (const x of [-1.85, -1.25]) g.box(x, 0, z, 0.07, 0.8, 0.07);
  if (!g.fine) return;
  for (const [z, r, h, c] of [[-1.4, 0.2, 0.24, 0xaeb2b2], [-0.8, 0.16, 0.18, 0x3a3836], [-0.2, 0.22, 0.12, 0xaeb2b2], [0.5, 0.13, 0.3, 0xb5432c], [1.1, 0.18, 0.22, 0x6a8aa8]]) g.at(-1.55, 0.83, z, 0, 1, (g) => g.ink('metal', c, { age: 0.4 }).round([[r * 0.85, 0], [r, h * 0.3], [r, h], [r * 0.3, h * 1.1], [0, h * 1.12]])); // prettier-ignore
  g.ink('cloth', 0xe3d9c0).box(-1.55, 0.83, 1.6, 0.4, 0.3, 0.3);
}
function board(P, g, x, z, turn, words, w) {
  g.at(x, P.ground(x, z), z, turn, 1, (g) => {
    g.ink('bark', 0x6a5440, { age: 0.6 }).both((g) => g.box(w * 0.38, -0.5, 0, 0.12, 2, 0.12));
    g.ink('teak', 0x6a4a2c, { age: 0.5, q: 1 }).box(0, 0.85, 0, w + 0.15, w * 0.42 + 0.1, 0.07);
    P.sign(g.move(0, 0.9, 0.045), words, w, w * 0.42, { back: 0x5a3c22, ink: 0xf4e2b0 });
  });
}

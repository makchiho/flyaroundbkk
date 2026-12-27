// Si Satchanalai, the sister town of Sukhothai. Every foot of a chedi, wall and shelter stands where the open map has it, on the one line that runs
// from the elephants to Wat Nang Phaya. Numbers of elephants, niches and disciples after the Thai Wikipedia; heights worked out from the plan.
import { dice } from '../kit/ruins.js';
import { bench } from '../kit/parts.js';
import { lotus, square, step } from '../kit/outline.js';
import * as S from '../sukhothai-mahathat/forms.js';
import * as G from './guard.js';
import * as T from './towers.js';
import { FIRE, GOLD, RISE } from './hills.js';
import { place } from './place.js';
export { place };
const { hypot, atan2, PI, max, round } = Math;
const A = -0.6, // the garden of towers
  B = -1.2, // the long hall
  C = -2.4; // the lady's temple
const FLOOR = ['bricks', 0x7c6150, { age: 0.9 }];
// the towers round the great bud of Chedi Chet Thaeo: x, z, width, length, kind
// prettier-ignore
const TOWERS = [
  [4.2, 157.7, 4.6, 4.1, 'bell'], [15.5, 167.9, 5, 4.6, 'cell'], [-26.8, 169.3, 3.8, 4.1, 'bell'], [-27, 191.3, 4.1, 5.7, 'niche'], [-20.1, 202, 2.7, 4.1, 'rest'], [-18.7, 207.6, 4.4, 4.9, 'niche'],
  [-26.5, 212.4, 4.4, 4.5, 'bell'], [-20.1, 215.4, 5.3, 5.2, 'cell'], [-25.9, 220.3, 4.9, 4.9, 'bud'], [-19.7, 223.9, 4.2, 6.8, 'rest'], [-25.3, 229.2, 4.7, 5.3, 'bell'], [15.9, 189.9, 4.4, 4.3, 'niche'],
  [9.7, 201.1, 3, 3.7, 'bell'], [8.7, 207.2, 4.9, 4.4, 'cell'], [16.7, 211.4, 4.5, 4.1, 'bell'], [9.2, 216.8, 5.2, 4.9, 'niche'], [16.7, 219.6, 4.7, 4.2, 'bud'], [9.6, 225, 4.8, 4.3, 'bell'], [17, 227.4, 4.9, 4.3, 'cell'],
  [9.6, 232.9, 4.7, 5.4, 'niche'], [-1.7, 243.8, 3.4, 3.1, 'rest'], [20.8, 245.2, 7.7, 4.1, 'rest'], [-14, 233, 4, 4, 'bell'],
];
/** a wall of laterite along a line; gates: points that stay open */
function* walls(P, g, line, h, gates, seed = 1, t = 0.95) {
  for (let k = 0; k < line.length; k++) {
    const a = line[k], b = line[(k + 1) % line.length], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / 9)), turn = (atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / PI, r = dice(seed * 50 + k); // prettier-ignore
    for (let i = 0; i < n; i++) {
      const q = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * q, z = a[1] + (b[1] - a[1]) * q, H = h * (0.72 + 0.34 * r()); // prettier-ignore
      const open = gates.find((p) => hypot(p[0] - x, p[1] - z) < l / n / 2 + 0.5);
      if (open) {
        // two broad piers with caps like roofs
        const along = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / along, (b[1] - a[1]) / along]; // prettier-ignore
        for (const s of [-1, 1]) {
          const X = open[0] + u[0] * s * 2.3, Z = open[1] + u[1] * s * 2.3, w = l / n / 2 - 1.2; // prettier-ignore
          g.at(X, P.ground(X, Z), Z, turn, 1, (g) => (G.stone(g, 0.4).courses(square(1.3), [[0.15, -0.3], [0.15, 0.3], [0, 0.35], [0, h + 0.5], [0.16, h + 0.6], [0.16, h + 0.8], [-0.2, h + 1.15], [-0.45, h + 1.5]]), w > 1 && g.box(s * (0.6 + w / 2), -0.3, 0, w, H + 0.3, t))); // prettier-ignore
        }
        continue;
      }
      g.at(x, P.ground(x, z), z, turn, 1, (g) => {
        if (g.fine)
          S.ruinWall(g, l / n + 0.05, H, t, {
            seed: seed * 97 + k * 31 + i,
            mat: 'laterite',
            colour: G.LATERITE,
            low: 0.7,
            plaster: 0,
            grass: 0.6,
            bite: 1.8,
          });
        else G.stone(g).box(0, 0, 0, l / n, H * 0.88, t);
      });
    }
    yield;
  }
}
/** the floor of a hall with its columns: two rows of tall ones, two of low; rows go to the sets given */
function columns(rows, { x, z, l, y, n, a, b, seed, k = 1 }) {
  const r = dice(seed);
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1]) {
      const q = z - l / 2 + ((i + 0.5) * l) / n;
      (r() < 0.8 ? rows.tall : rows.low).push([x + s * a, y, q, r() * 360, [k, k * (0.75 + 0.3 * r()), k]]);
      if (b) (r() < 0.6 ? rows.mid : rows.low).push([x + s * b, y, q, r() * 360, [k, k * (0.6 + 0.4 * r()), k]]);
    }
}
/** a flight down to the land between two low walls of laterite */
function stairs(P, g, x, z, w, y, turn = 0, o = {}) {
  const c = 0.55, l = P.steps(g, { x, z, turn, w, y, mat: 'laterite', colour: G.LATERITE, cheeks: 0, ink: { q: 0.3, age: 0.85 }, ...o }), a = (turn * PI) / 180, low = P.ground(x + Math.sin(a) * l, z + Math.cos(a) * l); // prettier-ignore
  g.push().move(x, 0, z).turn(turn);
  G.stone(g, 0.5);
  for (const s of [-1, 1]) g.at((s * (w + c)) / 2, 0, 0, -90, 1, (g) => g.plate([[-0.1, low - 0.5], [l + 0.35, low - 0.5], [l + 0.35, low + 0.4], [l - 0.1, low + 0.45], [0.35, y + 0.3], [-0.1, y + 0.3]], 0, c)); // prettier-ignore
  return g.pop();
}
const floor = (P, g, x, z, w, l, y, h, o = {}) => g.at(x, y, z, 0, 1, (g) => S.base(g, w, l, h, { steps: 2, mat: 'laterite', plaster: 0, grass: 0.5, floor: FLOOR, ...o })); // prettier-ignore

export function build(P) {
  P.flood(0xffb566, 1.05, 24);
  // ---- the ways: laterite, worn by feet and bicycles ----
  P.part('ways', { solid: false, near: 160 }, (g) => {
    const way = (line, w = 2.2, smooth = 0) => P.path(g, line, w, { mat: 'laterite', colour: 0x8a6650, ink: { age: 0.5, q: 0.25 }, lift: 0.06, step: 3, smooth }); // prettier-ignore
    way(
      [
        [0, 96],
        [0, 58],
      ],
      3.2,
    );
    way([[-10.5, 56], [-20, 40], [-21, 4], [-20.5, -20.5], [0, -21.5], [20.5, -20.5], [21, 4], [20, 40], [10.5, 56]], 2.2, 4); // prettier-ignore
    way(
      [
        [0, -21.5],
        [0, -54],
      ],
      2.4,
    );
    way(
      [
        [-5, 100],
        [-5.4, 128],
        [-6, 150],
        [-10, 153.5],
      ],
      2.8,
      4,
    );
    way([[-10, 153.5], [-16, 164], [-19, 180], [-17, 196], [-14.5, 212], [-15, 228], [-6, 240.5], [3.5, 230], [4, 212], [5, 197], [10, 188], [10.5, 170], [9, 160], [-3, 153], [-10, 153.5]], 1.8, 5); // prettier-ignore
    way(
      [
        [40, 182.3],
        [26, 182.8],
        [20, 184],
        [10, 188],
      ],
      2,
      4,
    );
    way(
      [
        [-6, 240.5],
        [-7, 262],
        [-5, 283],
        [-5, 298],
      ],
      2.4,
      5,
    );
    way(
      [
        [-14, 292],
        [-14.5, 340],
        [-5, 366],
        [-3, 400],
        [0, 442],
        [0, 482],
      ],
      2.4,
      5,
    );
    way(
      [
        [-10.8, 486],
        [-11.5, 512],
        [-11, 540],
        [-10, 560],
        [0, 566],
      ],
      2,
      5,
    );
    way(
      [
        [130, 128],
        [146, 130],
        [165, 130],
      ],
      2,
      3,
    );
    way(
      [
        [119.5, -122],
        [119.1, -135.7],
      ],
      3,
    );
    way([[FIRE.x, FIRE.z + 15], [FIRE.x - 9, FIRE.z], [FIRE.x - 24, FIRE.z - 14], [97, -233.8], [15.2, -283.6], [-20, -303], [-52, -318]], 2, 5); // prettier-ignore
  });

  // ---- Wat Chang Lom ----
  P.part('elephant chedi', { near: 420, close: 45 }, function* (g) {
    yield* G.mount(P, g);
    stairs(P, g, 0, G.WALL / 2 - 0.4, 3.6, G.FIRST, 0, { rise: 0.21, tread: 0.32 });
  });
  const herd = G.herd(), far = { near: 34, far: 700, close: 9, solid: true }; // prettier-ignore
  [0, 1, 2, 3].forEach((s) => P.copies(`elephant ${s}`, far, (g) => G.guard(g, 1.95, s, { seed: s + 3 }), herd.filter((q) => q[5] === s).map((q) => q.slice(0, 5)))); // prettier-ignore
  [0, 1].forEach((s) => P.copies(`corner elephant ${s}`, far, (g) => G.guard(g, 1.95, s, { seed: s + 9, harness: true }), herd.filter((q) => q[5] === s + 4).map((q) => q.slice(0, 5)))); // prettier-ignore
  const before = [], posts = []; // prettier-ignore
  herd.forEach(([x, y, z, turn], i) => {
    if (turn % 90) return;
    const a = (turn * PI) / 180, at = (u, v) => [x + u * Math.cos(a) + v * Math.sin(a), y, z + v * Math.cos(a) - u * Math.sin(a), turn]; // prettier-ignore
    if (i % 3) before.push([...at(0, 1.72), 0.75 + ((i * 7) % 5) * 0.08]);
    const p = at(1.25, 0.9);
    if (hypot(p[0], p[2] - 13) > 3 && i % 5 !== 2) posts.push(p);
  });
  P.copies('offering', { near: 26, far: 120, solid: true }, G.offering, before);
  P.copies('lamp post', { near: 26, far: 160, solid: true }, G.post, posts);
  P.copies('alcove', { near: 34, far: 700, close: 9, solid: true }, G.alcove, G.niches());
  // of the twenty images twelve are left
  P.copies('image', { near: 26, far: 260, close: 9, solid: true }, (g) => S.image(g, 1.42, { pose: 'earth', age: 0.5, colour: 0xa99d88 }), G.niches(0.72).filter((_, i) => ![1, 6, 8, 11, 13, 16, 18, 19].includes(i)).map(([x, y, z, a]) => [x, y + 0.6, z, a])); // prettier-ignore
  const rows = { tall: [], mid: [], low: [] };
  P.part('hall of the elephants', { near: 260 }, (g) => {
    floor(P, g, 0, 41, 15.6, 28, 0, 1);
    for (const x of [-4.4, 4.4]) stairs(P, g, x, 54.7, 3, 1);
    stairs(P, g, 0, 27.4, 3, 1, 180);
    g.at(0, 1, 30, 0, 1, (g) => S.brick(g, 0.5, 0.3).courses(square(5.4, 3.4), lotus(1.2, 0.16)));
    // two small halls and what is left of others
    for (const [x, z, w, l] of [[30, 44, 7.6, 14], [-32, 28, 7, 12.6]]) floor(P, g, x, z, w, l, 0, 0.7); // prettier-ignore
  });
  columns(rows, { x: 0, z: 42, l: 24, y: 1, n: 7, a: 3.1, b: 6.2, seed: 5 });
  columns(rows, { x: 30, z: 44, l: 12, y: 0.7, n: 4, a: 2.5, seed: 6, k: 0.75 });
  columns(rows, { x: -32, z: 28, l: 11, y: 0.7, n: 4, a: 2.3, seed: 7, k: 0.75 });
  P.part('wall of the elephants', { near: 90 }, (g) => walls(P, g, [[50.4, -51], [-44.1, -57.3], [-46.7, 81.6], [47.5, 84]], 1.75, [[0, 82.8], [0, -54.4]], 1)); // prettier-ignore

  // ---- Wat Chedi Chet Thaeo ----
  P.part('great bud', { near: 420, close: 40 }, function* (g) {
    g.at(-4.8, A, 179.6, 0, 1, (g) => (S.base(g, 21, 21.4, 1.5, { steps: 4, mat: 'laterite', plaster: 0, grass: 0.5 }), g.at(0, 1.5, 0, 0, 1, (g) => S.lotusTower(g, 25, { p: 0.6 })))); // prettier-ignore
    yield;
    stairs(P, g, -4.8, 189.4, 3, A + 1.5);
  });
  P.part('hall of the towers', { near: 240 }, (g) => {
    floor(P, g, -5, 211, 13, 32, A, 1.1);
    stairs(P, g, -8.3, 226.6, 2.6, A + 1.1);
    stairs(P, g, -1.7, 226.6, 2.6, A + 1.1);
    g.at(-5, A + 1.1, 199, 0, 1, (g) => S.brick(g, 0.5, 0.3).courses(square(5, 3.2), lotus(1.1, 0.15)));
    g.at(-5.3, A, 235.3, 0, 1, (g) => S.base(g, 5.2, 6.2, 0.8, { steps: 2, mat: 'laterite', plaster: 0 }));
  });
  columns(rows, { x: -5, z: 212, l: 27, y: A + 1.1, n: 7, a: 2.7, b: 5.3, seed: 11 });
  P.part('wall of the towers', { near: 80 }, (g) => walls(P, g, [[25.5, 243], [22.2, 149.1], [-35.1, 150.3], [-32.9, 242.2]], 1.3, [[-6, 149.7], [-6, 242.6], [23.4, 182.5]], 2)); // prettier-ignore
  const kinds = { bell: [], bud: [], niche: [], cell: [], rest: [] };
  TOWERS.forEach(([x, z, w, l, is], i) => { const k = (w + l) / 2; kinds[is].push([x, A, z, is === 'rest' ? 0 : (i % 4) * 90, is === 'rest' ? [w / 4, k / 4, l / 4] : is === 'cell' ? k / 5 : k / 4]); }); // prettier-ignore
  const small = { near: 50, far: 900, close: 14, solid: true };
  P.copies('bell tower', small, (g) => S.bellChedi(g, 7.2, { p: 0.42, q: 0.45 }), kinds.bell);
  P.copies('bud tower', small, (g) => (S.brick(g, 0.4, 0.5).courses(square(4), step(0.5, 0)), g.at(0, 0.5, 0, 0, 1, (g) => S.lotusTower(g, 9, { p: 0.5 }))), kinds.bud); // prettier-ignore
  P.copies('niche tower', small, (g) => (S.brick(g, 0.4, 0.5).courses(square(4), step(0.4, 0)), g.at(0, 0.4, 0, 0, 1, (g) => S.nicheTower(g, 8.6, { p: 0.42, figure: g.close ? [0, 2] : false }))), kinds.niche); // prettier-ignore
  P.copies('cell tower', small, (g) => T.cellTower(g, { p: 0.4 }), kinds.cell);
  P.copies('foot', small, (g) => S.base(g, 4, 4, 1, { steps: 3, grass: 0.7 }), kinds.rest);
  // the four that one remembers
  const standing = (h) => (g) => S.image(g, h, { pose: 'standing', hands: 'one', age: 0.5, colour: 0xafa38e });
  P.part('tower of the naga', { near: 200, close: 26 }, (g) => g.at(-16.5, A, 158.3, 0, 1.06, (g) => T.cellTower(g, { p: 0.6, deep: 0.85, figure: (g, i) => (i === 2 ? g.at(0, 0, 0.1, 0, 1.32, T.sheltered) : i === 0 && standing(1.9)(g)) }))); // prettier-ignore
  P.part('tower of the right', { near: 200, close: 26 }, (g) => g.at(15.8, A, 179.1, 0, 1.35, (g) => T.cellTower(g, { p: 0.45, figure: (g, i) => i !== 1 && standing(1.95)(g) }))); // prettier-ignore
  P.part('tower of five spires', { near: 200, close: 26 }, (g) => g.at(-27.5, A, 180.2, 0, 1.25, (g) => T.cellTower(g, { p: 0.5, five: true, figure: (g, i) => i === 1 && standing(1.95)(g) }))); // prettier-ignore
  P.part('tower of the left', { near: 200, close: 26 }, (g) => g.at(-27, A, 201.5, 0, 1.38, (g) => T.cellTower(g, { p: 0.38, five: true, figure: (g, i) => i === 1 && standing(1.95)(g) }))); // prettier-ignore

  // ---- Wat Suan Kaeo Utthayan Yai, the long hall of nine bays, and its small sister by the road ----
  P.part('nine bays', { near: 220 }, function* (g) {
    g.at(-4.9, B, 298.1, 0, 1, (g) => (S.base(g, 13, 13, 1, { steps: 3, mat: 'laterite', plaster: 0 }), g.at(0, 1, 0, 0, 1, (g) => S.bellChedi(g, 17.5, { p: 0.5, q: 0.45 })))); // prettier-ignore
    yield;
    floor(P, g, -4.9, 328, 14, 36, B, 1.2);
    for (const x of [-8.6, -1.2]) stairs(P, g, x, 345.7, 2.8, B + 1.2);
  });
  columns(rows, { x: -4.9, z: 330, l: 31, y: B + 1.2, n: 9, a: 2.9, b: 5.7, seed: 21 });
  P.part('wall of the bays', { near: 70 }, (g) => walls(P, g, [[21.5, 365.9], [19.6, 282.3], [-29.6, 283.4], [-27.7, 365.9]], 1.1, [[-4, 365.9], [-5, 282.8]], 3)); // prettier-ignore
  P.part('small garden', { near: 220 }, (g) => {
    g.at(175.9, -0.4, 129.3, 0, 1, (g) => (S.base(g, 12, 11.4, 1, { steps: 3, mat: 'laterite', plaster: 0 }), g.at(0, 1, 0, 0, 1, (g) => S.lotusTower(g, 16.5, { p: 0.6 })))); // prettier-ignore
    floor(P, g, 175.9, 149, 9, 17, -0.4, 0.9);
    stairs(P, g, 175.9, 157.2, 2.6, 0.5);
  });
  columns(rows, { x: 175.9, z: 150, l: 14, y: 0.5, n: 5, a: 2.7, seed: 23, k: 0.85 });
  P.part('wall of the garden', { near: 70 }, (g) => walls(P, g, [[192, 166.1], [190.8, 112.6], [161.9, 113.1], [163.1, 166.6]], 1.2, [[176.5, 166.3], [162.4, 130]], 4)); // prettier-ignore

  // ---- Wat Nang Phaya ----
  P.part('the lady', { near: 420, close: 40 }, function* (g) {
    g.at(0.7, C, 497, 0, 1, (g) => T.highBell(g));
    yield;
    stairs(P, g, 0.7, 503.9, 3, C + 3.7, 0, { rise: 0.2, tread: 0.3 });
  });
  P.part('hall of the lady', { near: 240, close: 24 }, function* (g) {
    floor(P, g, 0.5, 534, 15.4, 33, C, 1.1);
    for (const x of [-3.5, 4.5]) stairs(P, g, x, 550.2, 2.8, C + 1.1);
    // the west wall with its vines, five bays of seven, under the roof of today
    g.push()
      .move(-6.2, C + 1.1, 533)
      .turn(90);
    G.stone(g, 0.3).box(0, 0, -0.35, 12.4, 4.3, 0.7);
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) (g.at(0, 0, s > 0 ? 0 : -0.7, s > 0 ? 0 : 180, 1, (g) => g.at((i - 2) * 2.46, 0, 0, 0, 1, (g) => T.vineBay(g, 2.4, 4.2, i + 3))), yield); // prettier-ignore
    T.shelter(g.move(0, -1.1, -0.35), 13.2, 4.7, 6.2);
    g.pop();
  });
  columns(rows, { x: 0.8, z: 535, l: 28, y: C + 1.1, n: 7, a: 3, b: 0, seed: 31 });
  P.part('wall of the lady', { near: 80 }, (g) => walls(P, g, [[25, 566], [23, 440], [-22, 440], [-23, 568]], 1.9, [[0, 567], [0, 440]], 5)); // prettier-ignore
  P.copies('lady post', { near: 26, far: 160, solid: true }, G.post, Array.from({ length: 28 }, (_, i) => { const a = (((i / 7) | 0) * PI) / 2, u = ((i % 7) - 3) * 3, v = 9.4; return [0.7 + u * Math.cos(a) + v * Math.sin(a), C, 497 + v * Math.cos(a) - u * Math.sin(a), 0, 1]; }).filter((q) => !(Math.abs(q[0] - 0.7) < 2 && q[2] > 500))); // prettier-ignore

  const col = { near: 34, far: 800, solid: true };
  P.copies('tall column', col, (g) => S.pillar(g, 0.44, 5.6, { seed: 4 }), rows.tall);
  P.copies('column', col, (g) => S.pillar(g, 0.42, 3.7, { seed: 9 }), rows.mid);
  P.copies('stump', col, (g) => S.pillar(g, 0.42, 1.7, { seed: 6 }), rows.low);

  // ---- the hills ----
  for (const [i, { a, b, y0, y1, w, n }] of RISE.entries())
    P.part(`stair ${i}`, { near: 170 }, (g) => {
      const l = hypot(b[0] - a[0], b[1] - a[1]), r = dice(i + 60), turn = (atan2(b[0] - a[0], b[1] - a[1]) * 180) / PI, m = g.level ? n : 12; // prettier-ignore
      // blocks of laterite, none quite level with the next
      G.stone(g, 0.4);
      for (let k = 0; k < m; k++) {
        const t = (k + 0.5) / m, y = y0 + ((y1 - y0) * (k + 1)) / m; // prettier-ignore
        g.at(a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t, turn, 1, (g) => {
          if (!g.fine) return g.box(0, -1.6, 0, w, 1.6, l / m + 0.1);
          for (const s of [-1, 0, 1])
            g.box((s * w) / 3, -0.75, (r() - 0.5) * 0.05, w / 3 - 0.015, 0.75 - r() * 0.025, l / m + 0.12);
        });
      }
    });
  P.part('hill of fire', { near: 260 }, (g) => {
    g.push().move(FIRE.x, FIRE.y, FIRE.z);
    S.base(g, 9, 9, 1, { steps: 3, mat: 'laterite', plaster: 0 });
    g.at(0, 1, 0, 0, 1, (g) => S.bellChedi(g, 11, { p: 0.4, q: 0.6, broken: 0.8 }));
    g.pop();
    floor(P, g, FIRE.x + 0.8, FIRE.z + 10.4, 7.5, 9.4, FIRE.y, 0.5, { steps: 1 });
    g.at(FIRE.x - 9.5, P.ground(FIRE.x - 9.5, FIRE.z + 8), FIRE.z + 8, -30, 1, (g) => bench(g, 1.8, 'granite'));
  });
  columns(rows, { x: 0, z: 0, l: 1, y: 0, n: 0, a: 0, seed: 1 });
  P.part('hill of gold', { near: 420 }, (g) => {
    g.push().move(GOLD.x, GOLD.y, GOLD.z);
    S.base(g, 17, 16.4, 1.6, { steps: 4, mat: 'laterite', plaster: 0 });
    g.move(0, 1.6, 0);
    G.stone(g, 0.5).courses(square(13), step(0.8, 0));
    g.at(0, 0.8, 0, 0, 1, (g) => S.bellChedi(g, 20, { p: 0.55, q: 0.45 }));
    g.pop();
  });

  // ---- lamps, trees, people ----
  for (const [x, z] of [[0, 25], [0, 56], [-21, 20], [21, 20], [-20, -20], [20, -20], [-19, 180], [11, 178], [-5, 231], [-14, 156], [-5, 310], [0.7, 512], [-9.5, 533], [-9, 480]]) P.lamp(x, P.ground(x, z) + 1.1, z, 0.35, 0xffb25e, { spark: false }); // prettier-ignore
  const r = dice(77), keep = [[0, 0, 24], [0, 40, 22], [-5, 180, 20], [-5, 212, 20], [-5, 298, 13], [-5, 328, 21], [0.7, 497, 16], [0.5, 534, 20], [175.9, 129, 12], [175.9, 149, 12]]; // prettier-ignore
  const KIND = ['tamarind', 'rain', 'angsana', 'tamarind', 'fig', 'royal'];
  for (const [x, z, h] of [[-31, 62, 17], [29, 66, 18], [-34, -8, 16], [35, -30, 18], [-30, -40, 17], [18, -44, 15], [40, 22, 14], [-38, 46, 13], [33, 122, 17], [-20, 128, 18], [12, 131, 16], [-44, 152, 17], [33, 160, 16], [-45, 186, 18], [34, 204, 17], [-43, 222, 17], [32, 236, 16], [-28, 251, 14], [14, 262, 17], [-22, 268, 18], [17, 300, 16], [-23, 316, 17], [18, 340, 17], [-24, 350, 15], [-15, 384, 18], [12, 396, 17], [-14, 420, 17], [15, 428, 18], [-18, 462, 16], [19, 470, 17], [20, 520, 17], [-19, 548, 16], [18, 556, 15], [168, 158, 14], [186, 121, 13]]) // prettier-ignore
    if (!keep.some((k) => hypot(k[0] - x, k[1] - z) < k[2])) P.tree(KIND[(r() * KIND.length) | 0], x, z, h, { wide: 4 + 2 * r() }); // prettier-ignore
  for (const [x, z] of [
    [-14, 60],
    [14, 60],
    [-24, 236],
    [22, 160],
  ])
    P.tree('frangipani', x, z, 4.8);
  P.part('about', { near: 90, solid: false }, (g) => {
    for (const [x, z, R, n, s] of [[-19, 13, 1.6, 12, 1], [19, -10, 1.8, 12, 2], [-10, 236, 2, 14, 3], [12, 196, 1.6, 10, 4], [8, 510, 2, 12, 5]]) g.at(x, P.ground(x, z), z, 0, 1, (g) => S.rubble(g, R, n, { seed: s, mat: 'laterite', colour: G.LATERITE, size: 0.34 })); // prettier-ignore
    for (const [x, z, a] of [[-24, 62, 0], [25, 58, 0], [24, 176, -90], [-12, 250, 180]]) g.at(x, P.ground(x, z), z, a, 1, (g) => bench(g, 1.7, 'granite')); // prettier-ignore
    for (const [x, z, a, ...text] of [[6.5, 87.5, 0, 'วัดช้างล้อม', 'WAT CHANG LOM'], [-12.5, 145, 180, 'วัดเจดีย์เจ็ดแถว', 'WAT CHEDI CHET THAEO'], [4.5, 281, 180, 'วัดสวนแก้วอุทยานใหญ่', 'WAT SUAN KAEO UTTHAYAN YAI'], [6.5, 437.5, 180, 'วัดนางพญา', 'WAT NANG PHAYA'], [122.5, -131, 0, 'วัดเขาพนมเพลิง', 'WAT KHAO PHANOM PHLOENG']]) // prettier-ignore
      g.at(x, P.ground(x, z), z, a, 1, (g) => (G.stone(g, 0.3).box(0, 0, 0, 3.2, 0.8, 0.55), P.sign(g.move(0, 0.85, 0), text, 2.8, 0.75, { back: 0x4e3626, ink: 0xf2e4c4 }))); // prettier-ignore
  });
  P.copies('bicycle', { near: 24, far: 90 }, (g) => S.bicycle(g, 0xff00ff), Array.from({ length: 7 }, (_, i) => [-14 + i * 0.64, P.ground(-14 + i * 0.64, 90), 90, 176 + (i % 3) * 4, 1, [0x9a2a2a, 0x2a5a8a, 0x2f6a45, 0xb8882a][i % 4]])); // prettier-ignore
  P.crowd(3, 22.5, 3, 1.6, { turn: 180 });
  P.crowd(-1, 45, 3, 2.4, { y: 1, turn: 180 });
  P.crowd(-14, 152.8, 2, 0.8, { turn: 0 });
  P.crowd(3, 200, 3, 1.4);
  P.crowd(-10.5, 530, 3, 1.3, { turn: 90 });
  P.crowd(FIRE.x - 10, FIRE.z + 11, 2, 1, { turn: -20 });
  P.walk([[0, 94], [0, 58], [-10.5, 56], [-20, 40], [-21, 4], [-20.5, -20.5], [0, -21.5], [20.5, -20.5], [21, 4], [20, 40], [10.5, 56]], { width: 1.5, perMetre: 0.03 }); // prettier-ignore
  P.walk([[-5, 102], [-5.4, 128], [-6, 150], [-16, 164], [-19, 180], [-17, 196], [-15, 228], [-6, 240.5], [-7, 262], [-5, 283]], { width: 1.4, perMetre: 0.03 }); // prettier-ignore
  P.sound('birds', 30, 10, -30, { r: 100 });
  P.sound('birds', -40, 9, 200, { r: 100 });
  P.sound('birds', 0, 9, 470, { r: 100 });
  // ---- to look at ----
  P.point({ id: 'elephants', name: 'The thirty-nine elephants', local: 'ช้างปูนปั้น 39 เชือก', x: 0, z: 23.5, r: 5, kind: 'view', about: { en: 'Thirty-nine elephants stand free of the wall and seem to bear the whole chedi. Those at the four corners are larger and wear harness. Of most the stucco has fallen, and one sees how they were made: courses of laterite, as rough as elephants themselves.', th: 'ช้างปูนปั้นสามสิบเก้าเชือกยืนรอบฐานเจดีย์ ช้างประจำมุมมีขนาดใหญ่และประดับเครื่องทรง' } }); // prettier-ignore
  P.point({ id: 'niches', name: 'The terrace of twenty niches', local: 'ซุ้มพระพุทธรูป 20 ซุ้ม', x: 4, z: 11, y: G.FIRST, r: 3, kind: 'shrine', about: { en: 'Twenty niches look out over the heads of the elephants, and in each sat an image of the Buddha touching the earth. Some are still in their places.', th: 'ซุ้มยี่สิบซุ้มบนลานประทักษิณ เดิมประดิษฐานพระพุทธรูปปางมารวิชัย' } }); // prettier-ignore
  P.point({ id: 'naga', name: 'The Buddha under the naga', local: 'พระพุทธรูปนาคปรก', x: -16.5, z: 153, r: 3, kind: 'shrine', about: { en: 'The naga raised its seven heads over the Buddha to keep the rain off him while he meditated. Go once round this garden of towers: bells from Ceylon, buds of Sukhothai, five spires from the north. Hardly two are alike.', th: 'พระพุทธรูปนาคปรกในซุ้มจระนำด้านหลังของเจดีย์ราย ศิลปะสุโขทัย' } }); // prettier-ignore
  P.point({ id: 'vines', name: 'The wall of vines', local: 'ลวดลายปูนปั้นวัดนางพญา', x: -10.5, z: 533, r: 4, kind: 'view', about: { en: 'One wall of the hall has kept its stucco: vines climb between slits of windows, with a flower in every curl. The roof over it is of today, against the rain.', th: 'ลวดลายปูนปั้นพรรณพฤกษาบนผนังวิหาร มีหลังคาคลุมกันฝน' } }); // prettier-ignore
  P.point({ id: 'fire', name: 'Khao Phanom Phloeng', local: 'เขาพนมเพลิง', x: FIRE.x - 8, z: FIRE.z + 11, r: 5, kind: 'view', about: { en: 'The hill of the holy fire, one hundred and fourteen steps of laterite up from the road. Early in the day the towers of the old city stand in one line below.', th: 'เขาพนมเพลิงกลางเมืองเก่า ขึ้นบันไดศิลาแลงจากถนนด้านล่าง' } }); // prettier-ignore
}

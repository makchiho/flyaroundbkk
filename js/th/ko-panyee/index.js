// Ko Panyee in Phang Nga Bay: outline of the rock, every house, lane, pier and the floating pitch from the open map; people, families, origin and
// football from Wikipedia. The height of the rock (95 m) is judged by eye from pictures' proportions, the survey from space does not know it.
import { karst, stone } from '../karst.js';
import { foam, fleet, walkway, shack } from '../andaman.js';
import { raft } from '../andaman-life.js';
import { flag, lampPost, bench, pot } from '../kit/parts.js';
import { place, ROCK } from './place.js';
import { HOUSES } from './houses.js';
export { place };
const { sin, cos, max, min, hypot, abs, floor, round, PI } = Math;
const DECK = 2.7; // height of the lanes: spring tides stay just below
const LANES = [
  [[123, -332], [99, -303], [94, -290], [86, -292], [65, -228], [58, -211], [51, -200], [44, -144], [46, -115], [63, -49], [80, 20], [84, 40], [81, 73], [75, 110], [83, 111], [85, 142], [73, 168], [88, 241], [0, 259]],
  [[-29, -100], [-65, -94], [-73, -89], [-109, -80], [-80, -16], [-74, 1], [-55, 1], [8, 6], [11, 10], [19, 41]],
  [[-73, -89], [-71, -70], [-56, -72], [-52, -40], [-57, -27], [-55, 1]], [[-109, -80], [-115, -97], [-114, -104]], [[-94, -48], [-121, -35]], [[-127, -49], [-114, -20]],
  [[46, -115], [-13, -96], [-14, -102], [-29, -100], [-25, -74], [-12, -43], [-9, -31], [-9, 4]], [[-12, -43], [10, -49], [12, -36], [63, -49]], [[77, -76], [57, -71]],
  [[-29, -100], [-30, -106], [-25, -115]], [[44, -131], [32, -131], [31, -126], [13, -126]], [[44, -144], [8, -146], [-1, -151]],
  [[84, 40], [19, 41], [-51, 31]], [[20, 65], [81, 73]], [[85, 142], [143, 136], [180, 143], [230, 141]], [[84, 49], [112, 46], [113, 58]], [[84, 19], [160, 6]],
  [[22, 163], [79, 157], [115, 158], [158, 154]], [[20, 66], [20, 148], [22, 163], [65, 340]],
  [[-80, -16], [-142, 3], [-152, 8]], [[180, 101], [216, 101]], [[184, 191], [239, 187]], [[176, 49], [213, 43]], [[-20, 153], [20, 152]], [[101, -275], [122, -274]],
]; // prettier-ignore
const MAIN = [LANES[0].slice(6, 13), LANES[6].slice(0, 2), LANES[16]]; // where the visitors walk and the shops are
const dice = (seed) => {
  let s = (seed * 48271 + 11) % 2147483647;
  return () => (s = (Math.imul(s, 48271) >>> 0) % 2147483647) / 2147483647;
};
// the nearest point of some lines: [distance, x, z]
const nearest = (lines, x, z) => {
  let o = [1e9, 0, 0];
  for (const L of lines)
    for (let i = 0; i + 1 < L.length; i++) {
      const [a, b] = L[i], [c, d] = L[i + 1], t = max(0, min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))), u = a + (c - a) * t, v = b + (d - b) * t, l = hypot(x - u, z - v); // prettier-ignore
      if (l < o[0]) o = [l, u, v];
    }
  return o;
};
// a house as the map has it, cut back where it stands in a lane; null where nothing worth building is left
const clearOf = ([x, z, w, l, a]) => {
  const t = (a * PI) / 180, c = cos(t), s = sin(t), free = 1.25; // prettier-ignore
  for (let k = 0; k < 4; k++) {
    let cut = null;
    for (const L of LANES) {
      const [, u, v] = nearest([L], x, z), X = (u - x) * c - (v - z) * s, Z = (u - x) * s + (v - z) * c, p = w / 2 + free - abs(X), q = l / 2 + free - abs(Z); // prettier-ignore
      if (p > 0.05 && q > 0.05 && min(p, q) > (cut?.d ?? 0))
        cut = p < q ? { d: p, X: -Math.sign(X || 1), Z: 0 } : { d: q, X: 0, Z: -Math.sign(Z || 1) };
    }
    if (!cut) break;
    if (cut.X) w -= cut.d;
    else l -= cut.d;
    x += ((cut.X * c + cut.Z * s) * cut.d) / 2;
    z += ((cut.Z * c - cut.X * s) * cut.d) / 2;
    if (min(w, l) < 2.6) return null;
  }
  return [x, z, w, l, a];
};
const WALLS = [0xe9e2d0, 0xcfd9d4, 0x9cc4c8, 0xe6cf9a, 0xd9b6a0, 0xa9c49a, 0xf0ece2, 0x8fb0c8, 0xc9a27a],
  ROOFS = [0x9aa0a0, 0xa8512f, 0x3f7f63, 0x35688f, 0xb4aea2, 0x8a4434, 0x5a8fa4, 0xb0b4b0],
  GOODS = [0xf3e6d0, 0xe8a94a, 0xd06a5a, 0x3fa0a8, 0xf0c8c0, 0x7a5aa0, 0x2f6fae, 0xf4f0e6];
// a roof with its ridge along z, its eaves at y
function gable(g, w, l, y, rise, over = 0.7) {
  const a = w / 2 + over, b = l / 2 + over * 0.8, e = y - (rise * over) / (w / 2); // prettier-ignore
  g.both((g) => g.quad([a, e, b], [a, e, -b], [0, y + rise, -b], [0, y + rise, b]));
  if (g.fine) g.both((g) => g.quad([0, y + rise - 0.06, b], [0, y + rise - 0.06, -b], [a, e - 0.06, -b], [a, e - 0.06, b]));
}
/** a house on piles over the water, w by l, ridge along z. door: the side of the lane: 0 +z, 1 +x, 2 -z, 3 -x. shop: goods under an awning before it */
// washing on a bamboo pole along a wall: sarongs, shirts, a child's things
const laundry = (k) => (g) => {
  const C = [0xb03a4a, 0x2f5f9a, 0xe8e2d0, 0xd89a2a, 0x2f8a6a, 0x7a4a8a, 0xe06a7a, 0xf4f4f0], r = dice(k * 91 + 7); // prettier-ignore
  g.ink('bamboo', 0xb89a62).solid(false);
  if (g.fine) for (const x of [-1.75, 1.75]) g.box(x, 0, 0, 0.06, 2.05, 0.06);
  g.box(0, 1.98, 0, 3.7, 0.05, 0.05);
  for (let x = -1.6; x < 1.45;) {
    const long = r() < 0.4, w = long ? 0.95 : 0.55, h = long ? 1.15 : 0.7; // prettier-ignore
    g.ink('cloth', C[floor(r() * C.length)], { age: 0.2 }).quad(
      [x, 1.98 - h, 0.05],
      [x + w, 1.98 - h - 0.04, 0.03],
      [x + w, 2, 0],
      [x, 2, 0],
    );
    if (!long && g.fine) g.quad([x - 0.13, 1.68, 0.03], [x, 1.62, 0.03], [x, 1.98, 0], [x - 0.13, 1.88, 0]).quad([x + w, 1.62, 0.03], [x + w + 0.13, 1.68, 0.03], [x + w + 0.13, 1.88, 0], [x + w, 1.98, 0]); // prettier-ignore
    x += w + 0.2 + 0.25 * r();
  }
  g.solid(true);
};
function house(g, w, l, { r, door, shop }) {
  const area = w * l, two = area > 55 && r() < 0.42, big = area > 230, h = big ? 3.4 : two ? 5.2 : 2.75, wall = WALLS[floor(r() * WALLS.length)], plank = !two && r() < 0.45, y = DECK + 0.12, rise = min(3.2, w * (0.2 + 0.08 * r())); // prettier-ignore
  g.ink('concrete', 0x9f998c, { age: 0.8 }).box(0, DECK - 0.32 - r() * 0.05, 0, w + 1.5, 0.3, l + 1.5, { under: true });
  if (g.fine) {
    const n = max(1, round(w / 3.2)), m = max(1, round(l / 3.2)); // prettier-ignore
    for (let i = 0; i <= n; i++)
      for (let k = 0; k <= m; k++) if (g.close || i % n === 0 || k % m === 0) g.box(-w / 2 + (w * i) / n, -2.8, -l / 2 + (l * k) / m, 0.26, DECK + 2.6, 0.26, { no: 'Y' }); // prettier-ignore
  }
  if (big) {
    // a hall open to the breeze: posts, a rail, tables
    g.ink('metal', 0xd8d4c8, { age: 0.4 });
    const m = max(2, round(l / 5)); // prettier-ignore
    for (let k = 0; k <= m; k++) g.both((g) => g.box(w / 2 - 0.2, y, -l / 2 + 0.2 + ((l - 0.4) * k) / m, 0.18, h, 0.18));
    g.ink('teak', wall, { age: 0.5 }).box(0, y, -l / 2 + l * 0.09, w - 0.4, h, l * 0.17);
    g.ink('teak', 0x8a6a48).both((g) => g.box(w / 2 - 0.2, y, l * 0.08, 0.08, 0.9, l * 0.8));
    if (g.fine)
      for (let k = 0; k < floor((l * 0.75) / 2.6); k++)
        for (const x of w > 13 ? [-w * 0.3, 0, w * 0.3] : [-w * 0.2, w * 0.2]) {
          const z = -l * 0.27 + k * 2.6; // prettier-ignore
          g.ink('cloth', [0xd84a4a, 0x3a8a9a, 0xe8c860][k % 3]).box(x, y + 0.7, z, 1.5, 0.05, 0.9, { under: true });
          g.ink('plain', 0xc84a3a)
            .box(x - 0.4, y, z + 0.75, 0.38, 0.45, 0.38)
            .box(x + 0.4, y, z - 0.75, 0.38, 0.45, 0.38);
        }
  } else {
    g.ink(plank ? 'teak' : 'wash', plank ? [0x8f7a5c, 0x6f5a44, 0x7f9a9a, 0xa08a68][floor(r() * 4)] : wall, { age: 0.55 });
    g.box(0, y, 0, w, h, l, { no: 'Yy' });
  }
  // gable ends
  g.ink(plank ? 'teak' : 'wash', wall, { age: 0.5 });
  if (g.shows(0.6)) for (const s of [1, -1]) { const z = (s * l) / 2, q = s * w * 0.5; g.tri([-q, y + h, z], [q, y + h, z], [0, y + h + rise, z]); } // prettier-ignore
  g.ink('iron', ROOFS[floor(r() * ROOFS.length)], { p: 1, age: 0.05 + 0.6 * r() * r() });
  gable(g, w, l, y + h, rise);
  if (!g.fine) return;
  const side = (k, f) => g.at(0, 0, 0, k * 90, 1, (g) => f(g, k & 1 ? l : w, k & 1 ? w / 2 : l / 2));
  if (!big)
    for (let k = 0; k < 4; k++)
      side(k, (g, a, b) => {
        const n = floor((a - 0.8) / 2.1), has = door === k; // prettier-ignore
        for (let f = 0; f < (two ? 2 : 1); f++)
          for (let i = 0; i < n; i++) {
            const x = (i - (n - 1) / 2) * 2.1, front = has && !f && i === n >> 1; // prettier-ignore
            if (front)
              g.ink('teak', [0x5a3c26, 0x2f6a7a, 0x4a7a4a][floor(r() * 3)], { q: 1 }).box(x, y, b + 0.03, 0.95, 2.05, 0.06);
            else if (r() < 0.72) {
              g.ink('glass', undefined, { p: 0.5 }).box(x, y + 0.95 + f * 2.6, b + 0.015, 0.9, 1.0, 0.03);
              if (g.close) g.ink('teak', 0xe8e4d8).box(x, y + 0.88 + f * 2.6, b + 0.05, 1.08, 0.07, 0.1).box(x, y + 1.95 + f * 2.6, b + 0.04, 1.08, 0.07, 0.08).box(x, y + 0.95 + f * 2.6, b + 0.035, 0.05, 1, 0.05); // prettier-ignore
            }
          }
      });
  side(door, (g, a, b) => {
    if (!shop && r() < 0.4) return;
    // an awning over the lane, and under it what the house sells
    g.ink('iron', ROOFS[floor(r() * ROOFS.length)], { p: 1, age: 0.25 }).quad([-a / 2, y + 2.2, b + 1.7], [a / 2, y + 2.2, b + 1.7], [a / 2, y + 2.62, b], [-a / 2, y + 2.62, b]); // prettier-ignore
    g.ink('metal', 0x8a8c88, { age: 0.6 }).both((g) => g.box(a / 2 - 0.1, DECK - 0.1, b + 1.6, 0.06, 2.3, 0.06));
    if (!shop) return;
    g.solid(false);
    g.ink('cloth', [0xe8e2d0, 0xc86a4a, 0x4a8aa0, 0x5a9a6a][floor(r() * 4)]).box(0, DECK, b + 0.55, a - 0.5, 0.75, 0.8);
    for (let i = 0; i < floor((a - 0.8) / 0.4); i++) g.ink('plain', GOODS[floor(r() * GOODS.length)]).box(-a / 2 + 0.6 + i * 0.4, DECK + 0.75, b + 0.35 + 0.35 * (i % 2), 0.26, 0.06 + 0.16 * r(), 0.28); // prettier-ignore
    for (let i = 0; i < floor((a - 0.8) / 0.6); i++) if (r() < 0.75) g.ink('cloth', GOODS[floor(r() * GOODS.length)]).plate([[-0.24, 0], [0.24, 0], [0.24, 0.8], [-0.24, 0.8]].map(([X, Y]) => [X - a / 2 + 0.7 + i * 0.6, Y + y + 1.35]), b + 1.2, 0); // prettier-ignore
    g.solid(true);
  });
  // tanks, dishes, washing
  if (r() < 0.35) g.ink(r() < 0.5 ? 'steel' : 'glaze', 0x3a78b8).round([[0.5, 0], [0.52, 1.4], [0.3, 1.6], [0, 1.62]].map(([a, b]) => [a, b + DECK]), 12); // prettier-ignore
}
const arch = (w, h) => [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.6], [w * 0.4, h * 0.78], [w * 0.2, h * 0.92], [0, h], [-w * 0.2, h * 0.92], [-w * 0.4, h * 0.78], [-w / 2, h * 0.6]]; // prettier-ignore
const onion = (r, h) => [[r * 0.86, 0], [r * 0.98, h * 0.1], [r, h * 0.22], [r * 0.93, h * 0.38], [r * 0.74, h * 0.54], [r * 0.48, h * 0.68], [r * 0.24, h * 0.8], [r * 0.09, h * 0.9], [r * 0.03, h]]; // prettier-ignore
function dome(g, r, h, mat, colour) {
  g.ink(mat, colour, { glow: 1, age: 0.2 }).round(onion(r, h), g.sides(28, 14));
  // a crescent on a stem
  g.ink('gold', undefined, { glow: 1 }).round([[r * 0.05, h * 0.97], [r * 0.04, h * 1.12], [r * 0.09, h * 1.15], [r * 0.04, h * 1.18], [0.02, h * 1.24]], 8); // prettier-ignore
  const c = r * 0.17, n = 14, o = []; // prettier-ignore
  for (let i = 0; i <= n; i++) { const a = PI * (-0.42 + (1.84 * i) / n) - PI / 2 + PI * 0.5; o.push([c * sin(a), h * 1.24 + c - c * cos(a), 0, 0.012 + c * 0.16 * sin((PI * i) / n)]); } // prettier-ignore
  if (g.fine) g.tube(o, 5);
}
/** the mosque: white hall of two floors, green bands, a golden dome over the middle and green ones at the corners */
function mosque(g) {
  const W = 21, y = DECK + 0.7, H = 8.4, white = 0xf6f4ec, green = 0x1f7a4e; // prettier-ignore
  g.ink('concrete', 0xa8a294).box(0, DECK - 0.4, 0, W + 3, 0.5, W + 3, { under: true });
  if (g.fine) for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) if (max(abs(i), abs(k)) === 4 || (i % 2 === 0 && k % 2 === 0)) g.box(i * 2.7, -2.8, k * 2.7, 0.4, 5.2, 0.4, { no: 'Y' }); // prettier-ignore
  g.ink('terrazzo', 0xd8d4c8).box(0, DECK + 0.1, 0, W + 1.6, 0.6, W + 1.6);
  g.ink('wash', white, { glow: 0.8, age: 0.25 }).box(0, y, 0, W, H, W, { no: 'y' });
  for (const [q, k] of [[0.05, 0.4], [4.1, 0.3], [H - 0.35, 0.36]]) g.ink('glaze', green, { glow: 0.6 }).box(0, y + q, 0, W + 0.24, k, W + 0.24); // prettier-ignore
  g.ink('wash', white, { glow: 0.8 });
  if (g.fine) for (let s = 0; s < 4; s++) g.at(0, 0, 0, s * 90, 1, (g) => { for (let i = -9; i <= 9; i++) g.plate(arch(0.86, 1.05).map(([a, b]) => [a + i * 1.08, b + y + H]), W / 2 - 0.1, 0.16); }); // prettier-ignore
  if (g.shows(0.5))
    for (let s = 0; s < 4; s++)
      g.at(0, 0, 0, s * 90, 1, (g) => {
        for (let f = 0; f < 2; f++)
          for (let i = -3; i <= 3; i++) {
            const door = !f && s === 1 && abs(i) < 2, a = arch(door ? 2 : 1.5, door ? 3.3 : 2.6), Y = y + (f ? 4.7 : door ? 0.45 : 0.95); // prettier-ignore
            g.ink('glaze', green).plate(a.map(([p, q]) => [p * 1.16 + i * 2.75, q * 1.07 + Y - 0.08]), W / 2 + 0.05, 0.1);
            g.ink(door ? 'teak' : 'glass', door ? 0x5a3a20 : 0x4a8a70, { p: 0.8 }).plate(a.map(([p, q]) => [p + i * 2.75, q + Y]), W / 2 + 0.11, 0.06);
          }
      }); // prettier-ignore
  // the porch towards the lane
  g.at(W / 2 + 2, 0, 0, 90, 1, (g) => {
    g.ink('terrazzo', 0xd8d4c8)
      .box(0, DECK + 0.1, 0, 9.4, 0.6, 4.4)
      .box(0, DECK + 0.1, 2.5, 8, 0.3, 1);
    g.ink('wash', white, { glow: 0.8 }).each([[-4, 0, 1.6], [-1.6, 0, 1.6], [1.6, 0, 1.6], [4, 0, 1.6]], (g) => g.round([[0.26, 0], [0.2, 0.2], [0.18, 3], [0.3, 3.2]].map(([r, v]) => [r, v + y]), 10)); // prettier-ignore
    g.box(0, y + 3.2, 0, 9.2, 0.7, 4)
      .ink('glaze', green)
      .box(0, y + 3.9, 0, 9.5, 0.2, 4.3);
    g.push().move(0, y + 4.1, 0);
    dome(g, 1.5, 2.5, 'glaze', green);
    g.pop();
  });
  // drum and dome
  g.ink('wash', white, { glow: 0.9 }).round([[5.6, 0], [5.6, 0.5], [5, 0.7], [5, 2.6], [5.3, 2.8]].map(([r, v]) => [r, v + y + H]), g.sides(32, 16)); // prettier-ignore
  g.push().move(0, y + H + 2.8, 0);
  dome(g, 5.4, 7.6, 'gold');
  g.pop();
  // the corner towers; the two towards the lane carry the call to prayer
  for (const [a, b] of [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ]) {
    const top = a > 0 ? 17.5 : 11.5; // prettier-ignore
    g.at(a * (W / 2 - 0.4), y, b * (W / 2 - 0.4), 0, 1, (g) => {
      g.ink('wash', white, { glow: 1, age: 0.25 }).round([[1.35, 0], [1.35, H], [1.1, H + 0.4], [1.05, top - 1.6], [1.5, top - 1.2], [1.5, top - 0.5]], 8); // prettier-ignore
      g.ink('glaze', green, { glow: 0.8 })
        .round(
          [
            [1.56, top - 0.55],
            [1.56, top - 0.3],
          ],
          8,
        )
        .round(
          [
            [1.42, H],
            [1.42, H + 0.25],
          ],
          8,
        );
      if (g.fine) g.ink('wash', white, { glow: 1 }).each([0, 1, 2, 3, 4, 5].map((k) => [1.05 * cos(k * 1.047), top - 0.4, 1.05 * sin(k * 1.047)]), (g) => g.box(0, 0, 0, 0.16, 1.7, 0.16)); // prettier-ignore
      g.round(
        [
          [1.35, top + 1.3],
          [1.35, top + 1.5],
        ],
        8,
      );
      g.push().move(0, top + 1.5, 0);
      dome(g, 1.3, 2.3, a > 0 ? 'gold' : 'glaze', a > 0 ? undefined : green);
      g.pop();
    });
  }
}
const PONTOONS = [[148, 0.75, -95, 13, 13, 14], [163, 0.75, -97, 6, 13, 14], [157.5, 0.75, 6, 4, 20, 12], [195, 0.75, -4, 4, 20, 12], [213, 0.75, 42, 3, 18, 10], [215.6, 0.75, 102, 3, 26, 2], [229, 0.75, 141, 3, 16, 0], [241, 0.75, 188, 3, 26, 10], [127, 0.75, -274, 10, 12, 0], [-154.5, 0.75, 8.8, 7, 8, 20], [-86.5, 0.75, 20, 10, 9, 14]]; // prettier-ignore
export function* build(P) {
  stone(P);
  P.flood(0xfff0c8, 0.8, 26);
  if (P.flat) P.part('sea', { solid: false }, (g) => g.ink('water', 0x4f8f80).flat([[-900, -900], [900, -900], [900, 900], [-900, 900]], 0)); // prettier-ignore
  const rock = yield* karst(P, 'rock', { plan: ROCK, h: 96, seed: 81, lean: 0.05, shoulder: 0.6, round: 0.42, notch: 3, crags: 0.5, hollow: 1.2, foot: -5, tile: 112, cells: [14, 3.5, 1.75], near: 380, close: 40, trees: 8.5, tall: [6, 12], peaks: [[20, -290, 96, 110], [-82, -165, 84, 90], [68, -375, 72, 80], [-20, -215, 88, 80]] }); // prettier-ignore
  foam(P, 'surf', (x, z) => rock.f(x, 0, z), [-150, -445, 140, -95], { cell: 3, wide: 1.1 });
  // ---- lanes, piers ----
  P.part('lanes', { near: 220 }, (g) => {
    for (const [i, L] of LANES.entries()) walkway(g, L.map(([x, z]) => [x, DECK - (i % 5) * 0.011, z]), { w: i ? 1.9 : 2.5, rail: i > 18 ? 'steel' : 0, down: () => -2.8, piles: 3.6, thick: 0.18, age: 0.75, colour: 0xa7a194 }); // prettier-ignore
  });
  P.part('piers', { near: 240 }, (g) => {
    walkway(g, [[77, DECK, -76.5], [142, DECK, -94]], { w: 5, down: () => -3.5, piles: 5, pile: 0.4 });
    walkway(g, [[141, DECK, -94], [146, 1.05, -95]], { w: 2.4, down: () => -3.5 });
    for (const [a, b] of [[[158, 6], [195, -4]], [[184, 191], [184.2, 191]]]) if (hypot(a[0] - b[0], a[1] - b[1]) > 1) walkway(g, [[a[0], 1.1, a[1]], [b[0], 1.1, b[1]]], { w: 1.8, down: () => -3.5 }); // prettier-ignore
    for (const [x, y, z, w, d, a] of PONTOONS)
      g.at(x, 0, z, -a, 1, (g) => {
        g.ink('plain', 0x3f6f94).box(0, -0.3, 0, w, y, d).ink('teak', 0xa89a80, { q: 1, age: 0.6 }).box(0, y - 0.3, 0, w, 0.35, d);
        if (g.fine) g.ink('concrete').both((g) => g.box(w / 2 + 0.2, -3.5, d / 2 - 1, 0.35, 6, 0.35).box(w / 2 + 0.2, -3.5, -d / 2 + 1, 0.35, 6, 0.35));
      }); // prettier-ignore
    // a roof over the great pier, and the welcome at its head
    g.at(112, DECK, -86, -75, 1, (g) => {
      g.ink('metal', 0xe8e8e2).both((g) => { for (let k = 0; k <= 10; k++) g.box(2.2, 0, -25 + k * 5, 0.12, 3, 0.12); }); // prettier-ignore
      g.ink('iron', 0x2f78a8, { p: 1, age: 0.3 }).both((g) => g.quad([3, 2.9, 26], [3, 2.9, -26], [0, 4.1, -26], [0, 4.1, 26]));
    }); // prettier-ignore
    g.at(80.5, DECK, -77.4, 105, 1, (g) => {
      g.ink('metal', 0x2f6a4a).both((g) => g.box(2.4, 0, 0, 0.2, 3.4, 0.2));
      g.push().move(0, 2.9, 0);
      P.sign(g, ['ยินดีต้อนรับสู่เกาะปันหยี', 'WELCOME TO KO PANYEE'], 5, 1.1, { back: 0x1f6a4a, ink: 0xfff2c8, night: true });
      g.pop();
    });
  }); // prettier-ignore
  // ---- houses, by squares of the village ----
  const squares = new Map();
  HOUSES.map(clearOf).forEach((h, i) => {
    if (!h) return;
    const [x, z, w, l, a] = h;
    const k = floor((x + 160) / 75) * 100 + floor((z + 340) / 75), [d, u, v] = nearest(LANES, x, z), t = (a * PI) / 180, dx = u - x, dz = v - z, X = dx * cos(t) - dz * sin(t), Z = dx * sin(t) + dz * cos(t); // prettier-ignore
    const door = abs(X) / w > abs(Z) / l ? (X > 0 ? 1 : 3) : Z > 0 ? 0 : 2, shop = w * l < 230 && d < 12 && nearest(MAIN, x, z)[0] < max(w, l) / 2 + 3.5; // prettier-ignore
    (squares.get(k) || squares.set(k, []).get(k)).push([x, z, w, l, a, i, door, shop]);
  });
  const wash = [[], [], []];
  for (const rows of squares.values())
    for (const [x, z, w, l, a, i, door, shop] of rows) {
      if (shop || i % 3 === 1 || w * l > 230 || min(w, l) < 4.6) continue;
      // on the ledge round the house, at a wall without the door
      const side = (door + 1 + (i % 2) * 2) % 4, out = (side % 2 ? w : l) / 2 + 0.5, t = ((a + side * 90) * PI) / 180, X = x + out * sin(t), Z = z + out * cos(t); // prettier-ignore
      // no neighbour's wall in it
      const free = HOUSES.every(([u, v, p, q], k) => k === i || hypot(u - X, v - Z) > hypot(p, q) / 2 + 1);
      if (free && nearest(LANES, X, Z)[0] > 1.6) wash[(i >> 1) % wash.length].push([X, DECK - 0.03, Z, a + side * 90]);
    }
  wash.forEach((rows, k) => P.copies('washing ' + k, { near: 60, far: 260 }, laundry(k), rows));
  for (const [k, rows] of squares)
    P.part('houses ' + k, { near: 190, close: 28 }, (g) => {
      for (const [x, z, w, l, a, i, door, shop] of rows)
        g.at(x, 0, z, a, 1, (g) => house(g, w, l, { r: dice(i * 37 + 5), door, shop }));
    });
  P.part('mosque', { near: 420, close: 60 }, (g) => g.at(-39.5, 0, -84.2, 8, 1, mosque));
  P.part('school', { near: 260 }, (g) => {
    // the school of the mosque: three floors, galleries towards the lane
    g.at(-120.5, 0, -81.6, 20, 1, (g) => {
      g.ink('concrete', 0xa8a294).box(0, DECK - 0.4, 0, 18, 0.4, 39, { under: true });
      if (g.fine) for (let i = -3; i <= 3; i++) for (const x of [-7.6, -2.6, 2.6, 7.6]) g.box(x, -2.8, i * 6, 0.45, 5.2, 0.45, { no: 'Y' });
      g.ink('wash', 0xe8f0e2).box(-1.4, DECK, 0, 13, 10.2, 36);
      for (let f = 0; f < 3; f++) {
        g.ink('concrete', 0xd8d8ca).box(6.4, DECK + 3.4 * (f + 1) - 0.2, 0, 3, 0.2, 36.4, { under: true });
        if (f) g.ink('wash', 0x3f8a62).box(7.8, DECK + 3.4 * f, 0, 0.1, 1, 36.4);
        if (g.fine) for (let i = -5; i <= 5; i++) {
          g.ink('wash', 0xf2f2e8).box(7.75, DECK + 3.4 * f, i * 3.6, 0.26, 3.4, 0.26);
          if (i < 5) g.ink(i % 3 ? 'glass' : 'teak', i % 3 ? undefined : 0x4a7a6a).box(5.14, DECK + 3.4 * f + (i % 3 ? 1 : 0), i * 3.6 + 1.8, 0.06, i % 3 ? 1.3 : 2.2, i % 3 ? 2.4 : 1.1);
        }
      }
      g.ink('iron', 0x2f7a5a, { p: 1 }).push().move(0.8, 0, 0);
      gable(g, 17, 37, DECK + 10.2, 2.8);
      g.pop();
    });
    // the yard of the village school, on piles as everything
    g.ink('concrete', 0xb0ab9e).flat([[-56, 30], [18, 41], [16, 61], [-26, 63], [-61, 57]], DECK - 0.02);
    walkway(g, [[-61, DECK - 0.04, 57], [-26, DECK - 0.04, 62.5], [16, DECK - 0.04, 60.5]], { w: 1, down: () => -2.8, sides: [1] });
    if (g.fine) for (let x = -56; x < 18; x += 5) for (const z of [36, 46, 56]) g.box(x + (z - 36) * 0.02, -2.8, z, 0.3, 5.4, 0.3, { no: 'Y' });
    g.at(-10, DECK, 34, 8, 1, (g) => flag(g, 8, 1.8, [[0xb8202e, 1], [0xf4f4f0, 1], [0x2a2f6a, 2], [0xf4f4f0, 1], [0xb8202e, 1]]));
    // what a yard over the sea is used for: ball games, shade, and between lessons the fish and the nets of the parents dry here
    g.at(-20, DECK, 48.6, -8, 1, (g) => {
      g.ink('plain', 0x4f8f86, { age: 0.7 }).box(4, -0.01, -0.6, 25, 0.03, 13.4, { no: 'y' });
      g.ink('plain', 0xb06a4a, { age: 0.7 }).box(-23, -0.01, 0.6, 15, 0.03, 13, { no: 'y' });
      // joints of the slabs, dark with rain
      g.ink('plain', 0x7d796e).solid(false);
      if (g.fine) { for (let i = -7; i <= 7; i++) g.box(i * 5, -0.012, 0, 0.09, 0.02, 21, { no: 'y' }); for (const z of [-7.6, 7.2]) g.box(0, -0.012, z, 70, 0.02, 0.09, { no: 'y' }); }
      g.ink('plain', 0xf2f2ea);
      if (g.fine) {
        const line = (x, z, w, d) => g.box(x, 0.022, z, w, 0.01, d, { no: 'y' }); // prettier-ignore
        for (const q of [-1, 1]) { line(4, -0.6 + q * 6, 23, 0.1); line(4 + q * 11.5, -0.6, 0.1, 12); line(4 + q * 8, -0.6, 0.1, 5); line(-23, 0.6 + q * 5.6, 13, 0.08); line(-23 + q * 6.5, 0.6, 0.08, 11.2); }
        line(4, -0.6, 0.1, 12); line(-23, 0.6, 0.08, 11.2);
      }
      g.solid(true);
      for (const q of [-1, 1]) g.at(4 + q * 11.5, 0, -0.6, q * 90, 1, (g) => g.ink('metal', 0xe8e8e0).tube([[-1.4, 0, 0, 0.05], [-1.4, 1.9, 0, 0.05], [1.4, 1.9, 0, 0.05], [1.4, 0, 0, 0.05]], 6));
      if (g.fine) g.ink('metal', 0x8a9094).box(-23, 0, -5.4, 0.08, 1.6, 0.08).box(-23, 0, 6.6, 0.08, 1.6, 0.08).ink('rope', 0xe0e0d8).solid(false).tube([[-23, 1.55, -5.4, 0.02], [-23, 1.45, 0.6, 0.02], [-23, 1.55, 6.6, 0.02]], 4).solid(true);
      // a long roof for shade, with benches under it
      g.at(6, 0, 9.4, 0, 1, (g) => {
        if (g.fine) for (let i = -4; i <= 4; i++) g.ink('metal', 0x6f8a94).box(i * 3.4, 0, -1.2, 0.1, 2.7, 0.1).box(i * 3.4, 0, 1.2, 0.1, 2.9, 0.1);
        g.ink('iron', 0x3f78a8, { p: 1, age: 0.6 });
        g.push().move(0, 2.86, 0).tilt(6).box(0, 0, 0, 29, 0.06, 3.6, { under: true });
        g.pop();
        if (g.fine) for (let i = -3; i <= 3; i++) g.at(i * 3.8, 0, 0.7, 0, 1, (g) => bench(g, 2.4));
      });
      // fish on bamboo racks, and nets over a rail
      for (let i = 0; i < 5; i++) g.at(26.5 + (i % 2) * 3.4, 0, -7 + i * 3.1, 90 + 6 * sin(i * 4), 1, (g) => {
        g.ink('bamboo', 0xb89a62, { q: 1 }).box(0, 0.8, 0, 2.6, 0.05, 1.3);
        if (!g.fine) return;
        for (const x of [-1.1, 1.1]) for (const z of [-0.5, 0.5]) g.box(x, 0, z, 0.06, 0.8, 0.06);
        g.ink('plain', 0xb8a890).solid(false);
        for (let k = 0; k < 24; k++) g.box(-1.1 + (k % 8) * 0.31, 0.85, -0.42 + ((k / 8) | 0) * 0.4, 0.1, 0.02, 0.3);
        g.solid(true);
      });
      g.at(-9, 0, -8.8, 0, 1, (g) => {
        g.ink('teak', 0x8a7860).box(0, 1.1, 0, 12, 0.08, 0.08);
        for (let i = -2; i <= 2; i++) g.box(i * 2.9, 0, 0, 0.1, 1.1, 0.1);
        g.ink('cloth', 0x3f8f84, { age: 0.3 }).solid(false).box(-2.6, 0.25, 0, 5.4, 0.9, 0.24).ink('cloth', 0x5a6fae, { age: 0.3 }).box(3, 0.35, 0, 4.2, 0.8, 0.24).solid(true);
      });
      g.at(23, -0.2, 6.8, 180, 1, (g) => shack(P, g, 'food', { w: 4, d: 3, sign: ['ร้านข้าวป้าสะ', 'RICE & NOODLES'], seed: 4, roof: false }));
      if (g.fine) for (const [x, z] of [[-13, 9.4], [-10.6, 9.6], [22, 9], [-33, -8], [-30.5, -8.4]]) g.at(x, 0, z, 0, 1, (g) => pot(g, 0.8));
    });
    g.at(-30, DECK, 20, 0, 1, (g) => {
      g.push().move(0, 1.6, 0);
      P.sign(g, ['โรงเรียนเกาะปันหยี', 'KO PANYEE SCHOOL'], 4.5, 1, { back: 0x2f5a9a });
      g.pop();
    });
  }); // prettier-ignore
  // ---- the floating pitch ----
  P.part('pitch', { near: 260 }, (g) =>
    g.at(-103, 0, 25, 14, 1, (g) => {
      const w = 20, l = 28.5, y = 0.62; // prettier-ignore
      g.ink('plain', 0x2f6f9c).box(0, -0.3, 0, w + 2, y + 0.28, l + 2);
      g.ink('plain', 0x2f8a5c).box(0, y - 0.03, 0, w, 0.05, l, { no: 'y' });
      if (!g.shows(0.12)) return;
      g.ink('plain', 0xf4f4ee).solid(false);
      const line = (x, z, a, b) => g.box(x, y + 0.02, z, a, 0.012, b); // prettier-ignore
      g.both((g) => g.box(w / 2 - 0.8, y + 0.02, 0, 0.1, 0.012, l - 1.6));
      for (const z of [-l / 2 + 0.8, 0, l / 2 - 0.8]) line(0, z, w - 1.6, 0.1);
      for (const s of [-1, 1]) { line(0, s * (l / 2 - 4.6), 9, 0.1); for (const q of [-4.5, 4.5]) line(q, s * (l / 2 - 2.7), 0.1, 3.8); } // prettier-ignore
      g.tube(
        Array.from({ length: 25 }, (_, i) => [2.6 * cos(i * 0.2618), y + 0.03, 2.6 * sin(i * 0.2618), 0.05]),
        4,
      );
      g.solid(true);
      for (const s of [-1, 1])
        g.at(0, y, s * (l / 2 - 0.8), s > 0 ? 180 : 0, 1, (g) => {
          g.ink('metal', 0xf4f4f0).tube(
            [
              [-1.5, 0, 0, 0.05],
              [-1.5, 2, 0, 0.05],
              [1.5, 2, 0, 0.05],
              [1.5, 0, 0, 0.05],
            ],
            7,
          );
          if (g.close) g.ink('rope', 0xe8e8e0).solid(false).each(Array.from({ length: 13 }, (_, i) => [-1.5 + i * 0.25, 0, 0]), (g) => g.tube([[0, 2, 0, 0.008], [0, 1.5, -0.7, 0.008], [0, 0, -0.9, 0.008]], 3)).solid(true); // prettier-ignore
        });
      // posts and ropes that keep the ball out of the water
      g.ink('metal', 0x8a9094);
      const E = [...[-1, -0.5, 0, 0.5, 1].flatMap((k) => [[w / 2 + 0.5, k * (l / 2 + 0.5)], [-w / 2 - 0.5, k * (l / 2 + 0.5)]]), [-3.6, -l / 2 - 0.5], [3.6, -l / 2 - 0.5], [-3.6, l / 2 + 0.5], [3.6, l / 2 + 0.5]]; // prettier-ignore
      for (const [x, z] of E) g.box(x, y - 0.2, z, 0.09, 4.2, 0.09);
      g.ink('rope', 0xd8d8d0).solid(false);
      for (const v of g.close ? [0.6, 1.2, 1.8, 2.4, 3, 3.6, 4] : [2, 4]) for (const s of [-1, 1]) g.tube([[s * (w / 2 + 0.5), y - 0.2 + v, -l / 2 - 0.5, 0.012], [s * (w / 2 + 0.5), y - 0.2 + v, l / 2 + 0.5, 0.012]], 3).tube([[-w / 2 - 0.5, y - 0.2 + v, s * (l / 2 + 0.5), 0.012], [w / 2 + 0.5, y - 0.2 + v, s * (l / 2 + 0.5), 0.012]], 3); // prettier-ignore
      g.solid(true);
    }),
  );
  raft(P, -103, 0.62, 25, 14);
  P.part('way to the pitch', { near: 160 }, (g) => walkway(g, [[-93, DECK, -5], [-89, 1.1, 8], [-86.5, 0.95, 16]], { w: 1.6, mat: 'teak', down: () => -2.8 })); // prettier-ignore
  // cages for fish, off the south-western corner
  P.part('fish farm', { near: 200 }, (g) =>
    g.at(-72, 0, 150, 12, 1, (g) => {
      g.ink('teak', 0x8a7860, { q: 1, age: 0.9 });
      for (let i = 0; i <= 5; i++) g.box(-12.5 + i * 5, 0.05, 0, 0.7, 0.2, 16);
      for (let k = 0; k <= 3; k++) g.box(0, 0.08, -7.5 + k * 5, 26, 0.2, 0.7);
      if (g.fine) for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) g.ink('plain', 0x2f6fae).tube([[-12.8 + i * 5, -0.12, -8 + k * 5, 0.28], [-11.9 + i * 5, -0.12, -8 + k * 5, 0.28]], 8); // prettier-ignore
      g.at(8, 0.3, -5, 0, 1, (g) => {
        g.ink('teak', 0x7f8a80, { age: 0.7 }).box(0, 0, 0, 3.4, 2.2, 3).ink('iron', 0x9aa0a0, { p: 1, age: 0.7 });
        gable(g, 3.4, 3, 2.2, 0.8, 0.5);
      });
    }),
  );
  // ---- boats ----
  const tails = [[-140, -20, 70], [-134, -8, 65], [-150, 22, 100], [-80, 34, 200], [-12, 178, 95], [-16, 200, 90], [-6, 226, 100], [-28, 118, 85], [126, -262, 270], [118, -290, 265], [92, 250, 350], [96, 268, 10], [198, 60, 95], [206, 70, 90], [205, 28, 100], [224, 118, 85], [222, 92, 95], [236, 152, 100], [236, 130, 95], [250, 176, 80], [248, 204, 85], [122, -120, 285], [118, -58, 280], [135, -66, 285], [205, 8, 100], [206, -14, 100], [76, 352, 10], [44, 352, 350]]; // prettier-ignore
  fleet(P, 'longtails', 'longtail', tails, { near: 90 });
  fleet(
    P,
    'speedboats',
    'speedboat',
    [
      [172, -92, 14],
      [171, -104, 194],
      [184, 6, 100],
      [225, 44, 10],
      [134, -282, 180],
    ],
    { near: 110 },
  );
  fleet(
    P,
    'tour boats',
    'tourboat',
    [
      [176, -70, 14],
      [160, -122, 100],
      [246, 20, 190],
    ],
    { near: 200, far: 2600 },
  );
  // ---- life ----
  // along the touchline; the pitch is the children's
  for (const [x, z, n] of [[-95.6, 17, 3], [-93.6, 26.5, 3], [-111.3, 29, 2]]) P.crowd(x, z, n, 0.9, { y: 0.65 }); // prettier-ignore
  P.crowd(-86.5, 20, 4, 3, { y: 0.8 });
  P.crowd(-17, 48, 10, 12, { y: DECK });
  P.crowd(-43, 46, 5, 5, { y: DECK });
  // in the yard: waiting in the shade, at the cook's, mending nets
  const yard = (x, z) => [-20 + x * cos(0.1396) - z * sin(0.1396), 48.6 + x * sin(0.1396) + z * cos(0.1396)];
  P.seat([[-1.6, 10.1], [2.8, 10.1], [9.4, 10.1], [13.6, 10.1]].map(([x, z]) => [yard(x, z)[0], DECK + 0.46, yard(x, z)[1], 172])); // prettier-ignore
  P.seat(
    [
      [-12.4, -7.7],
      [-10.9, -7.6],
      [-6.4, -7.7],
    ].map(([x, z]) => [yard(x, z)[0], DECK + 0.3, yard(x, z)[1], 172]),
  );
  P.crowd(...yard(23, 4.6), 3, 1.6, { y: DECK });
  P.crowd(86, -78, 6, 2, { y: DECK });
  P.crowd(150, -95, 7, 4, { y: 0.8 });
  P.crowd(-24, -86, 5, 2, { y: DECK });
  for (const L of [LANES[0].slice(3), LANES[1], LANES[6], LANES[18], LANES[12]]) P.walk(L.map(([x, z]) => [x, DECK, z]), { width: 1.5, perMetre: 0.1 }); // prettier-ignore
  P.walk(
    [
      [77, DECK, -76.5],
      [142, DECK, -94],
    ],
    { width: 3, perMetre: 0.12 },
  );
  const posts = [];
  for (const L of LANES.slice(0, 19)) {
    let left = 9;
    for (let i = 0; i + 1 < L.length; i++) {
      const [a, b] = [L[i], L[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]); // prettier-ignore
      for (; left < l; left += 24) posts.push([a[0] + ((b[0] - a[0]) * left) / l - ((b[1] - a[1]) / l) * 0.9, DECK, a[1] + ((b[1] - a[1]) * left) / l + ((b[0] - a[0]) / l) * 0.9, 0]); // prettier-ignore
      left -= l;
    }
  }
  // strings of bulbs where the visitors eat and land, for the evening
  const STRINGS = [[[77, -73.8], [141, -91.2]], [[77.6, -79.2], [142.6, -96.6]], [[86, 17.4], [158, 5]], [[86, 20], [158, 7.6]], [[86, 47.4], [111, 44.6]], [[88, 140.4], [142, 134.6], [180, 141.6], [229, 139.6]], [[82, 74], [74, 108]], [[64, -48], [81, 20], [85, 40]]]; // prettier-ignore
  const bulbs = (f) => {
    for (const L of STRINGS)
      for (let i = 0; i + 1 < L.length; i++) {
        const [a, b] = [L[i], L[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), n = round(l / 6); // prettier-ignore
        for (let k = 0; k < n; k++) f((t) => [a[0] + ((b[0] - a[0]) * (k + t)) / n, DECK + 3 - 2.2 * t * (1 - t), a[1] + ((b[1] - a[1]) * (k + t)) / n], k); // prettier-ignore
      }
  };
  P.part('bulbs', { near: 260, solid: false }, (g) =>
    bulbs((at) => {
      const m = g.fine ? 9 : 5;
      if (g.fine) g.ink('metal', 0x3a3a38).box(at(0)[0], DECK, at(0)[2], 0.07, 3, 0.07).ink('rope', 0x222222).tube(Array.from({ length: 7 }, (_, i) => [...at(i / 6), 0.012]), 3); // prettier-ignore
      g.ink('lamp', 0xffc070, { glow: 1 });
      for (let i = 0; i < m; i++) { const p = at((i + 0.5) / m); g.ball(p[0], p[1] - 0.09, p[2], g.fine ? 0.07 : 0.12, g.fine ? 0.09 : 0.14, g.fine ? 0.07 : 0.12, 6); } // prettier-ignore
    }),
  );
  bulbs((at, k) => k % 2 || P.lamp(...at(0.5), 0.55, 0xffb868, { r: 11 }));
  P.copies('lamps', { near: 60, far: 300 }, (g) => lampPost(g, 3.2, { style: 'arm', colour: 0x8a9090 }), posts);
  for (const [x, , z] of posts) P.lamp(x, DECK + 3.1, z, 0.32, 0xffe0b0);
  for (const [x, z] of [
    [-112, 10],
    [-92, 38],
  ])
    P.lamp(x, 5, z, 0.6, 0xf4f4ff);
  P.sound('water', 40, 1, -60, { r: 120 });
  P.sound('market', 62, 3, -40, { r: 40 });
  P.point({ id: 'pitch', name: 'The floating pitch', local: 'สนามฟุตบอลลอยน้ำ', x: -96, y: 0.7, z: 14, r: 7, kind: 'view', about: 'The World Cup of 1986 was on television and there was no level spot to play on, so boys built one of old rafts and planks. The team has won the youth championship of the south seven times.' }); // prettier-ignore
  P.point({ id: 'mosque', name: 'Darussalam Mosque', local: 'มัสยิดดารุสสลาม', x: -24, y: DECK, z: -86, r: 5, kind: 'shrine', about: 'The village keeps the faith of its founders. Please cover shoulders and knees, take off your shoes, and leave the beer on the mainland.' }); // prettier-ignore
  P.point({ id: 'pier', name: 'Village pier', local: 'ท่าเรือเกาะปันหยี', x: 148, y: 0.8, z: -94, r: 6, kind: 'boat', about: 'Dried shrimps, shrimp paste and pearls from the bay wait on both sides of the lane.' }); // prettier-ignore
  P.point({ id: 'lane', name: 'On the planks', local: 'ทางเดินในหมู่บ้าน', x: 56, y: DECK, z: -75, r: 4, kind: 'shop', about: 'Some three hundred and sixty families live side by side over the water. The lanes are as wide as two people who like each other.' }); // prettier-ignore
}

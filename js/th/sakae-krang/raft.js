// The houses afloat: a raft of bamboo in bundles, a floor of boards over it, and a wooden house with its porch towards the river. Six kinds, none after
// a single real one: what they have in common is what is told of them all, gables or hipped roofs, plants in tubs, pandanus and cages for fish beside them.
// 0 is the water, +z looks out over the river, x lies along the bank.
import { stilt } from '../kit/houses.js';
import { frame, wall } from '../kit/halls.js';
import { boat } from '../kit/town.js';
import { hanging } from '../market/stalls.js';
import { COPY } from '../kit/mats.js';
import { dice } from '../kit/ruins.js';
import { LONG } from './lay.js';
const { floor, sin, cos, PI, round, max } = Math;
export const DECK = 0.46, // the floor over the water
  DEEP = 7.6; // from the bank to the river
/** the raft by itself, w along the bank and d deep: bundles of canes, beams across them, boards */
export function float(g, w, d, { old = 0.6 } = {}) {
  const n = max(3, round(d / 0.86)), canes = g.close ? 6 : g.fine ? 3 : 0; // prettier-ignore
  if (!g.fine) g.ink('bamboo', 0x7a6a48, { age: old }).box(0, -0.5, 0, w, 0.75, d - 0.2);
  else
    for (let i = 0; i < n; i++) {
      const z = -d / 2 + 0.45 + ((d - 0.9) * i) / (n - 1), R = 0.34; // prettier-ignore
      g.ink('bamboo', [0x8a7850, 0x74684a, 0x978558][i % 3], { age: old });
      g.cane(() => {
        for (let k = 0; k < canes; k++) {
          const a = (k / canes) * 2 * PI + i, r = canes > 3 ? 0.13 : 0.19, x = 0.25 * sin(k * 5 + i * 3); // prettier-ignore
          g.tube([[-w / 2 - 0.2 + x, -0.08 + (R - r) * sin(a), z + (R - r) * cos(a), r], [w / 2 + 0.2 + x, -0.08 + (R - r) * sin(a), z + (R - r) * cos(a), r * 0.86]], g.close ? 7 : 5, { caps: true }); // prettier-ignore
        }
      });
      if (g.close) for (const s of [-0.42, 0, 0.42]) g.ink('rope', 0x8a7a58).box(s * w, -0.42, z, 0.07, 0.72, 0.74); // prettier-ignore
    }
  g.ink('teak', 0x6e5a44, { age: 0.8 });
  if (g.fine) for (const s of [-0.44, -0.15, 0.15, 0.44]) g.box(s * w, 0.24, 0, 0.12, 0.14, d - 0.1, { under: true }); // prettier-ignore
  g.ink('teak', 0x8c7a62, { age: 0.75, q: 1 }).box(0, DECK - 0.08, 0, w, 0.08, d, { under: true });
}
/** a slope of sheets between four corners, as thick as one sheet and seen from below too */
function sheet(g, a, b, c, d, colour, age = 0.6) {
  g.ink('iron', colour, { age }).quad(a, b, c, d, { E: false });
  const low = ([x, y, z]) => [x, y - 0.05, z];
  if (g.fine) g.ink('teak', 0x5a4a3a, { age: 0.8 }).quad(low(b), low(a), low(d), low(c), { E: false, ao: 0.4 });
}
/** a hipped or gabled roof over w by d, its eaves at y, the ridge along x */
function lid(g, w, d, y, h, colour, { hip = 0, age } = {}) {
  const a = w / 2, b = d / 2, r = a - hip; // prettier-ignore
  sheet(g, [-a, y, b], [a, y, b], [r, y + h, 0], [-r, y + h, 0], colour, age);
  sheet(g, [a, y, -b], [-a, y, -b], [-r, y + h, 0], [r, y + h, 0], colour, age);
  if (hip)
    for (const s of [1, -1]) {
      const P = [[s * a, y, s * b], [s * a, y, -s * b], [s * r, y + h, 0]]; // prettier-ignore
      g.ink('iron', colour, { age }).tri(...P, { E: false });
      if (g.fine) g.ink('teak', 0x5a4a3a, { age: 0.8 }).tri(...[1, 0, 2].map((i) => [P[i][0] - s * 0.05, P[i][1] - 0.05, P[i][2]]), { E: false }); // prettier-ignore
    }
  if (g.fine) g.ink('iron', colour, { age: 0.8 }).beam([-r, y + h + 0.02, 0], [r, y + h + 0.02, 0], 0.26, 0.05);
}
/** four walls of boards, w by d and h high, with windows and a door towards the river; leaves: the shutters */
function box4(g, w, d, h, wood, { mat = 'teak', age = 0.6, door = 0, seed = 0, wide = 1.1 } = {}) {
  const inside = [mat, wood, { age: 0.3 }], win = { w: 0.95, h: 1.0, y: 0.85 }; // prettier-ignore
  const side = (x, z, turn, len, holes) =>
    g.at(x, 0, z, turn, 1, (g) => {
      wall(g, len, h, 0.09, holes, { mat, colour: wood, o: { age }, inside });
      for (const q of holes) if (q.y > 0.1) g.at(q.x, q.y, 0, 0, 1, (g) => frame(g, q.w, q.h, { crown: 'plain', leaves: (seed + round(q.x * 3)) % 3 ? 'open' : 'ajar', skin: 'teak', colour: 0x5e4a38, door: 'teak', doorColour: [0x6a5440, 0x4a7a74, 0x8a6a4a][seed % 3], age: 0.6, t: 0.09 })); // prettier-ignore
    });
  side(0, d / 2, 0, w, [{ x: door, y: 0, w: wide, h: 2 }, ...(w > 4 ? [{ x: door > 0 ? -w * 0.28 : w * 0.28, ...win }] : [])]); // prettier-ignore
  side(0, -d / 2, 180, w, [{ x: 0, ...win }]);
  side(w / 2, 0, 90, d, d > 2.6 ? [{ x: 0, ...win }] : []);
  side(-w / 2, 0, -90, d, d > 2.6 ? [{ x: 0, ...win }] : []);
}
const posts = (g, xs, z, h, colour = 0x6a5644, t = 0.11) => (g.ink('teak', colour, { age: 0.7 }), xs.forEach((x) => g.box(x, 0, z, t, h, t, { no: 'Y' })), g); // prettier-ignore
/** a low rail along the edge from a to b */
function rail(g, a, b, colour = 0x7a6450) {
  if (!g.fine) return;
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / 1.3)); // prettier-ignore
  g.ink('teak', colour, { age: 0.75 }).beam([a[0], 0.72, a[1]], [b[0], 0.72, b[1]], 0.06, 0.05).beam([a[0], 0.4, a[1]], [b[0], 0.4, b[1]], 0.045, 0.035); // prettier-ignore
  for (let i = 0; i <= n; i++) g.box(a[0] + ((b[0] - a[0]) * i) / n, 0, a[1] + ((b[1] - a[1]) * i) / n, 0.055, 0.72, 0.055); // prettier-ignore
}
/** a big jar for rain water with its lid */
const jar = (g, h = 0.95, c = 0x6a4a30) => (g.ink('glaze', c, { age: 0.4 }).round([[0.3, 0], [0.46, 0.35], [0.44, 0.7], [0.3, 0.92], [0.34, 1], [0.28, 0.98]].map(([r, y]) => [r * h, y * h]), 12), g.ink('iron', 0x9a9c98).round([[0.36 * h, h], [0.05, h + 0.06], [0, h + 0.1]], 10)); // prettier-ignore
/** a tub with a plant: leaves as blades in a tuft, some with flowers */
export function tub(g, s = 1, kind = 0) {
  if (!g.shows(0.3)) return;
  const pot = [0x9a5a3a, 0x2a4a7a, 0x3a3a38, 0xb8b4a8][kind % 4], n = g.close ? 11 : g.fine ? 6 : 3; // prettier-ignore
  g.ink(kind % 4 === 0 ? 'plain' : 'glaze', pot).round([[0.13 * s, 0], [0.2 * s, 0.26 * s], [0.22 * s, 0.28 * s], [0.17 * s, 0.27 * s]], 10); // prettier-ignore
  g.push().solid(false);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, l = (0.42 + 0.3 * ((i * 7) % 5) * 0.25) * s, o = (0.14 + 0.05 * (i % 3)) * s, w = 0.07 * s; // prettier-ignore
    const [x, z, u, v] = [sin(a), cos(a), cos(a) * w, -sin(a) * w];
    g.ink('leaf', [0x4a7a34, 0x3a6a30, 0x6a8a3a][(i + kind) % 3]);
    const A = [x * 0.05 * s - u * 0.5, 0.25 * s, z * 0.05 * s - v * 0.5], B = [x * 0.05 * s + u * 0.5, 0.25 * s, z * 0.05 * s + v * 0.5], C = [x * o + u, 0.25 * s + l * 0.7, z * o + v], D = [x * o - u, 0.25 * s + l * 0.7, z * o - v], T = [x * o * 2.3, 0.25 * s + l * 0.86, z * o * 2.3]; // prettier-ignore
    g.quad(A, B, C, D, { E: false }).quad(B, A, D, C, { E: false }).tri(D, C, T, { E: false }).tri(C, D, T, { E: false });
    if (kind % 3 === 1 && i % 2 && g.fine) g.ink('petal', [0xe84a5a, 0xf0a030, 0xf4e8f0][kind % 3 ? (kind >> 1) % 3 : 0], { p: 1 }).ball(x * o * 1.4, 0.25 * s + l * 0.9, z * o * 1.4, 0.05 * s, 0.04 * s, 0.05 * s, 6); // prettier-ignore
  }
  g.pop();
}
/** a mat with a low table on it, bowls, a cushion or two: where one eats */
function meal(g, r) {
  if (!g.fine) return;
  g.ink('bamboo', 0xc8a868, { age: 0.3 }).box(0, 0, 0, 1.9, 0.012, 1.5);
  g.ink('teak', 0x8a5a38, { age: 0.3 }).box(0, 0.26, 0, 0.8, 0.03, 0.8, { under: true }).both((g) => g.box(0.33, 0.01, 0.33, 0.05, 0.25, 0.05).box(0.33, 0.01, -0.33, 0.05, 0.25, 0.05)); // prettier-ignore
  if (g.close) {
    g.ink('glaze', 0xe8e4d8).each([[-0.2, 0.29, 0.1], [0.18, 0.29, -0.14], [0.14, 0.29, 0.2]], (g) => g.round([[0.05, 0], [0.1, 0.06], [0.09, 0.06], [0, 0.02]], 10)); // prettier-ignore
    g.ink('steel', 0xc0c4c4).at(-0.16, 0.29, -0.18, 0, 1, (g) =>
      g.round(
        [
          [0.1, 0],
          [0.11, 0.12],
          [0.07, 0.15],
          [0, 0.16],
        ],
        12,
      ),
    );
    g.ink('cloth', [0xb84a3a, 0x3a6a8a, 0xc88a3a][floor(r() * 3)], { age: 0.3 }).box(0.72, 0.012, 0.3, 0.42, 0.09, 0.42).box(-0.7, 0.012, -0.2, 0.42, 0.09, 0.42); // prettier-ignore
  }
}
/** a hammock between two points at the height y */
function hammock(g, a, b, y = 1.35, colour = 0x3a7a8a) {
  if (!g.fine) return;
  const n = g.close ? 10 : 5, at = (t, s) => [a[0] + (b[0] - a[0]) * t + s * 0.02, y - 0.85 * (1 - (2 * t - 1) ** 2), a[1] + (b[1] - a[1]) * t + s * 0.36 * sin(PI * t) ** 0.6]; // prettier-ignore
  g.push().solid(false).ink('cloth', colour, { age: 0.4 });
  for (let i = 0; i < n; i++) {
    const [t, u] = [i / n, (i + 1) / n];
    g.quad(at(t, 1), at(u, 1), at(u, -1), at(t, -1), { E: false }).quad(at(t, -1), at(u, -1), at(u, 1), at(t, 1), { E: false }); // prettier-ignore
  }
  g.pop();
}
/** washing on a line from a to b */
const washing = (g, x, y, z, turn, w, seed) => g.fine && g.push().solid(false).at(x, y, z, turn, 1, (g) => hanging(g, w, 'shirts', seed)).pop(); // prettier-ignore
/** the mast with its aerial, or a dish */
function aerial(g, y) {
  if (!g.fine) return;
  g.push().solid(false).ink('steel', 0xa8acac, { age: 0.6 }).tube([[0, 0, 0, 0.02], [0, y, 0, 0.016]], 5).beam([-0.55, y - 0.05, 0], [0.55, y - 0.05, 0], 0.02, 0.02); // prettier-ignore
  for (let i = -3; i <= 3; i++)
    g.beam([i * 0.16, y - 0.04, -0.34 + 0.03 * i], [i * 0.16, y - 0.04, 0.34 - 0.03 * i], 0.012, 0.012);
  g.pop();
}
const WOOD = [0x7e6a54, 0x6e5844, 0x86705a, 0x745a42, 0x8a7a66, 0x6a5a4c];
/** one of the six */
export function raft(g, k) {
  const w = LONG[k] - 1, d = DEEP, r = dice(k * 17 + 5), wood = WOOD[k]; // prettier-ignore
  float(g, w, d, { old: 0.5 + 0.07 * k });
  g.push().move(0, DECK, 0);
  const front = d / 2;
  if (k === 0) {
    // a house of the old kind and its kitchen, side by side
    g.at(-1.9, -0.42, 0.55, 0, 1, (g) => stilt(g, { style: 'central', w: 5, l: 3.9, h: 0.3, wallH: 2.3, veranda: 2.3, stairs: false, seed: 4, colour: wood, roofMat: 'iron', roofColour: 0xa8624a, age: 0.35 })); // prettier-ignore
    g.at(3.1, 0, -1.2, 0, 1, (g) => (box4(g, 3.2, 3.4, 2.05, 0x8a7a64, { age: 0.8, seed: 2, wide: 1.4 }), g.at(0, 0, 0.5, 0, 1, (g) => lid(g, 3.9, 5.2, 2.08, 1.0, 0x8a9490, { age: 0.6 })))); // prettier-ignore
    posts(g, [1.7, 4.6], 1.6, 2.1);
    g.at(3.1, 0, 1.5, 0, 1, (g) => meal(g, r));
  } else if (k === 1) {
    // two gables one behind the other room by room, a broad open floor before them
    for (const [x, s] of [[-3.5, 1], [2.6, 2]]) g.at(x, 0, -1.1, 0, 1, (g) => (box4(g, 5.4, 4, 2.3, s > 1 ? 0x6e8a80 : wood, { age: 0.6, seed: s, door: s > 1 ? -1.3 : 1.2 }), lid(g, 6.3, 5.1, 2.3, 1.75, s > 1 ? 0x4e7a6a : 0xb4b8b4, { age: 0.15 + 0.2 * s }))); // prettier-ignore
    for (const x of [-3.5, 2.6]) for (const s of [-1, 1]) gable(g, x + s * 2.7, -1.1, 4, 2.3, 1.42, s, 0x7a6650); // prettier-ignore
    sheet(g, [-6.4, 2.05, front - 0.3], [5.6, 2.05, front - 0.3], [5.6, 2.42, 1.0], [-6.4, 2.42, 1.0], 0xa0a29e, 0.4);
    posts(g, [-6.1, -2, 1.6, 5.3], front - 0.55, 2.05);
    hammock(g, [-6.0, 1.7], [-2.1, 2.9]);
    g.at(3.4, 0, 2.2, 0, 1, (g) => meal(g, r));
  } else if (k === 2) {
    // a hipped roof over everything, rooms at one end and an open porch round them
    g.at(-1.4, 0, -0.9, 0, 1, (g) => box4(g, 6.4, 4, 2.35, 0x9a8a70, { age: 0.5, seed: 1, door: 1.6, wide: 1.5 }));
    g.at(-0.2, 0, -0.1, 0, 1, (g) => lid(g, 11.3, 7.3, 2.42, 2.0, 0x9a4a34, { hip: 2.6, age: 0.35 }));
    posts(g, [-5.4, -2, 2, 5], front - 0.7, 2.45);
    posts(g, [5], -3, 2.45);
    rail(g, [2.4, -3.3], [5.5, -3.3]);
    rail(g, [5.6, -3.2], [5.6, 1.4]);
    hammock(g, [2.1, 2.9], [4.9, -2.8], 1.35, 0xb8503a);
    g.at(-3.6, 0, 2.2, 0, 1, (g) => meal(g, r));
  } else if (k === 3) {
    // a small one of an old couple, thatch gone and blue sheets on it
    g.at(-0.9, 0, -1, 0, 1, (g) => (box4(g, 4.6, 3.8, 2.1, wood, { age: 0.85, seed: 5, door: 0.9 }), g.at(0, 0, 0.7, 0, 1, (g) => lid(g, 5.6, 6.1, 2.1, 1.7, 0x3f6f96, { age: 0.3 })))); // prettier-ignore
    posts(g, [-3.2, 1.4], 2.5, 2.15);
    for (const s of [-1, 1]) gable(g, -0.9 + s * 2.3, -0.95, 3.8, 2.1, 1.05, s, 0x6a5642);
    g.at(-1, 0, 2, 0, 1, (g) => meal(g, r));
    washing(g, 3.2, 1.9, 0, 90, 4.2, 3);
    posts(g, [3.2], -2.4, 2, 0x8a7a60, 0.07);
    posts(g, [3.2], 2.4, 2, 0x8a7a60, 0.07);
  } else if (k === 4) {
    // twin gables of the central plain, boards gone silver
    for (const [x, s] of [[-2.5, 7], [2.5, 8]]) g.at(x, -0.42, 0.4, 0, 1, (g) => stilt(g, { style: 'central', w: 4.6, l: 4.2, h: 0.3, wallH: 2.2, veranda: 2, stairs: false, seed: s, colour: s % 2 ? 0x8a7c6c : 0x7c6a58, roofMat: 'iron', roofColour: s % 2 ? 0xa4a8a6 : 0x8a5a48, age: 0.45 })); // prettier-ignore
  } else {
    // a long one, once a shop: shutters all along, a bench before them
    g.at(-0.6, 0, -1, 0, 1, (g) => box4(g, 11, 4, 2.35, 0x5e8a8e, { age: 0.65, seed: 3, door: -2, wide: 2.6 }));
    g.at(-0.6, 0, -0.1, 0, 1, (g) => lid(g, 12.8, 7.2, 2.38, 1.75, 0xb8b4a8, { age: 0.5 }));
    for (const s of [-1, 1]) gable(g, -0.6 + s * 5.5, -0.9, 4, 2.35, 0.98, s, 0x5e8a8e);
    posts(g, [-6.6, -3, 1, 5.4], front - 0.6, 2.4);
    g.ink('teak', 0x8a6a4a, { age: 0.6 }).box(2.8, 0.4, 1.5, 3.4, 0.05, 0.5, { under: true }).box(1.3, 0, 1.5, 0.08, 0.4, 0.4).box(4.3, 0, 1.5, 0.08, 0.4, 0.4); // prettier-ignore
    g.at(-4.6, 0, 2, 0, 1, (g) => meal(g, r));
    washing(g, 5.9, 1.95, 0.5, 90, 3, 8);
  }
  // what stands about: jars, tubs with plants along the edge, an aerial on the roof
  const e = w / 2 - 0.45;
  if (g.fine) {
    (jar(g.push().move(-e, 0, -3.1), 0.95), g.pop());
    if (k % 2) (jar(g.push().move(-e + 1, 0, -3.15), 0.8, 0x4a4a40), g.pop());
    g.at((k % 2 ? 1 : -1) * w * 0.2, 2, -2.2, 20, 1, (g) => aerial(g, 3.4));
  }
  const n = 5 + (k % 3) * 2;
  for (let i = 0; i < n; i++) if (i % 4 !== 2) g.at(-e + (2 * e * i) / (n - 1), 0, front - 0.26, i * 70, 1, (g) => tub(g, 0.8 + 0.5 * r(), i + k)); // prettier-ignore
  g.pop();
}
/** the triangle of boards that closes a gable: at x, over a wall d deep and h high, rising by up at its middle; s: which way it looks */
function gable(g, x, z, d, h, up, s, colour) {
  g.ink('teak', colour, { age: 0.7, q: 0.3 });
  const a = [x, h, z - (s * -d) / 2], b = [x, h, z + (s * -d) / 2], c = [x, h + up, z]; // prettier-ignore
  g.tri(a, b, c, { E: false }).tri(b, a, c, { E: false });
}
/** the way down from the bank: 4.3 high, from the top at z = 0 to the raft at z = 7.6 (then a plank); made longer or shorter by its size */
export function ladder(g) {
  const H = 4.3, N = 19, L = 5.4; // prettier-ignore
  g.ink('teak', 0x8a7458, { age: 0.8 });
  for (let i = 0; i < N; i++) g.box(0, -((i + 1) * H) / N + 0.02, ((i + 0.5) * L) / N, 1.05, 0.06, L / N + 0.05, { under: true });
  g.both((g) => {
    g.beam([0.5, -0.12, -0.2], [0.5, -H - 0.05, L], 0.07, 0.2);
    if (!g.fine) return;
    g.beam([0.55, 0.9, 0], [0.55, -H + 0.92, L], 0.055, 0.055);
    for (const t of [0.02, 0.35, 0.68, 0.98]) g.box(0.55, -H * t - 0.6, L * t, 0.09, 1.52, 0.09);
    g.box(0.5, -H - 2.6, L, 0.12, 2.7, 0.12);
  });
  // two boards from the last step to the raft, one always lifted a little
  g.ink('teak', 0x9a866a, { age: 0.7 }).box(0, -H - 0.02, L + 1.5, 0.95, 0.06, 3.1, { under: true });
}
/** a bed of fragrant pandanus on bamboo, 5 by 2: it goes to the flower market */
export function pandan(g) {
  g.ink('bamboo', 0x8a7a50, { age: 0.6 });
  if (g.fine)
    g.cane(() => { for (const z of [-0.95, -0.3, 0.3, 0.95]) g.tube([[-2.5, 0, z, 0.09], [2.5, 0, z, 0.08]], 6, { caps: true }); }); // prettier-ignore
  else g.box(0, -0.1, 0, 5, 0.2, 2);
  g.push().solid(false);
  const r = dice(3), n = g.close ? 34 : g.fine ? 20 : 8; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const x = -2.3 + 4.6 * ((i * 0.618) % 1), z = -0.85 + 1.7 * r(), h = 0.55 + 0.35 * r(), m = g.close ? 8 : g.fine ? 5 : 3, w = g.fine ? 0.035 : 0.12; // prettier-ignore
    g.ink('leaf', [0x5a8a34, 0x4a7a2e, 0x6e9a3e][i % 3]);
    for (let k = 0; k < m; k++) {
      const a = k * 2.4 + i, s = sin(a), c = cos(a), o = 0.12 + 0.2 * r(); // prettier-ignore
      const A = [x - c * w, 0.05, z + s * w], B = [x + c * w, 0.05, z - s * w], T = [x + s * o * 2.1, h * 0.86, z + c * o * 2.1], C = [x + s * o + c * w, h, z + c * o - s * w], D = [x + s * o - c * w, h, z + c * o + s * w]; // prettier-ignore
      g.quad(A, B, C, D, { E: false }).quad(B, A, D, C, { E: false }).tri(D, C, T, { E: false }).tri(C, D, T, { E: false });
    }
  }
  g.pop();
}
/** water hyacinth and morning glory that a cane keeps in its place, 6 by 2.6 */
export function green(g) {
  if (g.fine)
    g.ink('bamboo', 0x8a7a50, { age: 0.7 }).cane(() => { g.tube([[-3, 0, 1.3, 0.06], [3, 0, 1.25, 0.05]], 5, { caps: true }); g.tube([[-3, 0, -1.3, 0.05], [-2.9, 0, 1.35, 0.05]], 5); g.tube([[3, 0, -1.3, 0.05], [2.95, 0, 1.3, 0.05]], 5); }); // prettier-ignore
  else return g.ink('leaf', 0x37542a).box(0, -0.06, 0, 5.8, 0.16, 2.4);
  const r = dice(9), n = g.close ? 190 : 100; // prettier-ignore
  g.push().solid(false);
  for (let i = 0; i < n; i++) {
    const x = -2.85 + 5.7 * ((i * 0.6180339) % 1), z = -1.2 + 2.4 * r(), h = 0.05 + 0.17 * r(), a = i * 2.4, w = (g.close ? 0.1 : 0.14) + 0.05 * r(), u = sin(a), v = cos(a); // prettier-ignore
    // a round leaf that leans outwards
    const at = (p, q) => [x + (u * p + v * q) * w, h + p * w * 0.55, z + (v * p - u * q) * w]; // prettier-ignore
    g.ink('leaf', [0x4c7433, 0x3f662b, 0x5c8240, 0x476c36][i % 4]);
    const [A, B, C, D] = [at(-1, 0), at(0, 0.9), at(1, 0), at(0, -0.9)];
    g.quad(A, B, C, D, { E: false }).quad(D, C, B, A, { E: false });
    if (g.close && i % 17 === 0) g.ink('petal', 0xb898e0, { p: 1 }).each([[x, h + 0.1, z], [x + 0.02, h + 0.16, z], [x, h + 0.21, z + 0.02]], (g) => g.ball(0, 0, 0, 0.045, 0.035, 0.045, 5)); // prettier-ignore
  }
  g.pop();
}
/** cages for giant gourami: four pools of net in a frame that floats on drums, with boards to walk on between them */
export function cages(g) {
  g.ink('teak', 0x8a7a62, { age: 0.8 });
  for (const s of [-1, 0, 1])
    g.box(0, 0.2, s * 2.5, 7.4, 0.07, 0.55, { under: true }).box(s * 3.4, 0.19, 0, 0.55, 0.07, 5.4, { under: true });
  for (const x of [-3.4, 0, 3.4]) for (const z of [-2.5, 0, 2.5]) if (x || z) g.ink('plain', 0x2a5a8a, { age: 0.5 }).at(x, 0.0, z, 0, 1, (g) => g.box(0, -0.3, 0, 0.9, 0.48, 0.5)); // prettier-ignore
  if (!g.fine) return;
  g.push().solid(false);
  g.ink('bamboo', 0x9a8a5a, { age: 0.5 }).cane(() => { for (const x of [-3.4, 0, 3.4]) for (const z of [-2.5, 0, 2.5]) g.tube([[x, 0.2, z, 0.03], [x, 1.15, z, 0.025]], 5); }); // prettier-ignore
  // the edge of the nets, drawn up over the water
  g.ink('rope', 0x3a5a4a);
  for (const x of [-3.4, 0, 3.4]) g.beam([x, 0.95, -2.5], [x, 0.95, 2.5], 0.015, 0.015).beam([x, 0.55, -2.5], [x, 0.55, 2.5], 0.012, 0.012); // prettier-ignore
  for (const z of [-2.5, 0, 2.5]) g.beam([-3.4, 0.95, z], [3.4, 0.95, z], 0.015, 0.015).beam([-3.4, 0.55, z], [3.4, 0.55, z], 0.012, 0.012); // prettier-ignore
  g.pop();
}
/** a small boat of the house, in the colour of its copy */
export const skiff = (g) => boat(g, 5, { kind: 'paddle', colour: COPY, wood: 0x6a5040 });
/** the narrow boat of whoever goes from house to house, as those of the markets (../market/boats.js) but by itself, so with a colour of its own */
export function punt(g, colour) {
  boat(g, 6.4, { kind: 'paddle', colour, wood: 0x6a4a34 });
  if (g.fine) g.push().solid(false).ink('teak', 0x7a5a40, { q: 1, age: 0.6 }).box(0, 0.03, 0.2, 0.5, 0.03, 3.3).box(0, 0.17, -2.1, 0.6, 0.03, 0.8, { under: true }).pop(); // prettier-ignore
}

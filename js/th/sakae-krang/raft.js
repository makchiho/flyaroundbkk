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
// Roofs are laid of single sheets, for no two of them on a real one have the same age. COPY: whatever this house has most of (SHEETS); the rest is what
// was at hand when a sheet had to be replaced. The rust sits where the water stands: along the laps, at the eaves and under the nails.
export const SHEETS = [0xa2a5a2, 0x868a88, 0x6c564c, 0x94979a, 0x5f7280, 0x7c625a, 0xb0b2ac, 0x69766c]; // old tin, dull tin, dark rust, tin, faded blue, faded red, pale tin, faded green
const PATCHES = [0x9da09e, 0x5e463c, 0x8b8f8e, 0x4a7ca6, 0x7a5a4c, 0xb4b6b2]; // prettier-ignore
const RUST = 0x4e3228;
/** what is left of the polygon P between the lines u = u0 .. u1 and v = v0 .. v1; points are [u, v] */
function clip(P, u0, u1, v0, v1) {
  for (const [k, w, s] of [
    [0, u0, 1],
    [0, u1, -1],
    [1, v0, 1],
    [1, v1, -1],
  ]) {
    // prettier-ignore
    const out = [];
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length], p = (a[k] - w) * s, q = (b[k] - w) * s; // prettier-ignore
      if (p >= 0) out.push(a);
      if (p >= 0 !== q >= 0) out.push(a.map((x, j) => x + ((b[j] - x) * p) / (p - q)));
    });
    P = out;
  }
  return P;
}
/** a slope of sheets: a, b the corners of the eave, c, d those of the ridge, all seen from outside against the clock; c = d for the end of a hipped roof */
function sheet(g, a, b, c, d, colour, age = 0.3, seed = 1) {
  const low = ([x, y, z]) => [x, y - 0.05, z];
  if (g.fine) (d ? g.ink('teak', 0x5a4a3a, { age: 0.8 }).quad(low(b), low(a), low(d), low(c), { E: false, ao: 0.4 }) : g.ink('teak', 0x5a4a3a, { age: 0.8 }).tri(low(b), low(a), low(c), { E: false })); // prettier-ignore
  if (!g.fine)
    return void (d
      ? g.ink('iron', colour, { age }).quad(a, b, c, d, { E: false })
      : g.ink('iron', colour, { age }).tri(a, b, c, { E: false }));
  // u along the eave, v up the slope, n out of it
  const sub = (p, q) => p.map((x, i) => x - q[i]), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], len = (p) => Math.sqrt(dot(p, p)); // prettier-ignore
  const w = len(sub(b, a)), u = sub(b, a).map((x) => x / w), e = d || c, q = sub(e, a), k = dot(q, u), up = q.map((x, i) => x - k * u[i]), h = len(up), v = up.map((x) => x / h), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; // prettier-ignore
  const at = ([s, t], o = 0) => a.map((x, i) => x + u[i] * s + v[i] * t + n[i] * o), whole = [[0, 0], [w, 0], ...(d ? [[dot(sub(c, a), u), h]] : []), [k, h]]; // prettier-ignore
  const face = (P, o, U) => { if (P.length > 2) for (let i = 1; i < P.length - 1; i++) g.tri(at(P[0], o), at(P[i], o), at(P[i + 1], o), { E: false, ...(U && { U: [P[0], P[i], P[i + 1]] }) }); }; // prettier-ignore
  const r = dice(seed * 7 + 3), N = max(2, round(w / 0.95)), R = h > 2.6 ? 2 : 1, tall = h / R; // prettier-ignore
  for (let j = 0; j < R; j++)
    for (let i = 0; i < N; i++) {
      const x = r(), y = r(), o = j * 0.012 + (i % 2) * 0.006, mine = x < 0.76; // prettier-ignore
      g.ink('iron', mine ? colour : PATCHES[floor(y * PATCHES.length)], { age: mine ? age * (0.6 + 0.7 * y) : y * 0.3 });
      face(clip(whole, (i * w) / N, ((i + 1) * w) / N + 0.03, j * tall - (j ? 0.12 : 0.06 * y), (j + 1) * tall), o, true);
    }
  g.push().solid(false).ink('plain', RUST, { age: 0.3 });
  for (let j = 0; j < R; j++) {
    // the edge of each row, eaten away unevenly, and the runs below the nails
    for (let i = 0; i < N * 2; i++) face(clip(whole, (i * w) / N / 2, ((i + 1) * w) / N / 2, j * tall - 0.12 * (j > 0), j * tall + 0.02 + 0.09 * r() * (j ? 0.7 : 1)), 0.026); // prettier-ignore
    if (g.close) for (const f of [0.34, 0.68]) for (let i = 0; i < w / 0.3; i++) { const x = 0.15 + i * 0.3 + 0.03 * r(), y = (j + f) * tall, l = 0.05 + 0.3 * r() ** 3; face(clip([[x - 0.004, y - l], [x + 0.016, y + 0.012], [x - 0.016, y + 0.012]], ...[0, w, 0, h]).filter(() => inside(whole, x, y)), 0.024); } // prettier-ignore
  }
  g.pop();
}
const inside = (P, x, y) => P.every((a, i) => ((b) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) > 0.02)(P[(i + 1) % P.length])); // prettier-ignore
/** a hipped or gabled roof over w by d, its eaves at y, the ridge along x */
function lid(g, w, d, y, h, colour, { hip = 0, age = 0.25, seed = 1 } = {}) {
  const a = w / 2, b = d / 2, r = a - hip; // prettier-ignore
  sheet(g, [-a, y, b], [a, y, b], [r, y + h, 0], [-r, y + h, 0], colour, age, seed);
  sheet(g, [a, y, -b], [-a, y, -b], [-r, y + h, 0], [r, y + h, 0], colour, age, seed + 11);
  if (hip) for (const s of [1, -1]) sheet(g, [s * a, y, s * b], [s * a, y, -s * b], [s * r, y + h, 0], null, colour, age, seed + 20 + s); // prettier-ignore
  if (g.fine) g.ink('iron', 0x8a8c8a, { age: 0.3 }).beam([-r, y + h + 0.03, 0], [r, y + h + 0.03, 0], 0.3, 0.05);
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
  const pot = [0x9a5a3a, 0x2a4a7a, 0x3a3a38, 0xb8b4a8][kind % 4], n = g.close ? 17 : g.fine ? 8 : 3; // prettier-ignore
  g.ink(kind % 4 === 0 ? 'plain' : 'glaze', pot).round([[0.13 * s, 0], [0.2 * s, 0.26 * s], [0.22 * s, 0.28 * s], [0.17 * s, 0.27 * s]], 10); // prettier-ignore
  g.push().solid(false);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, l = (0.42 + 0.3 * ((i * 7) % 5) * 0.25) * s, o = (0.14 + 0.05 * (i % 3)) * s, w = (g.close ? 0.04 : 0.06) * s; // prettier-ignore
    const [x, z, u, v] = [sin(a), cos(a), cos(a) * w, -sin(a) * w];
    g.ink('plain', [0x4a7a34, 0x3a6a30, 0x6a8a3a][(i + kind) % 3], { age: 0.15 });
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
    g.at(-1.9, -0.42, 0.55, 0, 1, (g) => stilt(g, { style: 'central', w: 5, l: 3.9, h: 0.3, wallH: 2.3, veranda: 2.3, stairs: false, seed: 4, colour: wood, roofMat: 'iron', roofColour: COPY, age: 0.22 })); // prettier-ignore
    g.at(3.1, 0, -1.2, 0, 1, (g) => (box4(g, 3.2, 3.4, 2.05, 0x8a7a64, { age: 0.8, seed: 2, wide: 1.4 }), g.at(0, 0, 0.5, 0, 1, (g) => lid(g, 3.9, 5.2, 2.08, 1.0, 0x8a9490, { age: 0.25, seed: 3 })))); // prettier-ignore
    posts(g, [1.7, 4.6], 1.6, 2.1);
    g.at(3.1, 0, 1.5, 0, 1, (g) => meal(g, r));
  } else if (k === 1) {
    // two gables one behind the other room by room, a broad open floor before them
    for (const [x, s] of [[-3.5, 1], [2.6, 2]]) g.at(x, 0, -1.1, 0, 1, (g) => (box4(g, 5.4, 4, 2.3, s > 1 ? 0x6e8a80 : wood, { age: 0.6, seed: s, door: s > 1 ? -1.3 : 1.2 }), lid(g, 6.3, 5.1, 2.3, 1.75, s > 1 ? 0x6a7a72 : COPY, { age: 0.14 + 0.08 * s, seed: s }))); // prettier-ignore
    for (const x of [-3.5, 2.6]) for (const s of [-1, 1]) gable(g, x + s * 2.7, -1.1, 4, 2.3, 1.42, s, 0x7a6650); // prettier-ignore
    sheet(g, [-6.4, 2.05, front - 0.3], [5.6, 2.05, front - 0.3], [5.6, 2.42, 1.0], [-6.4, 2.42, 1.0], 0xa0a29e, 0.25, 5);
    posts(g, [-6.1, -2, 1.6, 5.3], front - 0.55, 2.05);
    hammock(g, [-6.0, 1.7], [-2.1, 2.9]);
    g.at(3.4, 0, 2.2, 0, 1, (g) => meal(g, r));
  } else if (k === 2) {
    // a hipped roof over everything, rooms at one end and an open porch round them
    g.at(-1.4, 0, -0.9, 0, 1, (g) => box4(g, 6.4, 4, 2.35, 0x9a8a70, { age: 0.5, seed: 1, door: 1.6, wide: 1.5 }));
    g.at(-0.2, 0, -0.1, 0, 1, (g) => lid(g, 11.3, 7.3, 2.42, 2.0, COPY, { hip: 2.6, age: 0.22, seed: 6 }));
    posts(g, [-5.4, -2, 2, 5], front - 0.7, 2.45);
    posts(g, [5], -3, 2.45);
    rail(g, [2.4, -3.3], [5.5, -3.3]);
    rail(g, [5.6, -3.2], [5.6, 1.4]);
    hammock(g, [2.1, 2.9], [4.9, -2.8], 1.35, 0xb8503a);
    g.at(-3.6, 0, 2.2, 0, 1, (g) => meal(g, r));
  } else if (k === 3) {
    // a small one of an old couple, thatch gone and blue sheets on it
    g.at(-0.9, 0, -1, 0, 1, (g) => (box4(g, 4.6, 3.8, 2.1, wood, { age: 0.85, seed: 5, door: 0.9 }), g.at(0, 0, 0.7, 0, 1, (g) => lid(g, 5.6, 6.1, 2.1, 1.7, COPY, { age: 0.25, seed: 9 })))); // prettier-ignore
    posts(g, [-3.2, 1.4], 2.5, 2.15);
    for (const s of [-1, 1]) gable(g, -0.9 + s * 2.3, -0.95, 3.8, 2.1, 1.05, s, 0x6a5642);
    g.at(-1, 0, 2, 0, 1, (g) => meal(g, r));
    washing(g, 3.2, 1.9, 0, 90, 4.2, 3);
    posts(g, [3.2], -2.4, 2, 0x8a7a60, 0.07);
    posts(g, [3.2], 2.4, 2, 0x8a7a60, 0.07);
  } else if (k === 4) {
    // twin gables of the central plain, boards gone silver
    for (const [x, s] of [[-2.5, 7], [2.5, 8]]) g.at(x, -0.42, 0.4, 0, 1, (g) => stilt(g, { style: 'central', w: 4.6, l: 4.2, h: 0.3, wallH: 2.2, veranda: 2, stairs: false, seed: s, colour: s % 2 ? 0x8a7c6c : 0x7c6a58, roofMat: 'iron', roofColour: s % 2 ? COPY : 0x7a6a62, age: 0.22 })); // prettier-ignore
  } else {
    // a long one, once a shop: shutters all along, a bench before them
    g.at(-0.6, 0, -1, 0, 1, (g) => box4(g, 11, 4, 2.35, 0x5e8a8e, { age: 0.65, seed: 3, door: -2, wide: 2.6 }));
    g.at(-0.6, 0, -0.1, 0, 1, (g) => lid(g, 12.8, 7.2, 2.38, 1.75, COPY, { age: 0.25, seed: 12 }));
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
  // from afar, and there it stands eighty times in a view: no ends, no backs, and of the two beams only their sides
  const far = g.level ? {} : { no: 'zxX' };
  for (let i = 0; i < N; i++)
    g.box(0, -((i + 1) * H) / N + 0.02, ((i + 0.5) * L) / N, 1.05, 0.06, L / N + 0.05, { under: true, ...far });
  g.both((g) => {
    if (!g.fine)
      return void g.quad([0.53, -0.22, -0.2], [0.53, -H - 0.15, L], [0.53, -H + 0.05, L], [0.53, -0.02, -0.2], { two: true });
    g.beam([0.5, -0.12, -0.2], [0.5, -H - 0.05, L], 0.07, 0.2);
    g.beam([0.55, 0.9, 0], [0.55, -H + 0.92, L], 0.055, 0.055);
    for (const t of [0.02, 0.35, 0.68, 0.98]) g.box(0.55, -H * t - 0.6, L * t, 0.09, 1.52, 0.09);
    g.box(0.5, -H - 2.6, L, 0.12, 2.7, 0.12);
  });
  // two boards from the last step to the raft, one always lifted a little
  g.ink('teak', 0x9a866a, { age: 0.7 }).box(0, -H - 0.02, L + 1.5, 0.95, 0.06, 3.1, { under: true, ...far });
}
/** a bed of fragrant pandanus on bamboo, 5 by 2: it goes to the flower market */
export function pandan(g) {
  g.ink('bamboo', 0x8a7a50, { age: 0.6 });
  if (g.fine)
    g.cane(() => { for (const z of [-0.95, -0.3, 0.3, 0.95]) g.tube([[-2.5, 0, z, 0.09], [2.5, 0, z, 0.08]], 6, { caps: true }); }); // prettier-ignore
  else g.box(0, -0.1, 0, 5, 0.2, 2);
  g.push().solid(false);
  const r = dice(3), n = g.close ? 26 : g.fine ? 16 : 8; // prettier-ignore
  for (let i = 0; i < n; i++) {
    // a tuft: long swords in a spiral, the inner ones upright, the outer ones bent over
    const x = -2.3 + 4.6 * ((i * 0.618) % 1), z = -0.85 + 1.7 * r(), h = 0.6 + 0.3 * r(), m = g.close ? 13 : g.fine ? 7 : 3, w = g.close ? 0.026 : g.fine ? 0.04 : 0.12; // prettier-ignore
    for (let k = 0; k < m; k++) {
      const a = k * 2.21 + i, s = sin(a), c = cos(a), f = k / m, o = (0.1 + 0.5 * f) * h; // prettier-ignore
      const at = (t, y, q) => [x + s * o * t + c * w * q, y * h, z + c * o * t - s * w * q], top = 1.05 - 0.35 * f, tip = top - 0.55 * f; // prettier-ignore
      g.ink('plain', [0x5c8a38, 0x4a7630, 0x739a48, 0x557f36][(i + k) % 4], { age: 0.1 });
      const rows = [[0.04, 0.02, 1], [0.38, top * 0.72, 1.15], [0.78, top, 0.8]].map(([t, y, q]) => [at(t, y, -q), at(t, y, q)]), T = at(1.35, tip, 0); // prettier-ignore
      for (let j = 0; j < 2; j++)
        ((A, B) => g.quad(A[0], A[1], B[1], B[0], { E: false }).quad(A[1], A[0], B[0], B[1], { E: false }))(rows[j], rows[j + 1]);
      g.tri(rows[2][0], rows[2][1], T, { E: false }).tri(rows[2][1], rows[2][0], T, { E: false });
    }
  }
  g.pop();
}
/** water hyacinth and morning glory that a cane keeps in its place, 6 by 2.6 */
export function green(g) {
  if (g.fine)
    g.ink('bamboo', 0x8a7a50, { age: 0.7 }).cane(() => { g.tube([[-3, 0, 1.3, 0.06], [3, 0, 1.25, 0.05]], 5, { caps: true }); g.tube([[-3, 0, -1.3, 0.05], [-2.9, 0, 1.35, 0.05]], 5); g.tube([[3, 0, -1.3, 0.05], [2.95, 0, 1.3, 0.05]], 5); }); // prettier-ignore
  else return g.ink('leaf', 0x37542a).box(0, -0.06, 0, 5.8, 0.16, 2.4);
  const r = dice(9), n = g.close ? 62 : 46; // prettier-ignore
  g.push().solid(false);
  for (let i = 0; i < n; i++) {
    // a rosette: spongy stalks that lean out from the middle, each with one round leaf held up like a spoon
    const x = -2.8 + 5.6 * ((i * 0.6180339) % 1), z = -1.15 + 2.3 * r(), big = 0.7 + 0.6 * r(), m = g.close ? 7 : 4; // prettier-ignore
    for (let k = 0; k < m; k++) {
      const a = k * 2.4 + i, u = sin(a), v = cos(a), f = k / m, o = (0.05 + 0.17 * f) * big, h = (0.24 - 0.13 * f) * big, w = (g.close ? 0.062 : 0.09) * big * (0.8 + 0.4 * r()), lean = 0.35 + 0.9 * f; // prettier-ignore
      const X = x + u * o, Z = z + v * o, S = 1 / Math.hypot(1, lean), C = lean * S; // prettier-ignore
      const at = (p, q) => [X + (u * p * C + v * q) * w, h + p * w * S, Z + (v * p * C - u * q) * w];
      if (g.close) g.ink('plain', 0x7c9a4e).quad([x + v * 0.008, 0, z - u * 0.008], [x - v * 0.008, 0, z + u * 0.008], at(-1, -0.12), at(-1, 0.12), { E: false }); // prettier-ignore
      g.ink('plain', [0x47752f, 0x3b6529, 0x568539, 0x64903f][(i + k) % 4], { age: 0.1 });
      const M = at(0, 0), rim = (g.close ? [0, 1, 2, 3, 4, 5] : [0, 1.5, 3, 4.5]).map((j) => at(-cos((j * PI) / 3), sin((j * PI) / 3) * 1.08)); // prettier-ignore
      M[1] -= w * 0.16;
      rim.forEach((A, j) => ((B) => g.tri(M, A, B, { E: false }).tri(M, B, A, { E: false }))(rim[(j + 1) % rim.length]));
    }
    // the flowers: a spike of pale lilac over the leaves
    if (i % 5 === 2) {
      const H = 0.27 * big;
      g.ink('plain', 0x7c9a4e).box(x, 0, z, 0.012, H, 0.012);
      for (let k = 0; k < (g.close ? 7 : 2); k++) g.ink('plain', [0xb9a2e4, 0xa58cdc, 0xcbb8ee][k % 3], { age: 0 }).ball(x + 0.028 * sin(k * 2.4), H + 0.02 * k, z + 0.028 * cos(k * 2.4), g.close ? 0.024 : 0.05, g.close ? 0.02 : 0.06, g.close ? 0.024 : 0.05, 5); // prettier-ignore
    }
  }
  g.pop();
}
/** the basket a fighting cock lives under, a dome of split bamboo with wide meshes, 0.9 across */
export function basket(g) {
  if (!g.fine) return;
  g.push().solid(false).ink('bamboo', 0xb89a5a, { age: 0.4 });
  const N = g.close ? 16 : 10, R = (t) => 0.45 * Math.sqrt(1 - (0.93 * t) ** 2), Y = (t) => 0.62 * t; // prettier-ignore
  g.cane(() => {
    for (const s of [1, -1]) for (let i = 0; i < N; i++) g.tube([0, 0.25, 0.5, 0.75, 1].map((t) => { const a = (i / N) * 2 * PI + s * t * 1.1; return [R(t) * sin(a), Y(t), R(t) * cos(a), 0.007]; }), 4); // prettier-ignore
    for (const t of [0.02, 0.5, 1]) g.tube(Array.from({ length: 15 }, (_, i) => [R(t) * sin((i * PI) / 7), Y(t), R(t) * cos((i * PI) / 7), 0.011]), 4); // prettier-ignore
  });
  g.pop();
}
/** fish traps, long baskets with a throat, `n` of them leaning and lying where they dry */
export function traps(g, n = 3) {
  if (!g.fine) return;
  g.push().solid(false);
  for (let i = 0; i < n; i++)
    g.at(i * 0.36, 0.17, (i % 2) * 0.1, i * 9 - 8, 1, (g) => {
      const N = g.close ? 11 : 7, P = [[-0.55, 0.15], [-0.2, 0.17], [0.25, 0.13], [0.62, 0.02]]; // prettier-ignore
      g.ink('bamboo', [0xa88a50, 0x8a7446, 0xb89c60][i % 3], { age: 0.5 }).cane(() => {
        for (let k = 0; k < N; k++)
          g.tube(
            P.map(([z, r]) => [r * sin((k / N) * 2 * PI), r * cos((k / N) * 2 * PI), z, 0.008]),
            4,
          );
        for (const [z, r] of [...P.slice(0, 3), [0.03, 0.155]]) g.tube(Array.from({ length: 11 }, (_, k) => [r * sin((k * PI) / 5), r * cos((k * PI) / 5), z, 0.009]), 4); // prettier-ignore
      });
    });
  g.pop();
}
/** a lift net on its frame, 0 at the edge of the raft, +z over the river: two shear legs, a long pole with stones at its end, four bows and the net */
export function dipnet(g) {
  g.push().solid(false).ink('bamboo', 0x9a8450, { age: 0.5 });
  const C = [0, 3.5, 3.7], S = 1.75, E = [[-S, -S], [S, -S], [S, S], [-S, S]].map(([x, z]) => [x, 1.35, C[2] + z]); // prettier-ignore
  g.cane(() => {
    for (const s of [-1, 1]) g.tube([[s * 0.95, 0.4, -0.35, 0.05], [0, 2.75, 0.3, 0.04]], 6); // prettier-ignore
    g.tube(
      [
        [0, 1.55, -3.3, 0.055],
        [0, 2.72, 0.3, 0.05],
        [0, 3.62, 3.75, 0.03],
      ],
      6,
    );
    for (const e of E) g.tube([[0, C[1], C[2], 0.022], [e[0] * 0.62, 3.05, C[2] + (e[2] - C[2]) * 0.62, 0.018], [...e, 0.011]], 5); // prettier-ignore
  });
  g.ink('plain', 0x6a665e).ball(0, 1.45, -3.2, 0.2, 0.16, 0.17, 7);
  // the net hangs through between the ends of the bows
  const n = g.close ? 14 : g.fine ? 8 : 0, at = (i, k) => { const x = (2 * i) / n - 1, z = (2 * k) / n - 1; return [x * S * (1 - 0.1 * (1 - z * z)), 1.35 - 0.62 * (1 - x * x) * (1 - z * z) - 0.12 * (2 - x * x - z * z), C[2] + z * S * (1 - 0.1 * (1 - x * x))]; }; // prettier-ignore
  g.ink('rope', 0x4a6a62);
  for (let i = 0; i <= n && n; i++) for (let k = 0; k < n; k += 2) (g.beam(at(i, k), at(i, k + 2), 0.015, 0.015), g.beam(at(k, i), at(k + 2, i), 0.015, 0.015)); // prettier-ignore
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

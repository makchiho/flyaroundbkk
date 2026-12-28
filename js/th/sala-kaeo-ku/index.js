// Sala Kaeo Ku at Nong Khai. From the open map: the paths, the ponds, the ring of the Wheel of Life. From general knowledge: which figures there
// are and what they mean, the great serpent of some 25 m, the plain grey cement. Guessed: where each of them stands, their measures and faces, and
// the whole of the hall. No photograph has been copied.
import { curve } from '../kit/mesh.js';
import { buddha, elephant } from '../kit/figures.js';
import { hash } from '../../land/noise.js';
import { belly, cement, crown, dog, folk, fourfold, idol, serpent, tusker } from './cement.js';
import { hall, gate } from './hall.js';
import { STATIONS, wheel } from './wheel.js';
import { fill, middle } from './middle.js';
import { place } from './place.js';
export { place };
const { sin, cos, PI, max, hypot, atan2 } = Math;
const deg = 180 / PI;
export const GREAT = [77, -25, -90]; // the great serpent: x, z, the way it looks
const WHEEL = [107, 4];
const TREES = [['rain', -30, -34, 15], ['mango', -56, -20, 10], ['fig', 14, -62, 15], ['rain', 84, -74, 16], ['mango', 122, -44, 10], ['bamboo', 128, 28, 11], ['mango', 66, 16, 9], ['frangipani', -14, 18, 5], ['frangipani', 42, 0, 5], ['coconut', 30, 34, 13], ['coconut', 24, 38, 11], ['frangipani', -26, 32, 5], ['fig', -14, 54, 14], ['mango', 14, 76, 10], ['frangipani', -66, 24, 5], ['coconut', 96, 42, 12], ['mango', 40, -66, 9], ['frangipani', 88, -8, 5], ['bamboo', -78, -24, 10]]; // prettier-ignore
// what stands already: x, z, how much room it wants
const GREATS = [[77, -25, 9], [27, -46, 4.4], [4, 8, 3.8], [2, -36, 5], [55, -53, 4.8], [32, -6, 4.8], [-22, -18, 3.4], [-44, -21, 9.6], [52, -9, 3.6], [12, -5, 9], [-60, 2, 6], [107, 4, 16], [-45, 20, 14], [-74, 1, 8], [68, -25, 7]]; // prettier-ignore
// the paths of the open map
const WAYS = [
  [[-98, 6], [-74, 1], [-66, 4], [-53, 0], [-40, -3], [-24, 2], [10, -20], [34, -30], [38, -22], [96, -52], [112, -20], [83, -5], [53, 9], [7, 33], [-1, 37], [3, 69], [23, 90], [-68, 168]],
  [[38, -22], [53, 9]], [[83, -5], [92, 9]], [[-30, 46], [-15, 33], [-1, 20]], [[-53, 0], [-29, 19], [-15, 33]], [[-24, 2], [-11, 8], [-1, 20], [7, 33]], [[3, 69], [-30, 46], [-68, 17], [-66, 4]],
]; // prettier-ignore
export function build(P) {
  const on = (name, o, [x, z, turn], f) =>
    P.part(name, { near: 120, close: 16, ...o }, function* (g) {
      g.push().move(x, P.ground(x, z), z).turn(turn);
      const r = f(g);
      if (r?.next) yield* r;
      g.pop();
    });
  on('great serpent', { near: 260, close: 12 }, GREAT, great);
  // the Buddha and the heads begin seven metres up: whoever stands below never comes near enough for their finest level
  on('great heads', { near: 260, close: 0.5 }, GREAT, heads);
  on('god of many arms', {}, [27, -46, 10], many);
  on('god of four faces', {}, [4, 8, -130], four);
  on('elephant-headed god', {}, [2, -36, 25], tusked);
  on('standing buddha', {}, [55, -53, -20], standing);
  on('the one who eats the moon', {}, [32, -6, -100], rahu);
  on('mother of the earth', {}, [-22, -18, 20], earth);
  on('goddess', {}, [52, -9, -80], goddess);
  on('elephant', {}, [12, -5, -125], (g) => {
    plinthless(g);
    elephant(g, 4.6, { skin: 'concrete', colour: 0x8a857b, o: { age: 0.8, glow: 0.5 } });
  });
  on('serpents of the gate', { near: 120, close: 7 }, [-60, 2, -90], keepers);
  STATIONS.forEach((f, i) => on(`life ${i + 1}`, { near: 60, close: 3.5 }, [...WHEEL, 0], f));
  on('wheel', { near: 160, close: 9 }, [...WHEEL, 0], wheel);
  on('sleeping buddha', { close: 6 }, [-44, -21, 0], sleeping);
  hall(P, -45, 20, 52);
  gate(P, -74, 1, -80);
  // the pack of dogs that barks at the elephant, who walks on
  const pack = [];
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * 2 * PI * 2.0 + hash(i, 1) * 0.5, r = 5.4 + 2.6 * hash(i, 2), x = 12 + r * 1.15 * sin(a), z = -5 + r * cos(a); // prettier-ignore
    if (WAYS.some((w) => far(w, x, z) < 1.8)) continue;
    pack.push([
      x,
      P.ground(x, z),
      z,
      atan2(12 - x, -5 - z) * deg + (hash(i, 3) - 0.5) * 50,
      0.85 + 0.35 * hash(i, 4),
      undefined,
      0.5 * hash(i, 5),
    ]);
  }
  P.copies('dogs', { near: 40, close: 16 }, (g) => dog(g, 1.05, 1), pack);
  // kneeling ones in rows before the great serpent, and small standing gods along the paths
  const pray = []; // prettier-ignore
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) pray.push([68 - (i >> 1) * 2.2, P.ground(68, -25), -25 + s * (3.4 + (i % 2) * 1.9), 90, 1]); // prettier-ignore
  P.copies('kneeling ones', { near: 26, close: 5, solid: true }, (g) => {
    cement(1)(g, 'skin').box(0, -0.3, 0, 1.1, 0.75, 1.1);
    g.push().move(0, 0.45, 0);
    folk(g, 1.75, { key: 'pray', pose: 'kneel', arms: [[0.16, 0.24, 0.07], [0.015, 0.31, 0.15]] });
    g.pop();
  }, pray); // prettier-ignore
  const row = [];
  for (const [w, d] of [[WAYS[0].slice(2, 9), 3.6], [WAYS[0].slice(8, 13), 3.6], [WAYS[5], 3.2], [WAYS[1], 3.4], [WAYS[3], 3.2], [WAYS[4], 3.4]]) along(w, 7.2, (x, z, dx, dz, i) => {
    const s = i % 2 ? 1 : -1, X = x + dz * d * s, Z = z - dx * d * s; // prettier-ignore
    if (WAYS.some((v) => far(v, X, Z) < 2.4) || hypot(X - 107, Z - 4) < 17 || hypot(X - 77, Z + 25) < 11 || hypot(X - 12, Z + 5) < 9 || hypot(X + 45, Z - 20) < 13 || hypot(X - 14, Z + 21) < 9 || hypot(X + 44, Z + 21) < 10.5 || [[27, -46], [4, 8], [2, -36], [55, -53], [32, -6], [-22, -18], [52, -9], [-60, 2]].some(([a, b]) => hypot(X - a, Z - b) < 5)) return; // prettier-ignore
    row.push([X, P.ground(X, Z), Z, atan2(-dz * s, dx * s) * deg, 0.9 + 0.25 * hash(i, 7)]);
  }); // prettier-ignore
  P.copies('small gods', { near: 24, close: 3.5, solid: true }, (g) => {
    plinth(g, 0.55, 0.9, 8);
    g.push().move(0, 0.9, 0);
    idol(g, 2.3, { key: 'small', arms: [[[0.19, 0.64, 0.02], [0.13, 0.7, 0.12]], [[0.22, 0.78, 0], [0.24, 0.92, 0.05]]], k: 3, spire: 1.9 });
    g.pop();
  }, row.filter((_, i) => i % 2)); // prettier-ignore
  P.copies('small buddhas', { near: 20, close: 3.5, solid: true }, (g) => {
    plinth(g, 0.75, 1.1, 8);
    g.push().move(0, 1.1, 0);
    buddha(g, 1.5, { pose: 'meditation', skin: cement(1), manner: 'sukhothai' });
    g.pop();
  }, row.filter((_, i) => !(i % 2))); // prettier-ignore
  // the middle ones, wherever a lawn is empty
  const kinds = middle(plinth), stands = fill(place.clear[0].poly, [...GREATS, ...TREES.map(([, x, z]) => [x, z, 1.5]), ...row.map(([x, , z]) => [x, z, 1])], WAYS, 7); // prettier-ignore
  kinds.forEach(([name, make], k) => {
    const rows = stands.filter((_, i) => i % kinds.length === k).map(([x, z, t], i) => [x, P.ground(x, z), z, t + 24 * (hash(i, k + 60) - 0.5), 0.85 + 0.4 * hash(i, k + 50)]); // prettier-ignore
    P.copies(name, { near: 22, close: 3.5, solid: true }, make, rows);
  });
  garden(P);
}
const far = (w, x, z) => { let d = 1e9; for (let i = 1; i < w.length; i++) { const [a, b] = w[i - 1], [c, e] = w[i], u = c - a, v = e - b, t = Math.min(1, max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v))); d = Math.min(d, hypot(x - a - u * t, z - b - v * t)); } return d; }; // prettier-ignore
function along(w, step, f) {
  let left = step / 2, n = 0; // prettier-ignore
  for (let i = 1; i < w.length; i++) {
    const [a, b] = w[i - 1], u = w[i][0] - a, v = w[i][1] - b, l = hypot(u, v); // prettier-ignore
    for (; left < l; left += step) f(a + (u / l) * left, b + (v / l) * left, u / l, v / l, n++);
    left -= l;
  }
}
/** paths of concrete, trees, benches, pots, people */
function garden(P) {
  // the garden path of the map, not the way beyond the ponds; round slabs of concrete where ways meet hide the seams
  P.part('paths', { near: 200, cast: false }, (g) => {
    const o = { mat: 'concrete', colour: 0xaaa498, ink: { age: 0.5 } }; // prettier-ignore
    WAYS.forEach((w, i) => {
      const L = i ? w : w.slice(0, 16);
      P.path(g, L, i ? 2.2 : 2.8, { ...o, lift: 0.05 + i * 0.004, edge: 0.05 });
      for (const [x, z] of L.slice(i ? 0 : 1)) g.ink('concrete', 0xaaa498, { age: 0.5 }).at(x, P.ground(x, z), z, 0, 1, (g) => g.round([[1.5, -0.2], [1.5, 0.062 + i * 0.002], [0, 0.064 + i * 0.002]], g.sides(16, 7))); // prettier-ignore
    });
  });
  const pots = [], seats = []; // prettier-ignore
  along(WAYS[0].slice(2, 15), 5.2, (x, z, dx, dz, i) => {
    const s = i % 2 ? 1 : -1, X = x + dz * 2 * s, Z = z - dx * 2 * s; // prettier-ignore
    if (WAYS.some((w) => far(w, X, Z) < 1.7)) return;
    if (i % 5 === 2) seats.push([X, P.ground(X, Z), Z, atan2(-dz * s, dx * s) * deg]);
    else pots.push([X, P.ground(X, Z), Z, hash(i, 1) * 360, 0.8 + 0.4 * hash(i, 2)]);
  });
  P.copies('pots', { near: 60, close: 12 }, (g) => {
    g.ink('concrete', 0x97907f).round([[0.22, 0], [0.34, 0.12], [0.4, 0.34], [0.36, 0.42], [0.42, 0.5], [0.34, 0.5], [0.3, 0.44]], g.sides(12, 6)); // prettier-ignore
    for (let i = 0; i < (g.level ? 26 : 9); i++) { const a = i * 2.4, l = 0.35 + 0.3 * hash(i, 3), t = 0.25 + 0.5 * hash(i, 4); g.ink('leaf', i % 3 ? 0x4c7a30 : 0xc23a6a).push().move(0, 0.46, 0).turn(a * deg).tilt(t * 60).sheet((u, v) => [(u - 0.5) * 0.16 * sin(PI * (0.15 + 0.85 * v)), l * v, 0.12 * v * v], 1, 3, { thick: 0.004 }).pop(); } // prettier-ignore
  }, pots); // prettier-ignore
  P.copies('benches', { near: 60, close: 12, solid: true }, (g) => {
    g.ink('concrete', 0x9a9484).box(0, 0.36, 0, 1.6, 0.09, 0.46).both((g) => g.box(0.58, 0, 0, 0.14, 0.37, 0.4));
  }, seats); // prettier-ignore
  P.seat(seats.filter((_, i) => i % 2).map(([x, y, z, t]) => [x, y + 0.45, z, t]), { hours: [8, 18] }); // prettier-ignore
  for (const [kind, x, z, h] of TREES) P.tree(kind, x, z, h);
  // low bushes round the feet of the great ones, open towards the way they look
  for (const [x, z, r, turn] of [[77, -25, 8.6, -90], [27, -46, 4.4, 10], [4, 8, 3.8, -130], [2, -36, 5, 25], [55, -53, 4.8, -20], [32, -6, 4.8, -100], [-22, -18, 3.4, 20], [-44, -21, 9.6, 0], [52, -9, 3.6, -80]])
    for (let i = 0, n = Math.round((2 * PI * r) / 1.5); i < n; i++) {
      const a = (i / n) * 2 * PI, X = x + r * sin(a), Z = z + r * cos(a), front = Math.abs(((a * deg - turn + 540) % 360) - 180) < (r > 8 ? 42 : 35); // prettier-ignore
      if (!front && !WAYS.some((w) => far(w, X, Z) < 1.9)) P.tree('shrub', X, Z, 0.75 + 0.35 * hash(i, x));
    } // prettier-ignore
  // lamps on low posts by the path, and two that light the serpent from below
  const lamps = [[-50, 2.2], [-28, 3.6], [6, -15], [30, -26], [42, -13.6], [51, 1.5], [62, -36.5], [88, -45], [90, 1.5]]; // prettier-ignore
  P.copies('lamp posts', { near: 90, close: 12 }, (g) => g.ink('concrete', 0x8f897b).round([[0.16, 0], [0.09, 0.2], [0.07, 2.5]], g.sides(9, 5)).ink('lamp', 0xffd9a0).ball(0, 2.68, 0, 0.19, 0.19, 0.19, 10), lamps.map(([x, z]) => [x, P.ground(x, z), z])); // prettier-ignore
  for (const [x, z] of lamps) P.lamp(x, P.ground(x, z) + 2.7, z, 0.9, 0xffd9a0);
  for (const s of [-1, 1]) P.lamp(66, P.ground(66, -25) + 0.5, -25 + s * 9, 1.4, 0xffe2b8);
  P.crowd(28, -22, 5, 5, { hours: [8, 18] });
  P.crowd(62, -25, 6, 4, { hours: [8, 18], turn: 90 });
  P.crowd(-2, -10, 4, 4, { hours: [8, 18] });
  P.crowd(86, 2, 3, 3, { hours: [8, 18] });
  P.walk([[-60, 2], [-24, 2], [10, -20], [36, -27], [53, 8]], { width: 2, perMetre: 0.06, hours: [8, 18] }); // prettier-ignore
}
const plinthless = (g) => cement(1, 0.9)(g, 'skin').box(0, -0.5, -0.1, 3.4, 0.62, 6.6);
/** a plinth: steps, a waist, a slab with lotus petals hinted at */
export function plinth(g, r, h, n = 24, k = 0) {
  const plan = Array.from({ length: n }, (_, i) => { const a = (-i / n) * 2 * PI + PI / n; return [r * cos(a), r * sin(a)]; }); // prettier-ignore
  // from afar the waist and the slab stay, or the outline would jump when one comes near: three short profiles, which are not made plainer
  if (!g.level && n < 20) {
    const ink = cement(k + 1, 0.9)(g, 'skin');
    ink.courses(plan, [[0.5, -0.4], [0.5, h * 0.16], [0.02, h * 0.38]]).courses(plan, [[0.02, h * 0.38], [0, h * 0.62], [0.3, h * 0.82]]).courses(plan, [[0.3, h * 0.82], [0.3, h * 0.94], [0.14, h]], { lid: true }); // prettier-ignore
    return;
  }
  cement(k + 1, 0.9)(g, 'skin').courses(plan, [[0.5, -1], [0.5, h * 0.16], [0.28, h * 0.2], [0.24, h * 0.3], [0.02, h * 0.4], [0, h * 0.62], [0.2, h * 0.72], [0.3, h * 0.82], [0.3, h * 0.94], [0.14, h]], { lid: true }); // prettier-ignore
}
/** The Buddha on the coils of the serpent, which spreads seven heads over him */
function* great(g) {
  plinth(g, 6.6, 1.6, 30);
  yield;
  // the coils, one on the other, each a little narrower
  const ink = cement(1, 0.85), n = g.close ? 34 : g.fine ? 22 : 10; // prettier-ignore
  const C = [];
  for (let i = 0; i <= 3.5 * n; i++) { const t = i / n, a = t * 2 * PI + 0.4, R = 5.2 - 0.42 * t; C.push([R * sin(a), 2.35 + 1.38 * t, R * cos(a), 0.98]); } // prettier-ignore
  ink(g, 'skin').tube(C, g.sides(16, 7));
  // scales, as rows of dents cut into the cement would throw them: rings round the body
  if (g.close) for (let i = 0; i < C.length - 1; i += 1) { const [a, b] = [C[i], C[i + 1]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], o = [sin(atan2(a[0], a[2])), 0, cos(atan2(a[0], a[2]))]; cement(0, 0.9)(g, 'hair').sheet((e, v) => { const c = (e * 2 - 1) * 1.15, r = 1.0 + 0.07 * (1 - v); return [a[0] + u[0] * v + o[0] * r * cos(c), a[1] + u[1] * v + r * sin(c), a[2] + u[2] * v + o[2] * r * cos(c)]; }, 5, 1, { E: false }); } // prettier-ignore
  g.ink('concrete', 0x7a766e, { age: 0.85 }).at(0, 1.6, 0, 0, 1, (g) =>
    g.round(
      [
        [4.4, 0],
        [4.2, 4.7],
        [3.4, 5.4],
      ],
      g.sides(20, 8),
      { lid: true },
    ),
  );
}
/** the Buddha in the hood of the serpent */
function* heads(g) {
  const ink = cement(1, 0.85);
  // the Buddha, more than eight metres high with his flame
  g.push().move(0, 6.95, 0.5);
  buddha(g, 6.4, { pose: 'meditation', skin: cement(2, 0.6), manner: 'sukhothai', flame: 2.6, eyes: true });
  g.pop();
  yield;
  // seven necks rise behind him and bend forward over him
  for (let i = -3; i <= 3; i++) {
    const s = i / 3, tall = 24.2 - 1.05 * i * i, x = 7.6 * s * (1 - 0.12 * s * s), r = 0.98 - 0.05 * Math.abs(i), H = 3.5 - 0.12 * Math.abs(i); // prettier-ignore
    const up = (t) => 5 + (tall - 7) * t;
    const L = curve([[1.5 * s, 4.6, -4.6, r * 0.95], [x * 0.5, up(0.25), -5, r * 1.12], [x * 0.85, up(0.55), -4.7, r * 1.2], [x * 1.04, up(0.82), -4.1, r * 1.05], [x * 1.05, up(1), -3.1, H * 0.235]], g.fine ? 6 : g.level ? 4 : 2); // prettier-ignore
    ink(g, 'skin').tube(L, g.sides(14, 5));
    belly(g, L, i + 4);
    g.push()
      .move(x * 1.05, tall - 0.5, -2.1)
      .turn(s * 14)
      .tilt(8);
    serpent(g, H, i + 5);
    g.pop();
    yield;
  }
  // the hood between them: a scalloped shield
  cement(0, 0.8)(g, 'skin').sheet((u, v) => { const s = u * 2 - 1, y = 5 + (13.2 - 5.4 * s * s + 0.7 * cos(s * 6 * PI)) * v, w = 1.6 + 5.4 * v ** 0.75; return [s * w, y, -4.9 + 0.7 * v * v - 0.3 * cos(s * 6 * PI)]; }, g.sides(42, 13), g.level ? 9 : 4, { thick: 0.35 }); // prettier-ignore
}
/** a god with four faces' worth of arms, on a high plinth */
function* many(g) {
  plinth(g, 2.6, 3.2);
  yield;
  const arms = [[[0.2, 0.66, 0.03], [0.13, 0.64, 0.14]], [[0.25, 0.72, 0], [0.33, 0.8, 0.07]], [[0.24, 0.81, -0.01], [0.3, 0.95, 0.04]], [[0.2, 0.88, -0.02], [0.2, 1.04, 0.02]]]; // prettier-ignore
  g.move(0, 3.2, 0);
  idol(g, 10.5, { key: 'many', arms, spire: 2.2, k: 2, hold: (g, i) => {
    const w = i % 4; // prettier-ignore
    cement(1, 0.9)(g, 'hair');
    if (w === 1) g.tube([[0, -0.2, 0.01, 0.007], [0, 0.18, 0.01, 0.007]], 5).tube([[-0.04, 0.24, 0.01, 0], [-0.035, 0.17, 0.01, 0.007], [0.035, 0.17, 0.01, 0.007], [0.04, 0.24, 0.01, 0]], 5, { smooth: 2 }).tube([[0, 0.16, 0.01, 0.007], [0, 0.27, 0.01, 0]], 5); // prettier-ignore
    if (w === 2) g.push().tilt(90).round([[0.045, -0.006], [0.05, 0], [0.045, 0.006]], 14, { lid: true }).pop();
    if (w === 3) crown(g.move(0, 0.02, 0), 0.022, 0.09, 1);
  } }); // prettier-ignore
}
/** Brahma: four faces and eight arms */
function* four(g) {
  plinth(g, 2.1, 2.2, 8, 1);
  yield;
  g.move(0, 2.2, 0);
  const arms = [[[0.21, 0.66, 0.05], [0.06, 0.72, 0.15]], [[0.26, 0.74, 0], [0.3, 0.62, 0.12]], [[0.24, 0.83, 0], [0.33, 0.93, 0.05]], [[0.19, 0.9, -0.02], [0.24, 1.07, 0]]]; // prettier-ignore
  idol(g, 6.4, { key: 'four', arms, k: 0, top: fourfold(0, 1.7), hold: (g, i) => {
    cement(1, 0.9)(g, 'hair');
    if (i % 4 === 3) g.tube([[0, -0.03, 0, 0.012], [0, 0.05, 0, 0.03], [0, 0.11, 0, 0]], 7, { smooth: 2 });
    if (i % 4 === 2) g.round([[0.02, 0], [0.034, 0.03], [0.016, 0.07], [0.028, 0.09], [0, 0.09]], 10);
    if (i % 4 === 1) g.box(0, 0.02, 0.01, 0.06, 0.02, 0.1);
  } }); // prettier-ignore
}
/** Ganesha on his throne, the rat before him */
function* tusked(g) {
  plinth(g, 3.1, 1.9, 8, 2);
  yield;
  g.push().move(0, 1.9, 0);
  const arms = [
    [
      [0.3, 0.42, 0.06],
      [0.24, 0.27, 0.26],
    ],
    [
      [0.36, 0.56, 0.0],
      [0.4, 0.78, 0.08],
    ],
  ];
  idol(g, 6, { key: 'tusked', seated: true, belly: 0.17, arms, k: 1, top: (g, h) => (g.move(0, -h * 0.16, h * 0.1), tusker(g, h * 1.15, 1)), hold: (g, i) => {
    cement(3, 0.9)(g, 'hair');
    if (i % 2) g.tube([[0, -0.08, 0.01, 0.012], [0, 0.18, 0.01, 0.01]], 6).at(0.03, 0.15, 0.01, 0, 1, (g) => g.box(0, 0, 0, 0.09, 0.05, 0.02));
    else g.ball(0, 0.05, 0.01, 0.05, 0.05, 0.05, 9);
  } }); // prettier-ignore
  g.pop();
  yield;
  cement(2)(g, 'skin');
  g.tube([[0, 0.55, 5.1, 0.1], [0, 0.6, 4.7, 0.42], [0, 0.6, 4.2, 0.5], [0, 0.5, 3.8, 0.3], [0.3, 0.2, 3.6, 0.09], [0.9, 0.15, 3.7, 0.05]], 9, { smooth: 3 }).both((g) => g.ball(0.26, 1.0, 4.6, 0.17, 0.2, 0.06, 7)); // prettier-ignore
}
/** a Buddha who stands, higher than the trees round him */
function* standing(g) {
  plinth(g, 2.9, 2.2, 24, 3);
  yield;
  g.push().move(0, 2.2, 0);
  buddha(g, 14.5, { pose: 'standing', hands: 'one', skin: cement(0, 0.7), manner: 'sukhothai', flame: 2.4 });
  g.pop();
  yield;
  // an aura of flames behind him
  cement(1, 0.95)(g, 'hair').sheet((u, v) => { const a = (u - 0.5) * PI * 1.5, r = v * (1.75 + 0.16 * Math.abs(cos(u * 11 * PI))); return [sin(a) * r, 15.2 + cos(a) * r * 1.25, -1.0]; }, g.sides(66, 16), 1, { thick: 0.25 }); // prettier-ignore
}
/** Rahu, who has a body to the waist only and swallows the moon */
function* rahu(g) {
  cement(0, 0.95)(g, 'skin');
  const n = g.sides(16, 9), C = []; // prettier-ignore
  for (let i = 0; i <= 2.4 * n; i++) { const t = i / n, a = t * 2 * PI, R = 2.6 - 0.35 * t; C.push([R * sin(a), 0.35 + 0.95 * t, R * cos(a), 0.7 - 0.05 * t]); } // prettier-ignore
  g.tube(C, g.sides(12, 6)).round(
    [
      [2.3, 0],
      [2.1, 2.6],
      [1.2, 3],
    ],
    14,
    { lid: true },
  );
  yield;
  g.push().move(0, 2.1, 0);
  const arms = [
    [
      [0.4, 0.5, 0.12],
      [0.175, 0.7, 0.34],
    ],
  ];
  idol(g, 6.2, { key: 'rahu', seated: true, legs: false, arms, k: 3, top: (g, h) => {
    const ink = cement(3);
    g.push().size(1.35);
    ink(g, 'skin').ball(0, h * 0.42, 0, h * 0.46, h * 0.5, h * 0.44, g.sides(18, 8));
    // brows, eyes that start from the head, tusks, ears, the upper lip over the disc
    g.both((g) => g.ball(h * 0.2, h * 0.58, h * 0.33, h * 0.13, h * 0.12, h * 0.12, 10).tube([[h * 0.03, h * 0.66, h * 0.44, h * 0.03], [h * 0.2, h * 0.76, h * 0.4, h * 0.05], [h * 0.4, h * 0.7, h * 0.22, 0]], 6, { smooth: 3 }).tube([[h * 0.42, h * 0.3, 0, h * 0.06], [h * 0.52, h * 0.5, -h * 0.04, h * 0.08], [h * 0.56, h * 0.78, -h * 0.06, 0]], 6, { smooth: 3 }));
    g.tube([[-h * 0.34, h * 0.26, h * 0.26, 0], [-h * 0.2, h * 0.38, h * 0.42, h * 0.06], [0, h * 0.41, h * 0.5, h * 0.08], [h * 0.2, h * 0.38, h * 0.42, h * 0.06], [h * 0.34, h * 0.26, h * 0.26, 0]], 8, { smooth: 4 }).ball(0, h * 0.5, h * 0.48, h * 0.1, h * 0.08, h * 0.08, 9);
    ink(g, 'eye').both((g) => g.ball(h * 0.2, h * 0.57, h * 0.43, h * 0.05, h * 0.05, h * 0.03, 8));
    g.ink('concrete', 0xb4ae9f, { age: 0.5 }).both((g) => g.tube([[h * 0.16, h * 0.33, h * 0.46, h * 0.035], [h * 0.2, h * 0.16, h * 0.52, h * 0.02], [h * 0.22, h * 0.1, h * 0.5, 0]], 6, { smooth: 2 }));
    g.push().move(0, h * 0.74, -h * 0.05), crown(g, h * 0.42, h * 1.2, 3), g.pop();
    g.pop();
  } }); // prettier-ignore
  g.ink('concrete', 0xb5afa0, { age: 0.6 }).ball(0, 4.55, 2.15, 1.0, 1.0, 0.45, g.sides(22, 9));
  g.pop();
}
/** the last sleep, on a long bed with a serpent for a pillow's edge */
function* sleeping(g) {
  cement(1, 0.9)(g, 'skin').box(0, -0.8, 0, 17, 1.5, 5.6).box(0, 0.7, 0, 16, 0.5, 4.8).box(0, 1.2, 0, 15.4, 0.25, 4.3);
  yield;
  g.push().move(0, 1.42, 0.1);
  buddha(g, 13.5, { pose: 'reclining', skin: cement(2, 0.65), manner: 'sukhothai', flame: 2 });
  g.pop();
  yield;
  if (!g.level) return;
  // those who mourn sit behind and before
  for (let i = 0; i < 9; i++) { g.push().move(-6.2 + i * 1.55, 0.02, 3.4).turn(180); folk(g, 1.7, { key: 'pray', pose: 'kneel', arms: [[0.16, 0.24, 0.07], [0.015, 0.31, 0.15]], k: i }); g.pop(); yield; } // prettier-ignore
}
/** she who wrings the water of all good deeds out of her hair */
function earth(g) {
  plinth(g, 1.7, 1.5, 12, 1);
  g.push().move(0, 1.5, 0);
  idol(g, 5.2, { key: 'earth', arms: [[[0.24, 0.72, 0.06], [0.16, 0.86, 0.1]]], left: [[[0.2, 0.62, 0.05], [0.1, 0.66, 0.13]]], k: 2, spire: 0.9 }); // prettier-ignore
  cement(0, 0.95)(g, 'hair').tube([[0.1, 5.1, -0.25, 0.24], [0.55, 5.0, -0.05, 0.22], [0.72, 4.5, 0.5, 0.17], [0.1, 3.8, 0.72, 0.13], [-0.5, 3.35, 0.68, 0.12], [-0.62, 2.2, 0.66, 0.08], [-0.6, 0.6, 0.72, 0.05]], 9, { smooth: 5 }); // prettier-ignore
  g.pop();
}
function goddess(g) {
  plinth(g, 1.9, 1.7, 16, 3);
  g.push().move(0, 1.7, 0);
  idol(g, 6.6, { key: 'goddess', arms: [[[0.2, 0.64, 0.04], [0.17, 0.56, 0.16]], [[0.23, 0.8, 0], [0.26, 0.96, 0.05]]], k: 3, spire: 2.4, hold: (g, i) => {
    if (i % 2) for (let j = 0; j < 8; j++) g.push().turn(j * 45).tilt(35).sheet((u, v) => [(u - 0.5) * 0.045 * sin(PI * (0.2 + 0.8 * v)), 0.075 * v, 0], 2, 3, { thick: 0.006 }).pop();
  } }); // prettier-ignore
  g.pop();
}
/** two serpents of five heads that lie beside the way in */
function keepers(g) {
  g.both((g) => {
    const L = curve([[4.5, 0.4, -13, 0.1], [4, 0.75, -10, 0.34], [5, 0.7, -7, 0.4], [4, 0.8, -4, 0.45], [4.4, 1.3, -1.6, 0.5], [4.3, 2.8, -1.4, 0.52], [4.3, 3.7, -0.8, 0.42]], g.fine ? 6 : 3); // prettier-ignore
    cement(2)(g, 'skin').box(4.4, -0.4, -6, 2.4, 0.75, 14.4).tube(L, g.sides(11, 6));
    for (let i = -2; i <= 2; i++) {
      const x = 4.3 + i * 0.75, y = 5 - 0.32 * i * i; // prettier-ignore
      cement(2)(g, 'skin').tube([[4.3 + i * 0.2, 2.7, -1.3, 0.4], [x, y - 1.2, -1.2, 0.34], [x, y - 0.55, -0.8, 0.28]], g.sides(9, 5), { smooth: 3 }); // prettier-ignore
      g.push()
        .move(x, y, -0.4)
        .turn(i * 9);
      serpent(g, 1.2, 2);
      g.pop();
    }
  });
}

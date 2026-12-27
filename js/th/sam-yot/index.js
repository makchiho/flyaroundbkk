// Phra Prang Sam Yot, Lopburi. Outline, bearing, lawn, steps and hut: the open map (OpenStreetMap through Overture). Dates: Wikipedia. The towers' plans are measured on the map;
// their heights (21 m in the middle, 18 m at the sides), the doors and the vaults are worked out from the proportions of towers of that time.
import { lotus, square } from '../kit/outline.js';
import { wall as plain } from '../kit/halls.js';
import { buddha } from '../kit/figures.js';
import { bench, lampPost } from '../kit/parts.js';
import { dice, floodlight, heaps, image, lerp, noise, old, prangTower, tuft, tufts, wallLine, worn, wornColumn, wornStair, wornWall } from '../ayutthaya/index.js'; // prettier-ignore
import { spread } from '../market/stalls.js';
import { housings, swifts, skin, stone } from '../ayutthaya/index.js';
export { place } from './place.js';
const F = 1.3, // floor of the towers
  Z = 0.25, // the line they stand on
  FEAST = [-15.4, 18.8, -48]; // where fruit is laid out for the macaques: x, z, turn; its front to those who arrive
// what they are built of: laterite below, grey stucco where it has held
const LAT = [0, 0.35, 0.8, 'laterite', 0x86543a],
  LIME = [0, 0.2, 0.95, 'stucco', 0xaea48f],
  STONE = [0, 0.1, 0.7, 'sandstone', 0xa3907c];
/** a pointed vault of corbelled stone along z: l long, w half as wide, springing at y and h high; the inner skin lies 0.55 m within */
function vault(g, l, w, y, h, seed) {
  const f = (w, h) => (u, v) => { const s = 2 * v - 1, d = 0.1 * noise(u * l * 0.8, s * 4, 1, seed) - 0.05; return [w * s, y + h * (1 - Math.abs(s) ** 1.7) ** 0.8 + d, (u - 0.5) * l]; }; // prettier-ignore
  old(g, ...LAT).sheet(f(w, h), Math.max(1, l * 0.8), 9);
  if (!g.level) return;
  const k = f(w - 0.5, h - 0.55);
  g.ink('laterite', 0x6b4632, { age: 0.6 }).sheet((u, v) => k(u, 1 - v), Math.max(1, l * 0.5), 7, { ao: () => 0.4 });
  old(g, ...LIME).both((g) => g.box(w, y - 0.22, 0, 0.35, 0.3, l)); // the cornice it springs from
}
/** One cell with its tower: four corner piers with doorways between them. R: half its width, h: to the top; out: how far the porches on +z, +x, -z, -x stand out, 0: a corridor joins there */
function* tower(g, R, h, seed, out) {
  const H = 3.3, d = 0.72, a = R - 1.45, n = 0.36, dark = { age: 0.6 }; // prettier-ignore
  for (let i = 0; i < 4; i++) {
    g.push().turn(i * 90);
    old(g, ...LAT);
    yield* worn(g, [[d, R], [R - 2 * n, R], [R - 2 * n, R - n], [R - n, R - n], [R - n, R - 2 * n], [R, R - 2 * n], [R, d], [a, d], [a, a], [d, a]], [[0, 0], [0, H]], { seed: seed + i, wear: 0.07, cell: 0.8, lid: false }); // prettier-ignore
    // mouldings at the foot and under the eaves, on the outer corner only: they would block the doorways
    old(g, ...LIME);
    for (const [y, t, o] of [[0, 0.3, 0.16], [0.34, 0.18, 0.08], [H - 0.5, 0.2, 0.08], [H - 0.26, 0.28, 0.17]]) for (const [x, z, w, l] of [[(d + 0.25 + R - 2 * n) / 2, R - 0.3, R - 2 * n - d - 0.25, 0.6 + 2 * o], [R - n - 0.3, R - n - 0.3, 0.6 + 2 * o, 0.6 + 2 * o], [R - 0.3, (d + 0.25 + R - 2 * n) / 2, 0.6 + 2 * o, R - 2 * n - d - 0.25]]) g.box(x, y, z, w, t, l, { under: y > 1 }); // prettier-ignore
    // the frame of the doorway, of sandstone
    old(g, ...STONE);
    g.box(0, 2.35, R - 0.72, 2 * d + 0.5, H - 2.35, 1.46, { under: true });
    g.both((g) => g.box(d - 0.06, 0, R - 0.3, 0.2, 2.36, 0.5));
    // inside, stones that draw together up to the dark
    if (g.level) g.ink('laterite', 0x5e3f2e, dark).quad([-a, H, a], [a, H, a], [0.3, H + 4, 0.3], [-0.3, H + 4, 0.3], { ao: 0.35 }).quad([a, H, a], [-a, H, a], [-0.3, H + 4, 0.3], [0.3, H + 4, 0.3], { ao: 0.35 }); // prettier-ignore
    if (out[i]) {
      const e = out[i], w = 1.62, y = 2.95; // prettier-ignore
      old(g, ...LAT);
      for (const s of [-1, 1]) {
        yield* wallLine(g, [[s * (w - 0.4), R - 0.3], [s * (w - 0.4), R + e]], y, 0.8, { seed: seed * 3 + i + s, low: 0.98, wear: 0.05 }); // prettier-ignore
        old(g, ...STONE).box(s * 0.9, 0, R + e + 0.12, 0.3, 2.3, 0.34); // small columns beside the door
        old(g, ...LAT);
      }
      old(g, ...STONE).box(0, 2.3, R + e - 0.05, 2.5, 0.65, 0.7, { under: true });
      g.push().move(0, 0, R + e / 2 - 0.1);
      vault(g, e + 0.6, w + 0.1, y, 1.9, seed + i);
      g.pop();
      // the pediment: two flames of stucco, the front one lower
      old(g, ...LIME);
      for (const [q, k, t] of [
        [0.1, 1, 0.4],
        [0.36, 0.76, 0.24],
      ]) {
        const P = Array.from({ length: 9 }, (_, j) => { const s = 1 - j / 4; return [s * (w + 0.35) * k, y - 0.1 + 2.7 * k * (1 - Math.abs(s) ** 1.15) ** 0.8 - 0.15 * noise(j, q, seed + i)]; }); // prettier-ignore
        g.plate(P, R + e + q - t / 2, t);
        // the field between, once covered with leaves and figures
        if (q > 0.2 && g.level) g.ink('carved', 0xa89c88, { age: 0.85 }).plate(P.map(([x, v]) => [x * 0.72, y + (v - y) * 0.72 + 0.06]), R + e + q - t / 2 + 0.05, 0.06); // prettier-ignore
      }
    }
    g.pop();
    yield;
  }
  g.push().move(0, H - 0.02, 0);
  yield* prangTower(g, h - H, R * 2.5, { seed: seed + 7, base: [], cell: 0.13, tiers: 6, n: 3, deep: 0.13, stairs: [0, 0, 0, 0], porches: false, wear: 0.08, leaves: 1.15, leafInk: LIME, tall: 1.5, jut: 0.07, fine: 0.62, ink: { mid: LIME, high: LAT } }); // prettier-ignore
  // a false storey with a niche on each side
  if (g.level)
    for (let i = 0; i < 4; i++) {
      g.push().turn(i * 90);
      old(g, ...LIME);
      const w = R * 0.42, y = (h - H) * 0.14; // prettier-ignore
      g.plate(Array.from({ length: 9 }, (_, j) => { const s = 1 - j / 4; return [s * w, y + 2.1 * (1 - Math.abs(s) ** 1.15) ** 0.8]; }), R * 0.98, 0.3); // prettier-ignore
      g.pop();
    }
  g.pop();
}
/** the corridor from one tower to the next, l long along z */
function* corridor(g, l, seed) {
  old(g, ...LAT);
  for (const s of [-1, 1]) yield* wallLine(g, [[s * 1.75, -l / 2], [s * 1.75, l / 2]], 2.95, 1.1, { seed: seed + s, low: 0.98, wear: 0.07 }); // prettier-ignore
  vault(g, l, 2.5, 2.9, 2.3, seed);
  // finials along the ridge; most are gone
  old(g, ...LIME);
  if (g.level) for (let i = 0; i < l / 0.7; i++) if (noise(i * 1.7, 3, 1, seed) > 0.5) g.box(0, 4.95, -l / 2 + 0.35 + i * 0.7, 0.16, 0.55, 0.3); // prettier-ignore
}
// floodlights: each tower from in front and behind, the brick hall, both ends: [x, y, z, turn, strength, metres they carry, tilt]
const LIGHTS = [[-13.2, 0, 13.9, 0, 1.25, 12, 46], [12.6, 0, 13.9, 0, 1.25, 12, 46], [-13.2, 0, -14.8, 180, 1.25, 12, 46], [12.6, 0, -14.8, 180, 1.25, 12, 46], [-0.3, 0, -14.8, 180, 1.25, 12, 46], [0, 0, 27, 0, 1.25, 12, 46], [25.4, 0, 0, 90, 1.25, 12, 46], [-25.8, 0, 0, -90, 1.25, 12, 46]]; // prettier-ignore
// the walk of brick round the platform; earth and straw spread from it into the lawn (../ayutthaya/skin.js)
const WALK = [[-24, -13], [23.6, -13], [23.6, 12.6], [7.6, 12.6], [7.6, 25], [-8.6, 25], [-8.6, 12.6], [-24, 12.6], [-24, -13]]; // prettier-ignore
export function* build(P) {
  // beside the brick walk, tracks without bricks: worn into the lawn by those who cut across to the door, to the fruit and to the bench
  const TRACKS = [[[-37, -1.4], [-29, 5], [-22, 11], [-18.6, 16.6]], [[-18.4, 21.6], [-13, 25.6], [-8.6, 26.2]], [[-12.8, 16.6], [-12.6, 13], [-13.2, 9.6]], [[-12.6, 20.6], [-9.4, 20]], [[23.6, 12.6], [28, 20], [30, 34]], [[7.6, 14], [11, 11], [12.6, 9.6]]]; // prettier-ignore
  P.skin(skin(LIGHTS, [[WALK, 2.6], ...TRACKS.map((l) => [l, 0.5])]));
  P.flood(0xffc07c, 1, 20);
  const lawn = [[-39, -32], [38.3, -33.4], [38.3, -13], [42, -5], [46.4, 24.6], [-39, 48.8]]; // prettier-ignore
  P.part('ground', { near: 200, solid: false }, (g) => {
    P.paving(g, lawn, { mat: 'lawn', colour: 0x647c36, ink: { p: 0.4, age: 0.35 }, lift: 0.03, cell: 14 }); // prettier-ignore
    const o = { mat: 'bricks', colour: 0x93604a, ink: { age: 0.7 }, lift: 0.07, step: 12 };
    P.path(
      g,
      [
        [-39.6, -2.7],
        [-24, -2.8],
      ],
      3,
      o,
    );
    P.path(g, WALK, 2.6, o); // prettier-ignore
  });
  // ---- the platform all three stand on, its outline that of the map ----
  P.part('platform', { near: 240, close: 24 }, function* (g) {
    const O = [[-4.3, 8.3], [3.6, 8.3], [3.6, 5], [8.9, 5], [8.9, 7.5], [16.3, 7.5], [16.3, 3.6], [18.6, 3.6], [18.6, -3.1], [16.3, -3.1], [16.3, -7], [8.9, -7], [8.9, -4.5], [3.6, -4.5], [3.6, -7.8], [-4.3, -7.8], [-4.3, -4.5], [-9.5, -4.5], [-9.5, -7], [-16.9, -7], [-16.9, -3.1], [-19.2, -3.1], [-19.2, 3.6], [-16.9, 3.6], [-16.9, 7.5], [-9.5, 7.5], [-9.5, 5], [-4.3, 5]]; // prettier-ignore
    old(g, ...LAT);
    yield* worn(g, O, [...lotus(F, 0.2).map(([d, y, s]) => [d - 0.2, y, s]), [-0.6, F + 0.005]], { seed: 3, wear: 0.09, cell: 0.9, lid: false }); // prettier-ignore
    g.ink('laterite', 0x7d5340, { age: 0.9 });
    // the floor, in rectangles so that it bends nowhere
    for (const [x, z, w, l] of [[-0.35, 0.25, 7.5, 15.7], [12.6, 0.25, 7, 14.1], [-13.2, 0.25, 7, 14.1], [6.25, 0.25, 5.8, 9.1], [-6.9, 0.25, 5.7, 9.1], [17.3, 0.25, 2.5, 6.3], [-17.9, 0.25, 2.5, 6.3]]) g.push().move(x, 0, z).flat(square(w, l), F).pop(); // prettier-ignore
    for (const [x, z, a, w] of [[12.6, 7.4, 0, 2.2], [-13.2, 7.4, 0, 2.2], [12.6, -6.9, 180, 2.2], [-13.2, -6.9, 180, 2.2], [-0.35, -7.7, 180, 2.4], [18.5, 0.25, 90, 2.2], [-19.1, 0.25, 270, 2.2]]) g.at(x, 0, z, a, 1, (g) => (old(g, ...LAT), wornStair(g, w, F - 0.02, 1.7, { seed: x + z, rise: 0.22, cheeks: 0.42 }))); // prettier-ignore
  });
  // ---- the three towers and the corridors between them ----
  const T = [[-13.2, 3.1, 16.8, [1.6, 0, 1.6, 0.9]], [-0.35, 3.4, 19.8, [1.7, 0, 1.7, 0]], [12.6, 3.1, 16.8, [1.6, 0.9, 1.6, 0]]]; // prettier-ignore
  T.forEach(([x, R, h, out], i) =>
    P.part(`tower ${i}`, { near: 420, close: 30 }, function* (g) {
      g.push()
        .move(x, F - 0.03, Z)
        .roll([0.3, -0.15, 0.2][i]);
      yield* tower(g, R, h, 11 + i * 20, out);
      g.pop();
    }),
  );
  P.part('corridors', { near: 260, close: 24 }, function* (g) {
    for (const [i, [a, b]] of [
      [-10.3, -3.6],
      [2.9, 9.7],
    ].entries()) {
      g.push()
        .move((a + b) / 2, F - 0.03, Z)
        .turn(90);
      yield* corridor(g, b - a + 0.3, 80 + i * 3);
      g.pop();
    }
  });
  P.part('images', { near: 60, close: 14 }, function* (g) {
    // in the middle one a seated Buddha of sandstone, in the side towers what time has left
    for (const [x, h] of [
      [-13.2, 1.5],
      [-0.35, 1.7],
      [12.6, 1.4],
    ]) {
      g.push().move(x, F, Z - 0.3); // prettier-ignore
      old(g, ...STONE).courses(square(1.5, 1.3), lotus(0.8, 0.12)); // prettier-ignore
      g.move(0, 0.8, 0);
      if (x === -0.35) buddha(g, h, { pose: 'meditation', skin: stone(), manner: 'khmer', base: false });
      else yield* image(g, h, { seed: Math.round(h * 10), left: x < 0 ? 0.68 : 0.42, arms: x < 0 ? 2 : 0, mat: 'concrete', colour: 0x9c8b78, plaster: 0, age: 0.7, cell: 0.8 }); // prettier-ignore
      g.pop();
    }
  });
  // ---- the brick hall in front of the middle tower, without its roof ----
  P.part('brick hall', { near: 260, close: 24 }, function* (g) {
    const X = -0.35, W = 6.3, a = 8.2, b = 19.2, m = (a + b) / 2, l = b - a, B = ['brick', undefined, { p: 0.42, q: 0.25, age: 0.7, glow: 0.8 }]; // prettier-ignore
    old(g, 0.1, 0.5);
    g.push().move(X, 0, m);
    yield* worn(g, square(W + 0.8, l + 0.8), [[0.12, 0], [0.12, 0.25], [0, 0.35], [0, 0.6]], { seed: 90, wear: 0.1, cell: 1, lid: false }); // prettier-ignore
    g.ink('bricks', 0x96604a, { age: 0.95 }).flat(square(W + 0.8, l + 0.8), 0.57);
    g.at(0, 0, l / 2 + 0.4, 0, 1, (g) => (old(g, 0.05, 0.4), wornStair(g, 2.4, 0.57, 0.95, { seed: 91, rise: 0.19, cheeks: 0.35 }))); // prettier-ignore
    g.at(0, 0.56, -l / 2 + 0.75, 0, 1, (g) => (old(g, 0.05, 0.3), wornStair(g, 1.7, F - 0.58, 0.8, { seed: 92, rise: 0.2 })));
    // the walls with their pointed doors and windows; on them the broken crest
    const o = { mat: B[0], colour: B[1], o: B[2], inside: ['brick', undefined, { p: 0.55, q: 0.15, age: 0.6, glow: 0.8 }] }, H = 3.3; // prettier-ignore
    g.push().move(0, 0.55, 0);
    for (const s of [-1, 1]) {
      g.at((s * W) / 2, 0, 0, s * 90, 1, (g) => plain(g, l, H, 0.7, [-3.4, 0, 3.4].map((x) => ({ x, y: x || s < 0 ? 0.95 : 0, w: 1.1, h: x || s < 0 ? 1.8 : 2.7, arch: 1.6 })), o)); // prettier-ignore
      g.push().move(s * (W / 2 - 0.35), H - 0.02, 0).turn(90); // prettier-ignore
      old(g, 0.4, 0.4);
      yield* wornWall(g, l, 1.1, 0.68, { seed: 94 + s, low: 0.1, foot: 0.02 });
      g.pop();
    }
    g.at(0, 0, l / 2, 0, 1, (g) => plain(g, W, H + 0.5, 0.7, [{ x: 0, y: 0, w: 1.7, h: 3, arch: 1.6 }], o));
    g.push().move(0, H + 0.48, l / 2 - 0.35);
    old(g, 0.4, 0.35);
    yield* wornWall(g, W, 2.3, 0.68, { seed: 97, low: 0.45, end: 0.85, foot: 0.02 });
    g.pop();
    // stumps of columns, the altar, the great stone image that looks out through the door
    for (const [x, z, h] of [
      [-1.5, 3, 0.7],
      [1.5, 3, 1.6],
      [-1.5, 0, 1.2],
      [1.5, 0, 0.4],
    ]) {
      old(g, 0.4, 0.3);
      g.push().move(x, 0, z); // prettier-ignore
      yield* wornColumn(g, 0.26, h, { seed: 100 + h * 10, sides: 8 });
      g.pop();
    }
    old(g, 0.5, 0.2);
    g.push().move(0, 0, -2.4);
    yield* worn(g, square(2.7, 1.9), lotus(1, 0.14), { seed: 105, wear: 0.05 });
    buddha(g.move(0, 0.97, 0), 2.3, { pose: 'meditation', skin: stone(), manner: 'khmer', base: false, robe: 0xe0941a });
    g.pop();
    g.pop();
    g.pop();
  });
  // ---- the lawn has a low fence of iron on a kerb; a gate to the street ----
  const fence = [];
  for (let i = 0; i < lawn.length; i++) {
    const a = lawn[i], b = lawn[(i + 1) % lawn.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 2.6), t = (Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180) / Math.PI; // prettier-ignore
    for (let k = 0; k < n; k++) {
      const x = lerp(a[0], b[0], (k + 0.5) / n), z = lerp(a[1], b[1], (k + 0.5) / n); // prettier-ignore
      if (Math.hypot(x + 39, z + 2.7) < 2.4) continue;
      fence.push([x, 0, z, t, l / n / 2.6]);
    }
  }
  const panel = (g) => {
    g.ink('laterite', 0x86543a, { age: 0.7 }).box(0, 0, 0, 2.62, 0.34, 0.36);
    g.ink('iron', 0x2f3a34, { p: 1, age: 0.4 }).box(1.26, 0.34, 0, 0.09, 0.98, 0.09);
    if (!g.level) return g.box(0, 0.8, 0, 2.6, 0.12, 0.03);
    g.box(0, 0.46, 0, 2.6, 0.05, 0.04).box(0, 1.14, 0, 2.6, 0.05, 0.04);
    for (let i = 0; i < (g.fine ? 13 : 7); i++)
      g.box(-1.2 + (2.4 * i) / (g.fine ? 12 : 6), 0.36, 0, 0.03, 0.9, 0.03, { no: 'Yy' });
  };
  P.copies('fence', { near: 40, close: 9, far: 260, solid: true }, panel, fence);

  P.part('small things', { near: 80 }, (g) => {
    // the hut where tickets are sold
    g.push().move(-29.4, 0, -9.2).turn(-90);
    g.ink('wash', 0xe3ddcf, { age: 0.4 }).box(0, 0, 0, 3, 0.95, 3).box(0, 2.15, 0, 3, 0.4, 3);
    g.ink('teak', 0x6a4226, { age: 0.4 });
    for (const [x, z] of [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]]) g.box(x, 0.95, z, 0.18, 1.2, 0.18); // prettier-ignore
    g.box(0, 0.92, 1.6, 2.6, 0.06, 0.5);
    g.ink('room', 0x2a241e).box(0, 0.95, -0.2, 2.5, 1.2, 2.2);
    g.ink('tile', 0xa14f30, { p: 0.4, q: 8, age: 0.5 });
    for (let i = 0; i < 4; i++) g.at(0, 0, 0, i * 90, 1, (g) => g.quad([-2.1, 2.45, 2.1], [2.1, 2.45, 2.1], [0, 3.9, 0], [0, 3.9, 0], { U: [[0, 0], [4.2, 0], [2.1, 2.6], [2.1, 2.6]] })); // prettier-ignore
    g.pop();
    for (const [x, z, a] of [[-26.4, 6, 90], [26, 4, 270], [26, -8, 270], [-10.9, 20, 90], [9.9, 20, 270]]) g.at(x, 0.03, z, a, 1, (g) => bench(g, 1.7, 'granite')); // prettier-ignore
    g.at(-29.1, 0, 1.2, 270, 1, (g) => { g.ink('teak', 0x4a3424, { age: 0.6 }).both((g) => g.box(1.25, 0, 0, 0.12, 1.75, 0.12)); P.sign(g.move(0, 0.85, 0.04), ['พระปรางค์สามยอด', 'PHRA PRANG SAM YOT'], 2.4, 0.85, { back: 0x4a3424, ink: 0xf4ead0 }); }); // prettier-ignore
    // stones that have come down, laid in rows on the grass
    const r = dice(130);
    for (let i = 0; i < (g.fine ? 34 : 16); i++) {
      const row = i % 2, x = -20 + (i >> 1) * 2.4 + r() * 0.5; // prettier-ignore
      if (Math.abs(x) < 3) continue;
      old(g, ...(r() < 0.3 ? STONE : LAT)).at(x, -0.05, -20.5 - row * 1.7 + r() * 0.3, r() * 14 - 7, 1, (g) => g.box(0, 0, 0, 0.7 + r() * 0.7, 0.35 + r() * 0.35, 0.5 + r() * 0.3)); // prettier-ignore
    }
    heaps(g, [[6, -8.6, 1.4], [-7, 8.4, 1.5], [6.4, 17, 1.3]], 140); // prettier-ignore
  });
  P.copies('tufts', { near: 22, far: 30 }, tuft, tufts([[[-19.4, 8], [-9, 8], [-9, 5.6], [-4.8, 5.6], [-4.8, 19.8], [4.1, 19.8], [4.1, 5.6], [8.4, 5.6], [8.4, 8], [19, 8]], [[-19.4, -7.4], [-9, -7.4], [-9, -5], [8.4, -5], [8.4, -7.4], [19, -7.4]], lawn], 1.2)); // prettier-ignore
  P.copies('floodlight', { near: 30, far: 90 }, floodlight, housings(LIGHTS));
  const posts = [[-37, -6], [-37, 1], [-26, 15], [26, 15], [26, -15], [-26, -15], [-10.6, 27], [9.6, 27]]; // prettier-ignore
  P.copies(
    'lamp',
    { near: 60, far: 400 },
    (g) => lampPost(g, 3),
    posts.map(([x, z]) => [x, 0, z]),
  );
  for (const [x, z] of posts) P.lamp(x, 3, z, 0.5);
  for (const [x, z, s] of [[-13.2, 12.5, 0.45], [12.6, 12.5, 0.45], [-13.2, -13, 0.4], [-0.3, -13, 0.45], [12.6, -13, 0.4], [0, 24, 0.4]]) P.lamp(x, 1.4, z, s, 0xffb868, { spark: false }); // prettier-ignore
  for (const [x, y, z, s] of [[-13.2, F + 2.6, Z + 1, 0.3], [-0.35, F + 2.6, Z + 1.2, 0.35], [12.6, F + 2.6, Z + 1, 0.3], [-0.35, 3.4, 13.5, 0.35]]) P.lamp(x, y, z, s, 0xffc890, { spark: false }); // prettier-ignore

  // ---- trees: the map shows none; the lawn is open, a few stand at its corners ----
  for (const [k, x, z, h] of [['tamarind', -33, -27, 10], ['rain', 32, -27, 12], ['tamarind', -32, 39, 11], ['flame', 38, 18, 8], ['flame', -34, 18, 8], ['tamarind', 8, 32, 9]]) P.tree(k, x, z, h, { wide: 4 }); // prettier-ignore
  for (const [x, z] of [[-27, 31], [22, 24], [34, -5], [-20, -27], [16, -27]]) P.tree('frangipani', x, z, 4.2); // prettier-ignore

  swifts(P, [[-0.35, 0.25, 9, 12, 24], [0, 0, 19, 8, 19]], 28);

  // ---- fruit for the macaques, on a plinth with a red cloth; the front stays free for those who sit on it ----
  P.part('feast', { near: 60, close: 10 }, (g) => g.at(FEAST[0], 0, FEAST[1], FEAST[2], 1, (g) => {
    g.ink('concrete', 0xa39c8e, { age: 0.6 }).box(0, -0.1, 0, 3.3, 0.42, 1.6);
    g.solid(false).ink('cloth', 0xa8261e, { p: 0.02, age: 0.35 }).box(0, 0.32, 0, 3.36, 0.02, 1.66);
    // it hangs over the edge in folds
    if (g.level) for (const [w, d, t] of [[3.36, 0.83, 0], [1.66, 1.68, 90], [3.36, 0.83, 180], [1.66, 1.68, 270]]) g.at(0, 0, 0, t, 1, (g) => g.sheet((u, v) => [(u - 0.5) * w, 0.34 - 0.2 * (1 - v), d + (1 - v) * (0.012 + 0.014 * Math.sin(u * w * 21))], g.fine ? w * 14 : w * 5, 1, { thick: 0 })); // prettier-ignore
  })); // prettier-ignore
  // laid out in the morning, eaten up by the evening
  const fruit = [FEAST[0], 0.345, FEAST[1], FEAST[2], 1], laid = P.copies('feast fruit', { near: 24, close: 9, far: 110, cast: false }, (g) => (g.solid(false), spread(g.move(0, 0, -0.24), 'fruit', 3.1, 1, 5, { R: 0.23, skip: 0.1 })), [fruit]); // prettier-ignore
  let there = true;
  P.tick((dt, eye, time, h) => { const on = h > 7 && h < 17.5; if (on !== there) laid.set(0, (there = on) ? fruit : [fruit[0], -60, fruit[2], 0, 0.001]); }); // prettier-ignore

  // ---- people ----
  P.crowd(-33, -2.8, 4, 1.6, { turn: 90 });
  P.crowd(-1, 26, 6, 3, { turn: 180 });
  P.crowd(-20, 14, 3, 1.6, { turn: 160 });
  P.crowd(20, -13, 3, 1.6, { turn: 300 });
  P.seat([[26, 0.48, 4, 270], [-10.9, 0.48, 20, 90]]); // prettier-ignore
  P.walk([[-39, -2.7], [-24, -2.8], [-24, -13], [23.6, -13], [23.6, 12.6], [7.6, 12.6], [7.6, 25], [-8.6, 25], [-8.6, 12.6], [-24, 12.6], [-24, -2.8]], { width: 1.8, perMetre: 0.05 }); // prettier-ignore
  P.sound('birds', 30, 8, -24, { r: 60 });
  P.point({ id: 'towers', name: 'The three towers', local: 'ปรางค์สามองค์', x: 0, z: 25, r: 5, kind: 'view', about: 'In the 13th century they stood for the Buddha in the middle, with Avalokiteshvara and Prajnaparamita beside him. Low corridors lead from one to the next.' }); // prettier-ignore
  P.point({ id: 'macaques', name: 'The macaques', local: 'ลิงลพบุรี', x: -16.8, z: 21.6, r: 5, kind: 'view', about: 'Long-tailed macaques live all round the towers. Since 1989 the town has laid out a feast of fruit for them once a year.' }); // prettier-ignore
  // where macaques sit: nests of places among which one can go on foot, [x, height, z]; the heights of roofs, steps and walls are measured on the model
  // (js/th/animals gives every one of the troop a nest and a place of its own in it: 34 / nests each, and it adds two nests on the wires of the street)
  const [fx, fz, ft] = FEAST, fa = (ft * Math.PI) / 180, by = (L, y = 0.04) => L.map(([r, f]) => [fx + r * Math.cos(fa) + f * Math.sin(fa), y, fz - r * Math.sin(fa) + f * Math.cos(fa)]); // prettier-ignore
  const FRUIT = {
    'front, left': by([[-1.9, 1.25], [-1.15, 1.35], [-0.4, 1.25]]),
    'front, right': by([[0.4, 1.3], [1.1, 1.2], [1.8, 1.35]]),
    'on it, left': by([[-1.4, 0.55], [-0.85, 0.55], [-0.3, 0.55]], 0.345),
    'on it, right': by([[0.3, 0.55], [0.85, 0.55], [1.4, 0.55]], 0.345),
    'beside it, right': by([[2.2, -0.7], [2.3, 0], [2.2, 0.7]]),
    'beside it, left': by([[-2.2, -0.7], [-2.3, 0], [-2.2, 0.7]]),
  }; // prettier-ignore
  const ROUND = {
    bench: [19.4, 20, 20.6].map((z) => [-10.9, 0.49, z]),
    'steps, left': [[-14.6, 1.1, 8], [-14.6, 0.9, 8.35], [-14.6, 0.5, 9.05]],
    'steps, right': [[-11.8, 1.1, 8], [-11.8, 0.9, 8.35], [-11.8, 0.5, 9.05]],
    terrace: [[-16.1, F, 6.4], [-15.4, F, 6.1], [-11, F, 6.1], [-10.1, F, 6.4]],
    porch: [[-14.6, 4.97, 4.2], [-13.9, 5.82, 4.2], [-13.2, 6.09, 4.2], [-12.5, 5.76, 4.2], [-11.8, 4.9, 4.2]],
    ridge: [-8.3, -7, -5.7].map((x) => [x, 6.46, Z]),
    wall: [[-3.15, 4.09, 11.2], [-3.15, 3.92, 13.2], [-3.15, 4.05, 15]],
    kiosk: [[-29.4, 3.35, -8.4], [-28.6, 3.35, -9.2], [-29.4, 3.35, -10]],
  }; // prettier-ignore
  // before the evening most come down to the fruit: two nests of the buildings are given up for three more there
  const { ridge, wall, ...down } = ROUND, late = { 'second row': by([[-1.3, 2.3], [-0.4, 2.15], [0.5, 2.3], [1.4, 2.2]]), behind: by([[-0.9, -1.25], [0, -1.3], [0.9, -1.25]]), 'coming from the steps': by([[2.9, -2.4], [3.2, -1.5], [3.3, -0.5]]) }; // prettier-ignore
  // and when the cloth is empty they sleep high up, on the roofs and the platform: 8 nests of 5
  const NIGHT = {
    'ridge, left': [-9.6, -8.3, -7, -5.7, -4.8].map((x) => [x, 6.44, Z]),
    'ridge, right': [[3.9, 6.77], [5, 6.46], [6.2, 6.4], [7.4, 6.77], [8.6, 6.43]].map(([x, y]) => [x, y, Z]),
    'porch, left': ROUND.porch,
    'porch, right': [[11.2, 4.94], [11.9, 5.78], [12.6, 6.09], [13.3, 5.75], [14, 4.86]].map(([x, y]) => [x, y, 4.2]),
    'terrace, left': [[-16.1, F, 6.4], [-15.4, F, 6.1], [-14.8, F, 6.5], [-11, F, 6.1], [-10.1, F, 6.4]],
    'terrace, right': [[9.7, F, 6.4], [10.4, F, 6.1], [14.8, F, 6.1], [15.6, F, 6.4], [15.6, F, 5.6]],
    'wall, front': [[-3.15, 4.09, 11.2], [-3.15, 4.08, 12.2], [-3.15, 3.92, 13.2], [-3.15, 3.94, 14.1], [-3.15, 4.04, 15]],
    steps: [...ROUND['steps, left'], [-14.6, F, 7.2], [-14.3, F, 6.9]],
  }; // prettier-ignore
  const SETS = [{ ...FRUIT, ...ROUND }, { ...FRUIT, ...late, ...down }, NIGHT].map((S) => Object.entries(S).flatMap(([nest, L]) => L.map(([x, y, z], i) => ({ id: `perch-${nest}-${i}`, name: '', local: '', x, y, z, r: 0.6, kind: 'perch', nest })))); // prettier-ignore
  for (const o of SETS[0]) P.point(o);
  by([-1.4, -0.7, 0, 0.7, 1.4].flatMap((r) => [[r, 0.38], [r, -0.55]]), 0.36).forEach(([x, y, z], i) => P.point({ id: `feast-${i}`, name: '', local: '', x, y, z, r: 0.35, kind: 'feast', from: 7, to: 17.5 })); // prettier-ignore
  // js/th/animals reads the places anew when their number changes, and the troop is then at once where it belongs: only while nobody is near enough to see it
  let now = 0, first = true; // prettier-ignore
  P.tick((dt, eye, time, h) => {
    const is = h > 15.5 && h < 17.8 ? 1 : h > 18.5 || h < 6 ? 2 : 0;
    if (is === now || (!first && Math.hypot(eye.x, eye.z) < 130)) return void (first = false);
    now = is;
    const L = P.rows.points, rest = L.filter((q) => q.kind !== 'perch'); // prettier-ignore
    L.splice(0, L.length, ...rest, ...SETS[is]);
  });
}

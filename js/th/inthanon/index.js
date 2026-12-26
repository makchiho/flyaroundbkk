// The twin chedis of Doi Inthanon. The plan comes from the open map: both platforms, the gardens and the pond, the two covered moving stairs and the
// open ones beside them, the square with its fountain, the houses. Years: Wikipedia. From memory: heights (60 and 55 m), eight sides and brown tiles
// for the southern chedi, twelve sides and lilac tiles for the northern one, a room with an image in each. The profiles are worked out by eye within
// the outlines of the platforms, the images inside are guessed, and the reliefs on the walls are plain patterns of the kit.
import { wall } from '../kit/halls.js';
import { roof } from '../kit/roof.js';
import { buddha } from '../kit/figures.js';
import { chattra, rings } from '../kit/chedi.js';
import { bench, lampPost } from '../kit/parts.js';
import { lotus, polygon, square } from '../kit/outline.js';
import { COPY } from '../kit/mats.js';
export { place } from './place.js';
const { sin, cos, tan, PI, round, max, hypot, atan2 } = Math;
const DEG = 180 / PI;
const UP = 0.5; // the ground of both platforms

// ---- the chedis ----
// n sides whose middles are r away from the axis; the first looks towards +z
const sided = (r, n) => polygon(r / cos(PI / n), n, 180 / n);
/** o: n: sides, tile, pale, rim: inks; steps: [[r, y], ...] of the terraces; hall: { r, h, doors }, body: [[r, y], ...] above the hall, ringed: [r0, r1, y0, y1], tip: height of all */
function* chedi(g, o) {
  const { n, tile, pale, rim, stone, steps, hall, body, ringed, tip, image } = o,
    ribs = g.fine ? n : 0;
  // terraces with a parapet; the way up is on the side of +z
  let y = 0;
  for (const [r, top] of steps) {
    stone(g).push().move(0, y, 0).courses(sided(r, n), lotus(top - y, 0.24).map(([d, h, s]) => [d - 0.24, h, s])).pop(); // prettier-ignore
    const w = (r - 0.35) * tan(PI / n) * 2, h = 0.95; // prettier-ignore
    g.push().move(0, top, 0);
    g.ring(n, (g, i) => {
      g.move(0, 0, r - 0.6);
      stone(g);
      if (i) g.box(0, 0, 0, w, h, 0.24, { no: 'xX' }).box(0, h, 0, w + 0.1, 0.14, 0.42, { under: true, no: 'xX' });
      else g.both((g) => g.box((w / 2 + 2.6) / 2, 0, 0, w / 2 - 2.6, h, 0.24).box((w / 2 + 2.6) / 2, h, 0, w / 2 - 2.5, 0.14, 0.42, { under: true })); // prettier-ignore
      if (g.fine) rim(g).push().turn(180 / n).move(0, 0, (r - 0.6) / cos(PI / n) - r + 0.6).pop(); // prettier-ignore
    });
    g.pop();
    // the flight up to this terrace
    const k = max(1, round((top - y) / 0.17)), q = 0.32; // prettier-ignore
    stone(g)
      .push()
      .move(0, y, r - 0.3);
    if (g.fine)
      for (let i = 0; i < k; i++) g.box(0, 0, ((k - i) * q) / 2, 5, ((top - y) * (i + 1)) / k, (k - i) * q, { no: 'z' }); // prettier-ignore
    else g.quad([-2.5, 0, k * q], [2.5, 0, k * q], [2.5, top - y, 0], [-2.5, top - y, 0]);
    g.both((g) => g.push().move(2.75, 0, 0).turn(-90).plate([[-0.2, 0], [k * q + 0.5, 0], [k * q + 0.5, 0.7], [k * q, 0.75], [0, top - y + 0.75], [-0.2, top - y + 0.75]], 0, 0.45).pop()); // prettier-ignore
    g.pop();
    y = top;
  }
  yield;
  // the hall under the chedi: a wall to each side, doors on four of them, patterned panels between
  const { r, h } = hall, l = r * tan(PI / n) * 2, door = { x: 0, y: 0, w: Math.min(2.6, l * 0.42), h: h * 0.56 }; // prettier-ignore
  g.push().move(0, y, 0);
  g.ring(n, (g, i) => {
    const open = i % (n / 4) === 0;
    g.move(0, 0, r);
    wall(g, l, h, 0.6, open ? [door] : [], { mat: 'mosaic', colour: o.colour, o: { age: 0.12, glow: 0.8 }, inside: ['granite', o.inner, { age: 0.1 }] }); // prettier-ignore
    if (!g.fine) return;
    pale(g).both((g) => g.box(l / 2 - 0.25, 0, 0.12, 0.6, h, 0.36));
    if (open) {
      const w = door.w / 2, k = door.h; // prettier-ignore
      rim(g).both((g) => g.box(w + 0.16, 0, 0.12, 0.3, k, 0.3));
      g.plate([[-w - 0.5, k], [w + 0.5, k], [w * 0.8, k + 0.7], [w * 0.36, k + 1.5], [0, k + 2.7], [-w * 0.36, k + 1.5], [-w * 0.8, k + 0.7]], 0.2, 0.26); // prettier-ignore
    } else {
      g.ink('carved', o.relief, { age: 0.2, glow: 0.8 }).box(0, h * 0.16, 0.08, l * 0.66, h * 0.58, 0.16);
      rim(g).box(0, h * 0.13, 0.12, l * 0.72, h * 0.03, 0.24, { under: true }).box(0, h * 0.74, 0.12, l * 0.72, h * 0.03, 0.24, { under: true }); // prettier-ignore
    }
  });
  // its floor and its ceiling, a dome of gold
  g.ink('marble', 0xcfc4b4, { age: 0.05 }).flat(sided(r - 0.1, n), 0.03);
  if (g.fine) {
    g.push().solid(false);
    gold(g, { glow: 0.5 }).loft([[r - 0.5, h * 0.86], [r * 0.8, h * 1.05], [r * 0.45, h * 1.2], [0.1, h * 1.26]], sided(1, n)); // prettier-ignore
    g.pop();
    g.ink('granite', 0x4a4642, { age: 0.05 }).round([[2.3, 0.03], [2.3, 0.35], [1.9, 0.45], [1.9, 1], [2.1, 1.1], [2.1, 1.2], [0, 1.2]], 28); // prettier-ignore
    g.at(0, 1.2, 0, 0, 1, image);
  }
  g.pop();
  yield;
  // the body: from the cornice of the hall up to the neck, a rim of gold wherever it steps
  const P = body.map(([a, b, s]) => [a, y + b, ...(s ? [s] : [])]); // prettier-ignore
  tile(g).loft(P, sided(1, n));
  for (const [i, j] of o.bands) pale(g).loft(P.slice(i, j + 1).map(([a, b]) => [a + 0.05, b]), sided(1, n)); // prettier-ignore
  rim(g);
  for (const i of o.rims) g.push().move(0, P[i][1] - 0.12, 0).courses(sided(P[i][0], n), [[0.02, 0], [0.16, 0.05], [0.16, 0.24], [0.02, 0.3]], { lid: false }).pop(); // prettier-ignore
  // petals that stand round the foot of the body, and a rib up every corner
  for (let i = 0; i < ribs; i++)
    g.at(0, 0, 0, (i * 360) / n, 1, (g) => {
      for (const [b, k, t] of o.petals) {
        const w = b * tan(PI / n) * 0.92;
        rim(g).push().move(0, y + k, b).tilt(-12); // prettier-ignore
        g.plate([[-w, 0], [w, 0], [w * 0.96, t * 0.4], [w * 0.55, t * 0.78], [0, t], [-w * 0.55, t * 0.78], [-w * 0.96, t * 0.4]], 0, 0.14); // prettier-ignore
        pale(g).plate([[-w * 0.76, t * 0.05], [w * 0.76, t * 0.05], [w * 0.72, t * 0.38], [w * 0.4, t * 0.7], [0, t * 0.86], [-w * 0.4, t * 0.7], [-w * 0.72, t * 0.38]], 0.1, 0.08).pop(); // prettier-ignore
      }
      g.turn(180 / n);
      rim(g);
      for (let q = o.rib; q + 1 < P.length; q++) g.beam([0, P[q][1], P[q][0] / cos(PI / n)], [0, P[q + 1][1], P[q + 1][0] / cos(PI / n)], 0.16, 0.16); // prettier-ignore
    });
  yield;
  // rings, a bud, and the golden spire with its parasol
  const [r0, r1, y0, y1] = ringed;
  tile(g).round(rings(r0, r1, y1 - y0, 11, y + y0, 0.5), 28);
  gold(g).round([[r1 * 1.1, y + y1], [r1 * 1.7, y + y1 + 0.5], [r1 * 1.75, y + y1 + 1], [r1 * 1.2, y + y1 + 1.6], [r1 * 0.95, y + y1 + 2.2], [r1 * 1.25, y + y1 + 3], [r1 * 1.05, y + y1 + 4.4], [r1 * 0.45, y + y1 + 6], [r1 * 0.24, y + tip - 3.4], [0.03, y + tip]], 20); // prettier-ignore
  g.at(0, y + tip - 4, 0, 0, 1, (g) => chattra(g, 0.75, 3, 5));
}
const gold = (g, o) => g.ink('gold', undefined, { age: 0.08, glow: 1, ...o });
const of = (mat, colour, o) => (g) => g.ink(mat, colour, { age: 0.12, glow: 0.8, ...o });
const BROWN = {
  n: 8, colour: 0x76492f, inner: 0x8a7664, relief: 0xa8653c, tile: of('mosaic', 0x7a4c32), pale: of('mosaic', 0xa8764a), rim: gold, stone: of('granite', 0x9a8878, { age: 0.25 }),
  steps: [[18.6, 1.5], [15, 3.2]], hall: { r: 10.6, h: 8 }, tip: 56.8,
  body: [[12.4, 7.6], [12.6, 8.1], [11.6, 8.7], [10.2, 9.6, 1], [9.6, 10.2], [9.6, 14], [10.7, 14.6], [10.7, 15.1], [9.4, 15.9], [8.5, 17], [8.1, 18.5, 1], [7.8, 21, 1], [7.1, 24, 1], [6, 27, 1], [4.8, 29.6, 1], [3.8, 31.6, 1], [3.2, 33], [3.5, 33.4], [3.5, 34], [2.9, 34.4], [2.7, 35]],
  bands: [[4, 5], [16, 18]], rims: [1, 6, 9, 17], petals: [[8.75, 16.4, 3.6]], rib: 9, ringed: [2.6, 1.05, 35, 45.4],
}; // prettier-ignore
const LILAC = {
  n: 12, colour: 0x7d74a6, inner: 0xb4b0bc, relief: 0xa79cc0, tile: of('mosaic', 0x8278ac), pale: of('mosaic', 0xb9aecb), rim: gold, stone: of('granite', 0xb0aab4, { age: 0.2 }),
  steps: [[15.6, 1.4], [12.4, 2.8]], hall: { r: 8.8, h: 6.8 }, tip: 52.2,
  body: [[10.8, 6.4], [11, 6.9], [9.8, 7.6], [8.2, 8.8, 1], [7.2, 10.4, 1], [6.7, 12.6], [7.3, 13.1], [7.3, 13.6], [6.2, 14.4], [5.9, 15.6, 1], [6.5, 18, 1], [6.7, 20, 1], [6.3, 22.4, 1], [5.2, 25.2, 1], [3.9, 27.8, 1], [3, 29.6], [3.3, 30], [3.3, 30.5], [2.6, 31]],
  bands: [[9, 11]], rims: [1, 6, 15, 17], petals: [[7.6, 9, 3.4], [6.1, 14.6, 3]], rib: 9, ringed: [2.4, 0.95, 31, 41],
}; // prettier-ignore

// ---- stairs up the slope ----
/** from a to b ([x, y, z]), w wide, with low walls; roofed: a moving stair under a long roof */
function flight(P, g, a, b, w, { roofed = false } = {}) {
  const dx = b[0] - a[0], dz = b[2] - a[2], l = hypot(dx, dz), H = b[1] - a[1], n = g.fine ? round(H / 0.165) : 1; // prettier-ignore
  g.push()
    .move(a[0], a[1], a[2])
    .turn(atan2(-dx, -dz) * DEG); // up is towards -z
  g.ink('granite', 0xa8a098, { age: 0.3 });
  // steps in runs of fifteen with a landing between them
  const runs = Math.ceil(n / 15), rest = g.fine ? 1.4 : 0, tread = (l - rest * (runs - 1)) / n; // prettier-ignore
  let d = 0;
  for (let i = 0; i < n; i++) {
    const y = (H * i) / n, u = (H * (i + 1)) / n, e = d + tread + (g.fine && i % 15 === 14 && i < n - 1 ? rest : 0); // prettier-ignore
    if (n === 1) g.quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, H, -l], [-w / 2, H, -l]);
    else g.quad([-w / 2, y, -d], [w / 2, y, -d], [w / 2, u, -d], [-w / 2, u, -d]).quad([-w / 2, u, -d], [w / 2, u, -d], [w / 2, u, -e], [-w / 2, u, -e]); // prettier-ignore
    d = e;
  }
  const side = [[-0.6, -3], [l + 0.6, -3 + H * 0.6], [l + 0.6, H + 0.75], [l - 0.1, H + 0.85], [0, 0.85], [-0.6, 0.75]]; // prettier-ignore
  g.ink('stucco', 0xd8d0c2, { age: 0.35 });
  g.both((g) => g.push().move(w / 2 + 0.18, 0, 0).turn(90).plate(side, 0, 0.36).pop()); // prettier-ignore
  if (roofed) {
    const m = max(2, round(l / 3.2)), h = 2.7, at = (k) => [(H * k) / m, (-l * k) / m]; // prettier-ignore
    g.ink('iron', 0x4a3a30, { p: 1, age: 0.2 });
    for (let k = 0; k <= m; k++) {
      const [y, z] = at(k);
      g.both((g) => g.box(w / 2 + 0.18, y + 0.6, z, 0.16, h - 0.4, 0.16));
      if (g.fine) g.beam([-w / 2 - 0.2, y + h + 0.2, z], [w / 2 + 0.2, y + h + 0.2, z], 0.14, 0.2);
    }
    // a gently vaulted roof
    g.ink('iron', 0x7a5a44, { p: 1, age: 0.25 });
    const s = g.sides(8, 4), arc = (i) => ((a) => [cos(a) * (w / 2 + 0.7), h + 0.2 + sin(a) * 0.95])((PI * i) / s); // prettier-ignore
    for (let i = 0; i < s; i++) {
      const [p, q] = [arc(i), arc(i + 1)];
      g.quad([p[0], p[1], 0.8], [p[0], p[1] + H, -l - 0.8], [q[0], q[1] + H, -l - 0.8], [q[0], q[1], 0.8]);
    }
    // the belts to hold on to, one for each way
    g.ink('plain', 0x1c1a1a, { glow: 0.6 });
    for (const x of [-w / 2 + 0.35, -0.12, 0.12, w / 2 - 0.35]) g.beam([x, 0.95, 0], [x, H + 0.95, -l], 0.1, 0.1);
    g.ink('steel', 0x9a9a9c);
    for (const x of [-w / 2 + 0.35, 0, w / 2 - 0.35]) g.push().move(x, 0, 0).turn(90).plate([[0, 0], [l, H], [l, H + 0.9], [0, 0.9]], 0, 0.06).pop(); // prettier-ignore
  }
  g.pop();
}

// ---- houses ----
function house(g, w, l, h, { colour = 0x5a4438, bay = 3 } = {}) {
  g.ink('stucco', 0xddd4c4, { age: 0.3 }).courses(square(w, l), [[0.1, 0], [0.1, 0.5], [0, 0.6], [0, h]], { lid: false }); // prettier-ignore
  for (const [turn, d, s] of [
    [0, l / 2, w],
    [90, w / 2, l],
    [180, l / 2, w],
    [270, w / 2, l],
  ]) {
    // prettier-ignore
    const n = max(1, round(s / bay));
    g.push().turn(turn);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * s;
      g.ink('glass', 0x3a4448, { p: 0.8 }).quad([x - bay * 0.36, 0.5, d + 0.03], [x + bay * 0.36, 0.5, d + 0.03], [x + bay * 0.36, h * 0.8, d + 0.03], [x - bay * 0.36, h * 0.8, d + 0.03]); // prettier-ignore
      if (g.fine) g.ink('teak', 0x5a4030, { q: 1 }).box(x - bay * 0.36, 0.5, d + 0.05, 0.1, h * 0.8 - 0.5, 0.1).box(x + bay * 0.36, 0.5, d + 0.05, 0.1, h * 0.8 - 0.5, 0.1).box(x, 0.5, d + 0.05, 0.06, h * 0.8 - 0.5, 0.08); // prettier-ignore
    }
    g.pop();
  }
  roof(g, {
    style: 'plain',
    mat: 'shingle',
    field: colour,
    w: w + 2,
    l: l + 2,
    y: h - 0.3,
    h: w * 0.42,
    age: 0.4,
    boardColour: 0x4a3426,
    ground: 0x8a6a4c,
    frame: null,
  });
}

// ---- gardens ----
const NORTH = [[-50.5, -31.4], [-63.5, -23.9], [-69.8, -17], [-83.2, -11.8], [-95.9, -17.1], [-102.5, -30.3], [-114.2, -40.8], [-103.3, -52], [-94, -64], [-82, -62], [-76, -52], [-60, -50], [-49, -44]]; // prettier-ignore
const SOUTH = [[-60.8, 85.1], [-46.5, 76.9], [-28.9, 81.4], [-13, 92.6], [-7.6, 102.7], [-14.9, 127.7], [-38.5, 132.4], [-51.3, 124.5], [-65.2, 122.1], [-75.7, 109.7], [-74.2, 96.2]]; // prettier-ignore
const POND = [[-77.8, -29], [-78.9, -31.8], [-81.5, -33.2], [-84, -35.5], [-85.3, -36.6], [-85.8, -39.2], [-85.7, -41.7], [-87.5, -42.7], [-89.2, -41.2], [-88.6, -39.8], [-91.4, -38.3], [-94.8, -41.2], [-97.8, -41.1], [-99.3, -39.4], [-98.8, -38.3], [-95.6, -35.5], [-92.9, -34.8], [-91.2, -34], [-89.1, -29.2], [-86, -26.6], [-81, -26.6]]; // prettier-ignore
const LOOP_N = [[-53.5, -26.7], [-67.7, -35.3], [-70, -33.1], [-72.2, -26.7], [-75.4, -22], [-80.1, -19.6], [-88.3, -19.4], [-93.4, -22.6], [-95.4, -26.2], [-96.8, -31.4], [-102.2, -35.9], [-107.1, -39.4], [-104.7, -43.4], [-97.2, -45.5], [-95, -49.2], [-94.2, -56.4], [-90, -59], [-85, -58], [-82, -50], [-78.2, -44.3], [-72, -46.4], [-64, -48], [-58, -45], [-59.4, -40.5], [-67.7, -35.3]]; // prettier-ignore
const LOOP_S = [[-12.1, 105.8], [-18.4, 96.2], [-26.9, 88.6], [-34.1, 86.8], [-36.3, 83], [-43.9, 81.4], [-48, 86.1], [-49.4, 93.2], [-54.8, 97.9], [-60.6, 105.3], [-59.3, 109.3], [-50.3, 111.5], [-42.7, 112.9], [-36.4, 118.1], [-27, 117.9], [-23.8, 113], [-23.8, 108.3], [-20.6, 103.1], [-17.5, 100.2]]; // prettier-ignore
const SQUARE = [[51.2, 43.5], [15.6, 51.7], [17.9, 61.4], [22.1, 79.3], [29.4, 77.6], [32.1, 89.3], [55.3, 84.2], [60.4, 82.8]]; // prettier-ignore
const FLOWERS = [0x6a3fa0, 0xe86a9a, 0xf2f0ea, 0xf0b428, 0xc8283a, 0x3f58b8, 0xf08a5a];

export function build(P) {
  P.flood(0xffdcae, 1.2, 34);
  // each on its axis towards the head of its stairs
  const NORTHERN = [-35.6, -9.6, 26], SOUTHERN = [13.6, 132.4, -146]; // prettier-ignore
  P.part('southern chedi', { near: 420, close: 40 }, function* (g) {
    g.push().move(SOUTHERN[0], UP, SOUTHERN[1]).turn(SOUTHERN[2]); // prettier-ignore
    yield* chedi(g, { ...BROWN, image: (g) => buddha(g, 2.6, { skin: 'stone', pose: 'earth', base: 0.16 }) });
    g.pop();
  });
  P.part('northern chedi', { near: 420, close: 40 }, function* (g) {
    g.push().move(NORTHERN[0], UP, NORTHERN[1]).turn(NORTHERN[2]); // prettier-ignore
    yield* chedi(g, { ...LILAC, image: (g) => buddha(g, 3, { skin: 'white', pose: 'standing', base: 0.1 }) });
    g.pop();
  });
  // the platforms: paving and a parapet along their outlines, open where the stairs arrive
  const rimOf = [
    [[-0.5, 111.6], [-11.6, 127.6], [-6.8, 145.9], [8.4, 157.2], [30.2, 152.1], [39.4, 132.5], [33.7, 115.9], [17.3, 107.8], [12, 108.8]], // prettier-ignore
    [[-22, 5.4], [-16.2, -5], [-17.4, -17.5], [-25.9, -26.6], [-38.3, -28.8], [-47, -24.4]],
    [[-50.6, -20.4], [-55, -9.7], [-49.7, 3.8], [-36.6, 10], [-29, 7.7]], // prettier-ignore
  ]; // prettier-ignore
  P.part('platforms', { near: 260 }, (g) => {
    const floor = (plan, colour) => P.paving(g, plan, { mat: 'slabs', colour, lift: 0.06, y: UP });
    floor(rimOf[0], 0xb8a894);
    floor([...rimOf[1], ...rimOf[2]], 0xbab4b8);
    rimOf.forEach((L, k) => {
      const ink = () => g.ink('granite', k ? 0xb0aab4 : 0x9a8878, { age: 0.3 });
      for (let i = 1; i < L.length; i++) {
        const [a, b] = [L[i - 1], L[i]], l = hypot(b[0] - a[0], b[1] - a[1]); // prettier-ignore
        g.at((a[0] + b[0]) / 2, UP, (a[1] + b[1]) / 2, atan2(a[1] - b[1], b[0] - a[0]) * DEG, 1, (g) => {
          ink()
            .box(0, -3, 0, l, 3.9, 0.3, { no: 'xX' })
            .box(0, 0.9, 0, l + 0.2, 0.14, 0.5, { no: 'xX', under: true });
        });
      }
      for (const [x, z] of L) ink().box(x, UP - 3, z, 0.7, 4.3, 0.7, { top: 0.8 });
    });
  });
  P.part('stairs', { near: 240 }, (g) => {
    flight(P, g, [0.6, -11.95, 53], [-11.7, UP - 0.4, 17.8], 4);
    flight(P, g, [5.1, -11.95, 75.5], [8.7, UP + 0.05, 109], 4);
  });
  P.part('moving stairs', { near: 240 }, (g) => {
    flight(P, g, [-6.8, -11.95, 55.3], [-19.8, -0.6, 20.6], 3.6, { roofed: true });
    flight(P, g, [-19.8, -0.6, 20.6], [-25.4, UP + 0.05, 9.4], 3.6, { roofed: true });
    flight(P, g, [-3.4, -11.95, 76], [-0.4, UP + 0.05, 110.6], 3.6, { roofed: true });
  });
  P.part('houses', { near: 240 }, (g) => {
    g.at(-26.6, -9.45, 54, 92, 1, (g) => house(g, 9.4, 18.4, 4));
    // the shop and the hall for tea: three joined houses
    g.at(63.4, -11.95, 53, -12, 1, (g) => house(g, 10, 12, 4.2, { colour: 0x3f5a44 }));
    g.at(65.8, -11.95, 63.6, -12, 1, (g) => house(g, 13, 8, 3.8, { colour: 0x3f5a44 }));
    g.at(68, -11.95, 72.4, -12, 1, (g) => house(g, 12, 9.6, 4.2, { colour: 0x3f5a44 }));
    g.at(64.6, P.ground(64.6, 30) - 0.1, 30, 20, 1, (g) => house(g, 5, 8, 3));
  });
  P.part('fountain', { near: 160 }, (g) => {
    g.push().move(35, -11.95, 66.6);
    g.ink('granite', 0xa09890, { age: 0.2 }).round([[4.2, 0], [4.2, 0.55], [3.8, 0.55], [3.8, 0.1]], 32); // prettier-ignore
    g.push().solid(false).ink('water', 0x2c5258).round([[3.8, 0.4], [0, 0.4]], 28).pop(); // prettier-ignore
    g.ink('granite', 0xb8b0a6, { age: 0.2 }).round([[0.9, 0], [0.7, 0.5], [0.3, 0.8], [0.26, 1.5], [1.7, 1.9], [1.75, 2.02], [1.5, 1.98], [0.3, 1.8], [0.2, 2.4], [0.7, 2.6], [0.72, 2.7], [0.1, 2.72], [0, 3]], 24); // prettier-ignore
    g.pop();
  });

  // ---- ground: lawns, ways, the pond ----
  P.part('ground', { solid: false, near: 260 }, (g) => {
    for (const plan of [NORTH, SOUTH]) P.paving(g, plan, { mat: 'lawn', colour: 0x5a7f34, lift: 0.04, holes: plan === NORTH ? [POND] : undefined }); // prettier-ignore
    P.paving(g, [[15.6, 51.7], [51.2, 43.5], [53.3, 36.5], [43.9, 19], [14, 1], [6, 11], [-1, 16], [4, 34], [9, 49]], { mat: 'lawn', colour: 0x5a7f34, lift: 0.05, cell: 4 }); // prettier-ignore
    P.paving(g, SQUARE, { mat: 'setts', colour: 0xb0a698, lift: 0.07 });
    P.paving(g, [[-9, 55.6], [3.4, 53], [15.6, 51.7], [22, 79.3], [8, 77], [-6, 76.4]], { mat: 'slabs', colour: 0xb8aea0, lift: 0.06 }); // prettier-ignore
    const way = (line, w, o) => P.path(g, line, w, { mat: 'slabs', colour: 0xb4aa9c, lift: 0.08, ...o });
    way(LOOP_N, 1.8, { smooth: 2 });
    way([[-96.8, -31.4], [-91.6, -33.8]], 1.6); // prettier-ignore
    way([[-84.8, -36.8], [-82.7, -37.8], [-78.2, -44.3]], 1.6); // prettier-ignore
    way(LOOP_S, 1.8, { smooth: 2 });
    way([[-12.1, 105.8], [-5, 107], [-2, 109.6]], 1.8, { lift: 0.12 }); // prettier-ignore
    way([[-46, -38.9], [-36.9, -31.6], [-22, -27.6], [-11.4, -22.7], [1.7, -6.2]], 1.8, { smooth: 3 }); // prettier-ignore
    way([[-59.4, -40.5], [-46, -38.9]], 1.8, { mat: 'granite' }); // prettier-ignore
    way([[7.9, 4.7], [23.9, 12], [19.6, 17.9], [23.1, 20], [29.5, 20.2], [33.6, 24.7], [42.4, 21.6], [52.1, 38.1], [55.8, 42]], 1.8, { smooth: 2, step: 2.5 }); // prettier-ignore
    way([[-11.7, 18], [-19.6, 7], [-22.8, 5.6]], 3); // prettier-ignore
    way([[-11.7, 17.8], [-8.4, 13.6], [-3.3, 9.8]], 2); // prettier-ignore
    way([[13.2, -1.3], [7.9, 4.7], [2.9, 9.9], [-3.3, 9.8], [-6.8, 7.2], [-7.6, 2.2], [-4.6, -6.1], [1.7, -6.2], [4.6, -3.8], [11.6, -5], [13.2, -1.3]], 1.8, { smooth: 3 }); // prettier-ignore
    way([[-8, 56], [-17, 54]], 2.6); // prettier-ignore
  });
  P.part('pond', { near: 200 }, (g) => {
    P.basin(g, POND, -1.35, { rim: 0.5, high: 0.2, deep: 0.5, mat: 'rock', colour: 0x31504a });
    // a small bridge over its waist
    for (let i = 0; i < 8; i++) {
      const y = (k) => -1.12 + 0.7 * sin((PI * k) / 8), at = (k) => [-91.8 + (7.2 * k) / 8, y(k), -33.6 - (3.1 * k) / 8]; // prettier-ignore
      const [a, b] = [at(i), at(i + 1)];
      g.ink('teak', 0x7a5a40, { age: 0.4 }).beam(a, b, 1.7, 0.14);
      for (const s of [1, -1]) {
        const o = [0.33 * s, 0.78 * s]; // to the side of the way
        g.ink('lacquer', 0x8a2f22, { age: 0.3 }).beam([a[0] + o[0], a[1] + 0.9, a[2] + o[1]], [b[0] + o[0], b[1] + 0.9, b[2] + o[1]], 0.1, 0.1); // prettier-ignore
        if (g.fine) g.box(a[0] + o[0], a[1], a[2] + o[1], 0.1, 0.95, 0.1);
      }
    }
  });
  // flowers in bands of colour along the ways of both gardens and round the small garden between the chedis
  const beds = [[], [], []];
  const along = (line, off, colour, gap = 0.62) => {
    let run = 0;
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / gap)); // prettier-ignore
      for (let k = 0; k < n; k++) {
        run += l / n;
        if (sin(run * 0.24 + off) < -0.72) continue; // gaps between the beds
        for (let q = 0; q < 3; q++) {
          const d = off + Math.sign(off) * q * 0.55, x = a[0] + ((b[0] - a[0]) * k) / n - ((b[1] - a[1]) / l) * d, z = a[1] + ((b[1] - a[1]) * k) / n + ((b[0] - a[0]) / l) * d; // prettier-ignore
          beds[(k + q) % 3].push([x, P.ground(x, z), z, k * 77, 0.85 + ((k * 7 + q * 3) % 5) * 0.08, FLOWERS[(colour + q + (run / 14 | 0)) % FLOWERS.length]]); // prettier-ignore
        }
      }
    }
  };
  along(LOOP_N.slice(1), 1.5, 0);
  along(LOOP_N.slice(3, 15), -1.5, 3);
  along(LOOP_S, 1.5, 2);
  along(LOOP_S, -1.5, 5);
  along([[-3.4, 5.4], [-1, 7], [2.6, 6.2], [6.6, 1.2], [6, -1.4], [1, -2.6], [-1.6, -3.4], [-4, 3], [-3.4, 5.4]], 0.3, 4); // prettier-ignore
  beds.forEach((rows, k) =>
    P.copies('flowers ' + k, { near: 26, close: 0, far: 190 }, (g) => {
      g.solid(false);
      if (!g.fine) return g.ink('petal', COPY, { p: 1 }).round([[0.36, 0.05], [0, 0.38]], 5); // prettier-ignore
      g.ink('leaf', 0x4f7a34).round([[0.24, 0], [0.33, 0.16], [0.2, 0.3], [0, 0.34]], 7); // prettier-ignore
      g.ink('petal', COPY, { p: 1, glow: 0.5 });
      for (let i = 0; i < 8; i++) g.ball(sin(i * 2.4 + k) * 0.06 * (i % 5), 0.32 + ((i * 3) % 4) * 0.035 + k * 0.03, cos(i * 2.4 + k) * 0.06 * (i % 5), 0.085, 0.07, 0.085, 5); // prettier-ignore
    }, rows),
  ); // prettier-ignore

  // ---- what stands about, trees of the cloud forest, lamps, people ----
  const posts = [[16, 53], [48, 46], [57, 78], [33, 86], [21, 76], [3, 58], [-7, 74], [-24, 13], [-50, 6.5], [-20, -22], [-52, -14], [-3, 118], [-3, 150], [22, 155.5], [35, 126], [24, 111.6], [-68, -22], [-92, -48], [-80, -17], [-30, 85], [-56, 100], [-28, 120]]; // prettier-ignore
  P.copies('lamp posts', { near: 50, far: 380, solid: true }, (g) => lampPost(g, 2.8, { colour: 0x3a302a }), posts.map(([x, z]) => [x, P.ground(x, z), z])); // prettier-ignore
  for (const [x, z] of posts) P.lamp(x, P.ground(x, z) + 2.8, z, 0.35, 0xffd8a0);
  P.lamp(SOUTHERN[0], 9.4, SOUTHERN[1], 0.9, 0xffd49a, { spark: false });
  P.lamp(NORTHERN[0], 8.4, NORTHERN[1], 0.9, 0xffe2c0, { spark: false });
  P.copies('benches', { near: 40, far: 160, solid: true }, (g) => bench(g, 1.7, 'granite', 0xa8a098), [[-74, -20.6, 200], [-99, -31.6, 120], [-84, -60, 0], [-52, 96, 60], [-38, 121, 180], [-24, 90, -40], [26, 62, 20], [44, 71, 200], [40, 58, 10]].map(([x, z, t]) => [x, P.ground(x, z), z, t])); // prettier-ignore
  for (const [k, x, z, h] of [
    ['shrub', -58, -36, 1.8], ['shrub', -73, -42, 2], ['shrub', -101, -46, 1.8], ['shrub', -84, -24, 1.6], ['frangipani', -88, -53, 4], ['shrub', -40, 98, 2], ['shrub', -46, 104, 1.8], ['shrub', -30, 104, 2],
    ['mast', -56, -52, 7], ['mast', -68, -53, 8], ['mast', -110, -52, 7], ['mast', -78, 116, 8], ['mast', -68, 86, 7], ['mast', -20, 131, 7],
    ['rain2', -26, 72, 12], ['rain', -38, 70, 13], ['rain2', -44, 40, 12], ['rain', -40, 26, 12], ['rain2', 20, 100, 12], ['rain', 32, 100, 13], ['rain2', 28, -8, 12], ['rain', 44, 4, 12], ['rain2', 58, 20, 11], ['rain', -4, -24, 12], ['rain2', 12, -18, 12],
    ['rain', -70, -72, 12], ['rain2', -104, -66, 11], ['rain', -122, -34, 12], ['rain2', -110, -14, 12], ['rain', -70, -2, 12], ['rain2', -64, 12, 12], ['rain', -84, 92, 12], ['rain2', -84, 112, 12], ['rain', -58, 136, 12], ['rain2', -30, 144, 12], ['rain', 46, 144, 13], ['rain2', 48, 120, 12],
  ]) P.tree(k, x, z, h); // prettier-ignore
  P.crowd(36, 60, 9, 4);
  P.crowd(46, 74, 6, 3);
  P.crowd(-22, 1, 6, 2.4, { turn: 206 });
  P.crowd(2, 116, 7, 2.6, { turn: 40 });
  P.crowd(-90, -56, 5, 2, { turn: 150 }); // the picture of both chedis over the flowers
  P.crowd(-84, -22, 4, 2);
  P.crowd(-54, 101, 5, 2.2, { turn: 60 });
  P.crowd(NORTHERN[0], NORTHERN[1] + 4.4, 3, 1.2, { y: UP + 2.83, turn: 180 });
  P.crowd(SOUTHERN[0], SOUTHERN[1] + 5, 4, 1.6, { y: UP + 3.23, turn: 180 });
  P.walk([[0.6, -11.9, 54], [-11.7, 0.2, 17.8]], { width: 2.6, perMetre: 0.2 }); // prettier-ignore
  P.walk([[5.1, -11.9, 76], [8.7, 0.6, 109]], { width: 2.6, perMetre: 0.2 }); // prettier-ignore
  P.walk(LOOP_N.slice(2, 22), { width: 1.2, perMetre: 0.1 });
  P.walk(LOOP_S, { width: 1.2, perMetre: 0.1 });
  P.walk([[54, 82], [36, 58], [16, 58], [0, 62]], { width: 3, perMetre: 0.16 }); // prettier-ignore
  P.sound('birds', -84, 4, -40, { r: 60 });
  P.sound('birds', -40, 4, 104, { r: 60 });
  P.sound('water', 35, -11, 66.6, { r: 22 });
  P.sound('bell', SOUTHERN[0], 8, SOUTHERN[1], { r: 60, every: 50 });
  P.point({ id: 'south', name: 'The brown chedi', local: 'พระมหาธาตุนภเมทนีดล', x: 0, z: 118, r: 5, kind: 'shrine', about: 'Built in 1987, eight sides, tiled in brown and gold. A room with an image of the Buddha is under the bell: walk in.' }); // prettier-ignore
  P.point({ id: 'north', name: 'The lilac chedi', local: 'พระมหาธาตุนภพลภูมิสิริ', x: -25, z: 3, r: 5, kind: 'shrine', about: 'Built in 1992, twelve sides, tiled in lilac. From its terrace one looks back at its brother on the next hill.' }); // prettier-ignore
  P.point({ id: 'garden', name: 'The flower garden', local: 'สวนดอกไม้', x: -84, z: -21, r: 6, kind: 'view', about: 'Flowers that want cool nights grow here the whole year. Some mornings in winter there is frost on the grass.' }); // prettier-ignore
  P.point({ id: 'sunset', name: 'View to the west', local: 'จุดชมพระอาทิตย์ตก', x: -90, z: -60, r: 5, kind: 'view', about: 'The ridges towards the Salween lie one behind the other. In the cool season the valleys fill with cloud.' }); // prettier-ignore
}

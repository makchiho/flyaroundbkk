// Tha Phae Gate, Chiang Mai, with its square between the two ends of the moat. Outlines of the wall, square, moat, trees and the fountain from the open
// map; the years from Wikipedia. Guessed: the heights of wall (4.4 m) and towers (6.4 m), and the pattern of the paving.
import { bench, flag, lampPost, tung } from '../kit/parts.js';
import { shophouse, stall } from '../kit/houses.js';
import { COPY } from '../kit/mats.js';
import { dice } from '../kit/ruins.js';
import { circle, hedge, lanternStrings, rect } from '../lanna/index.js';
import { fountains, gateLeaf, gateTower, townWall } from '../lanna/walls.js';
import { leaves, relaid } from '../lanna/wear.js';
export { place } from './place.js';
const { cos, hypot, sin, PI } = Math;
const SQUARE = [[-98, 3], [74.6, 3], [75, 28.2], [29, 29.2], [-5.6, 46], [-14, 47], [-53, 39.6], [-86, 32.6], [-102, 25.6], [-109.6, 24.4], [-108.6, 18], [-107.6, 12], [-108.6, 6], [-112, 0], [-112, -3], [-98, -3]]; // prettier-ignore
// the trees of the square: rain trees and figs over the seats, a line of younger ones along the wall
const TREES = [[-112, -0.5, 'shower', 8], [-104.2, 0.1, 'angsana', 10], [-99.9, 6.3, 'angsana', 11], [-84.8, 6, 'trumpet', 9], [-75, 6.6, 'angsana', 11], [-61.4, 7.1, 'trumpet', 9], [-85.1, 15.3, 'rain', 14], [-71.9, 17.4, 'angsana', 12], [-89.1, 22.1, 'fig', 13], [-57.8, 20.4, 'rain', 14], [22.4, 26.4, 'trumpet', 9], [22.1, 8.6, 'shower', 8], [-25.6, 7.5, 'shower', 8], [-51.2, 7, 'angsana', 10], [-35.9, 6.7, 'trumpet', 9], [67.1, 8.7, 'angsana', 11], [56.9, 8.2, 'trumpet', 9], [48.1, 8.4, 'angsana', 11], [33.3, 8.5, 'trumpet', 9], [34.4, 25.3, 'angsana', 11], [59.8, 24.8, 'rain', 13], [47.5, 24.8, 'fig', 11], [-11.3, 42.5, 'angsana', 11], [-0.3, 38.3, 'trumpet', 9], [-25.5, 40.9, 'angsana', 11], [-47.2, 36.1, 'rain', 13], [-37.8, 38.6, 'trumpet', 9]]; // prettier-ignore

export function build(P) {
  P.flood(0xffbe80, 0.62, 3.6);
  leaves(P, TREES.map(([x, z, k, h]) => [k, x, z, h]), 0.085); // prettier-ignore
  relaid(P, 'slabs laid anew', [-95, 6, 70, 40], 90, { colour: 0xb4a798, y: 0.056 });
  // ---- the ground: brick-red setts in fields between bands of grey stone, a round of stone before the gate ----
  P.part('square', { solid: false, near: 220 }, (g) => {
    P.paving(g, SQUARE, { mat: 'slabs', colour: 0xb4a798, ink: { age: 0.35 }, lift: 0.05, kerb: 0.12 });
    const field = (x0, z0, x1, z1) => P.paving(g, rect(x0, z0, x1, z1), { mat: 'setts', colour: 0x8a7168, ink: { age: 0.35 }, lift: 0.075 }); // prettier-ignore
    for (let i = 0; i < 7; i++) field(18 + i * 8, 4.6, 24.8 + i * 8, 15.4), field(18 + i * 8, 16.6, 24.8 + i * 8, 27.4); // prettier-ignore
    for (let i = 0; i < 10; i++) field(-24.8 - i * 8, 4.6, -18 - i * 8, 15.4), i < 8 && field(-24.8 - i * 8, 16.6, -18 - i * 8, 27); // prettier-ignore
    for (let i = 0; i < 4; i++) field(-24.8 - i * 8, 28.2, -18 - i * 8, 34.6);
    P.paving(g, circle(13.5, 40, 0, 19.5), { mat: 'setts', colour: 0x7c655d, ink: { age: 0.35 }, lift: 0.08 });
    P.paving(g, circle(10.4, 36, 0, 19.5), { mat: 'granite', colour: 0xc2b8a8, ink: { age: 0.3 }, lift: 0.095 });
    P.paving(g, circle(9.7, 36, 0, 19.5), { mat: 'setts', colour: 0x8a7168, ink: { age: 0.35 }, lift: 0.11 });
    for (let i = 0; i < 8; i++) { const a = (i * PI) / 4, q = (r, d) => [sin(a + d) * r, 19.5 + cos(a + d) * r]; P.paving(g, [q(1.2, 0), q(4.6, 0.2), q(8.6, 0), q(4.6, -0.2)], { mat: 'granite', colour: 0xb9ae9e, ink: { age: 0.3 }, lift: 0.125 }); } // prettier-ignore
    P.paving(g, rect(-2.6, -9, 2.6, 6), { mat: 'setts', colour: 0x786056, ink: { age: 0.5 }, lift: 0.085 });
    P.paving(g, rect(-97, -4.4, -2.6, -2.3), { mat: 'lawn', ink: { p: 0.2 }, lift: 0.07 });
    P.paving(g, rect(2.6, -4.4, 68, -2.3), { mat: 'lawn', ink: { p: 0.2 }, lift: 0.07 });
  });

  // ---- the gate: two towers, between them the way under the open sky, its leaves folded back ----
  P.part('gate', { near: 300, close: 24 }, (g) => {
    for (const s of [-1, 1]) g.at(s * 5.6, 0, 0, 0, 1, (g) => gateTower(g, 5.6, 5.8, 6.4));
    g.at(-2.5, 0, -1.2, 78, 1, (g) => gateLeaf(g, 2.45, 4.7));
    g.at(2.5, 0, -1.2, 102, 1, (g) => gateLeaf(g, 2.45, 4.7));
    // the posts they hang on and the sill
    g.ink('teak', 0x3a2418, { age: 0.5, glow: 0.8 }).both((g) => g.box(2.6, 0, -1.2, 0.36, 5.1, 0.42)).box(0, 0, -1.2, 5.2, 0.05, 0.5); // prettier-ignore
  });
  // the wall in stretches, so that only what is near is drawn in full
  const stretch = (name, x0, x1, ends) => P.part(name, { near: 200, close: 18 }, (g) => g.at((x0 + x1) / 2, 0, 0.05, 0, 1, (g) => townWall(g, x1 - x0, 4.4, 4.5, { ends, seed: x1 + 200 }))); // prettier-ignore
  stretch('wall north', 8.4, 38.4, [false, false]);
  stretch('wall north end', 38.4, 68.2, [false, true]);
  stretch('wall south', -38.4, -8.4, [false, false]);
  stretch('wall south middle', -68, -38.4, [false, false]);
  stretch('wall south end', -97.4, -68, [true, false]);

  // ---- on the square ----
  P.part('name', { near: 160, close: 14 }, (g) => {
    g.at(-13.5, 0, 9.6, 8, 1, (g) => {
      g.ink('granite', 0x7a6e64, { age: 0.2, glow: 0.8 }).box(0, 0, 0, 5.6, 0.35, 1.1).box(0, 0.35, 0, 5, 1.5, 0.5);
      P.sign(g.move(0, 0.55, 0.26), ['ประตูท่าแพ', 'THA PHAE GATE'], 4.4, 1.1, { back: 0x6a5e54, ink: 0xf0dcae, night: 0.4 });
    });
    // two stones that tell the story of the gate
    for (const x of [12, 15]) g.at(x, 0, 6.6, -6, 1, (g) => g.ink('granite', 0x8a8076, { age: 0.3 }).box(0, 0, 0, 1.3, 0.9, 0.8, { top: [0.96, 0.4] })); // prettier-ignore
  });
  const seats = TREES.filter(([, , k]) => k !== 'shower' && k !== 'trumpet').concat([[-0.3, 38.3], [22.4, 26.4], [-37.8, 38.6]]); // prettier-ignore
  P.copies('seats round the trees', { near: 70, far: 500, solid: true }, (g) => { const n = g.sides(18, 8); g.ink('bricks', 0x866250, { age: 0.4 }).round([[1.75, 0], [1.75, 0.38]], n).ink('granite', 0xbcb2a2, { age: 0.3 }).round([[1.75, 0.38], [1.85, 0.4], [1.85, 0.47], [1.3, 0.47], [1.3, 0.4]], n).ink('lawn', 0x5a6a30, { p: 0.4 }).round([[1.32, 0.38], [0, 0.42]], n); }, seats.map(([x, z]) => [x, 0, z])); // prettier-ignore
  for (const [x, z, k, h] of TREES) P.tree(k, x, z, h, { wide: 5, lamp: 9 });
  P.part('beds', { near: 90 }, (g) => {
    for (const s of [-1, 1]) hedge(g, [[s * 10, 3.6], [s * 36, 3.6]], 0.7, 0.55, 0x4a6a2c, 0.5); // prettier-ignore
    hedge(g, [[-94, 3.6], [-40, 3.6]], 0.7, 0.55, 0x4a6a2c, 0.3); // prettier-ignore
    hedge(g, [[40, 3.6], [66, 3.6]], 0.7, 0.55, 0x4a6a2c, 0.3); // prettier-ignore
    for (const [x, z, a] of [[30, 16, 0], [42, 16, 0], [64, 16, 0], [-31, 16, 0], [-46, 16, 0], [-20, 31, 20], [14, 33, -30]]) g.at(x, 0.06, z, a, 1, (g) => bench(g, 1.9, 'granite', 0xb0a698)); // prettier-ignore
    // rails where the square ends at the water
    for (const [a, b] of [
      [
        [74.6, 3.6],
        [74.6, 27.6],
      ],
      [
        [-108.2, 5],
        [-107.4, 12],
      ],
      [
        [-107.4, 12],
        [-108.4, 20],
      ],
    ]) {
      // prettier-ignore
      const l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 2.2); // prettier-ignore
      g.ink('metal', 0x3a3a34, { age: 0.3 });
      for (const y of [0.45, 0.95]) g.beam([a[0], y, a[1]], [b[0], y, b[1]], 0.06);
      for (let i = 0; i <= n; i++) g.box(a[0] + ((b[0] - a[0]) * i) / n, 0, a[1] + ((b[1] - a[1]) * i) / n, 0.1, 1.05, 0.1);
    }
  });
  // the row of shops within the wall, whose upper floors look over it: old wooden ones between houses of concrete
  const ROW = [['wood', 0x7a5638, 2], ['wood', 0x6c4a30, 2], ['modern', 0xe2dccb, 3], ['sino', 0xe6cf9c, 2], ['wood', 0x84603e, 2], ['modern', 0xcfd6d0, 3], ['modern', 0xe8d8c4, 2], ['wood', 0x6f5034, 2], ['sino', 0xd9b79a, 2], ['modern', 0xdad6cc, 3]]; // prettier-ignore
  for (const half of [0, 1])
    P.part('shops within the wall ' + half, { near: 110, close: 14 }, function* (g) {
      for (let i = half * 5; i < half * 5 + 5; i++) {
        const [style, colour, floors] = ROW[i];
        g.at(13 + i * 5, 0.05, -24 - (i % 3) * 0.3, 0, 1, (g) => shophouse(g, { w: 5, d: 12, style, colour, floors, seed: i + 2, age: 0.5, roofColour: 0x8a5a44, goods: i % 2 === 0 })); // prettier-ignore
        yield;
      }
    });
  // the evening's stalls at the south end
  P.part('stalls', { near: 90 }, (g) => {
    const goods = ['fruit', 'food', 'cloth', 'food', 'flowers', 'fruit'];
    goods.forEach((k, i) => g.at(-66 - i * 5.2, 0.06, 26.2 + (i % 2) * 0.3, 176 + i, 1, (g) => stall(g, 2, { goods: k, seed: i + 3 }))); // prettier-ignore
  });

  // ---- lanterns before the wall, banners at the gate, flags along the road ----
  const lines = [-1, 1].flatMap((s) => [0, 1, 2, 3, 4].map((i) => [[s * (11 + i * 4.6), 5.2, 2.2], [s * (11 + i * 4.6), 3.9, 14.4]])); // prettier-ignore
  const strings = lanternStrings(P, 'lanterns', lines, { every: 1.25, sag: 0.45 });
  P.part('lantern frames', { near: 90, solid: false }, (g) => {
    strings(g);
    g.ink('bamboo', undefined, { age: 0.4 });
    for (const s of [-1, 1]) {
      g.beam([s * 10.4, 3.95, 14.4], [s * 30, 3.95, 14.4], 0.08);
      for (const i of [0, 2, 4]) g.at(s * (11 + i * 4.6), 0, 14.4, 0, 1, (g) => g.tube([[0, 0, 0, 0.05], [0, 4.05, 0, 0.04]], 6)); // prettier-ignore
    }
  });
  P.copies('banners', { near: 80, far: 500 }, (g) => tung(g, 7.6, 0.5, COPY), [-1, 1].flatMap((s) => [0, 1].map((i) => [s * (9.4 + i * 1.8), 0, 5.4, s * 10, 1 - i * 0.08, [0xe8b84a, 0xf0ece0][i]]))); // prettier-ignore
  P.copies('flags', { near: 60, far: 400 }, (g) => flag(g, 6, 1.5, [[0xc02a2a, 1], [0xf4f0e8, 1], [0x2a3a7a, 2], [0xf4f0e8, 1], [0xc02a2a, 1]]), [34, 44, 54, 64].map((x) => [x, 0, 28.6, -20])); // prettier-ignore
  const posts = [[14, 16.4], [-14, 16.4], [36, 17.2], [48, 17.2], [66, 16], [-30, 26], [-46, 28], [-62, 16], [-78, 24], [-95, 12], [-18, 42], [8, 36.5], [66, 27], [-8, -5.2], [8, -5.2]]; // prettier-ignore
  for (const [x, z] of posts) P.lamp(x, 3.8, z, 0.42, 0xffdcb0);
  P.copies('lamp posts', { near: 60, far: 500 }, (g) => lampPost(g, 3.8, { style: 'lantern', colour: 0x2e2a26 }), posts.map(([x, z]) => [x, 0, z])); // prettier-ignore
  // lamps in the grass that light the wall
  const spots = [14, 24, 34, 46, 58, -14, -24, -34, -46, -58, -70, -82, -94].map((x) => [x, 0, 4.4]);
  P.copies('floodlights', { near: 30, far: 90 }, (g) => g.ink('metal', 0x2a2c2e).box(0, 0, 0, 0.36, 0.3, 0.2).ink('lamp', 0xffd090).box(0, 0.06, -0.11, 0.3, 0.2, 0.02), spots); // prettier-ignore
  for (const [x, , z] of spots) P.lamp(x, 1, z - 1, 0.24, 0xffbe7c, { spark: false });
  fountains(P, [[91, -0.55, 14.9, 1.1], [-131, -1.5, 11.4, 1]]); // prettier-ignore

  pigeons(P, -13, 21, 7);
  life(P);
}

// ---- the pigeons of the square: they pick at the ground, and now and then all go up, wheel once over the gate and come down again ----
const FLOCK = 34,
  EVERY = 64, // seconds from one flight to the next
  ALOFT = 11; // how long it lasts
function pigeons(P, X, Z, R) {
  const r = dice(77), birds = Array.from({ length: FLOCK }, () => { const a = r() * 2 * PI, d = R * r() ** 0.6; return { x: X + sin(a) * d, z: Z + cos(a) * d, turn: r() * 360, late: r() * 1.2, wide: 0.75 + r() * 0.5, seed: r() * 9, colour: [0x8d939c, 0x6a6e78, 0xb0aca6, 0xe4e4e2][(r() * 4) | 0] }; }); // prettier-ignore
  const body = (g) => {
    g.ink('plain', COPY).ball(0, 0.13, 0, 0.055, 0.06, 0.11, 7).ball(0, 0.235, 0.105, 0.032, 0.036, 0.04, 6);
    g.tube([[0, 0.16, 0.07, 0.045], [0, 0.23, 0.1, 0.03]], 5).quad([-0.03, 0.12, -0.09], [0.03, 0.12, -0.09], [0.045, 0.1, -0.22], [-0.045, 0.1, -0.22]); // prettier-ignore
  };
  const stand = P.copies('pigeons', { near: 24, far: 90 }, (g) => (body(g), g.ink('plain', 0xb05a4a).both((g) => g.box(0.02, 0, 0.01, 0.01, 0.08, 0.01))), birds.map((b) => [b.x, 0.12, b.z, b.turn, 1, b.colour])); // prettier-ignore
  // with wings held up in a V: squashing the bird makes them beat
  const fly = P.copies('pigeons in the air', { near: 40, far: 260 }, (g) => { body(g); g.ink('plain', COPY).both((g) => { const W = [[0.03, 0.16, 0.07], [0.03, 0.16, -0.06], [0.33, 0.33, -0.1], [0.24, 0.29, 0.05]]; g.quad(...W).quad(...[...W].reverse()); }); }, birds.map((b) => [b.x, 0, b.z, 0, 0, b.colour])); // prettier-ignore
  let was = -1;
  P.tick((dt, eye, time, hour = 12) => {
    if (hypot(eye.x - X, eye.z - Z) > 200) return;
    // after dark they sleep under the eaves of the town
    const day = hour > 5.8 && hour < 18.6;
    const t = time % EVERY, up = day && t < ALOFT + 2, now = up ? 1 : day ? 0 : -2; // prettier-ignore
    if (!up && was === now) return;
    was = now;
    birds.forEach((b, i) => {
      const u = (t - b.late) / (ALOFT - 1.2), on = up && u > 0 && u < 1; // prettier-ignore
      stand.set(i, [b.x, 0.12, b.z, b.turn, on || !day ? 0 : 1, b.colour]);
      if (!on) return fly.set(i, [b.x, -2, b.z, 0, 0, b.colour]);
      // one round over the square, further out and higher in the middle of the flight
      const lift = sin(u * PI), a = u * 2 * PI + 0.4, q = 17 * b.wide * lift, x = b.x + (1 - cos(a)) * q * 0.9, z = b.z + sin(a) * q * 0.7, y = 0.1 + lift * (8 + b.wide * 4) + sin(time * 2 + b.seed) * 0.3 * lift; // prettier-ignore
      const e = 0.01, l2 = sin((u + e) * PI), a2 = (u + e) * 2 * PI + 0.4, q2 = 17 * b.wide * l2, dx = b.x + (1 - cos(a2)) * q2 * 0.9 - x, dz = b.z + sin(a2) * q2 * 0.7 - z; // prettier-ignore
      fly.set(i, [x, y, z, (Math.atan2(dx, dz) * 180) / PI, [1.1, 0.35 + 1.1 * (0.5 + 0.5 * sin(time * 38 + b.seed * 7)), 1.1], b.colour]); // prettier-ignore
    });
  });
}

function life(P) {
  // rings of people on the square: on the evenings of Yi Peng they have a lantern between them (js/th/lanna/yipeng.js)
  const rings = [[-6, 30, 4], [9, 28, 3], [-19, 22, 4], [17, 20, 3], [-28, 31, 4], [24, 12, 3], [-34, 12, 4], [-1, 33, 3], [-44, 24, 4], [38, 19, 4], [-9, 37, 4], [4, 24, 4]]; // prettier-ignore
  // each stands at arm's length from the lantern and looks at it
  for (const [x, z, n] of rings)
    for (let i = 0; i < n; i++) {
      const a = ((i + (x * 0.37) % 1) / n) * 2 * PI; // prettier-ignore
      P.crowd(x + sin(a) * 0.78, z + cos(a) * 0.78, 1, 0.04, { turn: (a * 180) / PI + 180 });
    }
  // little oil lamps along the foot of the wall and on its teeth, round the star, on the seats
  const lamps = [];
  for (const s of [-1, 1]) {
    for (let x = 3.4; x < 97; x += 0.62) if (s < 0 || x < 68) lamps.push([s * x, x < 8.6 ? 0.52 : 0.42, x < 8.6 ? 3.15 : 2.42]); // on the plinth
    for (let x = 9.2; x < 97; x += 1.65) if (s < 0 || x < 68) lamps.push([s * x, 4.4 + 0.24, 2.1]);
  }
  for (const [r, n] of [[13.2, 110], [10.05, 84]]) for (const [x, z] of circle(r, n, 0, 19.5)) if (Math.abs(x) > 1.6) lamps.push([x, 0.14, z]); // prettier-ignore
  // that evening the square is full, but for the star with its ring of lamps and the way through the gate
  const crowd = [], r = dice(1296); // prettier-ignore
  for (let i = 0; i < 74; i++) {
    const x = -62 + r() * 122, z = 6 + r() * 36; // prettier-ignore
    if (hypot(x, z - 19.5) < 14.6 || (Math.abs(x) < 3 && z < 10)) continue;
    crowd.push([x, z, 3 + ((r() * 4) | 0), 1 + r() * 0.9]);
  }
  P.festival({ lamps, rings, crowd });
  P.crowd(-13, 27, 6, 3, { turn: 170 });
  P.crowd(3, 14, 5, 3);
  P.crowd(26, 21, 4, 2.4);
  P.crowd(52, 14, 4, 3);
  P.crowd(-76, 23.4, 9, 4.5);
  P.crowd(-42, 22, 5, 3);
  P.crowd(-2, 32, 4, 2.6);
  P.walk([[0, -12], [0, 8], [-9, 16], [-12, 36], [-15, 44]], { width: 3, perMetre: 0.14 }); // prettier-ignore
  P.walk([[72, 17], [28, 16], [8, 20], [-16, 14], [-60, 14], [-98, 16]], { width: 4, perMetre: 0.07 }); // prettier-ignore
  P.seat([[29.6, 0.52, 16.1, 0], [42.4, 0.52, 16.1, 0], [-31.3, 0.52, 16.1, 0], [-45.7, 0.52, 16.1, 0], [-57.8, 0.5, 22, 0], [-59.4, 0.5, 20.4, -90], [47.5, 0.5, 23.2, 180], [58.3, 0.5, 24.2, -100]]); // prettier-ignore
  P.sound('market', -76, 1.5, 25, { r: 32 });
  P.sound('water', 90, 0, 15, { r: 24 });
  P.sound('birds', -60, 8, 18, { r: 45 });
  P.sound('pigeons', -13, 1, 21, { r: 30 });
  P.point({ id: 'gate', name: 'Tha Phae Gate', local: 'ประตูท่าแพ', x: 0, z: 9, r: 6, kind: 'view', about: { en: 'The landing of rafts, tha phae, lay a kilometre to the east on the river Ping, where traders came in by water. The gate first bore the name of a village, Chiang Rueak; what stands here was built up again in 1985 and 1986.', th: 'ท่าแพอยู่ห่างออกไปทางตะวันออกราวหนึ่งกิโลเมตรริมแม่น้ำปิง เป็นที่พ่อค้าขึ้นจากเรือ เดิมประตูนี้ชื่อเชียงเรือกตามชื่อหมู่บ้าน ที่เห็นอยู่สร้างขึ้นใหม่ในช่วง พ.ศ. 2528–2529' } }); // prettier-ignore
  P.point({ id: 'pigeons', name: 'The pigeons', local: 'นกพิราบ', x: -13, z: 21, r: 5, kind: 'view', about: { en: 'They have lived here as long as anybody sells corn. The town asks people not to feed them any more.', th: 'อยู่กันมานานเท่าที่มีคนขายข้าวโพด ปัจจุบันทางเมืองขอความร่วมมืองดให้อาหาร' } }); // prettier-ignore
  P.point({ id: 'stalls', name: 'Evening stalls', local: 'ร้านริมคูเมือง', x: -78, z: 23, r: 5, kind: 'food', about: { en: 'Sticky rice, sai ua sausage, mango. On Sundays the market runs from here all the way down Ratchadamnoen Road.', th: 'ข้าวเหนียว ไส้อั่ว มะม่วง วันอาทิตย์มีถนนคนเดินจากตรงนี้ไปตลอดถนนราชดำเนิน' } }); // prettier-ignore
}

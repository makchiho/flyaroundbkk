// Wat Chalong: the great chedi one can climb, the cross-shaped hall of the honoured abbots, the ordination hall in its yard, salas and trees.
// Relied on: outlines and paths of the open map (the ring of the chedi is taken from the path round it); Wikipedia "Wat Chalong" and the
// published height of about 61 m in three storeys, finished in 2001. Worked out or guessed: widths of the storeys, which outline is which hall.
import { shell, spire, corner, STOREYS, BASE, EDGE } from './pagoda.js';
import { hall, sala, wall, frame, column, offerings, altar } from '../kit/halls.js';
import { roof, pyramid } from '../kit/roof.js';
import { buddha, elephant } from '../kit/figures.js';
import { precinct, gate, sema, bench, bells, belfry, spiritHouse, pot, lampPost } from '../kit/parts.js';
import { stilt, stall } from '../kit/houses.js';
import { square, indented } from '../kit/outline.js';
export { place } from './place.js';
const { PI, sin, cos, round } = Math;
const TURN = -23.5; // the temple lies askew to the north
const R = [cos((TURN * PI) / 180), -sin((TURN * PI) / 180)],
  F = [-R[1], R[0]]; // prettier-ignore to the right and to the front of the frame
const from =
  ([ox, oz]) =>
  (x, z) => [ox + R[0] * x + F[0] * z, oz + R[1] * x + F[1] * z];
const CHEDI = [44.6, -21.4], VIHARN = [-10.2, -33.7], UBOSOT = [94, 9.6], YARD = [91.9, 9.6]; // prettier-ignore

// a venerable monk seated in meditation, cast in bronze and covered with leaves of gold by those who come
function monk(g, h) {
  buddha(g, h, { pose: 'meditation', manner: 'lanna', flame: 0.02, skin: (g, what) => (what === 'eye' || what === 'pupil' ? g.ink('bronze', 0x3a2a18) : what === 'robe' ? g.ink('gold', 0xffe0a8, { glow: 0.8, age: 0.3 }) : g.ink('gold', undefined, { glow: 0.8, age: 0.5 })) }); // prettier-ignore
}
// the hall on a plan like a cross: arms 9 m wide, 31 and 24.6 m from end to end
function cross(g) {
  // floor, walls, width of an arm, thickness of the walls
  const f = 1.1, h = 5, w = 9, t = 0.4, WALL = { mat: 'wash', colour: 0xf6efe2, o: { age: 0.25, glow: 0.7 }, inside: ['paint', 0xf0e2c4, { age: 0.1, glow: 0.3 }] }; // prettier-ignore
  for (const [a, b] of [
    [w, 31],
    [w, 24.6],
  ]) {
    // prettier-ignore
    g.push();
    if (b === 31) g.turn(90);
    g.ink('wash', 0xe8dcc6, { age: 0.4 })
      .box(0, 0, 0, a + 0.8, f - 0.02, b + 0.8, { no: 'yY' })
      .box(0, 0, 0, a + 1.2, 0.35, b + 1.2);
    g.ink('marble', 0xd8cebc).flat([[-a / 2 - 0.4, -b / 2 - 0.4], [a / 2 + 0.4, -b / 2 - 0.4], [a / 2 + 0.4, b / 2 + 0.4], [-a / 2 - 0.4, b / 2 + 0.4]], b === 31 ? f : f - 0.005); // prettier-ignore
    roof(g, {
      w: w + 2.2,
      l: b + 2.4,
      y: f + h - 0.35,
      laps: 3,
      front: 2,
      back: 2,
      field: 0xc0501c,
      border: 'green',
      runs: [2, 2],
    });
    g.pop();
  }
  // arms: to the front, right, back, left
  [12.3, 15.5, 12.3, 15.5].forEach((L, k) => {
    g.push().turn(k * 90);
    const e = L - 2.6, i0 = w / 2 - 0.3, len = e - i0, n = round(len / 2.6), back = k === 2; // prettier-ignore
    if (g.fine) {
      g.both((g) =>
        g.at(i0, f, (e + i0) / 2, 90, 1, (g) => {
          const holes = Array.from({ length: n }, (_, i) => ({ x: ((i + 0.5) / n - 0.5) * len, y: 0.9, w: 1.2, h: 2.3 })); // prettier-ignore
          wall(g, len, h, t, holes, WALL);
          for (const q of holes) g.at(q.x, q.y, 0, 0, 1, (g) => frame(g, q.w, q.h, { crown: 'flame', leaves: 'open', t }));
        }),
      );
      g.at(0, f, e, 0, 1, (g) => {
        wall(g, w - 0.6, h, t, back ? [] : [{ x: 0, y: 0, w: 2, h: 3.3 }], WALL);
        if (!back) frame(g, 2, 3.3, { crown: 'spire', leaves: 'open', t, sill: false });
      });
      for (const s of [-1, 1]) for (const z of [e + 2.2]) for (const x of [1.35, w / 2 - 0.4]) g.at(s * x, f, z, 0, 1, (g) => column(g, 0.24, x > 2 ? h - 0.6 : h + 0.4, { kind: 'redent', mat: 'wash' })); // prettier-ignore
      g.both((g) =>
        g.at(w * 0.27, f, w * 0.4, 0, 1, (g) => column(g, 0.3, h + 1.6, { mat: 'lacquer', colour: 0x8a1c14, kind: 'round' })),
      );
    } else {
      g.ink('wash', 0xf6efe2, { glow: 0.7 }).both((g) =>
        g.quad([w / 2 - 0.3, f, e], [w / 2 - 0.3, f, w / 2], [w / 2 - 0.3, f + h, w / 2], [w / 2 - 0.3, f + h, e]),
      );
      g.quad([-w / 2 + 0.3, f, e], [w / 2 - 0.3, f, e], [w / 2 - 0.3, f + h, e], [-w / 2 + 0.3, f + h, e]);
      g.ink('room', 0x6a3a24).quad([-1, f, e + 0.02], [1, f, e + 0.02], [1, f + 3.3, e + 0.02], [-1, f + 3.3, e + 0.02]);
    }
    if (!back) { g.ink('granite', undefined, { age: 0.3 }); for (let i = 0; i < 6; i++) g.box(0, 0, L + 0.4 + 0.9 - i * 0.15, 3.4, ((i + 1) * f) / 7, 1.8 - i * 0.3, { no: 'z' }); } // prettier-ignore
    g.pop();
  });
  // over the crossing a crown in three tiers and a gilded spire
  const y = f + h + 5.1;
  pyramid(g, 6.4, 6.4, y, 1.6, 3.6, 3.6, { field: 0xc0501c });
  g.ink('wash', 0xf6efe2, { glow: 0.7 }).box(0, y + 1.5, 0, 3.4, 1.1, 3.4, { no: 'yY' });
  pyramid(g, 4.6, 4.6, y + 2.5, 1.2, 2.2, 2.2, { field: 0xc0501c });
  g.ink('gold', undefined, { glow: 0.9 }).push().move(0, y + 3.6, 0).loft([[1.2, 0], [1.2, 0.4], [0.95, 0.6], [1, 0.9], [0.8, 1.7], [0.6, 2.4], [0.7, 2.5], [0.4, 2.8]], g.fine ? indented(2, 2, 0.13) : square(2)).round([[0.36, 2.8], [0.4, 3], [0.26, 3.4], [0.29, 3.6], [0.16, 4.2], [0.05, 6], [0.09, 6.1], [0, 7]], g.sides(12, 5)).pop(); // prettier-ignore
  if (!g.fine) return;
  // a ceiling of red and gold where the arms meet, and the three images before the back wall
  g.ink('lacquer', 0x7a1f14).quad([-3.4, f + h + 1.5, 3.4], [-3.4, f + h + 1.5, -3.4], [3.4, f + h + 1.5, -3.4], [3.4, f + h + 1.5, 3.4], { ao: 0.7 }); // prettier-ignore
}
export function build(P) {
  const y = P.ground;
  P.flood(0xffd49a, 0.9, 40);
  const at = (g, [x, z], f, turn = 0) => g.at(x, y(x, z), z, TURN + turn, 1, f);

  // On a phone what is smaller than a hand is left out of the houses, but for whoever stands right before one; and of the chedi, whose storeys
  // lie round whoever is inside, and of the hall of the abbots the finest shape is never made
  const lean = (f) => (P.small ? (g) => (g.fine && !g.close && (g.small = 0.2), f(g)) : f);

  // ---- the great chedi ----
  const c = from(CHEDI);
  P.part('chedi spire', { near: 500, close: 60 }, (g) => at(g, CHEDI, spire));
  const corners = [];
  STOREYS.forEach(([a, f, h], k) => { for (const [i, j] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { const e = a - 0.35, [x, z] = c(i * e, j * e); corners.push([x, y(...CHEDI) + f + h + 0.6, z, TURN, [6.6, 5.6, 5][k]]); } }); // prettier-ignore
  for (const [i, j] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { const [x, z] = c(i * (EDGE - 0.6), j * (EDGE - 0.6)); corners.push([x, y(...CHEDI) + BASE, z, TURN, 5.4]); } // prettier-ignore
  // every storey a part of its own, for one stands before one of them at a time
  for (let side = 0; side < 4; side++)
    P.part(
      `chedi storey 1, ${side + 1}`,
      { near: 260, close: P.small ? 0 : 5 },
      lean((g) => at(g, CHEDI, (g) => shell(g, 0, side))),
    );
  for (const only of [1, 2])
    P.part(
      `chedi storey ${only + 1}`,
      { near: 260, close: P.small ? 0 : 1.6 },
      lean((g) => at(g, CHEDI, (g) => shell(g, only))),
    );
  P.copies('small spire', { near: 16, close: 3, far: 400 }, corner, corners);
  for (const only of [0, 1, 2])
    P.part(`chedi room ${only + 1}`, { near: [40, 14, 14][only], close: [5, 3, 3][only] }, (g) => {
      if (!g.fine) return;
      at(g, CHEDI, (g) => {
        const slab = (y, a, hole, o, thick) => { const [x0, x1, z0, z1] = hole; g.ink(...o); for (const [p, q, r, s] of [[-a, a, z1, a], [-a, a, -a, z0], [-a, x0, z0, z1], [x1, a, z0, z1]]) g.flat([[p, r], [q, r], [q, s], [p, s]], y); g.ink('stencil', 0x6a1812); for (const [p, q, r, s] of [[-a, a, z1, a], [-a, a, -a, z0], [-a, x0, z0, z1], [x1, a, z0, z1]]) g.flat([[p, r], [q, r], [q, s], [p, s]], y - thick, { down: true, ao: 0.8 }); g.ink('paint', 0xe8dcc4); g.quad([x0, y - thick, z1], [x1, y - thick, z1], [x1, y, z1], [x0, y, z1], { E: false }).quad([x1, y - thick, z0], [x0, y - thick, z0], [x0, y, z0], [x1, y, z0], { E: false }); }; // prettier-ignore
        const MARBLE = ['marble', 0xe0d8c8, {}], Y = STOREYS.map((q) => q[1]); // prettier-ignore
        const [ground, first, second] = [0, 1, 2].map((k) => k === only);
        if (ground) g.ink('marble', 0xd8ccb8).flat([[-8.2, -8.2], [8.2, -8.2], [8.2, 8.2], [-8.2, 8.2]], Y[0] + 0.02); // prettier-ignore
        const A = [-4.4, 4.8, -6.35, -4.95],
          B = [-3.2, 3.6, -4.65, -3.3]; // prettier-ignore the openings over the two stairs
        if (ground) slab(Y[1] + 0.02, 8.14, A, MARBLE, 0.68);
        if (first) slab(Y[2] + 0.02, 6.54, B, MARBLE, 0.64);
        // a gilded moulding where wall and ceiling meet
        for (const [q, y1] of [[8.1, Y[1] - 0.66], [6.5, Y[2] - 0.62]].slice(only, only + 1)) g.ring(4, (g) => g.ink('gold').box(0, y1 - 0.26, q - 0.07, q * 2, 0.26, 0.14, { no: 'z', under: true }).box(0, y1 - 0.12, q - 0.17, q * 2 - 0.2, 0.12, 0.12, { under: true })); // prettier-ignore
        if (second) g.ink('paint', 0xf4ead4).flat([[-5, -5], [5, -5], [5, 5], [-5, 5]], Y[2] + 4.6, { down: true, ao: 0.6 }); // prettier-ignore
        // a ring of small lamps hangs in every room, and candles burn before the images
        const ring = (x, y1, z, r, drop, n = 12) => {
          const at = (i, k = 1) => [x + r * k * Math.cos((i / n) * 2 * Math.PI), z + r * k * Math.sin((i / n) * 2 * Math.PI)];
          g.solid(false).ink('gold').tube(Array.from({ length: n + 1 }, (_, i) => [at(i)[0], y1, at(i)[1], 0.035]), 5, { caps: false }).tube([[x, y1 + drop, z, 0.02], [x, y1 + 0.5, z, 0.03]], 5); // prettier-ignore
          for (let i = 0; i < n; i++) { const [a, b] = at(i); if (i % 3 === 0) g.ink('gold').beam([a, y1, b], [x, y1 + 0.55, z], 0.025); g.ink('lamp', 0xffd9a0, { p: 1 }).ball(a, y1 + 0.13, b, 0.07, 0.11, 0.07, 7); } // prettier-ignore
          g.ink('lamp', 0xffc880, { p: 1 })
            .ball(x, y1 + 0.3, z, 0.2, 0.17, 0.2, 10)
            .solid(true);
        };
        if (ground) ring(0, Y[0] + 4.7, 2.6, 1.3, 1.2);
        if (first) ring(0, Y[1] + 3.6, 1.2, 1, 1.2, 10);
        if (second) ring(0, Y[2] + 4.05, 0.6, 1.25, 0.6, 10);
        const candles = (x0, x1, y1, z, n) => { g.solid(false); for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * i) / (n - 1), h = 0.16 + 0.05 * ((i * 7) % 3); g.ink('plain', 0xf4d890, { glow: 0.5 }).box(x, y1, z, 0.035, h, 0.035).ink('lamp', 0xffb850, { p: 1 }).ball(x, y1 + h + 0.035, z, 0.017, 0.04, 0.017, 5); } g.solid(true); }; // prettier-ignore
        if (ground) candles(-2, 2, Y[0] + 0.9, 2.02, 15);
        if (first) candles(-2.4, 2.4, Y[1] + 0.7, 2.5, 13);
        if (second) candles(-0.9, 0.9, Y[2] + 1.1, 1.72, 7);
        // stairs along the back wall, the second the other way
        const flight = (x0, x1, z, w, y0, y1) => {
          const n = round((y1 - y0) / 0.175), d = (x1 - x0) / n; // prettier-ignore
          g.ink('granite', 0xb0a294);
          for (let i = 0; i < n; i++) g.box(x0 + d * (i + 0.5), y0, z, Math.abs(d), ((i + 1) * (y1 - y0)) / n, w, { no: 'y' });
          g.ink('teak', 0x6a3a22).beam([x0, y0 + 1, z + w / 2 + 0.05], [x1, y1 + 1, z + w / 2 + 0.05], 0.08);
          for (let i = 0; i <= n; i += 4) g.box(x0 + d * i, y0 + (i * (y1 - y0)) / n, z + w / 2 + 0.05, 0.06, 1, 0.06);
        };
        if (ground) flight(-6.2, 4.8, -5.65, 1.3, Y[0] + 0.02, Y[1] + 0.02);
        if (first) flight(5.2, -3.2, -4, 1.2, Y[1] + 0.02, Y[2] + 0.02);
        // rails round the openings above
        for (const [[x0, x1, , z1], Y1] of [[A, Y[1]], [B, Y[2]]].slice(only, only + 1)) { g.ink('teak', 0x6a3a22).box((x0 + x1) / 2, Y1 + 0.95, z1 + 0.06, x1 - x0, 0.08, 0.08, { under: true }); for (let i = 0; i <= 8; i++) g.box(x0 + ((x1 - x0) * i) / 8, Y1, z1 + 0.06, 0.06, 0.95, 0.06); } // prettier-ignore
        if (ground) {
          // pillars of red and gold on the first floor
          for (const x of [-3.9, 3.9]) for (const z of [-2.8, 4]) g.at(x, Y[0], z, 0, 1, (g) => column(g, 0.36, 6.2, { mat: 'lacquer', colour: 0x8a1c14, kind: 'round' })); // prettier-ignore
          // images of gold: a great one in the middle, a row along the walls in many postures
          g.ink('lacquer', 0x7a1f18, { age: 0.1 })
            .box(0, Y[0], 0.4, 4.6, 0.9, 3.4)
            .box(0, Y[0] + 0.9, 0.2, 3.6, 0.5, 2.6);
          g.at(0, Y[0] + 1.4, 0.2, 0, 1, (g) => buddha(g, 2.1, { skin: 'gold', base: 0.26 }));
          g.at(0, Y[0] + 0.9, 1.75, 0, 1, (g) => offerings(g, 3.2));
        }
        // the second floor: a reclining image
        if (first)
      g.at(0, Y[1], 3.2, 0, 1, (g) => { g.ink('lacquer', 0x7a1f18).box(0, 0, 0, 6.2, 0.7, 1.6); g.at(0, 0.7, 0, 0, 1, (g) => buddha(g, 5.2, { pose: 'reclining', skin: 'gold' })); }); // prettier-ignore
        // the third floor: the relic under glass in a chedi of its own
        if (second)
          g.at(0, Y[2], 0.6, 0, 1, (g) => {
            g.ink('marble', 0xf0ece2).courses(square(2.6), [
              [0, 0],
              [0, 0.3],
              [-0.15, 0.35],
              [-0.15, 0.9],
              [0, 1],
              [0, 1.1],
            ]);
            g.ink('gold').loft([[0.8, 1.1], [0.8, 1.25], [0.6, 1.35]], square(2)).loft([[0.62, 2.3], [0.7, 2.4], [0.5, 2.6], [0.3, 2.9], [0.12, 3.3], [0, 4]], indented(2, 2, 0.13)); // prettier-ignore
            // an open case: four gilded posts, two rails, and in it on a cushion the small chedi that holds the relic
            g.ink('gold').both((g) => { for (const z of [-0.48, 0.48]) g.box(0.48, 1.35, z, 0.07, 0.97, 0.07, { no: 'yY' }); }); // prettier-ignore
            g.ring(4, (g) => g.box(0, 2.2, 0.48, 1, 0.1, 0.05, { under: true }).box(0, 1.35, 0.48, 1, 0.05, 0.05));
            g.ink('cloth', 0x9a2a20).box(0, 1.35, 0, 0.55, 0.1, 0.55).ink('gold').at(0, 1.45, 0, 0, 0.72, corner);
          });
      });
    });

  // the images along its walls: near by only the row one stands before
  const poses = ['standing', 'meditation', 'standing', 'earth'];
  for (const s of [-1, 1])
    for (const [i, z] of [-2.6, 1.4, 5].entries())
      P.part(`chedi image ${(s > 0 ? 3 : 0) + i + 1}`, { near: 22, close: 2 }, (g) => {
        if (!g.fine) return;
        const [x, Z] = c(s * 7.3, z), pose = poses[(i + (s > 0 ? 0 : 1)) % 4]; // prettier-ignore
        g.at(x, y(...CHEDI) + BASE, Z, TURN - s * 90, 1, (g) => { g.ink('lacquer', 0x7a1f18).box(0, 0, 0, 1.5, 0.8, 1.1); g.at(0, 0.8, 0, 0, 1, (g) => buddha(g, i % 2 ? 1.2 : 2.1, { pose, skin: 'gold', base: 0.16 })); }); // prettier-ignore
      });

  // ---- the hall of the abbots ----
  const v = from(VIHARN);
  P.part(
    'viharn',
    { near: 180, close: P.small ? 0 : 5 },
    lean((g) => at(g, VIHARN, cross)),
  );
  P.part('the abbots', { near: 26, close: 3 }, (g) => {
    if (!g.fine) return;
    at(g, VIHARN, (g) => {
      g.ink('lacquer', 0x7a1f18, { age: 0.15 }).box(0, 1.1, -7.6, 6.6, 0.8, 3).box(0, 1.9, -8, 6, 0.6, 2);
      for (const [x, h] of [[0, 1.55], [-2, 1.35], [2, 1.35]]) g.at(x, 2.5, -8, 0, 1, (g) => { g.ink('gold').box(0, 0, 0, h * 1.1, 0.16, h * 0.8); g.at(0, 0.16, 0, 0, 1, (g) => monk(g, h)); }); // prettier-ignore
      g.at(0, 1.9, -6.5, 0, 1, (g) => offerings(g, 4.6));
      g.ink('cloth', 0x9a2a20).flat([[-2.2, -5.4], [2.2, -5.4], [2.2, 7], [-2.2, 7]], 1.13); // prettier-ignore
    });
  });

  // ---- the ordination hall in its yard ----
  const u = from(UBOSOT), q = from(YARD); // prettier-ignore
  P.part(
    'ubosot',
    { near: 180, close: 8 },
    lean(function* (g) {
      g.push().move(UBOSOT[0], y(...UBOSOT), UBOSOT[1]).turn(TURN); // prettier-ignore
      hall(g, { style: 'central', w: 15, l: 18.6, floor: 1.2, wall: 5.2, bays: 5, porch: [1, 1], colonnade: true, walk: 2.2, aisles: 2, front: 2, back: 1, steps: 3.4, roof: { laps: 3, front: 1, back: 1, field: 0x2f6a45, border: 'yellow' } }); // prettier-ignore
      yield;
      g.pop();
    }),
  );
  P.part('yard', { near: 220, close: 26 }, (g) => {
    const ring = [[-16.5, 16.5], [16.5, 16.5], [16.5, -16.5], [-16.5, -16.5]].map((p) => q(...p)); // prettier-ignore
    precinct(P, g, ring, {
      h: 1.3,
      t: 0.35,
      close: true,
      posts: 3.3,
      gaps: [
        [14.6, 18.4],
        [80.6, 84.4],
      ],
    });
    for (const [a, z] of [[0, 16.5], [180, -16.5]]) { const [x, w] = q(0, z); g.at(x, y(x, w), w, TURN + a, 1, (g) => gate(g, 2.6, 6.4, { kind: 'central', doors: false })); } // prettier-ignore
    for (let i = 0; i < 8; i++) { const [x, z] = [[0, 13.4], [10.6, 13], [10.6, 0], [10.6, -13], [0, -13.4], [-10.6, -13], [-10.6, 0], [-10.6, 13]][i], [X, Z] = u(x + (i % 4 ? 0 : 3.2), z); g.at(X, y(X, Z), Z, TURN, 1, (g) => sema(g, 1.5)); } // prettier-ignore
  });

  // ---- the gate to the road in the south, a wall to each side ----
  P.part(
    'gate',
    { near: 160, close: 10 },
    lean((g) => {
      const [x, z] = [4.9, 23.4]; // on the way that comes up from the road
      g.at(x, y(x, z), z, -17, 1, (g) => {
        // two piers with niches, a lintel with the name, a roof in two laps with a smaller one riding on it, a low door to each side
        g.both((g) => {
          g.ink('wash', 0xf6efe2, { age: 0.45 }).box(3.5, -0.6, 0, 2.1, 1.3, 2.6).box(3.5, 0.7, 0, 1.6, 5.1, 2.1).box(3.5, 4.9, 0, 2, 0.3, 2.5, { under: true }); // prettier-ignore
          g.ink('lacquer', 0x7a1f18).box(3.5, 1.4, 0, 0.9, 2.6, 2.16, { no: 'xX' }).ink('gold').at(3.5, 1.5, 1.09, 0, 1, (g) => g.plate([[-0.36, 0], [0.36, 0], [0.36, 1.5], [0, 2.3], [-0.36, 1.5]], 0, 0.03)); // prettier-ignore
        });
        g.ink('wash', 0xf6efe2, { age: 0.4 }).box(0, 5.2, 0, 8.6, 1.0, 1.9, { under: true });
        g.ink('gold').box(0, 5.12, 0, 8.7, 0.1, 2.0, { under: true });
        for (const a of [0, 180]) g.at(0, 5.72, 0, a, 1, (g) => g.at(0, 0, 0.97, 0, 1, (g) => P.sign(g, ['วัดไชยธาราราม', 'WAT CHALONG'], 4.6, 0.82, { back: 0x7a1f18, ink: 0xf6e2a8, thick: 0.05 }))); // prettier-ignore
        const tiles = { laps: 2, front: 1, back: 1, field: 0xc0501c, border: 'green' };
        g.push().turn(90);
        roof(g, { w: 4.4, l: 10.6, y: 6.1, ...tiles });
        g.pop();
        roof(g, { w: 3.6, l: 5, y: 6.7, laps: 2, front: 0, back: 0, field: 0xc0501c, border: 'green' });
        g.both((g) => {
          g.ink('wash', 0xf0e6d2, { age: 0.75 }).box(9.8, -0.6, 0, 11, 2.1, 0.3).ink('tiles', 0xa8481c, { age: 0.5 }).box(9.8, 1.5, 0, 11.2, 0.16, 0.55, { under: true, top: [1, 0.4] }); // prettier-ignore
          for (let i = 0; i < 4; i++) g.ink('wash', 0xf6efe2, { age: 0.6 }).box(4.7 + i * 3.4, -0.6, 0, 0.5, 2.5, 0.5).at(4.7 + i * 3.4, 1.9, 0, 0, 1, (g) => g.ink('gold').round([[0.2, 0], [0.24, 0.1], [0.12, 0.3], [0.16, 0.42], [0, 0.75]], 8)); // prettier-ignore
        });
      });
    }),
  );

  // ---- smaller halls ----
  P.part('old viharn', { near: 160, close: 9 }, lean((g) => g.at(42.4, y(42.4, 5.4), 5.4, TURN - 90, 1, (g) => hall(g, { style: 'south', w: 7.4, l: 9.6, floor: 0.7, wall: 3.4, bays: 3, porch: [1, 0], aisles: 0, front: 1, steps: 2.2, roof: { laps: 2, front: 1, back: 0 } })))); // prettier-ignore
  P.part(
    'sala by the chedi',
    { near: 130, close: 6 },
    lean((g) => {
      g.at(58.1, y(58.1, -34.1), -34.1, TURN + 90, 1, (g) => { sala(g, { w: 9.4, l: 13, bays: 4, floor: 0.6, wall: 3.6, steps: 3, roof: { field: 0xc0501c } }); for (const x of [-2.8, 2.8]) for (const z of [-3.6, 0, 3.6]) g.at(x, 0.6, z, x > 0 ? -90 : 90, 1, (g) => bench(g, 2.2, 'teak')); }); // prettier-ignore
    }),
  );
  P.part(
    'long sala',
    { near: 130, close: 6 },
    lean((g) => {
      g.at(-42, y(-42, 2.2), 2.2, TURN + 90, 1, (g) => sala(g, { w: 13, l: 25.6, bays: 7, floor: 0.6, wall: 4.2, steps: 4, aisles: 2, roof: { field: 0xb8481c, front: 1, back: 1 } })); // prettier-ignore
    }),
  );
  // what stands on the altars, more than half of all the triangles of a hall: drawn only for those who come to its door
  for (const [name, x, z, turn, w, wall, floor, back, near] of [
    ['ubosot', UBOSOT[0], UBOSOT[1], TURN, 15, 5.2, 1.2, -2.63, 34],
    ['great sala', -26.2, -66.1, TURN + 91.5, 18.4, 5, 0.8, -9.147, 42],
    ['old viharn', 42.4, 5.4, TURN - 90, 7.4, 3.4, 0.7, -2.842, 24],
  ])
    P.part(`altar, ${name}`, { near, close: P.small ? 2.5 : 5 }, (g) => {
      if (g.fine)
        g.at(x, y(x, z), z, turn, 1, (g) =>
          g.at(0, floor, back, 0, 1, (g) => altar(g, w * 0.42, Math.min(wall * 0.62, w * 0.34))),
        );
    });
  P.part('great sala', { near: 160, close: 8 }, lean((g) => g.at(-26.2, y(-26, -66), -66.1, TURN + 90 + 1.5, 1, (g) => hall(g, { style: 'central', w: 18.4, l: 34.6, floor: 0.8, wall: 5, bays: 8, porch: [1, 1], aisles: 2, front: 3, back: 3, steps: 6, roof: { laps: 3, front: 1, back: 1, field: 0xc65a1e } })))); // prettier-ignore
  P.part('museum', { near: 140, close: 8 }, lean((g) => g.at(6.3, y(6.3, -60), -60, TURN + 90 - 1.5, 1, (g) => hall(g, { style: 'central', w: 11.2, l: 16.8, floor: 0.9, wall: 4, bays: 5, porch: [1, 0], aisles: 0, front: 1, steps: 2.6, roof: { laps: 2, front: 1, back: 0, field: 0xc0501c } })))); // prettier-ignore
  P.part('wooden house', { near: 120, close: 8 }, (g) => {
    g.at(17, y(17, -78), -78, TURN + 90, 1, (g) => stilt(g, { style: 'central', w: 7.4, l: 11, h: 1.8, veranda: 2.6, seed: 3 }));
    const [x, z] = v(-2, 21.5);
    g.at(x, y(x, z), z, TURN, 1, (g) => belfry(g, 2.8, 8.4, { style: 'central' }));
  });

  // ---- the oven for firecrackers, a red dome of brick with a mouth ----
  P.part('oven', { near: 120, close: 16 }, (g) => {
    const [x, z] = v(9.6, 17);
    g.at(x, y(x, z), z, TURN - 60, 1, (g) => {
      const n = g.sides(22, 9);
      g.ink('concrete', 0xb8b0a2, { age: 0.5 }).round(
        [
          [2.3, 0],
          [2.3, 0.3],
          [2, 0.34],
        ],
        n,
      );
      g.ink('brick', 0x9a4a34, { p: 0.35, age: 0.7 }).round([[1.75, 0.3], [1.8, 1.2], [1.62, 2.4], [1.2, 3.5], [0.75, 4.3], [0.6, 4.7], [0.62, 5.2], [0.5, 5.2], [0.45, 4.6]], n); // prettier-ignore
      g.ink('plain', 0x14100e).plate(
        [
          [-0.5, 0.35],
          [0.5, 0.35],
          [0.5, 1.35],
          [0.3, 1.75],
          [0, 1.9],
          [-0.3, 1.75],
          [-0.5, 1.35],
        ],
        1.82,
        0.02,
      );
      g.ink('wash', 0xe8dcc6, { age: 0.5 })
        .both((g) => g.box(0.62, 0.3, 1.7, 0.24, 1.4, 0.3))
        .box(0, 1.7, 1.66, 1.5, 0.26, 0.34, { under: true });
      // paper of a thousand crackers before it
      g.solid(false).ink('plain', 0xb8241c);
      if (g.fine) for (let i = 0; i < 60; i++) { const a = i * 2.4, r = 1.2 + ((i * 37) % 20) * 0.08; g.at(r * sin(a) * 0.9, 0.03, 2.4 + r * cos(a) * 0.8, i * 50, 1, (g) => g.quad([-0.05, 0, 0.03], [0.05, 0, 0.03], [0.05, 0.012, -0.03], [-0.05, 0.012, -0.03])); } // prettier-ignore
    });
  });

  // ---- courts, ways, small things ----
  P.part('court', { near: 260, solid: false, cast: false }, (g) => {
    // the whole yard between the halls is paved, worn and patched; the trees stand in beds
    P.paving(g, [[-30, -46], [-44, -66], [-38, -82], [2, -69], [39, -60.5], [70, -40.5], [118, -4], [103, 36], [66, 23], [30, 12], [18, 3], [4, -10], [-16, -14.5]], { mat: 'slabs', colour: 0xa69a88, ink: { age: 0.7 }, lift: 0.03 }); // prettier-ignore
    // from the long sala by the western gate across to the hall of the abbots
    P.paving(g, [[-21, -5], [-33, -9], [-55, -17], [-66, 6], [-34, 19], [-27, 12], [-10, 17], [0, 24], [10, 27], [20, 23], [18, 6], [3, -10], [-16, -14.5]], { mat: 'slabs', colour: 0xa69a88, ink: { age: 0.7 }, lift: 0.028 }); // prettier-ignore
    const o = { mat: 'slabs', colour: 0xc4b8a4, ink: { age: 0.3 }, lift: 0.05 };
    P.paving(g, [[-14.5, -12.4], [14.5, -12.4], [14.5, 17.5], [-14.5, 17.5]].map((p) => c(...p)), o); // prettier-ignore
    P.paving(g, [[-17, -14.5], [17, -14.5], [17, 23.5], [-17, 23.5]].map((p) => v(...p)), o); // prettier-ignore
    P.paving(g, [[-16.3, -16.3], [16.3, -16.3], [16.3, 16.3], [-16.3, 16.3]].map((p) => q(...p)), { ...o, colour: 0xb8a890 }); // prettier-ignore
    const way = (L, w = 4) => P.path(g, L, w, { mat: 'slabs', colour: 0xb4a894, edge: 0.1, lift: 0.055 });
    way([
      [8, -14],
      [13, -24],
      [28, -17.7],
    ]);
    way(
      [
        [13, -24],
        [23.7, -44.4],
        [23, -54],
        [33, -71],
      ],
      3,
    );
    way([
      [51.9, -7.3],
      [68, -0.3],
      [75, 2.7],
    ]);
    way([
      [70.4, 13.6],
      [64, 29],
    ]);
    way(
      [
        [-4, -10],
        [6, -8],
        [22, 2],
        [34, 8],
      ],
      3.4,
    );
  });
  const posts = [
    c(-13.6, 16),
    c(13.6, 16),
    c(13.4, -11.6),
    c(-13.4, -11.6),
    v(-9, 17),
    v(9, 14),
    v(15, 22),
    [68, 4],
    [66, 24],
    [24, -48],
    [28, 4],
    [-22, -10],
  ];
  // each heap of small things a part of its own: by the hall, by the chedi, in the yard
  const HEAPS = [VIHARN, CHEDI, [66, -8]], heap = (x, z) => HEAPS.map(([a, b]) => Math.hypot(x - a, z - b)).reduce((m, d, i, D) => (d < D[m] ? i : m), 0); // prettier-ignore
  for (const mine of [0, 1, 2])
    P.part(`small things ${mine + 1}`, { near: 70, close: P.small ? 3 : 7 }, (all) => {
      const g = { at: (x, h, z, ...r) => (heap(x, z) === mine ? all.at(x, h, z, ...r) : all) };
      for (const [x, z] of posts) g.at(x, y(x, z), z, 0, 1, (g) => lampPost(g, 3.4));
      // two elephants before the chedi, jars of lotus, bells to strike, a house for the spirits
      for (const s of [-1, 1]) { const [x, z] = c(s * 4.6, 16.4); g.at(x, y(x, z), z, TURN, 1, (g) => { g.ink('wash', 0xe8dcc6, { age: 0.4 }).box(0, 0, 0, 2, 0.6, 3.2); g.at(0, 0.6, 0, 0, 1, (g) => elephant(g, 1.9, { skin: 'wash', colour: 0xf0ece4, saddle: true })); }); } // prettier-ignore
      for (const s of [-1, 1]) for (const [ox, oz] of [[3.4, 14.6], [14.6, 5]]) { const [x, z] = c(s * ox, oz); g.at(x, y(x, z), z, 0, 1, (g) => pot(g, 0.95)); } // prettier-ignore
      for (const s of [-1, 1]) {
        const [x, z] = v(s * 3, 15.4);
        g.at(x, y(x, z), z, 0, 1, (g) => pot(g, 0.95));
      }
      for (const [x, z, a] of [[26, -36, 66], [30, 0, -24], [70, -12, 66], [4, -44, -24]]) g.at(x, y(x, z), z, a, 1, (g) => bench(g, 2)); // prettier-ignore
    });
  // what is dear when near stands by itself: else all of it would be drawn in full from every corner of its heap
  P.part('row of bells', { near: 70, close: 4 }, (g) => {
    const [x, z] = c(-14.4, 5);
    g.at(x, y(x, z), z, TURN + 90, 1, (g) => bells(g, 9)); // prettier-ignore
  });
  P.part('stalls by the way', { near: 70, close: P.small ? 22 : 16 }, (g) => {
    g.nook((g) => g.at(12, y(12, 2), 2, TURN, 1, (g) => spiritHouse(g, 2.3)), 9);
    for (const [x, z, goods, i] of [[16, -8, 'flowers', 1], [20.5, -5.6, 'food', 2]]) g.nook((g) => g.at(x, y(x, z), z, TURN, 1, (g) => stall(g, 2.2, { goods, cover: 'parasol', colour: [0xe8a030, 0xd84a3a, 0x3a8a6a][i - 1], seed: i })), P.small ? 22 : 16); // prettier-ignore
  });
  P.part('fruit stall', { near: 70, close: 5 }, (g) => {
    for (const [x, z, goods, i] of [[-22, -13.5, 'fruit', 3]]) g.nook((g) => g.at(x, y(x, z), z, TURN, 1, (g) => stall(g, 2.2, { goods, cover: 'parasol', colour: [0xe8a030, 0xd84a3a, 0x3a8a6a][i - 1], seed: i })), 5); // prettier-ignore
  });
  for (const [x, z] of posts) P.lamp(x, y(x, z) + 3.4, z, 0.6, 0xffdca8);
  const inside = [[...c(0, 3), BASE + 4.4, 0.2], [...c(-5, 1), BASE + 3.4, 0.12], [...c(5, 1), BASE + 3.4, 0.12], [...c(0, 1.2), STOREYS[1][1] + 3.4, 0.5], [...c(0, 0.6), STOREYS[2][1] + 3.8, 1.2], [...v(0, -5), 4.8, 0.8], [...v(0, 4), 4.8, 0.6], [...u(0, 0), 5, 0.8], [58, -34, 3.6, 0.5], [-42, 2, 4.2, 0.6], [-29.9, -67.6, 4.6, 0.8], [-20.6, -63.9, 4.6, 0.5]]; // prettier-ignore
  // the storeys of the chedi lie over one another in the map of lamps and add up there: their lamps are of a dimmer colour
  inside.forEach(([x, z, h, s], i) => P.lamp(x, y(x, z) + h, z, s, i < 5 ? 0x7a5a34 : 0xffc070, { spark: false, r: 10 }));

  // ---- trees, people, sounds ----
  const T = [['rain', -8, 30, 13], ['frangipani', 16, 32, 4.6], ['mango', 34, 40, 9], ['flame', 46, 34, 8], ['frangipani', 26, 36, 4.4], ['rain', -30, 28, 12], ['royal', -2, 33, 10], ['royal', 8, 36, 10], ['shower', 62, 48, 8], ['frangipani', -18, 24, 4.6], ['fig', 28, -32, 14], ['rain', 26, 12, 13], ['mango', -24, -20, 9], ['frangipani', 0, -48, 5], ['frangipani', 14, -36, 4.6], ['royal', ...c(-17, 18.5), 10], ['royal', ...c(17, 18.5), 10], ['royal', ...c(17.4, -9), 10], ['royal', ...c(-17, -13), 10], ['frangipani', ...q(-12.6, 12), 4.4], ['frangipani', ...q(12.6, 12), 4.4], ['frangipani', ...q(12.6, -12), 4.4], ['fig', 74, -24, 13], ['shower', 82, -18, 8], ['mango', 36, 22, 9], ['trumpet', 52, 14, 8], ['flame', -14, -4, 9], ['coconut', 40, -52, 11], ['coconut', 46, -48, 10], ['mango', -52, -28, 10]]; // prettier-ignore
  T.forEach(([k, x, z, h], i) => P.tree(k, x, z, h, { turn: i * 53 }));
  P.walk([[10, -10], [13, -24], c(-13, 0), c(-12.6, 14), c(0, 15.6), c(12.6, 14), c(12.8, 0)], { width: 2.4, perMetre: 0.11 });
  P.walk([v(-15, 19), v(0, 16.5), v(14, 18), [16, -14], [40, 12], [68, 6]], { width: 2.4, perMetre: 0.1 });
  for (const [[x, z], n, a] of [[v(0, 18), 6, TURN + 180], [c(0, 18.6), 5, TURN + 180], [v(10, 22), 4, 120], [[20, -1], 4], [q(0, 14), 3]]) P.crowd(x, z, n, 2, { turn: a }); // prettier-ignore
  P.seat([[-1.2, 1.5], [0.4, 1.9], [1.4, 1.1], [-0.4, 3]].map(([a, b]) => { const [x, z] = v(a, b); return [x, y(...VIHARN) + 1.12, z, TURN + 180]; }), { hall: true }); // prettier-ignore
  P.sound('chant', ...[VIHARN[0], 2, VIHARN[1]], { r: 30, gain: 0.45 });
  P.sound('bell', c(-14.4, 5)[0], 1.5, c(-14.4, 5)[1], { r: 40, gain: 0.35 });
  P.sound('birds', 30, 8, -30, { r: 60, gain: 0.4 });
  P.point({ id: 'great-chedi', name: 'The great chedi', local: 'พระมหาธาตุเจดีย์', x: c(0, 15)[0], z: c(0, 15)[1], r: 6, kind: 'shrine', about: 'Finished in 2001, about sixty metres high. Climb the three floors: images given by families of the island, the life of the Buddha on the walls, and on top, under glass, a splinter of bone held to be his.' }); // prettier-ignore
  P.point({ id: 'abbots', name: 'The hall of the abbots', local: 'วิหารหลวงพ่อแช่ม', x: v(0, 13.6)[0], z: v(0, 13.6)[1], r: 5, kind: 'shrine', about: 'Images of three abbots, Chaem, Chuang and Gluam, so thick with gold leaf that their features have grown soft. The first two were healers who set broken bones.' }); // prettier-ignore
  P.point({ id: 'firecrackers', name: 'The oven for firecrackers', local: 'เตาจุดประทัด', x: v(9.6, 20)[0], z: v(9.6, 20)[1], r: 4, kind: 'view', about: 'Whoever sees a wish fulfilled comes back with a string of firecrackers. They are let off in this oven, so that the noise goes up and the paper stays down.' }); // prettier-ignore
}

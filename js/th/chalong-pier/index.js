// Chalong Pier: seven hundred metres of concrete over a shallow bay, a hall for those who wait, speedboats at a floating walk, yachts at anchor.
import { fleet } from '../andaman.js';
import { COPY } from '../kit/mats.js';
import { stall } from '../kit/houses.js';
import { any, counter } from '../kata/coast.js';
import { minibus } from '../promthep/things.js';
import { place, at, LONG, SHORE, TURN } from './place.js';
export { place };
const { round, min, max, floor } = Math;
const DECK = 3, WIDE = 3.4, LOW = 0.7, HALL = 585, WALK = -62; // prettier-ignore
const CREAM = 0xf2eee2, BLUE = 0x2a5f8e, RUST = 0xa04a30; // prettier-ignore
/** a roof in four slopes, w along x, d along z, its eaves at y */
function roof(g, w, d, y, up) {
  const a = w / 2, b = d / 2, r = a - b * 0.8, E = [[-a, y, b], [a, y, b], [a, y, -b], [-a, y, -b]], R = [[-r, y + up, 0], [r, y + up, 0]]; // prettier-ignore
  g.ink('tile', RUST, { age: 0.5 }).quad(E[0], E[1], R[1], R[0]).tri(E[1], E[2], R[1]).quad(E[2], E[3], R[0], R[1]).tri(E[3], E[0], R[0]); // prettier-ignore
  g.ink('teak', 0x8a6a48, { glow: 0.4 }).quad(E[3], E[2], E[1], E[0]);
  g.ink('paint', CREAM, { age: 0.3 });
  for (const s of [1, -1]) g.box(0, y - 0.16, s * b, w, 0.2, 0.1, { under: true }).box(s * a, y - 0.16, 0, 0.1, 0.2, d, { under: true }); // prettier-ignore
}
/** a bench with a back, looking to +z */
function bench(g, w = 2.4) {
  g.ink('teak', 0xa07850, { age: 0.4 }).box(0, 0.4, 0, w, 0.06, 0.46, { under: true }).box(0, 0.62, -0.24, w, 0.3, 0.05, { under: true }); // prettier-ignore
  g.ink('steel', 0x5a6468).both((g) => g.box(w / 2 - 0.2, 0, 0, 0.07, 0.4, 0.4).box(w / 2 - 0.2, 0.4, -0.24, 0.05, 0.5, 0.05));
}
/** an open electric car with three rows of seats that brings luggage and grandmothers out, looking to +z */
function cart(g, colour) {
  g.ink('paint', colour, { age: 0.2 }).box(0, 0.35, 0, 1.4, 0.24, 3.9, { under: true }).box(0, 0.55, 1.75, 1.36, 0.6, 0.4, { top: [0.95, 0.6] }); // prettier-ignore
  g.ink('steel', 0xc8ccd0).both((g) => { for (const z of [1.6, 0.1, -1.8]) g.box(0.66, 0.55, z, 0.05, 1.5, 0.05); }); // prettier-ignore
  g.ink('paint', CREAM).box(0, 2.05, -0.1, 1.55, 0.08, 4, { under: true });
  for (const z of [0.7, -0.4, -1.5]) g.ink('cloth', 0x3a4650).box(0, 0.6, z, 1.25, 0.28, 0.5).box(0, 0.88, z - 0.24, 1.25, 0.45, 0.08); // prettier-ignore
  g.ink('plain', 0x17181a).both((g) => { for (const z of [1.25, -1.25]) g.at(0.62, 0.27, z, 0, 1, (g) => g.push().roll(90).round([[0, -0.08], [0.27, -0.08], [0.27, 0.08], [0, 0.08]], g.sides(14, 8)).pop()); }); // prettier-ignore
}
/** a yacht at anchor, bow to +z: bare mast and stays, the sail furled on its boom under a blue cover */
function yacht(g) {
  g.ink('glaze', COPY).loft([[1, 1], [0.86, 0.3], [0.3, -0.5]], [[-1.2, -5], [1.2, -5], [1.6, -1], [1.3, 2.4], [0, 6], [-1.3, 2.4], [-1.6, -1]].reverse()); // prettier-ignore
  g.ink('teak', 0xa8814e).flat([[-1.1, -4.8], [1.1, -4.8], [1.4, -1], [1.1, 2.2], [0, 5.4], [-1.1, 2.2], [-1.4, -1]].reverse(), 1.02); // prettier-ignore
  g.ink('glaze', 0xe8e4da).box(0, 1, -0.4, 1.7, 0.6, 3.4, { top: [0.8, 0.85] });
  g.ink('metal', 0xd0d4d8).tube([[0, 1, 0.8, 0.09], [0, 14.5, 0.8, 0.05]], 6).beam([0, 9.4, 0.8], [0.9, 9.4, 0.8], 0.04).beam([0, 9.4, 0.8], [-0.9, 9.4, 0.8], 0.04); // prettier-ignore
  if (!g.far) for (const [a, b] of [[[0, 14.3, 0.8], [0, 1.2, 5.7]], [[0, 14.3, 0.8], [0, 1.2, -4.8]], [[0.9, 9.4, 0.8], [1.45, 1.1, 0.4]], [[-0.9, 9.4, 0.8], [-1.45, 1.1, 0.4]], [[0, 14.3, 0.8], [0.9, 9.4, 0.8]], [[0, 14.3, 0.8], [-0.9, 9.4, 0.8]]]) g.beam(a, b, 0.025); // prettier-ignore
  g.ink('cloth', 0x2a4a7a).tube([[0, 2.25, 0.7, 0.2], [0, 2.15, -1.8, 0.17], [0, 2.1, -4.1, 0.08]], 6).ink('cloth', 0xf0eee6).tube([[0, 12.8, 1.35, 0.05], [0, 5, 4.2, 0.09], [0, 1.7, 5.45, 0.06]], 5); // prettier-ignore
  g.ink('cloth', 0x2a4a7a, { glow: 0.3 }).quad([-0.95, 2.75, -2.1], [0.95, 2.75, -2.1], [0.9, 2.9, -3.9], [-0.9, 2.9, -3.9]).quad([-0.9, 2.9, -3.9], [0.9, 2.9, -3.9], [0.95, 2.75, -2.1], [-0.95, 2.75, -2.1]); // prettier-ignore
}
export function build(P) {
  const y = P.ground,
    on = (s, e, h = DECK) => { const [x, z] = at(s, e); return [x, h, z]; }; // prettier-ignore
  const foot = SHORE + 0.02,
    UP = [2, 30],
    DOWN = [LONG - 18, LONG - 3],
    slope = (s, [a, b], p, q) => p + (q - p) * max(0, min(1, (s - a) / (b - a))),
    deck = (s) => (s < 100 ? slope(s, UP, foot, DECK) : slope(s, DOWN, DECK, LOW));
  // ---- the pier ----
  const N = 9, l = LONG / N, side = (s, e) => e > 0 || s < HALL - 21 || s > HALL + 21; // prettier-ignore
  for (let k = 0; k < N; k++)
    P.part('pier ' + (k + 1), { near: 160, close: 18 }, (g) => {
      const S = [max(2, k * l), ...UP, ...DOWN, (k + 1) * l].filter((s, i, a) => s >= max(2, k * l) && s <= (k + 1) * l && a.indexOf(s) === i).sort((a, b) => a - b); // prettier-ignore
      for (let i = 1; i < S.length; i++) {
        const a = S[i - 1], b = S[i], p = deck(a), q = deck(b), W = WIDE, under = b <= UP[1] ? 3 : 0.45; // prettier-ignore
        if (b - a < 0.05) continue;
        g.ink('concrete', 0xb8b2a6, { age: 0.65 }).quad(on(a, -W, p), on(b, -W, q), on(b, W, q), on(a, W, p));
        g.ink('concrete', 0xa39d91, { age: 0.85 }).quad(on(a, -W, p - under), on(b, -W, q - under), on(b, -W, q), on(a, -W, p)).quad(on(b, W, q - under), on(a, W, p - under), on(a, W, p), on(b, W, q)); // prettier-ignore
        g.quad(on(a, W, p - under), on(b, W, q - under), on(b, -W, q - under), on(a, -W, p - under));
        // the kerb, and the edge of the lane for the carts in yellow
        for (const e of [-1, 1]) g.solid(false).ink('paint', 0xe0b030, { age: 0.8 }).quad(on(a, e * 2.2 - 0.06, p + 0.012), on(b, e * 2.2 - 0.06, q + 0.012), on(b, e * 2.2 + 0.06, q + 0.012), on(a, e * 2.2 + 0.06, p + 0.012)).solid(true); // prettier-ignore
      }
      const n = round(l / 6);
      for (let i = 0; i < n; i++) {
        const s = k * l + ((i + 0.5) * l) / n, h = deck(s); // prettier-ignore
        if (s < 4) continue;
        g.at(...on(s, 0, h), TURN, 1, (g) => {
          if (s > 18) g.ink('concrete', 0x9a948a, { age: 0.95 }).box(0, -0.95, 0, 7.4, 0.5, 0.6, { under: true }).both((g) => g.box(2.7, -8, 0, 0.5, 7.1, 0.5, { no: 'yY' })); // prettier-ignore
          // rails: posts of concrete painted white, two pipes in blue
          const half = l / n / 2, tilt = (deck(s + half) - deck(s - half)) / 2; // prettier-ignore
          for (const e of [-1, 1]) {
            if (!side(s, e)) continue;
            const x = e * (WIDE - 0.12);
            g.ink('paint', CREAM, { age: 0.5 }).box(x, -0.1, 0, 0.18, 1.12, 0.18);
            if (g.fine) for (const q of [-0.5, 0.5]) g.box(x, tilt * q, half * q, 0.08, 0.95, 0.08, { no: 'yY' }); // prettier-ignore
            g.ink('paint', BLUE, { age: 0.5 });
            for (const h of [0.55, 0.97]) g.beam([x, h - tilt, -half], [x, h + tilt, half], h > 0.9 ? 0.1 : 0.06);
          }
        });
      }
    });
  // lamps, one side and the other in turn, and people on their way out and back
  const posts = Array.from({ length: 23 }, (_, i) => [34 + i * 29, i % 2 ? 1 : -1]).map(([s, e]) => [s, side(s, e) ? e : 1]);
  P.copies('lamps of the pier', { near: 120, close: 14 }, (g) => {
    g.ink('steel', 0x4a5a60).box(0, 0, 0, 0.12, 4.6, 0.12).beam([0, 4.6, 0], [0, 4.85, 1.5], 0.08).ink('lamp', 0xffeac8, { glow: 0.7 }).box(0, 4.74, 1.4, 0.2, 0.09, 0.5, { under: true }); // prettier-ignore
  }, posts.map(([s, e]) => [...on(s, e * (WIDE - 0.3)), TURN - 90 * e, 1])); // prettier-ignore
  for (const [s, e] of posts) { const q = on(s, e * (WIDE - 1.8)); P.lamp(q[0], DECK + 4.7, q[2], 0.7, 0xffe2b4); } // prettier-ignore
  P.walk([on(6, -1.4, deck(6)), on(30, -1.6), on(HALL - 24, -1.2), on(LONG - 20, -1.4)], { width: 2.2, perMetre: 0.07 });
  P.walk([on(LONG - 24, 1.3), on(300, 1.5), on(32, 1.4)], { width: 2, perMetre: 0.05 });
  for (const [s, e] of [[118, 1], [204, -1], [262, 1], [377, 1], [431, -1], [512, 1], [668, 1]]) { const q = on(s, e * 2.7); P.crowd(q[0], q[2], 1 + (s % 2), 0.7, { y: DECK, turn: TURN + 90 * e }); } // prettier-ignore
  // ---- the hall on its own platform to the south ----
  P.part('platform', { near: 200 }, (g) => {
    g.at(...on(HALL, -WIDE - 11), TURN, 1, (g) => {
      g.ink('concrete', 0xb8b2a6, { age: 0.6 }).box(0, -0.45, 0, 22, 0.45, 42, { under: true });
      for (let x = -9; x <= 9; x += 6) for (let z = -18; z <= 18; z += 9) g.ink('concrete', 0x9a948a, { age: 0.95 }).box(x, -8, z, 0.6, 7.6, 0.6, { no: 'yY' }); // prettier-ignore
      // rails on the three sides to the sea, open where the gangway goes down to the floating walk
      const rail = (x, z, lx, lz) => g.ink('paint', BLUE, { age: 0.5 }).box(x, 0.92, z, lx, 0.1, lz, { under: true }).box(x, 0.5, z, lx, 0.06, lz, { under: true }); // prettier-ignore
      for (const z of [-20.85, 20.85]) rail(0, z, 21.7, 0.1);
      (rail(-10.85, -11.6, 0.1, 18.6), rail(-10.85, 11.6, 0.1, 18.6));
      g.ink('paint', CREAM, { age: 0.5 });
      for (let z = -20.85; z <= 21; z += 2.317) if (Math.abs(z) > 2) g.box(-10.85, 0, z, 0.16, 1, 0.16);
      for (const z of [-20.85, 20.85]) for (let x = -8.4; x <= 11; x += 2.4) g.box(x, 0, z, 0.16, 1, 0.16);
    });
  });
  P.part('hall', { near: 170, close: 20 }, function* (g) {
    g.push()
      .move(...on(HALL, -WIDE - 11.5))
      .turn(TURN - 90); // now x runs along the pier and +z looks at it
    for (const x of [-15, -9, -3, 3, 9, 15]) for (const z of [-6, 6]) g.ink('paint', CREAM, { age: 0.35 }).box(x, 0, z, 0.42, 4.1, 0.42, { no: 'yY' }).ink('paint', BLUE, { age: 0.4 }).box(x, 0, z, 0.5, 0.5, 0.5); // prettier-ignore
    roof(g, 35, 16.5, 4.1, 3.4);
    g.push().move(0, 6.1, 0);
    roof(g, 17, 7, 1.1, 1.9);
    g.ink('paint', CREAM, { age: 0.3 }).box(0, 0, 0, 12, 1.05, 3.4, { no: 'yY' }).pop();
    yield;
    // counters for tickets along the back, with a board of the crossings
    g.ink('paint', CREAM, { age: 0.3 }).box(-9, 0, -4.9, 11, 2.9, 0.16).ink('paint', BLUE).box(-9, 2.9, -4.9, 11.3, 0.14, 0.4, { under: true }); // prettier-ignore
    for (const x of [-13, -9, -5]) {
      g.ink('teak', 0x8a6a48, { age: 0.3 }).box(x, 0, -3.3, 3, 1, 0.6).ink('teak', 0xb08a5c).box(x, 1, -3.3, 3.2, 0.06, 0.8, { under: true }); // prettier-ignore
      g.ink('plain', 0xe8e0c8, { p: 0.1 }).box(x + 0.7, 1.06, -3.2, 0.3, 0.12, 0.22);
    }
    g.at(-9, 1.65, -4.8, 0, 1, (g) => P.sign(g, ['ตั๋วเรือ · TICKETS', 'เกาะเฮ · Coral Island'], 5.2, 1.05, { back: BLUE, ink: 0xfff6e0, night: 1 })); // prettier-ignore
    for (const [x, z] of [[-1, 1.6], [2.4, 1.6], [5.8, 1.6], [-1, -1.6], [2.4, -1.6], [5.8, -1.6]]) g.at(x, 0, z, z > 0 ? 0 : 180, 1, (g) => bench(g, 2.7)); // prettier-ignore
    g.at(12.6, 0, -3.6, 0, 1, (g) => stall(g, 2.6, { goods: 'fruit', cover: 'none', colour: 0x2a9a8a, seed: 5 }));
    // life jackets on a rail, orange, by size
    g.ink('steel', 0xa8acb0).box(9.6, 1.75, 5.2, 3.6, 0.05, 0.05, { under: true }).box(7.85, 0, 5.2, 0.05, 1.8, 0.05).box(11.35, 0, 5.2, 0.05, 1.8, 0.05); // prettier-ignore
    for (let i = 0; i < 11; i++) g.ink('cloth', i % 4 ? 0xf0641e : 0xf0a020).box(8.1 + i * 0.3, 1.05, 5.2, 0.17, 0.66, 0.42, { under: true, top: 0.8 }); // prettier-ignore
    g.ink('lamp', 0xfff2dc, { glow: 0.7 });
    for (const x of [-12, -6, 0, 6, 12]) g.box(x, 3.86, 0, 1.4, 0.08, 0.2, { under: true });
    g.pop();
  });
  for (const s of [-11, 0, 11]) { const q = on(HALL + s, -WIDE - 11.5); P.lamp(q[0], DECK + 3.7, q[2], 1.1, 0xfff0d4); } // prettier-ignore
  // in the hall's own frame: x along the pier, z towards it
  const hall = (x, z, h = 0) => on(HALL + x, -WIDE - 11.5 + z, DECK + h);
  P.seat([[-1.7, 1.6], [-0.7, 1.6], [1.6, 1.6], [3, 1.6], [5.2, 1.6], [6.6, 1.6], [-1.2, -1.6], [0, -1.6], [2.6, -1.6], [5, -1.6], [6.2, -1.6]].map(([x, z]) => [...hall(x, z + (z > 0 ? 0.05 : -0.05), 0.46), TURN + (z > 0 ? 90 : -90)])); // prettier-ignore
  for (const [x, z, n, a] of [[-13, -1.8, 2, -90], [-9, -1.6, 3, -90], [-5, -1.8, 1, -90], [10, 3.4, 2, 90], [12.6, -1.6, 2, -90], [-13, -4.2, 1, 90], [-9, -4.2, 1, 90]]) { const q = hall(x, z); P.crowd(q[0], q[2], n, 0.7, { y: DECK, turn: TURN + a }); } // prettier-ignore
  // ---- the floating walk: a gangway down to it, boats on both sides ----
  P.part('floating walk', { near: 170, close: 16 }, (g) => {
    const a = -WIDE - 21.6, b = WALK + 1.6; // prettier-ignore
    g.ink('metal', 0x868c88).quad(on(HALL - 1.1, a), on(HALL - 1.1, b, 0.55), on(HALL + 1.1, b, 0.55), on(HALL + 1.1, a));
    g.quad(on(HALL + 1.1, a, 2.85), on(HALL + 1.1, b, 0.4), on(HALL - 1.1, b, 0.4), on(HALL - 1.1, a, 2.85));
    g.ink('steel', 0x9aa2a6);
    for (const e of [-1.1, 1.1]) {
      g.beam(on(HALL + e, a, 3.95), on(HALL + e, b, 1.5), 0.07).beam(on(HALL + e, a, 2.9), on(HALL + e, b, 0.45), 0.16);
      for (let i = 0; i <= 8; i++) { const q = a + ((b - a) * i) / 8, h = 3 - (2.45 * i) / 8; g.beam(on(HALL + e, q, h), on(HALL + e, q, h + 0.95), 0.05); } // prettier-ignore
    }
    g.at(...on(HALL - 52, WALK, 0), TURN, 1, (g) => {
      for (let z = -60; z < 60; z += 12) {
        g.ink('plain', 0xb8bcb8).box(0, -0.4, z + 6, 3, 0.8, 11.7, { under: true });
        g.ink('teak', 0xa08a68, { age: 0.6 }).box(0, 0.4, z + 6, 3.1, 0.14, 11.8);
        g.ink('steel', 0x4a5458).both((g) => g.box(1.35, 0.54, z + 2, 0.12, 0.16, 0.4).box(1.35, 0.54, z + 9, 0.12, 0.16, 0.4));
        if (z % 24 === 12 || z % 24 === -12) g.ink('concrete', 0xa8a296, { age: 0.8 }).tube([[1.8, -8, z, 0.2], [1.8, 2.7, z, 0.2]], 8); // prettier-ignore
      }
    });
  });
  const boats = [];
  for (let i = 0; i < 9; i++)
    for (const e of [1, -1]) {
      const s = HALL - 105 + i * 11.6 + (e > 0 ? 0 : 3);
      if (any(i * 2 + (e > 0), 4) < 0.16 || (e > 0 && Math.abs(s - HALL) < 7)) continue;
      const [x, z] = at(s, WALK + e * 7.6);
      boats.push([
        x,
        z,
        TURN - 90 * e,
        [0x2f7fb8, 0xd8452f, 0x2f9a62, 0xe8b02c, 0x1f9aa6][(i * 3 + (e > 0)) % 5],
        0.95 + 0.2 * any(i, e + 5),
      ]);
    }
  // two more at the pier itself
  for (const [s, e] of [[694, 1], [655, 1]]) boats.push([...at(s, e * (WIDE + 2.6)), TURN, 0xd8452f, 1.05]); // prettier-ignore
  fleet(P, 'speedboats', 'speedboat', boats, { near: 100, far: 900 });
  const tails = Array.from({ length: 12 }, (_, i) => [...at(60 + i * 21 + 8 * any(i, 7), (i % 3 ? -1 : 1) * (24 + 34 * any(i, 8))), 205 + 40 * any(i, 9)]); // prettier-ignore
  fleet(P, 'long-tails', 'longtail', tails, { near: 90, far: 900 });
  // yachts at anchor, all with their bows into the same wind
  const sails = Array.from({ length: 16 }, (_, i) => { const n = i < 9; return [90 + (i % 9) * 62 + 30 * any(i, 11), n ? 90 + 240 * any(i, 12) : -170 - 210 * any(i, 13)]; }); // prettier-ignore
  P.copies('yachts', { near: 130, close: 0, far: 1500, rock: 200, solid: true }, yacht, sails.map(([s, e], i) => { const [x, z] = at(s, e); return [x, 0, z, 215 + 16 * any(i, 14), 0.9 + 0.35 * any(i, 15), [0xf4f2ea, 0xf4f2ea, 0x24406a, 0xe8e0cc][i % 4]]; })); // prettier-ignore
  // ---- the end: a board that says where the boat goes, a light that shows green to those who come in ----
  P.part('end of the pier', { near: 150 }, (g) => {
    g.at(...on(LONG - 19, 0), TURN, 1, (g) => {
      g.ink('paint', CREAM, { age: 0.4 }).both((g) => g.box(3.1, 0, 0, 0.24, 3.7, 0.24)).ink('paint', BLUE).box(0, 3.5, 0, 6.6, 0.12, 0.5, { under: true }); // prettier-ignore
      for (const f of [0, 180]) g.at(0, 2.75, 0, f, 1, (g) => P.sign(g.push().move(0, 0, 0.06), f ? ['เรือไปเกาะเฮ', 'BOAT TO CORAL ISLAND'] : ['ฉลอง ภูเก็ต', 'CHALONG · PHUKET'], 4.6, 0.75, { back: BLUE, ink: 0xfff6e0, night: 1 }).pop()); // prettier-ignore
    });
    g.at(...on(LONG - 1.2, 2.5, LOW), TURN, 1, (g) => {
      g.ink('paint', CREAM, { age: 0.5 }).round([[0.34, -4], [0.34, 0], [0.3, 0.9], [0.19, 1.1], [0.15, 3.1]], g.sides(14, 7)).ink('paint', 0x1f7a4c, { age: 0.4 }).round([[0.155, 3.1], [0.14, 4.4], [0.42, 4.5], [0.42, 4.6], [0, 4.6]], g.sides(14, 7)); // prettier-ignore
      g.ink('lamp', 0x60ffa0, { glow: 0.9 }).round(
        [
          [0.17, 4.6],
          [0.17, 5],
          [0, 5.14],
        ],
        g.sides(10, 6),
      );
    });
    for (const e of [-1, 1]) g.ink('concrete', 0xa39d91, { age: 0.9 }).at(...on(LONG - 1.4, 0, 0), TURN, 1, (g) => g.box(e * 2.9, -8, 0, 0.5, 8.3, 0.5, { no: 'yY' })); // prettier-ignore
  });
  { const q = on(LONG - 1.2, 2.5, LOW + 4.9); P.lamp(...q, 0.8, 0x60ffa0); } // prettier-ignore
  // ---- the shore: an arch, counters, carts and minibuses ----
  P.part('way in', { near: 160, close: 14 }, (g) => {
    g.at(...on(3, 0, foot), TURN, 1, (g) => {
      for (const e of [-1, 1]) g.ink('paint', CREAM, { age: 0.4 }).box(e * 4.3, -1.5, 0, 0.9, 6.6, 0.9).ink('tile', RUST).box(e * 4.3, 5.1, 0, 1.3, 0.7, 1.3, { top: 0.1 }); // prettier-ignore
      g.ink('paint', BLUE, { age: 0.3 }).box(0, 4.1, 0, 7.8, 1.15, 0.4, { under: true });
      for (const f of [0, 180]) g.at(0, 4.2, 0, f, 1, (g) => P.sign(g.push().move(0, 0, 0.22), ['ท่าเทียบเรืออ่าวฉลอง', 'CHALONG PIER'], 5.6, 0.95, { back: BLUE, ink: 0xfff6e0, night: 1 }).pop()); // prettier-ignore
    });
    for (const [s, e, t] of [[-11, 8.4, 0], [-12, -9.4, 1]]) { const [x, z] = at(s, e); g.at(x, y(x, z), z, TURN + (e > 0 ? 180 : 0), 1, (g) => counter(g, P, t ? ['น้ำดื่ม · หมวก', 'WATER · HATS'] : ['เรือไปเกาะ', 'BOATS TO THE ISLANDS'], t ? 0x2a9a8a : 0x2a6ab0, 3)); } // prettier-ignore
  });
  P.part('forecourt', { near: 160, solid: false, cast: false }, (g) => {
    P.paving(g, [at(-35, -6), at(-35, 5), at(-8, 6.5), at(2.1, 5), at(2.1, -5), at(-8, -6.5)], { mat: 'slabs', colour: 0xa49a8c, ink: { age: 0.6 }, lift: 0.05 }); // prettier-ignore
  });
  P.lamp(...on(3, 0, foot + 3.9), 0.9, 0xffe2b4);
  P.copies('carts', { near: 80, close: 14, far: 500 }, (g) => cart(g, COPY), [[40, 2.4, 180, BLUE], [45.4, 2.4, 180, 0xd8452f], [HALL + 25, 2.4, 180, 0x2f9a62]].map(([s, e, a, c]) => [...on(s, e), TURN + a, 1, c])); // prettier-ignore
  const vans = Array.from({ length: 5 }, (_, i) => [-266 + i * 2.6 + 6, -118 + i * 0.6]);
  P.copies('minibuses', { near: 80, close: 14, far: 600, solid: true }, (g) => minibus(g, COPY), vans.map(([x, z], i) => [x, y(x, z) + 0.02, z, 13, 1, [0xf0eee8, 0xc8ccd0, 0xf0eee8, 0x2c3036, 0xf0eee8][i]])); // prettier-ignore
  for (const [s, e, n] of [[-1, 2, 3], [-6, 5, 2], [-7, -6, 3]]) { const [x, z] = at(s, e); P.crowd(x, z, n, 1.6, { turn: TURN + 60 * floor(e) }); } // prettier-ignore
  for (const [s, e, h] of [[-16, 12.4, 11], [-19, 9, 9.5], [-27, 5, 12]]) { const [x, z] = at(s, e); P.tree('coconut', x, z, h, { turn: s * 47 }); } // prettier-ignore
  for (const s of [80, 330, HALL, LONG]) { const [x, z] = at(s, 4); P.sound('water', x, 0.4, z, { r: 70, gain: 0.5 }); } // prettier-ignore
}

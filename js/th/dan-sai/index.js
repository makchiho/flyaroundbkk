// The temple of the masked ghosts at Dan Sai: a white hall, a stupa, the museum of the masks, a shed where they are made, and the yard between them where
// they are danced. The open map gives the outlines of the houses, the gate and the lanes; how the houses look, inside and out, is guessed.
import { hall, sala, wall, frame } from '../kit/halls.js';
import { that } from '../kit/chedi.js';
import { pyramid } from '../kit/roof.js';
import { bench, flag, gate, pot } from '../kit/parts.js';
import { stall } from '../kit/houses.js';
import { COPY } from '../kit/mats.js';
import { hash } from '../../land/noise.js';
import { country, guests } from '../andaman-life.js';
import { GHOSTS, mask, rags, THINGS } from './mask.js';
import { bring } from '../folk/more.js';
export { place } from './place.js';
const { sin, cos, PI } = Math;
const Y = 0.2, // the yard
  M = Y + 0.36, // the floor of the museum
  RING = [1.5, -5.5], // where they dance
  SHOW = [[9.5, 11], [15.4, 17.6]]; // prettier-ignore
// the pen of the kit
const pen = (g) => ({
  sheet: (c, f, nu, nv) => g.ink('lacquer', c, { age: 0.05 }).sheet(f, nu, nv),
  tube: (c, p, n) => g.ink('lacquer', c, { age: 0.05 }).tube(p, n),
});
const fineOf = (g) => (g.close ? 1 : 0);

export function build(P) {
  dancers(P);
  P.flood(0xffd8a0, 0.8, 10);
  P.part('yard', { near: 160, solid: false, cast: false }, (g) => {
    const o = { mat: 'slabs', colour: 0xb9b2a4, lift: 0.03 };
    P.paving(g, [[-12.5, -13], [-8, -20], [14, -21], [14, 8], [-12.5, 8]], o); // prettier-ignore
    P.paving(g, [[14, -1.6], [29, -1.6], [29, 8], [14, 8]], o); // prettier-ignore
    P.paving(g, [[-12.5, 8], [7, 8], [7, 25], [-6, 26], [-11.5, 17]], o); // prettier-ignore
  });
  P.part('hall', { near: 220, close: 14 }, (g) =>
    g.at(
      25.5,
      Y,
      -13.6,
      0,
      1,
      (g) =>
      hall(g, { style: 'isan', w: 15, l: 17.6, floor: 1, wall: 4.6, bays: 5, porch: [1, 0], aisles: 2, front: 3, steps: 3.4, altar: true, walls: ['wash', 0xf6f1e4, { age: 0.2, glow: 1 }], roof: { mat: 'tile', field: 0xa83c1c, border: 'green', bw: 0.4, board: 'gold', chofa: 'garuda', gable: 'gable', comb: 0.8, laps: 2, front: 1, back: 0, age: 0.2 } }), // prettier-ignore
    ),
  );
  P.part('stupa', { near: 200, close: 9 }, (g) => g.at(34, Y, 3.9, 0, 1, (g) => that(g, 15, { skin: 'wash', o: { age: 0.2, glow: 1 } }))); // prettier-ignore
  P.part('gate', { near: 160, close: 10 }, entrance(P));
  museum(P);
  workshop(P);
  // strings of paper flags from tree to tree
  P.part('flags', { near: 70, solid: false, cast: false }, (g) => {
    const C = [0xd8342a, 0xf0b828, 0x2f6fc0, 0x2f9a5a, 0xf2ede0, 0xe07aa0];
    for (const [a, b] of [
      [
        [-10, 5.6, -13],
        [12.8, 5.2, -4],
      ],
      [
        [-11.4, 5.4, 6],
        [12.8, 5.2, -15],
      ],
      [
        [-10, 5.6, -13],
        [8.6, 4.2, 10.4],
      ],
    ]) {
      // prettier-ignore
      const at = (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - 3.2 * k * (1 - k), a[2] + (b[2] - a[2]) * k], n = 44; // prettier-ignore
      g.ink('cloth', 0xd8d0c0).tube(Array.from({ length: 13 }, (_, i) => [...at(i / 12), 0.008]), 4); // prettier-ignore
      for (let i = 0; i < n; i++) {
        const p = at((i + 0.2) / n), q = at((i + 0.8) / n), m = at((i + 0.5) / n), s = 0.09 * sin(i * 1.7); // prettier-ignore
        g.ink('cloth', C[i % 6], { age: 0.15 }).tri(p, [m[0] + s, m[1] - 0.34, m[2] + s], q).tri(q, [m[0] + s, m[1] - 0.34, m[2] + s], p); // prettier-ignore
      }
    }
  });
  life(P);
}
// ---- figures ----
// a ghost that does not dance: trousers, rags, sleeves and mask, on a foot; 1.75 m to the crown
function dummy(g, i, foot = true) {
  const p = pen(g), f = fineOf(g), S = GHOSTS[i % 4], C = [0x2456a0, 0x7c2f86, 0xc62a22, 0x2a8a56]; // prettier-ignore
  if (foot) g.ink('teak', 0x4a3020, { age: 0.2 }).box(0, 0, 0, 0.8, 0.1, 0.7);
  g.push().move(0, foot ? 0.1 : 0, 0);
  for (const m of [-1, 1]) {
    p.tube(C[i % 4], [[m * 0.1, 0.72, 0, 0.13], [m * 0.13, 0.4, 0.01, 0.12], [m * 0.14, 0.1, 0, 0.125], [m * 0.14, 0.06, 0, 0.1]], 10); // prettier-ignore
    p.tube(0x5a4030, [[m * 0.14, 0.05, -0.06, 0.045], [m * 0.15, 0.045, 0.06, 0.05], [m * 0.155, 0.035, 0.15, 0.03]], 7); // prettier-ignore
    // one arm up, one out: they stand as they dance
    const up = (i + (m > 0 ? 1 : 0)) % 2;
    p.tube(C[(i + 1) % 4], up ? [[m * 0.12, 1.38, 0, 0.085], [m * 0.3, 1.36, 0.04, 0.085], [m * 0.42, 1.56, 0.12, 0.08], [m * 0.44, 1.74, 0.16, 0.085]] : [[m * 0.12, 1.38, 0, 0.085], [m * 0.3, 1.27, 0.02, 0.085], [m * 0.44, 1.12, 0.12, 0.08], [m * 0.54, 1.06, 0.26, 0.085]], 9); // prettier-ignore
    const h = up ? [m * 0.445, 1.8, 0.17] : [m * 0.57, 1.05, 0.31];
    g.ink('lacquer', 0xb88a64).ball(...h, 0.05, 0.055, 0.045, 8);
  }
  p.tube(C[(i + 1) % 4], [[0, 1.0, 0, 0.18], [0, 1.25, 0, 0.19], [0, 1.4, -0.01, 0.16], [0, 1.5, -0.01, 0.07], [0, 1.7, 0, 0.06]], 12); // prettier-ignore
  rags(p, i * 4 + 1, f);
  g.push().move(0, 1.742, -0.012);
  mask(p, S, f);
  g.pop().pop();
}
const entrance = (P) => (g) => {
  const y = P.ground(-31, 1.4);
  for (const s of [-1, 1]) g.at(-31, y - 0.3, 1.4 + s * 4.3, 0, 1, (g) => { g.ink('wash', 0xf4eedf, { age: 0.3, glow: 1 }).box(0, 0, 0, 1.1, 5.4, 1.1).box(0, 0, 0, 1.4, 0.8, 1.4, { top: [0.85, 0.85] }).box(0, 5, 0, 1.4, 0.3, 1.4); pyramid(g, 1.5, 1.5, 5.3, 1.3, 0, 0, { mat: 'gold', field: undefined, comb: 0, age: 0.15 }); }); // prettier-ignore
  g.ink('wash', 0xa42a1c, { age: 0.2, glow: 1 }).box(-31, y + 4.2, 1.4, 0.7, 1.2, 7.6, { under: true });
  g.ink('gold')
    .box(-31, y + 5.4, 1.4, 0.85, 0.1, 7.7, { under: true })
    .box(-31, y + 4.12, 1.4, 0.8, 0.08, 7.6, { under: true });
  if (!g.fine) return;
  for (const s of [-1, 1]) g.at(-31 + s * 0.36, y + 4.32, 1.4, s * 90, 1, (g) => P.sign(g, ['วัดโพนชัย', 'WAT PHON CHAI · DAN SAI'], 5.6, 0.96, { back: 0xa42a1c, ink: 0xf4dc98 })); // prettier-ignore
};
// ---- the museum: an L, as on the map; the short wing is an open porch towards the yard ----
const X0 = 13.2, X1 = 25, Z0 = 10, Z1 = 28.8, H = 3.5; // prettier-ignore
function museum(P) {
  const xm = (X0 + X1) / 2, zm = (Z0 + Z1) / 2, w = X1 - X0, l = Z1 - Z0; // prettier-ignore
  P.part('museum', { near: 180, close: 16 }, (g) => {
    const white = ['wash', 0xf2ecde, { age: 0.3 }], room = ['paint', 0x7a2f26, { age: 0.1 }]; // prettier-ignore
    g.ink('concrete', 0xb4ada0, { age: 0.4 }).box(xm, Y - 0.5, zm, w + 0.5, 0.84, l + 0.5).box(10.9, Y - 0.5, 14, 4.7, 0.84, 8.4); // prettier-ignore
    g.ink('tiles', 0x8a4a34, { age: 0.2 }).box(xm, Y, zm, w, 0.36, l).box(10.9, Y, 14, 4.6, 0.36, 8.3);
    g.ink('concrete', 0xb4ada0, { age: 0.4 }).box(8.25, Y - 0.3, 14, 0.7, 0.48, 5); // a step towards the yard
    const side = (x, z, a, len, holes, how) =>
      g.at(x, M, z, a, 1, (g) => {
        wall(g, len, H, 0.24, holes, { mat: white[0], colour: white[1], o: white[2], inside: room });
        for (const q of holes) g.at(q.x, q.y, 0, 0, 1, (g) => frame(g, q.w, q.h, { crown: 'plain', leaves: 'open', t: 0.24, ...how })); // prettier-ignore
      });
    const win = (x) => ({ x, y: 2.8, w: 1.5, h: 0.5 });
    side(X0, zm, -90, l, [{ x: 14 - zm, y: 0, w: 2.6, h: 2.7 }], { sill: false });
    side(X1, zm, 90, l, [-6, -2, 2, 6].map(win));
    side(xm, Z0, 180, w, [win(0)]);
    side(xm, Z1, 0, w, [win(-3), win(3)]);
    // a band of red and gold under the eaves, a ceiling, the roofs
    g.ink('wash', 0xa42a1c, { age: 0.25 }).box(xm, M + H, zm, w + 0.3, 0.34, l + 0.3, { under: true }).box(10.9, M + H - 0.7, 14, 5, 0.34, 8.7, { under: true }); // prettier-ignore
    if (g.fine) g.ink("paint", 0xe8e0d0, { age: 0 }).box(xm, M + H - 0.04, zm, w - 0.3, 0.05, l - 0.3, { under: true }).box(10.9, M + H - 0.74, 14, 4.7, 0.05, 8.4, { under: true }); // prettier-ignore
    const R = { mat: 'tile', field: 0xa83c1c, border: 'green', bw: 0.3, board: 'gold', comb: 0.6, age: 0.25 }; // prettier-ignore
    g.at(xm, 0, zm, 0, 1, (g) => pyramid(g, w + 2.2, l + 2.2, M + H + 0.32, 3.1, 0.2, l - w + 0.2, R));
    g.at(10.7, 0, 14, 0, 1, (g) => pyramid(g, 6, 9.6, M + H - 0.38, 1.5, 0.2, 3.8, { ...R, comb: 0 }));
    for (const z of [10.3, 12.2, 15.8, 17.7]) g.ink('wash', 0xf2ecde, { age: 0.3 }).round([[0.24, M], [0.24, M + 0.3], [0.17, M + 0.36], [0.16, M + H - 0.9], [0.24, M + H - 0.72]].map(([r, y]) => [r, y]), g.sides(14, 6), { at: [8.95, z] }); // prettier-ignore
    if (!g.fine) return;
    g.at(8.5, M + H - 0.92, 14, -90, 1, (g) => P.sign(g, ['พิพิธภัณฑ์ผีตาโขน', 'PHI TA KHON MUSEUM · DAN SAI'], 4.6, 0.6, { back: 0x7a1a12, ink: 0xf4dc98 })); // prettier-ignore
    // boards behind the masks, with words; low stages for the figures
    for (const [x, z, a, t] of [[X1 - 0.16, zm, -90, ['หน้ากากแต่ละใบทำด้วยมือ', 'EVERY MASK IS MADE BY HAND']], [xm, Z1 - 0.16, 180, ['หวดนึ่งข้าว · โคนก้านมะพร้าว · ไม้เนื้ออ่อน', 'RICE BASKET · PALM LEAF · SOFT WOOD']]]) g.at(x, M + 0.1, z, a, 1, (g) => P.sign(g, t, 4.2, 0.5, { back: 0xf0e4c8, ink: 0x5a2014 })); // prettier-ignore
    g.ink('teak', 0x5a3a24, { age: 0.15 }).box(xm, M, zm + 1.5, 2.2, 0.32, 7.4);
    g.ink('cloth', 0x8a1c18).box(xm, M + 0.32, zm + 1.5, 2.1, 0.02, 7.3);
    for (const [x, z, a] of [[14.6, 23.4, 90], [xm, 12.2, 0]]) g.at(x, M, z, a, 1, (g) => bench(g, 1.8, 'teak', 0x6a4a30)); // prettier-ignore
  });
  // masks on the walls in two rows, four kinds
  const spots = [];
  for (let i = 0; i < 9; i++) for (const r of [0, 1]) spots.push([X1 - 0.22, M + 1.25 + r * 1.15, Z0 + 1.7 + i * 1.95 + r * 0.2, -90]); // prettier-ignore
  for (let i = 0; i < 5; i++) for (const r of [0, 1]) spots.push([X0 + 1.9 + i * 2, M + 1.25 + r * 1.15, Z1 - 0.22, 180]); // prettier-ignore
  for (let i = 0; i < 4; i++) spots.push([X0 + 0.22, M + 1.75, 19 + i * 2.2, 90]);
  for (let k = 0; k < 4; k++) {
    P.copies('masks ' + k, { near: 9, close: 2.6, far: 26, solid: false, cast: false }, (g) => mask(pen(g), GHOSTS[k], g.close ? 1 : 0), spots.filter((_, i) => (i * 7 + (i >> 2)) % 4 === k).map(([x, y, z, t], i) => [x, y, z, t, 1.15 + 0.15 * hash(i, k)])); // prettier-ignore
    // on the stage inside, before the museum, and beside the gate, twice as tall as a man
    const big = [[-29.6, P.ground(-29.6, -5) - 0.05, -5, -90, 2], [7.4, Y, 8.9, -65, 1.7], [7.4, Y, 19.1, -115, 1.7], [-29.6, P.ground(-29.6, 7.8) - 0.05, 7.8, -90, 2]][k]; // prettier-ignore
    P.copies('ghosts ' + k, { near: 45, close: 5, far: 220, solid: true }, (g) => dummy(g, k), [big, [xm, M + 0.34, zm - 1.2 + k * 1.8, k % 2 ? 90 : -90, 0.95]]); // prettier-ignore
  }
  for (const z of [14, 19.5, 25]) P.lamp(xm, M + H - 0.3, z, 0.55, 0xffe2b8, { spark: false });
  P.lamp(10.8, M + 2.5, 14, 0.5, 0xffe2b8);
}
// ---- an open shed where they are made ----
const SHED = [-2.6, 19.4];
function workshop(P) {
  const [x, z] = SHED;
  P.part('workshop', { near: 130, close: 12 }, (g) => {
    g.at(x, Y, z, 180, 1, (g) => sala(g, { w: 6.4, l: 7.6, floor: 0.34, altar: false, roof: { laps: 1, front: 0, back: 0, field: 0x8a5a3a, board: 'teak', chofa: null, comb: 0, style: 'isan' } })); // prettier-ignore
    if (!g.fine) return;
    const y = Y + 0.34;
    g.ink('teak', 0x7a5434, { age: 0.3 }).box(x, y + 0.32, z - 0.4, 1.3, 0.05, 3.6);
    for (const [a, b] of [
      [-0.55, -1.7],
      [0.55, -1.7],
      [-0.55, 1.7],
      [0.55, 1.7],
    ])
      g.box(x + a, y, z - 0.4 + b, 0.08, 0.32, 0.08);
    // pots of paint with a brush, strips of bamboo, bare faces that wait
    const C = [0xc62a22, 0xe9b32c, 0x2456a0, 0xf0e8d6, 0x14120f, 0x2a8a56];
    for (let i = 0; i < 12; i++) {
      const a = x - 0.35 + 0.7 * hash(i, 3), b = z - 1.9 + i * 0.27; // prettier-ignore
      g.at(a, y + 0.37, b, i * 50, 1, (g) => { g.ink('iron', 0xb8b8b4).round([[0.05, 0], [0.05, 0.08], [0.045, 0.08], [0.045, 0.065]], 10).ink('lacquer', C[i % 6]).round([[0.045, 0.065], [0, 0.066]], 10); if (i % 2) g.ink('teak', 0xc8a070).tube([[0, 0.03, 0, 0.006], [0.05, 0.2, 0.02, 0.005]], 5); }); // prettier-ignore
    }
    g.ink('bamboo', 0xc8b070);
    for (let i = 0; i < 14; i++) g.tube([[x + 2.3 + 0.03 * (i % 5), y + 0.02 + 0.02 * (i % 3), z - 1.2 + 0.05 * i, 0.008], [x + 2.4, y + 0.03 + 0.02 * (i % 3), z + 1 + 0.05 * i, 0.008]], 4); // prettier-ignore
  });
  // half done, lying on the table and hanging from a line
  const bare = { ...GHOSTS[3], base: 0xc9a878, line: 0x8a6a40, second: 0xc9a878, hat: 0xc8a060, hat2: 0xb08a4c, horn: 0xa88050, nose: 0xd8b890, cloth: 0xe8e0cc, mouth: 0x5a3a24 }; // prettier-ignore
  P.copies('bare masks', { near: 12, close: 3, far: 60, solid: false }, (g) => mask(pen(g), bare, g.close ? 0.9 : 0), [[x - 2.4, Y + 1.0, z - 2.2, 60], [x - 2.4, Y + 1.0, z - 1.2, 75], [x - 2.4, Y + 1.0, z - 0.2, 90], [x + 2.4, Y + 1.0, z - 2.4, -70]].map(([a, b, c, t]) => [a, b, c, t, 0.95])); // prettier-ignore
  P.part('mask stands', { near: 30, solid: false }, (g) => { for (const [a, c] of [[-2.4, -2.2], [-2.4, -1.2], [-2.4, -0.2], [2.4, -2.4]]) g.ink('teak', 0x6a4a30).tube([[x + a, Y + 0.34, z + c, 0.02], [x + a, Y + 1.05, z + c, 0.02]], 6).box(x + a, Y + 0.34, z + c, 0.3, 0.04, 0.3); }); // prettier-ignore
  P.lamp(x, Y + 2.6, z, 0.5, 0xffe2b8);
}
// ---- those who dance, and who beats the drums for them ----
function dancers(P) {
  let D = null;
  // nobody is there before his mask is
  P.here(() => D || Promise.all([import('./dance.js'), bring(THINGS)]).then(([m]) => (D = m)).catch((e) => console.error('dan-sai', e.message))); // prettier-ignore
  const N = 8;
  for (const [no, hours] of SHOW.entries()) {
    let troupe = [], say = null; // prettier-ignore
    guests(P, RING, hours, (folk, put) => {
      say = put;
      troupe = [];
      for (const [i, [x, z, t]] of [[-8.2, -14.4, 40], [-6.8, -15.6, 30], [-5.2, -16.6, 22]].entries())
        put({ ...country(P, x, Y + 0.03, z, t), id: `dan-sai drum ${no} ${i}`, role: 'drummer', act: 'drum', same: true, rate: 1 / 0.62, star: 14, prop: ['longdrum', 'belly'], colour: [0.45, 0.06, 0.03], mute: true }); // prettier-ignore
    }, (time) => {
      if (!D || !say) return;
      for (let i = 0; i < N; i++) {
        const s = D.spot(i, N, time), q = country(P, RING[0] + s.x, Y + 0.03, RING[1] + s.z, s.turn); // prettier-ignore
        const p = (troupe[i] ??= { act: s.act, q: say({ ...q, id: `dan-sai ghost ${no} ${i}`, role: 'dancer', same: true, mute: true, star: 14, act: s.act, row: D.dress(i) }) }); // prettier-ignore
        p.q.move(q.E, q.N, q.y, q.yaw);
        if (p.act !== s.act) p.q.act((p.act = s.act));
      }
    }); // prettier-ignore
  }
}
function life(P) {
  for (const [k, x, z, h] of [['fig', -10.6, -15.6, 11], ['rain', -12.6, 9.6, 10], ['frangipani', 15.4, 4.6, 4.6], ['frangipani', 28.4, 7.6, 4.4], ['mango', 9.5, -23.6, 8], ['coconut', 40, -12, 11], ['coconut', 42.4, -4, 9], ['tamarind', 38, 12, 9], ['bougainvillea', 7.6, 26.6, 2.4], ['banana', 28.6, 24, 3.6], ['banana', 28.8, 21, 3.2]]) P.tree(k, x, z, h, { turn: x * 31 }); // prettier-ignore
  P.part('stalls', { near: 60, close: 12 }, (g) => {
    for (const [x, z, t, goods, i] of [[4.4, -19.4, 0, 'cloth', 1], [8.2, -19.7, 0, 'food', 2], [11.8, -19.9, 0, 'fruit', 3]]) g.at(x, Y + 0.03, z, t, 1, (g) => stall(g, 2.4, { goods, seed: i, colour: [0, 0xc0341f, 0x2f6fc0, 0xe0a020][i] })); // prettier-ignore
    for (const [x, z, t] of [[13, -12, -90], [13, -7.6, -90]]) g.at(x, Y + 0.03, z, t, 1, (g) => bench(g, 1.8)); // prettier-ignore
    for (const [x, z] of [[21.5, -1.1], [29.6, -1.1], [8.2, 10.6], [8.2, 17.4]]) g.at(x, Y + 0.03, z, x * 30, 1, (g) => pot(g, 0.7, 0xd85a7a)); // prettier-ignore
    for (const [x, z] of [[-17.4, -8.6], [-17.4, 11.6]]) g.at(x, P.ground(x, z), z, 90, 1, (g) => flag(g, 6, 1.5, [[0xf0b020, 1]])); // prettier-ignore
  });
  for (const [x, z] of [
    [-11, -9],
    [-11, 6],
    [13, -16],
    [6, 22],
  ])
    P.lamp(x, Y + 4, z, 0.8, 0xffe0b0);
  P.seat([[13, Y + 0.48, -12.4, -90], [13, Y + 0.48, -7.3, -90]], { hours: [7, 19] }); // prettier-ignore
  for (const h of SHOW) {
    P.crowd(9.6, -11, 7, 1.7, { turn: -70, hours: h, snap: { share: 0.4, hours: h } });
    P.crowd(8.6, 1.6, 7, 1.8, { turn: -135, hours: h, snap: { share: 0.4, hours: h } });
    P.crowd(-8.4, -3.8, 5, 1.4, { turn: 95, hours: h, snap: { share: 0.3, hours: h } });
  }
  P.crowd(8, -17.6, 5, 1.8, { turn: 180, hours: [8, 19] });
  P.crowd(16, 14, 3, 1, { y: M, turn: 90, hours: [8.5, 17], hall: false });
  P.crowd(22.4, 24, 4, 1.2, { y: M, turn: 90, hours: [8.5, 17] });
  P.crowd(25.5, -12, 5, 2.4, { y: Y + 1, turn: 180, hall: true, hours: [6, 18.5] });
  P.walk([[-28, 1.4], [-15, 1.6], [-9, 4.6], [6, 13]], { width: 1.8, perMetre: 0.05, hours: [7, 18.6] }); // prettier-ignore
  guests(P, SHED, [8, 17.8], (folk, say) => {
    for (const [i, [dx, dz, t, who]] of [[-1.1, -1.4, 90, 'weaver'], [1.1, 0.1, -90, 'elder'], [-1.1, 0.8, 90, 'weaver']].entries())
      say({ ...country(P, SHED[0] + dx, Y + 0.35, SHED[1] + dz, t), id: 'dan-sai maker ' + i, role: who === 'elder' ? 'weaver' : who, act: 'mend', dry: true, same: true, star: 6, lines: LINES[i] }); // prettier-ignore
  });
  P.sound('birds', 20, 6, 0, { r: 60 });
  P.sound('chant', 25.5, 3, -14, { r: 24 });
  P.sound('crowd', 5, 1, -10, { r: 30, gain: 0.6 });
  P.sound('ghost drums', -6.8, Y + 1, -15.5, { r: 90 });
  P.sound('ghost bells', RING[0], Y + 0.9, RING[1], { r: 60 });
  P.point({ id: 'museum', name: 'The museum of the masks', local: 'พิพิธภัณฑ์ผีตาโขน', x: 11, z: 14, r: 4, kind: 'view', about: 'The hat is a basket in which sticky rice is steamed, bent open; the face is the broad foot of a palm leaf; the nose is carved from soft wood. The masks here are made up for this game after the build of the real ones.' }); // prettier-ignore
  P.point({ id: 'yard', name: 'The ghosts practise', local: 'ลานซ้อมผีตาโขน', x: 4, z: 0.6, r: 4, kind: 'view', about: 'A small rehearsal, mornings from half past nine and afternoons from half past three. When a prince came home whom all had thought dead, so the story goes, even the ghosts of the forest came along to the feast. The tin bells tell everybody that they are coming.' }); // prettier-ignore
  P.point({ id: 'workshop', name: 'Where masks are made', local: 'โรงทำหน้ากาก', x: SHED[0], z: SHED[1] - 4.6, r: 3.4, kind: 'view', about: 'The palm leaf has to dry for days before it takes the paint. Everybody paints as they like: no two masks are the same.' }); // prettier-ignore
}
const LINES = [
  [{ th: 'ต้องทาพื้นขาวก่อนจ้ะ แล้วค่อยลงสี', en: 'First the white ground, then the colours.', mood: 'glad' }],
  [{ th: 'จมูกยาว ๆ แบบนี้แหละ ถึงจะเป็นผีตาโขน', en: 'It takes a nose this long to make a proper Phi Ta Khon.', mood: 'laugh' }],
  [{ th: 'หวดเก่าที่บ้าน อย่าทิ้งนะ เอามาทำหมวกได้', en: 'Never throw an old rice steamer away. It makes a fine hat.', mood: 'glad' }],
]; // prettier-ignore

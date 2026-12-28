// Wat Si Suphan: the ordination hall in silver, its older neighbour in gold and white, the paved court. From the open map: place, size and direction of both halls.
// Guessed: their heights, the patterns, the nagas and lions at the stair, the boundary stones, the lamps and the colours they go through.
import { hall } from '../kit/halls.js';
import { naga, singha } from '../kit/figures.js';
import { sema } from '../kit/parts.js';
import { PALE, SILVER, disc } from '../wua-lai/silver.js';
export { place } from './place.js';
// the court: what lies near the hall takes its coloured light, so it is laid in squares whose share of it fades outwards
const LIT = [-11, -14, 5, 22]; // x and z from, x and z to
const COURT = [
  [[-11.55, 22], [8.9, 22], [1.3, 30.3], [-11.6, 26.7]],
  [[5, -14.05], [15, -8], [15, 15.4], [8.9, 22], [5, 22]],
  [[-11, -14], [-11, -15.7], [2.4, -15.6], [5, -14.05], [5, -14]],
  [[-11.55, 22], [-11.4, 9.6], [-11, -14], [-11, 22]],
]; // prettier-ignore
/** metres to the foot of the silver hall and its stair */
const off = (x, z) => Math.min(Math.hypot(Math.max(Math.abs(x) - 4.5, 0), Math.max(Math.abs(z) - 8.8, 0)), Math.hypot(Math.max(Math.abs(x) - 3, 0), Math.max(Math.abs(z - 9.5) - 1.8, 0))); // prettier-ignore
const NEW = { age: 0.08, glow: 1 };
/** the hall of silver: on every field of its walls and gables a disc that was beaten by hand */
function silver(g) {
  const W = ['steel', SILVER, { age: 0.12, glow: 0.9 }];
  hall(g, { style: 'lanna', w: 9, l: 17.6, floor: 0.9, wall: 3.6, bays: 5, porch: [1, 0], aisles: 0, front: 1, steps: 2.2, cheeks: false, base: ['wash', 0xc6cad0], stepMat: 'granite', walls: ['kanok', SILVER, { p: 1, age: 0.12, glow: 1 }], inner: ['kanok', SILVER, { p: 0.8, age: 0.15, glow: 0.5 }], altar: true, columns: { r: 0.24, mat: 'steel', colour: 0xdcd2c2, lotus: false, o: { glow: 1 } }, windows: { w: 0.8, h: 1.7, y: 0.8 }, frame: { skin: 'steel', colour: PALE, door: 'steel', doorColour: 0x8c9299 }, roof: { mat: 'steel', field: 0xb4b9c0, board: 'steel', frame: 'steel', gable: 'steel', ground: 0xb8bcc2, age: 0.12, soffit: 'steel', soffitColour: 0x8c9198 }, beam: ['steel', 0x9a9fa6], brackets: false }); // prettier-ignore
  if (!g.fine) return;
  for (const z of [3.6, -0.4]) g.at(0, 0.9, z, 0, 1, (g) => g.ink('carpet', undefined, { age: 0.4 }).box(0, 0, 0, 3.4, 0.018, 3.6)); // prettier-ignore
  g.ink('steel', PALE, NEW).at(0, 6.0, 9.45, 0, 1, (g) => {
    disc(g, 0.7);
    for (const [x, y, q] of [[1.3, -1.15, 0.42], [1.9, -2.15, 0.3], [0.45, -1.3, 0.3]]) for (const s of [-1, 1]) g.at(s * x, y, 0, 0, 1, (g) => disc(g, q)); // prettier-ignore
  });
  for (const s of [90, -90])
    g.at(0, 0.9, -1.6, s, 1, (g) => {
      for (let i = 0; i < 4; i++) g.ink(...W).at((i - 1.5) * 3.5 + 1.75, 1.9, 4.24, 0, 1, (g) => disc(g, 0.52));
      g.ink(...W)
        .box(0, 0.1, 4.22, 13.4, 0.16, 0.1)
        .box(0, 3.1, 4.22, 13.4, 0.16, 0.1);
      // and inside, between the windows
      for (let i = 0; i < 4; i++) g.ink(...W).at((i - 1.5) * 3.5 + 1.75, 1.7, 3.68, 180, 1, (g) => disc(g, 0.5));
    });
}
export function build(P) {
  const Y = P.ground(0, 0) + 0.02;
  P.part('silver hall', { near: 200, close: 20 }, (g) => g.at(0, Y, 0, 0, 1, silver));
  // two nagas come down the stair, two lions sit before it
  P.part('guardians', { near: 60, close: 12 }, (g) =>
    g.at(0, Y, 8.8, 0, 1, (g) =>
      g.both((g) => {
        naga(g, [[1.32, 1.12, -0.5], [1.32, 0.95, 0.25], [1.32, 0.42, 1.25], [1.34, 0.26, 1.9], [1.4, 0.26, 2.3]], 0.15, 1.25, { heads: 5, skin: 'steel', colour: PALE, belly: SILVER, trim: 'steel', o: NEW }); // prettier-ignore
        g.at(3.1, 0, 1.6, 0, 1, (g) => {
          g.ink('kanok', SILVER, { p: 1, ...NEW }).box(0, 0, 0, 0.95, 0.6, 1.2);
          g.ink('steel', PALE, NEW).box(0, 0.6, 0, 1.05, 0.07, 1.3);
          g.at(0, 0.67, 0, 0, 1, (g) => singha(g, 1.35, { skin: 'steel', colour: PALE, trim: 'steel', o: NEW }));
        });
      }),
    ),
  );
  // the boundary stones of an ordination hall: eight, at the corners and the middles
  const bounds = [[-5.6, 11.2], [5.35, 11.2], [-5.6, 0], [5.35, 0], [-5.6, -9.7], [5.35, -9.7], [0, -9.9]].map(([x, z]) => [x, P.ground(x, z) + 0.06, z, Math.abs(x) > 1 && !z ? 90 : 0]); // prettier-ignore
  P.copies('boundary stones', { near: 60, close: 10, solid: true }, (g) => sema(g, 1.0, { mat: 'steel', colour: SILVER, o: { age: 0.2, glow: 1 } }), bounds); // prettier-ignore
  // ---- the older hall beside it ----
  P.part('old hall', { near: 160, close: 16 }, (g) => {
    // the coloured light is meant for the silver: this one has the warm lamps at its door and windows alone
    const ink = g.ink;
    g.ink = (m, c, o) => ink.call(g, m, c, { ...o, glow: 0 });
    g.at(10.2, P.ground(10.2, 5.6) + 0.02, 5.6, 0, 1, (g) => hall(g, { style: 'lanna', w: 7.2, l: 16, floor: 0.6, wall: 3.0, bays: 5, porch: [1, 0], aisles: 0, front: 1, steps: 2, altar: true })); // prettier-ignore
    delete g.ink;
  });
  P.part('court', { near: 120, close: 40, solid: false }, (g) => {
    const lay = (plan, glow = 0) =>
      P.paving(g, plan, { mat: 'slabs', colour: 0xb4b0a8, ink: { age: 0.45, glow }, lift: 0.05, y: Y - 0.02 });
    COURT.forEach((plan) => lay(plan));
    const [x0, z0, x1, z1] = LIT, d = g.fine ? 0.8 : 4; // prettier-ignore
    for (let x = x0; x < x1 - 0.01; x += d)
      for (let z = z0; z < z1 - 0.01; z += d) {
        const a = Math.max(0, 1 - off(x + d / 2, z + d / 2) / 8);
        lay([[x, z], [x + d, z], [x + d, z + d], [x, z + d]], a); // prettier-ignore
      }
  });
  lights(P, Y);
  life(P);
}
// violet, blue, turquoise, green, rose: a quarter of a minute each, one melting into the next
const HUES = [[0.36, 0.09, 1], [0.05, 0.2, 1], [0.03, 0.62, 0.8], [0.08, 0.75, 0.25], [1, 0.12, 0.45]]; // prettier-ignore
function lights(P, Y) {
  for (const [x, z] of [[-6.6, 7], [-6.6, -6], [5.6, 11.6], [-2.6, 12.6]]) P.lamp(x, Y + 0.5, z, 0.4, 0xc4c0ff, { spark: false }); // prettier-ignore
  P.lamp(0, Y + 3.6, 5, 0.6, 0xffc070, { spark: false }); // gold, from within
  P.lamp(10.2, Y + 3, 14.4, 0.6, 0xffb868, { spark: false });
  for (const z of [1, 9]) P.lamp(6, Y + 2.6, z, 0.35, 0xffb868, { spark: false });
  const mix = (t) => {
    const s = (((t / 15) % 5) + 5) % 5, i = Math.floor(s), k = Math.min(1, Math.max(0, (s - i - 0.4) / 0.6)), q = k * k * (3 - 2 * k); // prettier-ignore
    return HUES[i].map((a, j) => a + (HUES[(i + 1) % 5][j] - a) * q);
  };
  P.flood(0xa070ff, 5, 11, 0, { under: 0.4 });
  // (the page plays P.flood() back once only, so what changes is written where the shaders read it)
  P.tick((dt, eye, time) => P.look.u.uFlood.value.set(...mix(time).map((v) => v * 4.5), 11));
}
function life(P) {
  P.crowd(0, -0.6, 5, 1.6, { y: 0.92, turn: 180, hall: true });
  P.crowd(10.2, 5, 3, 1.2, { y: 0.62, turn: 180, hall: true });
  P.crowd(4.6, 17.5, 4, 1.4, { turn: 205, hours: [8, 21], snap: { share: 0.5 } });
  P.crowd(-8, 6, 2, 0.8, { turn: 100, hours: [8, 20] });
  P.walk([[-9.5, 25], [-9, 12], [-8.6, -12]], { width: 1.4, perMetre: 0.06, hours: [7, 21] }); // prettier-ignore
  P.sound('birds', 0, 6, 10, { r: 60, gain: 0.5 });
  P.sound('bell', 0, 5, 0, { r: 40, gain: 0.3, every: 50 });
  P.point({ id: 'silver-hall', name: 'The Silver Hall', local: 'อุโบสถเงิน', x: -1.5, z: 15, r: 6, kind: 'shrine', about: 'Early in this century the smiths of Wua Lai began to clad their ordination hall in beaten metal: silver for what is holy, aluminium and tin for the rest. The temple itself is some five hundred years old.' }); // prettier-ignore
}

// Mahachai: a railway that ends in a fish market. The rails run under the iron roof (hall.js) and sink into the floor among counters of fish on ice
// (fish.js); the train is the one of js/th/transit, which stops with its nose at the red board. Cats: cats.js. What is sold where is made up.
import { hanging, spread } from '../market/stalls.js';
import { dice } from '../kit/ruins.js';
import { cats } from './cats.js';
import { BOARDS, board, counter, crate, D, HIGH, W } from './fish.js';
import { halls, LANES, TOP } from './hall.js';
export { place } from './place.js';
const { floor, sin, cos, hypot } = Math;
const free = (x) => LANES.every(([a, b]) => x + W / 2 < a || x - W / 2 > b);
// counters: x, z, turn (0: buyers in the south), what lies on it
const C = [];
{
  const r = dice(12);
  const row = (x0, x1, z, turn, step, some, ok = () => true) => { let i = 0; for (let x = x0; x <= x1; x += step, i++) if (ok(x)) C.push({ x, z, turn, seed: C.length, sells: some[(i + floor(r() * 2)) % some.length], manned: i % 5 !== 3 }); }; // prettier-ignore
  // beside the rail, their backs to the wall
  row(-55.5, 14, -5, 0, 2.75, ['mackerel', 'sea bass', 'prawns', 'mixed', 'squid', 'crabs', 'red snapper']);
  // where it ends: rows across the hall
  row(-88.8, -61, -4.9, 0, 2.85, ['sea bass', 'crabs', 'red snapper', 'prawns', 'mixed', 'squid']);
  row(-88.8, -66, 7.3, 180, 2.85, ['prawns', 'mackerel', 'sea bass', 'crabs', 'mixed']);
  row(-88.8, -62, 10.2, 0, 2.85, ['squid', 'red snapper', 'mackerel', 'prawns']);
  row(-88.8, -62, 15.2, 180, 2.85, ['crabs', 'mixed', 'sea bass', 'mackerel']);
}
// tables of dried things, sweets and lunch along the back of the platform
const T = [];
for (let x = -36, i = 0; x < 14; x += 2.75, i++) if (free(x)) T.push({ x, z: 8, turn: 180, seed: i, sells: ['dried', 'snacks', 'food', 'dried', 'sweets', 'fruit'][i % 6] }); // prettier-ignore
// the market beside it: greens, fruit and what goes with fish, two rows back to back
for (let x = -89, i = 0; x < -22; x += 2.85, i++) for (const [z, turn, k] of [[-12.4, 0, 0], [-15.6, 180, 3]]) if (i % 8 !== 5) T.push({ x, z, turn, seed: i * 2 + k, sells: ['veg', 'herbs', 'fruit', 'dried', 'veg', 'herbs'][(i + k) % 6] }); // prettier-ignore
const at = (c, a, b, y = 0) => { const t = (c.turn * Math.PI) / 180; return [c.x + a * cos(t) + b * sin(t), y, c.z - a * sin(t) + b * cos(t), c.turn]; }; // prettier-ignore
export function build(P) {
  P.flood(0xfff0d4, 0.7, 5, 1.6);
  halls(P);
  // ---- counters and what lies on them ----
  for (let k = 0; k < 4; k++) P.part('counters ' + k, { near: 46, close: 0 }, (g) => { for (const c of C) if (c.seed % 4 === k) g.at(c.x, 0.045, c.z, c.turn, 1, (g) => counter(g, c.seed)); }); // prettier-ignore
  const rows = (name) => C.filter((c) => c.sells === name).map((c) => at(c, -0.06, 0.02, 0.045 + HIGH + 0.05));
  for (const name of BOARDS) P.copies('fish ' + name, { near: 15, close: 3, far: 60 }, (g) => board(P, g.push().tilt(7), name) ?? g.pop(), rows(name)); // prettier-ignore
  P.part('tables', { near: 32, close: 0 }, (g) => { for (const c of T) g.at(c.x, 0.045, c.z, c.turn, 1, (g) => { counter(g, c.seed + 1, { tile: 0xb89868 }); if (g.fine && c.seed % 4 === 1) g.at(0, 2.3, 0.4, 0, 1, (g) => hanging(g, 2, ['bags', 'garlic'][(c.seed >> 2) % 2], c.seed)); }); }); // prettier-ignore
  for (const theme of new Set(T.map((c) => c.sells))) P.copies('table ' + theme, { near: 14, close: 2.6, far: 60 }, (g) => (g.fine ? spread(g, theme, 2.05, 1, 3, { tags: P, step: 0.05 }) : g.ink('plain', 0xb08a50).box(0, 0, 0, 1.9, 0.1, 0.9)), T.filter((c) => c.sells === theme).map((c) => at(c, -0.06, 0, 0.045 + HIGH + 0.05))); // prettier-ignore
  // ---- crates and tubs on the wet floor ----
  const r = dice(5), boxes = []; // prettier-ignore
  for (const c of C) if (c.z < 0 || c.x < -59) for (let i = 0; i < 2; i++) if (r() < 0.62) boxes.push([...at(c, (i - 0.5) * 1.1 + 0.2 * (r() - 0.5), D / 2 + 0.32, 0.045).slice(0, 3), c.turn + 8 * (r() - 0.5), 1, undefined, c.seed]); // prettier-ignore
  for (let k = 0; k < 4; k++) P.copies('crates ' + k, { near: 16, close: 0, far: 70, solid: true }, (g) => crate(g, k), boxes.filter((_, i) => i % 4 === k).map((b) => b.slice(0, 4))); // prettier-ignore
  const heaps = C.filter((c) => c.seed % 3 === 1).map((c) => at(c, 0.5, -D / 2 - 0.75, 0.045));
  // boxes of white foam, taped and written on, in stacks
  P.copies('foam boxes', { near: 30, close: 9, far: 70, solid: true }, (g) => { for (let i = 0; i < (g.fine ? 4 : 1); i++) g.at(0.03 * sin(i * 5), i * 0.37, 0.03 * cos(i * 3), i * 3 - 4, 1, (g) => { g.ink('plain', 0xe9ebe6, { age: 0.35 }).box(0, 0, 0, 0.66, g.fine ? 0.29 : 1.46, 0.46); if (g.fine) g.ink('plain', 0xf3f4f0, { age: 0.25 }).box(0, 0.295, 0, 0.7, 0.07, 0.5); if (g.close) g.ink('plain', 0xb09058).box(0, 0.05, 0, 0.055, 0.325, 0.512); }); }, heaps); // prettier-ignore
  // the drain in front of the counters, under a grating
  P.part('drain', { near: 40, close: 12, solid: false }, (g) => {
    if (!g.fine) return;
    for (const [x0, x1, z] of [
      [-57, 15.6, -3.55],
      [-90, -60, -3.45],
      [-90, -60, 11.65],
    ]) {
      // prettier-ignore
      g.ink('plain', 0x24241f).quad([x0, 0.05, z + 0.13], [x1, 0.05, z + 0.13], [x1, 0.05, z - 0.13], [x0, 0.05, z - 0.13], { E: false });
      g.ink('steel', 0x8a8c86, { age: 0.5 });
      for (const e of [-0.13, 0.13]) g.box((x0 + x1) / 2, 0.045, z + e, x1 - x0, 0.014, 0.025);
      if (g.close) for (let x = x0; x < x1; x += 0.12) g.box(x, 0.045, z, 0.03, 0.01, 0.24, { no: 'xXY' });
    }
  });
  // ---- people ----
  for (const c of C) if (c.manned) { const [x, , z] = at(c, -0.25, -D / 2 - 0.42); P.crowd(x, z, 1, 0.12, { turn: c.turn, y: 0.05, who: 'market', hours: [4.5, 19] }); } // prettier-ignore
  for (const c of T) if (c.seed % 4 !== 2) { const [x, , z] = at(c, 0.2, -D / 2 - 0.25); P.crowd(x, z, 1, 0.1, { turn: c.turn, y: 0.05, who: 'market', hours: [5, 20] }); } // prettier-ignore
  for (const c of C) if (c.seed % 3 === 0 && hypot(c.x + 62, c.z) > 5.5) { const [x, , z] = at(c, 0.2, D / 2 + 0.95); P.crowd(x, z, 1 + (c.seed % 2), 0.4, { turn: c.turn + 180, y: 0.05, hours: [5, 19] }); } // prettier-ignore
  P.walk([[14, -2.9], [-20, -3], [-54, -3]], { width: 0.9, perMetre: 0.09, y: 0.05, hours: [5, 20] }); // prettier-ignore
  P.walk([[14, 6.1], [-20, 6.2], [-56, 6.1], [-62, 3.8]], { width: 0.8, perMetre: 0.1, y: 0.05, hours: [5, 21] }); // prettier-ignore
  P.walk([[-60, 12.7], [-90, 12.7]], { width: 1.6, perMetre: 0.14, y: 0.05, hours: [5, 19] }); // prettier-ignore
  P.walk([[-22, -9.4], [-60, -9.6], [-90, -9.4]], { width: 1.8, perMetre: 0.1, y: 0.05, hours: [5, 19] }); // prettier-ignore
  P.walk([[-73, -2.2], [-90, -1.6]], { width: 1.8, perMetre: 0.12, y: 0.05, hours: [5, 19] }); // prettier-ignore
  for (const [x, n] of [[-44, 3], [-28, 4], [-12, 3], [3, 3]]) P.crowd(x, 3.4, n, 1.1, { y: TOP, hours: [5, 20.5] }); // prettier-ignore
  P.seat(
    [-48, -35, -18.4, -2.6, 9].map((x, i) => [x + 0.4 * (i % 2 ? 1 : -1), TOP + 0.46, 4.42, 180]),
    { hours: [5, 20.5] },
  );
  (P.sound('market', -70, 1.5, 2, { r: 40 }), P.sound('market', -20, 1.5, -3, { r: 40, gain: 0.7 }));
  cats(P);
  P.point({ id: 'end', name: 'The end of the line', local: 'สุดทางรถไฟ', x: -59.5, z: -1.2, r: 4, kind: 'station', about: 'The line was laid to carry fish to Bangkok, and it still smells a little of its first passengers.' }); // prettier-ignore
  P.point({ id: 'fish', name: 'Mahachai fish market', local: 'ตลาดปลามหาชัย', x: -76, z: 1.4, r: 5, kind: 'food', about: 'Boats bring the catch up the Tha Chin river in the night. Crabs are sold with their claws tied, for the peace of everybody.' }); // prettier-ignore
}

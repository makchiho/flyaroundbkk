// Wat Phra Yai on Ko Fan, Samui: the golden image on its terrace, the gallery round it, the stair between nagas, the bells one strikes on the way round.
// Relied on: outlines and ways of the open map; height (12 m), year (1972) and posture of the image as commonly given. Worked out here: terrace, gallery, roofs.
import { buddha } from '../kit/figures.js';
import { bell, bench, lampPost, nagaStair, pot } from '../kit/parts.js';
import { templeFlag } from './flag.js';
import { cloister, hall, offerings, platform } from '../kit/halls.js';
import { stall } from '../kit/houses.js';
import { boat } from '../kit/town.js';
import { COPY } from '../kit/mats.js';
import { clock } from '../../play/online/clock.js';
import { keepers } from '../market/keepers.js';
export { place } from './place.js';
const { sin, cos, PI, max, abs } = Math;
const T = 4.2, W = 17, D = 18, BASE = 4.4; // the terrace: height, half its length and breadth; the seat of the image // prettier-ignore
const N = 26, RISE = T / N, TREAD = 0.34; // prettier-ignore
export function build(P) {
  P.flood(0xffe0a8, 1.8, 18, 0, { aloft: [4.4, 1.2] }); // the second row stands on the terrace, for the image
  P.part('terrace', { near: 300, close: 26 }, (g) => {
    platform(g, 2 * W, 2 * D, T, { mat: 'wash', o: { age: 0.45 }, floor: ['tiles', 0xb8674a, { age: 0.3 }] });
    if (g.fine) {
      // arches of blind windows along the wall, a band of red
      for (const [t, l, d] of [[0, 2 * W, D], [180, 2 * W, D], [270, 2 * D, W], [90, 2 * D, W]]) {
        const n = Math.round(l / 3.4), w = l / n; // prettier-ignore
        g.push().turn(t);
        for (let i = 0; i < n; i++) {
          const x = (i + 0.5 - n / 2) * w;
          if (t === 90 && abs(x) < 4.2) continue; // the stair
          g.ink('wash', undefined, { age: 0.3 }).box(x - w / 2, 0.4, d - 0.4, 0.5, T - 0.9, 0.66).box(x + w / 2, 0.4, d - 0.4, 0.5, T - 0.9, 0.66);
          g.ink('paint', 0x8e2a20, { age: 0.25 }).box(x, 0.95, d - 0.42, w - 1.0, T - 2.0, 0.5);
          g.ink('gold', undefined, { age: 0.2 }).at(x, 0.95 + (T - 2) / 2, d - 0.17, 0, 1, (g) => { for (let k = 0; k < 8; k++) g.push().roll(k * 45).tri([-0.13, 0.2, 0.03], [0.13, 0.2, 0.03], [0, 0.78, 0.01], { E: false }).pop(); g.ball(0, 0, 0, 0.17, 0.17, 0.07, 10); }); // prettier-ignore
        }
        g.pop();
      }
      // a balustrade on the side of the sea of roofs is the gallery itself; to both sides of the stair a low wall with lotus buds
      for (const s of [-1, 1]) {
        g.ink('wash', undefined, { age: 0.4 }).box(W - 0.3, T, s * 10.4, 0.3, 0.95, 14.2);
        for (let i = 0; i < 6; i++) g.ink('wash').at(W - 0.3, T + 0.95, s * (3.8 + i * 2.7), 0, 1, (g) => g.box(0, -0.95, 0, 0.5, 1.05, 0.5).ink('gold').round([[0.16, 0.1], [0.2, 0.2], [0.12, 0.36], [0, 0.52]], 10)); // prettier-ignore
      }
    }
  });
  P.part('stair', { near: 240, close: 24 }, (g) => {
    g.push().at(W + N * TREAD, 0, 0, 90, 1, (g) => nagaStair(g, N, 5, { rise: RISE, tread: TREAD, r: 0.42, head: 3.5, heads: 7, colour: 0x2f8a54, skin: 'mosaic' })).pop(); // prettier-ignore
  });
  // the gallery on three sides: he has his back to it, the bells hang in it
  const roof = { field: 0xb4461f, border: 'green' };
  P.part('gallery west', { near: 240, close: 20 }, (g) => g.at(-W + 0.3, T, 0, 90, 1, (g) => cloister(g, 2 * D - 0.8, { d: 3.8, h: 3.3, bay: 3.9, floor: 0.35, roof }))); // prettier-ignore
  for (const s of [-1, 1]) P.part('gallery ' + (s < 0 ? 'north' : 'south'), { near: 240, close: 20 }, (g) => g.at(-2.2, T, s * (D - 0.3), s < 0 ? 0 : 180, 1, (g) => cloister(g, 2 * W - 6.6, { d: 3.8, h: 3.3, bay: 3.9, floor: 0.35, roof }))); // prettier-ignore
  // the seat: a drum with lotus petals, and he on it, looking to the rising sun
  P.part('great image', { near: 420, close: 40 }, function* (g) {
    g.push().move(-1.5, T, 0);
    g.ink('wash', undefined, { age: 0.3, glow: 1 }).round([[7.2, 0], [7.2, 0.35], [6.8, 0.35], [6.8, 0.7], [6.02, 0.8], [6.0, BASE - 1.1]], g.sides(48, 18)); // prettier-ignore
    g.ink('petal', 0xe8b83c, { glow: 1, age: 0.15 }).round([[6.0, BASE - 1.15], [6.95, BASE - 0.45], [6.6, BASE]], g.sides(48, 18));
    g.ink('gold', undefined, { glow: 1, age: 0.12 }).round([[6.6, BASE], [6.4, BASE + 0.08], [0, BASE + 0.08]], g.sides(48, 18)); // prettier-ignore
    if (g.fine) g.ring(20, (g) => { g.ink('gold', undefined, { age: 0.2 }).box(0, 0.8, 6.1, 0.22, BASE - 1.95, 0.24); g.ink('paint', 0x8e2a20, { age: 0.2 }).turn(9).box(0, 1.15, 5.96, 1.25, BASE - 2.6, 0.2); }); // prettier-ignore
    yield;
    g.move(-0.6, BASE, 0).turn(90);
    buddha(g, 12, { pose: 'earth', skin: 'gold', manner: 'sukhothai', o: { glow: 1, age: 0.12 } });
    g.pop();
  });
  P.part('offerings', { near: 90, close: 14 }, (g) => {
    g.at(7.4, T, 0, 90, 1, (g) => {
      g.ink('paint', 0x9a2a1e, { age: 0.2 }).box(0, 0, 0, 4.4, 0.8, 0.9).ink('gold').box(0, 0.8, 0, 4.6, 0.07, 1.05, { under: true });
      g.at(0, 0.87, 0, 0, 1, (g) => offerings(g, 4));
      g.ink('bronze', undefined, { age: 0.4 }).round([[0.5, 0], [0.42, 0.1], [0.3, 0.3], [0.55, 0.8], [0.62, 1.05], [0.54, 1.05], [0.5, 0.9]].map(([r, y]) => [r, y]), g.sides(22, 8), {}); // prettier-ignore
    });
    for (const z of [-4.2, 4.2]) g.at(9.6, T, z, 0, 1.3, (g) => pot(g, 0.7));
  });
  // the bells: a frame before the gallery on three sides, as many as there are days in a month
  const rows = [], hang = []; // prettier-ignore
  for (const [x, z, t] of [[-11.8, -9, 90], [-11.8, 0, 90], [-11.8, 9, 90], [-7, -12.6, 0], [2, -12.6, 0], [-7, 12.6, 180], [2, 12.6, 180]]) { rows.push([x, T, z, t]); for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 1.55, a = (t * PI) / 180; hang.push([x + cos(a) * u, T + 2.24, z - sin(a) * u, t, [1, 1, 1]]); } } // prettier-ignore
  P.copies('frame of bells', { near: 70, far: 260 }, (g) => { g.ink('teak', 0x7a2a1c, { age: 0.3 }).both((g) => g.box(3.3, 0, 0, 0.2, 2.5, 0.2)).box(0, 2.3, 0, 7.3, 0.2, 0.2, { under: true }); if (g.fine) g.ink('gold').both((g) => g.at(3.3, 2.5, 0, 0, 1, (g) => g.round([[0.14, 0], [0.16, 0.1], [0, 0.4]], 8))); }, rows); // prettier-ignore
  P.copies('bell', { near: 45, far: 200 }, (g) => bell(g, 1.05), hang);
  // the hall of the monks and the shops at the foot
  P.part('hall', { near: 240, close: 24 }, function* (g) { g.push().move(33, 0, 27.5).turn(90); hall(g, { style: 'central', w: 13, l: 25, floor: 1, wall: 4.4, bays: 6, porch: [1, 0], aisles: 2, front: 1, steps: 3, altar: true, roof: { laps: 3, front: 1, back: 1, field: 0xb4461f, border: 'green' } }); yield; g.pop(); }); // prettier-ignore
  const SHOPS = [[34, -8.5, 6], [39, -7.8, 10], [44, -7, 12], [49, -5.8, 14], [54, -4.4, 16], [59, -2.8, 17], [64, -1.2, 17]]; // prettier-ignore
  for (const k of [0, 4]) P.part('shops ' + k, { near: 110, close: 14 }, (g) => SHOPS.slice(k, k + 4).forEach(([x, z, t], i) => g.at(x, 0.03, z, -t, 1, (g) => stall(g, 3, { goods: ['fruit', 'cloth', 'flowers', 'food'][(i + k) % 4], cover: 'awning', colour: [0xc8502e, 0x2a6a8a, 0xe0b040, 0x3a8a5a][(i + k) % 4], seed: i + k })))); // prettier-ignore
  keepers(P, SHOPS.map(([x, z, t]) => [x, z, -t, 0.03]), [7.5, 20.5], 820);
  P.part('court', { near: 220, close: 0, solid: false }, (g) => {
    P.paving(g, [[-23, -23], [22, -23], [30, -12], [66, -5], [78, 8], [74, 20], [48, 13], [19, 11], [19, 23], [-23, 23]], { mat: 'slabs', colour: 0xc2b49c, ink: { age: 0.45 }, lift: 0.05 }); // prettier-ignore
  });
  const flags = [], posts = []; // prettier-ignore
  for (let i = 0; i < 7; i++) { const x = 29 + i * 6.4; flags.push([x, 0, (i % 2 ? 7.5 : -7.2) + max(0, x - 40) * 0.22, 90 + i * 40, 1]); } // prettier-ignore
  for (const [x, z] of [[24, -6], [24, 6], [36, -7], [50, -6], [64, 6], [-20, -21], [-20, 21], [12, -21]]) posts.push([x, 0, z]);
  P.copies('flag', { near: 70, far: 320, solid: false }, (g) => templeFlag(g), flags);
  P.copies('lamp post', { near: 60, far: 300 }, (g) => lampPost(g, 3.6, { style: 'lantern', colour: 0x6a2a1a }), posts);
  for (const [x, y, z] of posts) P.lamp(x, y + 3.6, z, 0.6, 0xffdca8);
  for (const [x, z] of [[9, -8], [9, 8], [-9, -9], [-9, 9]]) P.lamp(x, T + 3, z, 0.7, 0xffd69a, { spark: false, r: 12 });
  P.part('benches', { near: 60, close: 12 }, (g) => { for (const [x, z, t] of [[27, -10, 0], [68, 12, 200], [-10, -21.6, 180], [4, -21.6, 180]]) g.at(x, 0.05, z, t, 1, (g) => bench(g, 2)); }); // prettier-ignore
  // fishing boats off the shore ride at anchor
  const SHORE = [[-34, -58, 20], [-8, -66, 40], [22, -52, 65], [52, -44, 30], [84, -34, 80], [30, -84, 50]]; // prettier-ignore
  const boats = P.copies('boat at anchor', { near: 90, far: 900, solid: false }, (g) => boat(g, 9, { kind: 'longtail', colour: COPY }), SHORE.map(([x, z, t], i) => [x, -2.6, z, t, 1, [0xc83a2a, 0x2a7a9a, 0xe0a030, 0x3a8a5a][i % 4]])); // prettier-ignore
  P.tick(() => { const t = clock.time() % 86400; SHORE.forEach(([x, z, a], i) => boats.set(i, [x, -2.62 + 0.09 * sin(t * 0.9 + i * 2), z, a + 7 * sin(t * 0.11 + i), 1, [0xc83a2a, 0x2a7a9a, 0xe0a030, 0x3a8a5a][i % 4]])); }); // prettier-ignore
  for (const [k, x, z, h] of [['coconut', 26, -18, 12], ['coconut', 30, -20, 14], ['coconut', -23, -27, 13], ['coconut', -27, -20, 11], ['coconut', 72, -6, 12], ['coconut', 78, -2, 14], ['frangipani', 23.5, -13, 5], ['frangipani', 23.5, 13, 5], ['frangipani', 54, 11, 5], ['fig', 13, 32, 11], ['coconut', -26, 22, 12], ['coconut', 52, 38, 13], ['flame', 60, 20, 8]]) P.tree(k, x, z, h, { turn: x * 11 }); // prettier-ignore
  P.crowd(10.4, 0, 5, 1.8, { y: T, turn: 270 });
  P.crowd(-10, -9, 3, 1.2, { y: T });
  P.crowd(1, 10.4, 3, 1.2, { y: T });
  for (const [x, z, n] of [[31, 0, 5], [44, -2, 4], [58, 3, 5], [27, 8, 3]]) P.crowd(x, z, n, 2.4);
  P.walk([[70, 9], [48, 3], [30, 0], [W + N * TREAD + 1.5, 0]], { width: 4, perMetre: 0.14 });
  P.walk([[W + N * TREAD, 0.05, 0.8], [W, T, 0.8], [11, T, 1.5]], { width: 2, perMetre: 0.2 });
  P.sound('surf', 0, -2, -50, { r: 90, gain: 0.7 });
  P.sound('birds', 28, 8, -18, { r: 40 });
  P.smoke([[7.4, T + 1.05, 0.1, 0.9, 2], [7.3, T + 1.05, -0.12, 0.7, 2]]); // prettier-ignore
  P.point({ id: 'image', name: 'The Big Buddha', local: 'พระพุทธโคดม', x: 11, y: T, z: 0, r: 7, kind: 'view', about: 'Twelve metres high and made in 1972. His right hand touches the earth, which he called to witness on the night of his awakening.' }); // prettier-ignore
  P.point({ id: 'bells', name: 'The bells', local: 'ระฆัง', x: -9.5, y: T, z: 0, r: 5, kind: 'view', about: 'Whoever walks round strikes each bell once; it is said to bring good fortune.' }); // prettier-ignore
}

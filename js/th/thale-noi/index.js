// The pier of Thale Noi: a plank way of 176 m with a hut at its end, water lilies on both sides, boats, sedge drying on the shore, and a herd of
// buffalo that swims past. The beasts are those of js/th/animals, led along a round of their own.
import { boat, jetty } from '../kit/town.js';
import { stall } from '../kit/houses.js';
import { COPY } from '../kit/mats.js';
import { boards } from '../lotus-lake/boards.js';
import { egret, raft } from '../lotus-lake/index.js';
import { keepers } from '../market/keepers.js';
export { place } from './place.js';
const { sin, cos, PI, hypot, floor, min } = Math;
const DECK = 1.35, END = -176, W = 2.6; // prettier-ignore
const dice = (x, z, k = 0) => ((s) => s - floor(s))(sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453);
// the round of the herd: out of the shallows, along the pier, across to deeper water and home
const ROUND = [[26, -4], [20, -16], [12, -32], [8.5, -50], [8.5, -72], [13, -90], [23, -95], [30, -82], [32, -58], [31, -30], [30, -12]]; // prettier-ignore
const HERD = 8;
const near = (x, z) => { let d = 1e9; ROUND.forEach(([a, b], i) => { const [c, e] = ROUND[(i + 1) % ROUND.length], u = min(1, Math.max(0, ((x - a) * (c - a) + (z - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2))); d = min(d, hypot(a + (c - a) * u - x, b + (e - b) * u - z)); }); return d; }; // prettier-ignore

function hut(g) {
  // open on all sides, a hipped roof of tin over eight posts, benches along the rail
  const R = 3.6, H = DECK + 2.7; // prettier-ignore
  g.push().move(0, 0, END - 3);
  g.ink('teak', 0x8a7258, { age: 0.7, q: 1 }).box(0, DECK - 0.14, 0, 2 * R, 0.14, 2 * R, { under: true });
  g.ink('teak', 0x7a6248, { age: 0.7 });
  for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || z) g.box(x * (R - 0.12), -4, z * (R - 0.12), 0.17, 4 + (x === 0 && z === 1 ? DECK - 0.1 : H), 0.17); // prettier-ignore
  for (const s of [-1, 1]) (g.box(s * (R - 0.12), H, 0, 0.12, 0.16, 2 * R), g.box(0, H, s * (R - 0.12), 2 * R, 0.16, 0.12)); // prettier-ignore
  for (const [x, z, a] of [[-R + 0.12, 0, 90], [R - 0.12, 0, 90], [0, -R + 0.12, 0]]) g.at(x, DECK, z, a, 1, (g) => { g.box(0, 0.92, 0, 2 * R - 0.3, 0.07, 0.1).box(0, 0.44, 0.2 * (z ? 1 : x < 0 ? 1 : -1), 2 * R - 0.5, 0.05, 0.4, { under: true }); for (let i = -3; i < 4; i++) g.box(i * 0.95, 0, 0, 0.05, 0.92, 0.05); }); // prettier-ignore
  const E = R + 0.75, y = H + 0.05, t = H + 1.75; // prettier-ignore
  g.ink('iron', 0x9a4a34, { age: 0.5 });
  for (let k = 0; k < 4; k++) { const c = [[-E, E], [E, E], [E, -E], [-E, -E]], [a, b] = [c[k], c[(k + 1) % 4]]; g.tri([a[0], y, a[1]], [b[0], y, b[1]], [0, t, 0]).tri([b[0], y - 0.04, b[1]], [a[0], y - 0.04, a[1]], [0, t - 0.04, 0]); } // prettier-ignore
  g.ink('teak', 0x6a4c34).tube(
    [
      [0, t - 0.1, 0, 0.05],
      [0, t + 0.45, 0, 0.012],
    ],
    6,
  );
  g.pop();
}
/** sedge in sheaves, set up to dry like tents */
function sheaf(g) {
  const n = g.fine ? 26 : 9;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, r = 0.2 + 0.22 * dice(i, 1), h = 1.35 + 0.35 * dice(i, 2); // prettier-ignore
    g.ink('bamboo', [0x9aa05a, 0xb0a860, 0x7f8f4c][i % 3], { age: 0.2 }).tube([[r * cos(a), 0, r * sin(a), 0.03], [0.05 * cos(a), h * 0.62, 0.05 * sin(a), 0.026], [0.26 * cos(a + 0.5), h, 0.26 * sin(a + 0.5), 0.006]], g.fine ? 5 : 3); // prettier-ignore
  }
  g.ink('bamboo', 0xa88a50).round(
    [
      [0.08, 0.82],
      [0.09, 0.9],
    ],
    8,
  );
}
function weaving(g) {
  // a low platform, rolled mats, one half finished, bags on a rail
  g.ink('teak', 0x8a6a48, { age: 0.6 }).box(0, 0.32, 0, 3.2, 0.06, 1.9, { under: true });
  for (const x of [-1.45, 1.45]) for (const z of [-0.8, 0.8]) g.box(x, 0, z, 0.09, 0.32, 0.09);
  g.ink('bamboo', 0xc8b070, { age: 0.1 }).box(-0.3, 0.38, 0.1, 1.7, 0.012, 1.3);
  for (let i = 0; i < 5; i++) g.ink('bamboo', [0xc8b070, 0xa8503a, 0x8a9a58, 0xd0b878, 0x6a4a7a][i]).tube([[0.95 + (i % 3) * 0.2, 0.48 + (i > 2 ? 0.17 : 0), -0.75, 0.09], [0.95 + (i % 3) * 0.2, 0.48 + (i > 2 ? 0.17 : 0), 0.75, 0.09]], 10); // prettier-ignore
  g.ink('bamboo', 0x9a8450);
  for (const x of [-1.5, 1.5])
    g.tube(
      [
        [x, 0, -1.15, 0.035],
        [x, 1.95, -1.15, 0.03],
      ],
      6,
    );
  g.tube(
    [
      [-1.6, 1.88, -1.15, 0.022],
      [1.6, 1.88, -1.15, 0.022],
    ],
    6,
  );
  for (let i = 0; i < 6; i++) {
    const x = -1.25 + i * 0.5, c = [0xc8b070, 0xb85a3a, 0x7f9450, 0xd8c080, 0x7a5a8a, 0xc07a3a][i]; // prettier-ignore
    g.ink('bamboo', c, { age: 0.1 }).box(x, 1.22, -1.15, 0.36, 0.34, 0.14);
    if (g.fine) g.ink('teak', 0x5a3a22).tube([[x - 0.12, 1.55, -1.15, 0.01], [x - 0.07, 1.82, -1.15, 0.01], [x, 1.9, -1.15, 0.01], [x + 0.07, 1.82, -1.15, 0.01], [x + 0.12, 1.55, -1.15, 0.01]], 4); // prettier-ignore
  }
}

export function build(P) {
  P.part('pier', { near: 200, close: 22, far: 900 }, (g) => {
    g.solid(true);
    jetty(
      g,
      [
        [0, 1.5],
        [0, END],
      ],
      DECK,
      W,
      { down: 4.4, rail: 0, every: 4 },
    );
    g.ink('teak', 0x7a6248, { age: 0.7 });
    // a rail on the side the wind comes from, open towards the herd and the boats
    for (let z = -8; z > END; z -= 4) g.box(-W / 2 + 0.06, DECK, z, 0.09, 0.95, 0.09);
    g.box(-W / 2 + 0.06, DECK + 0.95, (END - 8) / 2, 0.1, 0.06, -END - 8);
    if (g.fine) g.box(-W / 2 + 0.06, DECK + 0.5, (END - 8) / 2, 0.05, 0.06, -END - 8);
  });
  P.part('hut', { near: 160, close: 22, far: 900 }, hut);
  P.part('name', { near: 90, far: 240 }, (g) => {
    g.ink('teak', 0x6a4c34, { age: 0.5 });
    for (const s of [-1, 1]) g.box(s * 1.75, 0.6, 1.2, 0.2, 3.5, 0.2);
    g.box(0, 3.95, 1.2, 4.3, 0.16, 0.24);
    g.at(0, 3.1, 1.24, 0, 1, (g) => P.sign(g, ['ทะเลน้อย', 'THALE NOI'], 3.2, 0.8, { back: 0x2f5a4a, ink: 0xf4e8c0, night: true })); // prettier-ignore
  });
  // ---- boats, bow to the pier ----
  const BOATS = [[-5.9, -14, 92, 0xe0702a], [-6.1, -18.4, 88, 0x2a7ab0], [-5.8, -23, 94, 0x3a9a5a], [-6.2, -40, 90, 0xd8b030], [-6, -44.6, 87, 0xc8402c]]; // prettier-ignore
  P.copies('boats', { near: 70, close: 14, far: 600, solid: true, rock: 260 }, (g) => boards(boat(g, 8.4, { colour: 0x2f7a8a }), 8.4), BOATS.map(([x, z, a]) => [x, 0.02, z, a])); // prettier-ignore
  // ---- lilies: thick beside the pier, open water where the herd swims and the boats lie ----
  const rows = [], d = 3.1; // prettier-ignore
  for (let i = -16; i < 27; i++)
    for (let j = -4; j > -62; j--) {
      const x = (i + dice(i, j) * 0.8) * d, z = (j + dice(i, j, 1) * 0.8) * d; // prettier-ignore
      if (Math.abs(x) < 3.4 || (x < 0 && x > -12 && z > -50) || near(x, z) < 4.5 || hypot(x, z - END + 3) < 7) continue;
      const far = Math.abs(x) / 50, patch = dice(floor(i / 5), floor(j / 5), 3); // prettier-ignore
      if (patch < 0.22 || dice(i, j, 2) < 0.12 + far * 0.75) continue;
      rows.push([x, 0.03, z, dice(i, j, 4) * 360, 0.85 + 0.35 * dice(i, j, 5), [0xffffff, 0xffe6f0, 0xffd2e6][floor(dice(i, j, 6) * 3)]]); // prettier-ignore
    }
  P.copies('lilies', { near: 24, close: 7, far: 170, solid: false }, raft, rows);
  P.copies('egrets', { near: 45, close: 10, far: 260, solid: false }, egret, rows.filter((_, i) => i % 37 === 5).map(([x, , z], i) => [x, 0.05, z, i * 67, 1])); // prettier-ignore
  // ---- the shore ----
  P.copies('sheaves', { near: 40, close: 12, far: 200 }, sheaf, [[6, 3.4], [7.3, 4.6], [8.7, 3.2], [10, 4.7], [11.5, 3.5], [7.2, 1.9], [10.1, 1.7]].map(([x, z], i) => [x, 1.3, z, i * 70, 0.95 + 0.15 * dice(i, 9)])); // prettier-ignore
  P.part('weaving', { near: 60, close: 14, far: 200 }, (g) => g.at(-7.2, 1.3, 3.4, 150, 1, weaving));
  P.part('cart', { near: 70, far: 220 }, (g) => g.at(-11.4, 1.3, 4.2, 165, 1, (g) => stall(g, 2.2, { goods: 'fruit', cover: 'parasol', colour: 0x2f7a5a, seed: 4 }))); // prettier-ignore
  keepers(P, [[-11.4, 4.2, 165, 1.3]], [7, 18.5], 830);
  P.copies('lamps', { near: 50, far: 260 }, (g) => { g.ink('teak', 0x6a5238, { age: 0.5 }).box(0, 0, 0, 0.12, 2.3, 0.12).ink('lamp', COPY).ball(0, 2.38, 0, 0.09, 0.12, 0.09, 9); }, [-20, -56, -92, -128, -164].map((z) => [-W / 2 - 0.02, DECK, z, 0, 1, 0xffd49a])); // prettier-ignore
  for (const z of [-20, -56, -92, -128, -164]) P.lamp(-W / 2, DECK + 2.3, z, 0.4, 0xffc27a);
  P.tree('coconut', 12.6, 6, 13, { lamp: 0, y: 1.3 });
  P.tree('flame', -13.6, 6.4, 8, { lamp: 0, y: 1.3 });
  // ---- people ----
  P.walk([[0.3, DECK, -2], [0.3, DECK, -90], [0.3, DECK, END + 1]], { width: 1.2, perMetre: 0.05, hours: [6, 18.8] }); // prettier-ignore
  P.crowd(0.4, END - 3, 5, 1.7, { y: DECK, hours: [6, 18.8], snap: { share: 0.4, hours: [6, 18.8] } });
  P.crowd(-7.4, 5.3, 3, 0.9, { y: 1.3, turn: 180, hours: [8, 18] });
  P.here((P) => {
    import('../market/folk.js').then(({ sit, seller }) => P.tick((dt, eye, t, h) => { // prettier-ignore
      if (h > 7 && h < 18 && hypot(eye.x + 7, eye.z - 3) < 100) sit(P, -7.0, 1.7, 3.3, 20, 810, seller(810), 3);
    })).catch((e) => console.warn('thale noi', e)); // prettier-ignore
    // the herd: one behind the other on its round. It is there while a player is, from first light until dusk
    if (P.look && typeof document !== 'undefined' && document.body?.append) import('../animals/index.js').then((A) => herd(P, A)).catch((e) => console.warn('herd', e)); // prettier-ignore
  });
  P.point({ id: 'thale-noi-buffalo', name: 'The swimming herd', local: 'ควายน้ำ', x: 1, z: -54, y: DECK, r: 6, about: 'Water buffalo have grazed under water here for well over a century. They dive with their nostrils shut and come up chewing.' }); // prettier-ignore
  P.point({ id: 'thale-noi-sedge', name: 'Sedge weaving', local: 'กระจูด', x: -7.2, z: 4.9, y: 1.3, r: 2.4, about: 'The grey sedge is cut in the lake, rolled in mud, dried, pressed flat and split no further: one stalk is one strand.' }); // prettier-ignore
}
function herd(P, A) {
  const all = [], at = (x, z) => P.site.toCountry(x, z); // prettier-ignore
  const L = ROUND.map(([a, b], i) => hypot(ROUND[(i + 1) % ROUND.length][0] - a, ROUND[(i + 1) % ROUND.length][1] - b)), all_ = L.reduce((a, b) => a + b); // prettier-ignore
  const on = (s) => { s = ((s % all_) + all_) % all_; let i = 0; while (s > L[i]) s -= L[i++]; const [a, b] = ROUND[i], [c, e] = ROUND[(i + 1) % ROUND.length], u = s / L[i]; return [a + (c - a) * u, b + (e - b) * u]; }; // prettier-ignore
  const V = 0.55;
  let way = 0; // metres of the first one along the round
  P.tick((dt, eye, t, h) => {
    const wanted = h > 6 && h < 18.4 && hypot(eye.x - 20, eye.z + 50) < 260;
    if (!wanted) return void all.splice(0).forEach((b) => b.g.remove());
    const clock = (t * V) % all_;
    if (!all.length) {
      way = clock;
      for (let k = 0; k < HERD; k++) {
        const off = -k * 5.4 - 1.8 * dice(k, 1), side = 1.8 * (dice(k, 2) - 0.5), [x, z] = on(way + off), [E, N] = at(x + side, z); // prettier-ignore
        all.push({ side, off, next: 0, g: A.put({ kind: 'buffalo', id: 'thale-noi ' + k, E, N, y: P.y0 - 2, seed: 9100 + k * 17, pose: 'stand', scale: k > 5 ? 0.62 : 0.95 + 0.12 * dice(k, 3) }) }); // prettier-ignore
      }
    }
    // Everybody's herd follows the common clock, but only gently: where the game runs slower than the clock they would all cut across to catch up
    const late = ((clock - way + 1.5 * all_) % all_) - all_ / 2,
      step = min(dt, 0.1) * V * min(1.25, Math.max(0.75, 1 + late * 0.03));
    way = (way + step) % all_;
    for (const b of all) {
      if ((b.next -= step) > 0) continue;
      b.next = 1.6;
      const go = [2.6, 4.6, 6.6].map((m) => { const [x, z] = on(way + b.off + m); return at(x + b.side, z); }), here = on(way + b.off), [x, z] = P.site.toPlace(b.g.E, b.g.N); // prettier-ignore
      // whoever has fallen behind swims a little faster
      b.g.walk(go, { v: V * min(1.6, 1 + 0.12 * Math.max(0, hypot(here[0] + b.side - x, here[1] - z) - 1)) });
    }
  });
}

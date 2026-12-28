// Wat Phutthaisawan. Outlines, bearing, wall and gates: the open map (OpenStreetMap through Overture). The white prang in its cloister of gilded images, the
// ruined vihara before it and the lying image in the south: Wikipedia and travellers' descriptions. Heights are worked out from the widths on the map.
import { flags } from '../ayutthaya/ways.js';
import { square } from '../kit/outline.js';
import { tuft } from '../ayutthaya/towers.js';
import { verge } from '../ayutthaya/grounds.js';
import { country, guests } from '../andaman-life.js';
import { asleep, parked, sellers, shoes, waiting } from '../ayutthaya/fore.js';
import { altar, cloister, frame, hall, sala, wall } from '../kit/halls.js';
import { roof } from '../kit/roof.js';
import { buddha } from '../kit/figures.js';
import { bench, lampPost, precinct } from '../kit/parts.js';
import { bellTower, floodlight, gable, hallRuin, housings, old, prangTower, skin, tower, wallLine, worn, wornStair } from '../ayutthaya/index.js'; // prettier-ignore
export { place } from './place.js';
const G = 28.4, D = 5.8, F = 0.75, COURT = 0.35, H = 29; // half the cloister, its depth and floor, the court inside, the prang // prettier-ignore
const WHITE = { low: [1, 0.03, 0.12, 'wash'], mid: [1, 0.02, 0.08, 'wash'], high: [1, 0.03, 0.14, 'wash'] }, BELL = { low: [0.7, 0.24, 0.8], mid: [0.82, 0.18, 0.75], bell: [0.88, 0.14, 0.75], top: [0.86, 0.16, 0.8] }; // prettier-ignore
// the light stands in the court, at the corners of the terrace
const LIGHTS = [[-13.5, COURT, 15.5, -40, 0.62, 24, 54], [13.5, COURT, 15.5, 40, 0.34, 24, 54], [-13.5, COURT, -18, -140, 0.5, 24, 54], [13.5, COURT, -18, 140, 0.5, 24, 54], [-15.6, COURT, 13.6, 0, 0.6, 12, 40], [15.6, COURT, 13.6, 0, 0.6, 12, 40], [41, 0, 2.3, 90, 0.8, 10, 42], [41, 0, 42, 90, 0.8, 10, 42], [-9.4, 0, 52, -90, 0.8, 10, 34], [13, 0, 52, 90, 0.8, 10, 34]]; // prettier-ignore
// from the pier through the gate of the river, round the cloister to its doors in the east and the west
const WALKS = [[[43.6, -18.8], [31.6, -18.8], [31.6, 31.4], [11.8, 31.4], [11.8, 26]], [[31.6, -18.8], [31.6, -32.2], [14, -32.2], [14, -26]], [[14, -32.2], [-3.7, -32.2], [-3.7, -41]], [[14, -32.2], [12.7, -84]], [[31.6, 31.4], [22, 52], [22, 96], [2.7, 96], [2.7, 106]], [[-9, 31.4], [-20, 31.4], [-20, 49.5]], [[-20, 49.5], [-20, 96], [2.7, 96]]]; // prettier-ignore
const LANDING = [[63.6, 13.6], [59.4, 12.6], [57, 7], [55.8, -14.6], [54.6, -17.4], [51.8, -18.8], [43.6, -18.8]]; // prettier-ignore
const WEST = [[12.7, -82.9], [11.6, -93], [10.6, -108], [10.2, -122]];
const EAST = [[2.7, 105.2], [2.3, 114], [3.4, 127], [4.6, 145]];
/** a mondop: a white cube with a door, on it roofs in steps and a spire */
function mondop(g, w, h) {
  const b = h * 0.4, ink = () => g.ink('wash', undefined, { age: 0.4, glow: 0.42 }); // prettier-ignore
  ink().courses(square(w), [[0.3, 0], [0.3, 0.4], [0, 0.6], [0, b - 0.5], [0.25, b - 0.3], [0.25, b]]); // prettier-ignore
  let y = b, q = w * 0.94; // prettier-ignore
  for (let i = 0; i < 4; i++) {
    const t = h * 0.075 * (1 - i * 0.08);
    ink();
    g.push().move(0, y, 0).courses(square(q), [[0.1, 0], [-q * 0.02, t * 0.2], [-q * 0.02, t * 0.66], [0.12, t * 0.84], [0.12, t]]).pop(); // prettier-ignore
    if (g.fine) for (let s = 0; s < 4; s++) g.at(0, y + t * 0.9, 0, s * 90, 1, (g) => g.both((g) => g.at(q * 0.4, 0, q * 0.44, 0, 1, (g) => gable(g, q * 0.14, 0, t * 0.9, i, 0.1)))); // prettier-ignore
    y += t;
    q *= 0.76;
  }
  const r = q * 0.5, left = h - y; // prettier-ignore
  ink().push().move(0, y, 0).round([[r, 0], [r * 0.95, left * 0.12], [r * 0.6, left * 0.24], [r * 0.5, left * 0.3], [r * 0.34, left * 0.55], [r * 0.14, left * 0.8], [0, left]], 14).pop(); // prettier-ignore
  g.at(0, 0, w / 2 + 0.02, 0, 1, (g) => frame(g, w * 0.24, b * 0.6, { crown: 'spire', leaves: 'shut', t: 0.3, sill: false }));
  g.at(0, 0, w / 2, 0, 1, (g) => wornStair(g, w * 0.3, 0.4, 0.9, { rise: 0.2 }));
}
/** the house of a learned monk: two storeys of white brick on a base that sags like a boat */
function residence(g, w, l) {
  const T = 0.6, lines = [[1, 0.75, 1.5], [4.4, 0.8, 1.6]]; // prettier-ignore
  g.ink('wash', undefined, { age: 0.6 }).courses(square(w, l), [[0.5, 0], [0.5, 0.3], [0.2, 0.5], [0, 0.9]], { lid: true });
  for (const [a, len, off] of [[90, l, w / 2], [-90, l, w / 2], [0, w, l / 2], [180, w, l / 2]]) // prettier-ignore
    g.at(0, 0.8, 0, a, 1, (g) =>
      g.at(0, 0, off, 0, 1, (g) => {
        const n = len > 9 ? 4 : 2, holes = lines.flatMap(([y, ww, h], k) => Array.from({ length: n }, (_, i) => ({ x: ((i + 0.5) / n - 0.5) * len * 0.86, y, w: ww, h, arch: k ? 0 : 1 }))); // prettier-ignore
        wall(g, len, 7.2, T, holes, { mat: 'wash', o: { age: 0.6 }, inside: ['wash', 0xd8ccb4, { age: 0.5 }] });
        if (g.fine) for (const q of holes) if (q.y > 3) g.at(q.x, q.y, 0, 0, 1, (g) => frame(g, q.w, q.h, { crown: 'plain', leaves: 'open', t: T, skin: 'teak' })); // prettier-ignore
        g.ink('wash', undefined, { age: 0.5 }).box(0, 3.5, 0.1, len + 0.2, 0.22, 0.3, { under: true });
      }),
    );
  roof(g, { style: 'central', w: w + 1.8, l: l + 1.4, y: 7.7, h: 4.6, laps: 2, front: 0, back: 0, field: 0x9a5230, border: 'none', board: 'stucco', gable: 'stucco', ground: 0xe6dcc8, chofa: null, comb: 0, age: 0.6 }); // prettier-ignore
}
/** the back of the cloister, which is what one sees from outside: a plinth washed white, pilasters, and between them barred windows that let the air through */
function outside(g, l) {
  if (!g.level) return;
  const n = Math.max(1, Math.round(l / 5.2)), step = l / n, ink = () => g.ink('wash', undefined, { age: 0.6 }); // prettier-ignore
  ink().box(0, -0.2, 0.09, l, 0.85, 0.18, { under: true }).box(0, 0.65, 0.13, l, 0.12, 0.26, { under: true }).box(0, 3.12, 0.07, l, 0.16, 0.14, { under: true });
  for (let i = 0; i <= n; i++) ink().box((i - n / 2) * step * (1 - 0.5 / l), 0.77, 0.07, 0.46, 2.35, 0.14).box((i - n / 2) * step * (1 - 0.5 / l), 2.9, 0.1, 0.6, 0.22, 0.2, { under: true });
  for (let i = 0; i < n; i++)
    g.at((i + 0.5 - n / 2) * step, 1.3, 0, 0, 1, (g) => {
      g.ink('plain', 0x1c0c0a, { age: 0.2 }).quad([-0.62, 0, 0.015], [0.62, 0, 0.015], [0.62, 1.3, 0.015], [-0.62, 1.3, 0.015], { ao: 0.5 });
      ink().box(0, -0.16, 0.08, 1.66, 0.16, 0.16, { under: true }).box(0, 1.3, 0.08, 1.66, 0.18, 0.16, { under: true });
      for (const s of [-1, 1]) g.box(s * 0.71, 0, 0.06, 0.18, 1.3, 0.12);
      if (g.fine) for (let k = -2; k <= 2; k++) g.push().move(k * 0.23, 0, 0.06).round([[0.05, 0], [0.075, 0.2], [0.04, 0.4], [0.08, 0.65], [0.04, 0.9], [0.075, 1.1], [0.05, 1.3]], 7).pop();
      else for (let k = -2; k <= 2; k++) g.box(k * 0.23, 0, 0.05, 0.1, 1.3, 0.06);
    }); // prettier-ignore
}
export function build(P) {
  P.skin(skin(LIGHTS, WALKS.map((l) => [l, 2.2])));
  P.flood(0xffcf94, 1, 20, 1.2);
  P.part('ground', { near: 260, solid: false }, (g) => {
    P.paving(g, [[-41, -81], [39.8, -83.4], [42.6, -18], [48, 105], [-40, 104.8]], { mat: 'lawn', colour: 0x5f7a34, ink: { p: 0.3, age: 0.4 }, lift: 0.03, cell: 14 }); // prettier-ignore
    for (const l of WALKS) P.path(g, l, 2.2, { mat: 'bricks', colour: 0xa2664a, ink: { age: 0.7 }, lift: 0.07, step: 10 });
    P.paving(g, [[-14, -78], [6.6, -78], [6.6, -41], [-14, -41]], { mat: 'slabs', colour: 0xb4aa98, ink: { age: 0.6 }, lift: 0.05, cell: 10 }); // prettier-ignore
  });
  // from the pier, and from the lanes behind, where no wall leads one
  flags(P, 'landing', [LANDING], 2.6, { seed: 6, lift: 0.1, curve: true });
  flags(P, 'west way', [WEST], 2.2, { seed: 8, lift: 0.07, curve: true });
  flags(P, 'east way', [EAST], 2.2, { seed: 9, lift: 0.07, curve: true });
  P.part('wall', { near: 160 }, (g) => {
    const o = { h: 1.9, t: 0.5, coping: 'round', posts: 6, ink: { age: 0.75 } };
    precinct(P, g, [[43.3, -17], [48.9, 106], [4.6, 105.7]], o); // prettier-ignore
    precinct(P, g, [[0.8, 105.7], [-40.5, 105.5], [-42.2, -81.6], [10.8, -83.3]], o); // prettier-ignore
    precinct(P, g, [[14.6, -83.5], [40.3, -84.2], [43.2, -20.6]], o); // prettier-ignore
  });
  P.part('gates', { near: 160, close: 24 }, (g) => {
    for (const [x, z, a] of [[43.4, -18.8, 90], [2.7, 105.7, 0], [12.7, -83.4, 180]]) // prettier-ignore
      g.at(x, 0, z, a, 1, (g) => {
        g.ink('wash', undefined, { age: 0.5 });
        g.both((g) => g.box(1.75, -0.4, 0, 0.8, 4, 1.1).box(1.75, 3.5, 0, 1, 0.24, 1.3, { under: true }));
        g.box(0, 3.1, 0, 4.4, 0.7, 1, { under: true });
        for (const e of [0, 180]) for (const [k, y, z] of [[1, 3.75, 0.3], [0.7, 4.5, 0.05]]) g.at(0, 0, 0, e, 1, (g) => g.at(0, 0, z, 0, 1, (g) => gable(g, 4.6 * k, y, 2 * k, 5))); // prettier-ignore
      });
  });
  P.part('name', { near: 90, close: 16 }, (g) => {
    // where the gangway of the boat meets the bank
    g.ink('concrete', 0xb0a99c, { age: 0.55 }).box(64.4, -2.6, 13.6, 2.6, 1.9, 3);
    const post = (x, z, turn, lines) => g.at(x, P.ground(x, z), z, turn, 1, (g) => {
      for (const s of [-1, 1]) g.ink('teak', 0x4a3424, { age: 0.6 }).box(s * 1.3, -0.4, 0, 0.12, 2.7, 0.12);
      [0, 180].forEach((a, i) => g.at(0, 1.3, 0, a, 1, (g) => P.sign(g.move(0, 0, 0.05), lines[i], 2.46, 0.95, { back: 0x1f5a48, ink: 0xfff4d8, night: 0.7 })));
    }); // prettier-ignore
    post(60.8, 9.6, 90, [['วัดพุทไธศวรรย์', 'WAT PHUTTHAISAWAN'], ['ท่าเรือชมเกาะเมือง', 'ISLAND BOAT']]);
  });

  // ---- the white prang on its terrace; a deep porch with the stair to the east, a mondop on either side ----
  P.part('court', { near: 200 }, function* (g) {
    g.ink('slabs', 0xb09a86, { age: 0.7 }).box(0, -0.3, 0, 2 * (G - D) + 0.4, COURT + 0.3, 2 * (G - D) + 0.4, { no: 'y' });
    old(g, 0.8, 0.15, 0.6);
    g.push().move(0, COURT - 0.02, -1.6);
    yield* worn(g, square(35, 26), [[0.2, 0], [0.2, 0.3], [0, 0.45], [0, 0.75], [0.15, 0.85], [0.15, 1]], { seed: 21, wear: 0.05, cell: 1.4, lid: false }); // prettier-ignore
    g.ink('slabs', 0xb8a894, { age: 0.6 }).flat(square(35, 26), 0.98);
    g.pop();
    for (const x of [-12.7, 0, 12.7]) g.at(x, COURT - 0.02, 11.4, 0, 1, (g) => (old(g, 0.8, 0.12, 0.5), wornStair(g, 2.4, 0.98, 1.5, { seed: 23 + x, rise: 0.2, cheeks: 0.35 }))); // prettier-ignore
  });
  P.part('prang', { near: 420, close: 26 }, function* (g) {
    g.push().move(0, COURT + 0.94, -2.4);
    const q = yield* prangTower(g, H, 16.6, { seed: 31, stairs: [0, 0, 0, 0], porch: 0.3, wear: 0.035, leaves: 1.2, leafInk: WHITE.mid, ink: WHITE, base: [0.085, 0.075, 0.06], cell: 0.17, n: 3 }), f = q.foot, z1 = 11.6; // prettier-ignore
    old(g, ...WHITE.low);
    g.push().move(0, 0, 7);
    yield* worn(g, square(6.4, 6), [[0.25, 0], [0.25, f * 0.12], [0, f * 0.18], [0, f * 0.45], [0.2, f * 0.5], [-0.2, f * 0.56], [-0.2, f * 0.88], [0.1, f * 0.94], [0.1, f]], { seed: 33, wear: 0.04, cell: 1 }); // prettier-ignore
    g.pop();
    // on it the porch: a room under three gables, one behind and over the other
    old(g, ...WHITE.mid);
    g.push().move(0, f - 0.05, 6.8);
    yield* worn(g, square(4.6, 5.2), [[0.2, 0], [0.2, 0.4], [0, 0.6], [0, 3.6], [0.2, 3.8], [0.2, 4.1]], { seed: 35, wear: 0.03, cell: 1 }); // prettier-ignore
    for (const [k, y, h, z] of [[1, 4, 2.6, 2.3], [0.92, 4.9, 2.8, 0.7], [0.8, 6, 3, -0.9]]) g.at(0, 0, z, 0, 1, (g) => gable(g, 5.2 * k, y, h, 36 + y, 0.4)); // prettier-ignore
    g.box(0, 4, -0.3, 4.2, 2.3, 5, { top: [0.12, 1] });
    g.ink('plain', 0x1a1410, { age: 0.6 }).quad([-0.85, 0.1, 2.68], [0.85, 0.1, 2.68], [0.85, 3, 2.68], [-0.85, 3, 2.68], { ao: 0.35 });
    g.at(0, 0.1, 2.7, 0, 1, (g) => frame(g, 1.7, 2.9, { crown: 'spire', leaves: 'open', t: 0.3, sill: false }));
    g.pop();
    old(g, ...WHITE.low);
    g.at(0, 0, z1 - 1.9, 0, 1, (g) => wornStair(g, 2.6, f, 3.6, { seed: 34, rise: 0.27, cheeks: 0.45, wear: 0.03 }));
    g.pop();
    // the gilded tip
    g.at(0, COURT + 0.9 + H, -2.4, 0, 1, (g) => g.ink('gold').tube([[0, -0.4, 0, 0.07], [0, 2.2, 0, 0.02]], 6).both((g) => g.tube([[0, 0.7, 0, 0.05], [0.42, 0.95, 0, 0.05], [0.46, 1.7, 0, 0.015]], 5))); // prettier-ignore
  });
  for (const s of [-1, 1]) P.part(`mondop ${s}`, { near: 200, close: 20 }, (g) => g.at(s * 12.7, COURT + 0.95, -4.6, 0, 1, (g) => mondop(g, 7.4, 13.6))); // prettier-ignore

  // ---- the cloister: a dark red wall behind rows of gilded images ----
  const rows = [], run = (name, x, z, turn, l) => {
    P.part(`cloister ${name}`, { near: 150, close: 16 }, (g) =>
      g.at(x, 0, z, turn, 1, (g) => cloister(g, l, { d: D, h: 3.3, bay: 3.2, floor: F, walls: ['paint', 0x6e1f18, { age: 0.25 }], roof: { field: 0xa85a34, border: 'none', age: 0.55 } }).ink('slabs', 0xa88a74, { age: 0.45 }).push().move(0, 0, D / 2).flat(square(l, D + 0.12), F + 0.012).pop().at(0, 0, -0.4, 180, 1, (g) => outside(g, l)))); // prettier-ignore
    const a = (turn * Math.PI) / 180, n = Math.floor((l - 1.6) / 1.75); // prettier-ignore
    for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * (l - 1.6), v = 1.05; rows.push([x + u * Math.cos(a) + v * Math.sin(a), F, z - u * Math.sin(a) + v * Math.cos(a), turn]); } // prettier-ignore
    for (const u of [-l / 4, l / 4]) P.lamp(x + u * Math.cos(a) + 3 * Math.sin(a), 3.3, z - u * Math.sin(a) + 3 * Math.cos(a), 0.9, 0xffc070, { spark: false }); // prettier-ignore
  }; // prettier-ignore
  run('south', -G, 0, 90, 2 * G);
  run('north', G, 0, -90, 2 * G);
  run('west', -8.2, -G, 0, 2 * G - 16.4);
  run('west end', 22.2, -G, 0, 2 * (G - 22.2));
  run('east', -19.6, G, 180, 2 * (G - 19.6));
  run('east end', 20.9, G, 180, 2 * (G - 20.9));
  P.copies('gilded image', { near: 16, close: 3.4, far: 160, solid: true }, (g) => {
    g.ink('mosaic', 0x7a2a24, { age: 0.2, glow: 0.4 }).box(0, 0, 0, 1.36, 0.3, 1.05).ink('gold', undefined, { age: 0.25, glow: 0.5 }).box(0, 0.3, 0, 1.2, 0.34, 0.92, { top: [0.9, 0.9] }).box(0, 0.64, 0, 1.3, 0.12, 0.98); // prettier-ignore
    g.at(0, 0.76, 0, 0, 1, (g) => buddha(g, 1.3, { pose: 'earth', skin: 'gold', o: { glow: 0.6, age: 0.2 } }));
  }, rows.filter(([x, , z]) => Math.hypot(Math.abs(x) - G, Math.abs(z) - G) > 5)); // prettier-ignore
  // ---- before it the vihara without a roof; behind it the ordination hall among its boundary stones ----
  P.part('vihara', { near: 200, close: 18 }, function* (g) {
    g.push().move(1.4, 0, 53.4);
    yield* hallRuin(g, 17.6, 50, { seed: 41, floor: 1, wall: 3.4, low: 0.3, columns: 5, fallen: 1.3, thick: 0.9, image: 2.6, imageOf: { left: 1, arms: 1, plaster: 0.9 }, ink: [0.5, 0.3] }); // prettier-ignore
    g.pop();
  });
  P.part('ordination hall', { near: 260, close: 9 }, (g) =>
    g.at(-3.8, 0, -60, 0, 1, (g) => hall(g, { style: 'central', w: 12.6, l: 32, floor: 1.2, wall: 6, bays: 8, porch: [1, 1], aisles: 2, front: 2, back: 0, steps: 5, altar: true, walls: ['wash', undefined, { age: 0.22, glow: 0.2 }], roof: { field: 0xb8522a, border: 'green', age: 0.25 } }))); // prettier-ignore
  const SEMA = [[-14.1, -60.3], [-14.4, -78.6], [-4.6, -79.4], [6.3, -78.9], [6.3, -60.6], [6.5, -42.1], [-4.1, -41], [-13.9, -41.7]]; // prettier-ignore
  P.copies('boundary stone', { near: 50, close: 8, far: 300, solid: true }, (g) => {
    g.ink('wash', undefined, { age: 0.5 }).box(0, -0.2, 0, 1.9, 0.6, 1.9);
    for (const x of [-0.7, 0.7]) for (const z of [-0.7, 0.7]) g.box(x, 0.4, z, 0.26, 1.5, 0.26);
    g.push().move(0, 1.9, 0).courses(square(1.75), [[0.1, 0], [0.1, 0.16], [-0.12, 0.3], [-0.12, 0.42], [-0.06, 0.48], [-0.34, 0.74], [-0.34, 0.86], [-0.6, 1.1], [-0.74, 1.6], [-0.86, 2.3]]).pop(); // prettier-ignore
    g.ink('gold').push().move(0, 0.4, 0).turn(45).plate([[-0.2, 0], [0.2, 0], [0.17, 0.35], [0.3, 0.7], [0, 1.15], [-0.3, 0.7], [-0.17, 0.35]], -0.05, 0.1).pop(); // prettier-ignore
  }, SEMA.map(([x, z]) => [x, 0, z])); // prettier-ignore
  P.part('residence', { near: 160, close: 18 }, (g) => g.at(-20, 0, -47.1, 0, 1, (g) => residence(g, 7, 11.6)));
  // ---- the lying image between walls without a roof, in the south ----
  P.part('lying image', { near: 160, close: 16 }, function* (g) {
    g.push().move(-29.7, 0, 49.5);
    old(g, 0.2, 0.5);
    yield* worn(g, square(8.6, 19.4), [[0.2, 0], [0.2, 0.3], [0, 0.4], [0, 0.55]], { seed: 51, wear: 0.12, cell: 1.2, lid: false }); // prettier-ignore
    g.ink('bricks', 0x9a5a40, { age: 0.9 }).flat(square(8.4, 19.2), 0.52);
    old(g, 0.5, 0.35);
    g.push().move(0, 0.48, 0);
    yield* wallLine(g, [[3.8, 9.1], [-3.8, 9.1], [-3.8, -9.1], [3.8, -9.1]], 3, 0.7, { seed: 52, low: 0.5, wear: 0.08 }); // prettier-ignore
    yield* wallLine(g, [[3.8, 9.1], [3.8, 5.6]], 1.6, 0.7, { seed: 57, low: 0.2 });
    yield* wallLine(g, [[3.8, -5.6], [3.8, -9.1]], 1.6, 0.7, { seed: 58, low: 0.2 });
    g.ink('wash', 0xd8ccb8, { age: 0.6 }).box(-1.4, 0, 0, 3, 0.8, 14.6);
    g.at(-1.5, 0.8, 0, 90, 1, (g) => buddha(g, 13.4, { pose: 'reclining', skin: 'white', robe: 0xd98a22, o: { age: 0.5 } }));
    g.pop();
    g.at(4.1, 0, 0, 90, 1, (g) => (old(g, 0.1, 0.4), wornStair(g, 3, 0.52, 0.8, { seed: 59 })));
    g.pop();
  });
  // ---- along the river: four round chedis, halls to rest in ----
  [[36.5, -3.1, 11.4], [36.4, 7.6, 11.8], [35.8, 37.5, 10.8], [35.9, 46.9, 11.2]].forEach(([x, z, h], i) =>
    P.part(`chedi ${i}`, { near: 170, close: 12 }, function* (g) {
      g.push().move(x, 0, z).roll([0.8, -0.5, 1.2, -0.9][i]); // prettier-ignore
      yield* tower(g, bellTower(g, h, 3.2, { base: 'round', terrace: 0.03, tiers: 2, bell: 1.1, ink: BELL }), { seed: 61 + i, wear: 0.05, cell: 1, holes: 0.05 }); // prettier-ignore
      g.pop();
    })); // prettier-ignore
  const small = (x, z, w, l, turn = 0) => (g) => g.at(x, 0, z, turn, 1, (g) => hall(g, { style: 'central', w, l, floor: 0.6, wall: 3.2, bays: Math.round(l / 3), porch: [1, 0], aisles: 0, front: 1, steps: 2, altar: false, walls: ['wash', undefined, { age: 0.35 }], roof: { laps: 2, front: 1, back: 0, field: 0xa85030, border: 'green', age: 0.4 } })); // prettier-ignore
  P.part('rest hall', { near: 150, close: 18 }, (g) => g.at(38, 0, 21.3, 0, 1, (g) => sala(g, { w: 7.6, l: 9.4, bays: 3, aisles: 0, floor: 0.6, steps: 2.4 }))); // prettier-ignore
  // each hall and each altar by itself: what lies on an altar is drawn to the last candle only for who stands before it
  for (const [name, x, z, w, l] of [['north', 35.1, 59.4, 6.2, 13], ['river', 35.1, 81.8, 7.2, 17.6], ['south', -29.3, 81, 5.6, 12.6], ['west', -29, -63.4, 5, 9]]) {
    P.part(`${name} hall`, { near: 90, close: 6 }, small(x, z, w, l));
    P.part(`${name} altar`, { near: 26, close: 4 }, (g) => g.at(x, 0.6, z - l / 2 + 0.7 + w * 0.17, 0, 1, (g) => altar(g, w * 0.42, Math.min(1.98, w * 0.34))));
  } // prettier-ignore
  // ---- trees, lamps, people ----
  for (const [k, x, z, h] of [['frangipani', -1.2, 114.5, 5], ['frangipani', 7, 119.5, 5.4], ['frangipani', 26, 60, 5], ['frangipani', 26, 72, 5.6], ['frangipani', -19, 38, 5], ['frangipani', 20, -44, 5.4], ['frangipani', 20, -56, 5], ['frangipani', -36, 24, 5.5], ['bodhi', -30, 98, 15], ['bodhi', 32, 98, 13], ['mango', -36, 4, 9], ['mango', -36, -22, 10], ['rain', -34, -36, 13], ['tamarind', 36, -56, 11], ['mango', 35, -72, 9], ['frangipani', 38.6, -32, 5], ['coconut', 56, 20, 11], ['coconut', 52, -28, 12], ['coconut', 60, 21, 10]]) P.tree(k, x, z, h); // prettier-ignore
  const posts = [[57.6, 4], [53, -12.6], [46, -16.6], [33.4, -14], [33.4, 28], [16, -34], [14.6, -58], [23.8, 56], [23.8, 78], [-21.8, 44], [-21.8, 72], [10.1, -86.2], [13.4, -103], [4.8, 109]]; // prettier-ignore
  P.copies('lamp post', { near: 60, far: 400 }, (g) => lampPost(g, 3), posts.map(([x, z]) => [x, P.ground(x, z), z])); // prettier-ignore
  for (const [x, z] of posts) P.lamp(x, P.ground(x, z) + 3, z, 0.55);
  P.part('benches', { near: 80, close: 10 }, (g) => {
    for (const [x, z, a] of [[24.6, 66, -90], [-18, 60, -90], [18, -50, -90], [54.6, 2, -90]]) g.at(x, P.ground(x, z), z, a, 1, (g) => bench(g)); // prettier-ignore
  });
  P.copies('floodlights', { near: 40, far: 90, solid: true }, floodlight, housings(LIGHTS));
  // ---- before the gate towards the river ----
  sellers(P, [[46.4, -12.6, 90, 'flowers'], [46.2, -23.6, 90, 'incense'], [46.2, -27, 90, 'drinks']], { to: [[48.6, -30], [48.6, -40], [47.4, -56], [45.6, -84]] });
  parked(P, [46.6, -31], 180, 7, 9);
  waiting(P, [[51.4, -31.5, 80, 0xb8322a], [51.2, -35, 86, 0x2f5fae]]);
  // ---- before the gate in the west, towards the lanes ----
  sellers(P, [[17.4, -86.8, 180, 'flowers'], [20.9, -86.8, 180, 'incense'], [7.8, -86.8, 180, 'drinks']], { name: 'west gate', to: [[12.4, -90.6], [11.2, -98], [10.6, -108], [10.2, -121]] });
  parked(P, [6.2, -98.6], 0, 6, 12, 'west motorbikes');
  waiting(P, [[7.4, -103.4, 6, 0xe0a020]], { name: 'west tuk-tuk' });
  P.crowd(14.6, -90.4, 3, 1.1, { hours: [7, 19.2] });
  P.walk([[10.4, -121], [11.2, -96], [12.7, -84], [13, -72], [14, -34]], { width: 1.4, perMetre: 0.07, hours: [6.2, 20] });
  asleep(P, [[48.4, -9.4, 70], [36.4, -30, 160], [20.4, -92.4, 30]]);
  // ---- before the gate in the east: shade, a bench, someone who sweeps up the blossoms ----
  P.part('east bench', { near: 60, close: 9 }, (g) => g.at(5.6, P.ground(5.6, 116.4), 116.4, -90, 1, (g) => bench(g)));
  parked(P, [-3.4, 109.2], 90, 4, 21, 'east motorbikes');
  P.here((P) => guests(P, [0.2, 113], [6.2, 9.5], (folk, say) => say({ ...country(P, 0.2, P.ground(0.2, 113) + 0.05, 113, 60), id: `${P.id} sweeper`, act: 'sweep' })));
  P.walk([[4.6, 143], [3.4, 127], [2.3, 114], [2.7, 104], [2.9, 92]], { width: 1.4, perMetre: 0.05, hours: [6, 19.5] });
  P.copies('verge', { near: 22, far: 34, cast: false }, tuft, verge([[LANDING, 2.8], [WEST, 2.4], [EAST, 2.4]], undefined, 0.35).map(([x, y, z, ...r]) => [x, P.ground(x, z) + y, z, ...r])); // prettier-ignore
  P.crowd(49.4, -21, 4, 1.5, { hours: [7, 19.1] });
  shoes(P, [[2.4, COURT + 0.05, 14.7, 0, 6], [-4.2, COURT + 0.05, 14.7, 0, 5]]);
  P.crowd(12.4, 21, 4, 2.4, { y: COURT });
  P.crowd(0, 15, 5, 3, { y: COURT, turn: 180 });
  P.crowd(-23, 50, 4, 1.8, { turn: -90 });
  P.walk([...LANDING.slice().reverse(), [31.6, -18.8], [31.6, 31.4], [11.8, 31.4]], { width: 1.6, perMetre: 0.05 }); // prettier-ignore
  P.sound('bell', 0, 12, -2, { r: 60, gain: 0.8, every: 40 });
  P.sound('birds', -34, 6, 0, { r: 70 });
  P.point({ id: 'prang', name: 'The white prang', local: 'พระปรางค์ประธาน', x: 0, y: COURT + 1, z: 12.6, r: 5, about: 'White and slender, in the middle of its cloister. A steep stair leads up to the cell.' }); // prettier-ignore
  P.point({ id: 'cloister', name: 'The cloister', local: 'ระเบียงคด', x: 25, y: F, z: 8, r: 4, about: 'Rows of gilded images sit along the dark wall, each with a hand to the earth.' }); // prettier-ignore
  P.point({ id: 'lying', name: 'The lying Buddha', local: 'พระพุทธไสยาสน์', x: -24.6, y: 0, z: 49.5, r: 4, kind: 'shrine', about: 'Its hall has lost the roof; the image lies under the open sky.' }); // prettier-ignore
}

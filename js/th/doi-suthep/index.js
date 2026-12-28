// Wat Phra That Doi Suthep above Chiang Mai. Outlines of cloister, terrace, stair, lift and halls from the open map, the slope from the open height data;
// the chedi's 24 m, the years and the legend from Wikipedia. Worked out or guessed: 306 steps (others count 309), heights of the halls, places of the small shrines.
import { altar, cloister, hall, offerings, sala } from '../kit/halls.js';
import { roof } from '../kit/roof.js';
import { buddha, elephant, singha, yaksha } from '../kit/figures.js';
import { bell, bench, flag, lampPost, nagaStair, tung } from '../kit/parts.js';
import { greatStair } from '../lanna/naga.js';
import { dice } from '../kit/ruins.js';
import { lotus, square } from '../kit/outline.js';
import { stall } from '../kit/houses.js';
import { COPY } from '../kit/mats.js';
import { balustrade, hedge, incense, lanternStrings, parasol, rect, relic, stairs, vihara, far } from '../lanna/index.js';
import { leaves } from '../lanna/wear.js';
export { place } from './place.js';
const { abs, atan2, cos, hypot, max, min, round, sin, PI } = Math;
const T = -1.8, // the terrace, under the court of the chedi at 0
  FOOT = -36.4, // the foot of the naga stair
  ROAD = -43.95; // of the verge where the lower flight begins, as the land of the page has it
const CROWN = { rain: 0.72, angsana: 0.52, fig: 0.62, mast: 0.2 }; // half the width of a crown for each metre of height
const LONG = 98.2; // metres the naga stair covers on the plan
const STAIR = { x: 68.7, z: -129.1, turn: 145.7, steps: 306, w: 7.4 };
const CX = -1.5, // the chedi stands a little off the middle of the cloister
  CZ = 0.5;
const WHITE = ['wash', 0xf6f1e4, { age: 0.3, glow: 0.7 }],
  TILES = 0x8a3c26;
const TERRACE = [[18, -45], [26.5, -49], [39.4, -39], [34.4, -22], [31, 16], [25.4, 29], [15, 37], [4, 40], [-20.6, 41], [-20.6, 64], [-50, 66.5], [-50, 18], [-44.6, 17], [-44.6, -12], [-38, -20], [-37.6, -38], [-38.4, -68], [-29, -68], [-30, -40], [-24, -41], [-4, -47.4], [9, -51.4]]; // prettier-ignore

export function build(P) {
  P.flood(0xffc070, 1.3, 26);
  terrace(P);
  court(P);
  climb(P);
  lift(P);
  around(P);
  life(P);
}

// ---- the terrace: a floor of red tiles on high walls along the slope ----
function terrace(P) {
  P.part('terrace walls', { near: far(P, 260) }, (g) => {
    const line = [...TERRACE].reverse();
    g.ink('wash', 0xd8ccb4, { age: 0.75, p: 0.2, q: 0.3 }).courses(line, [[1.5, -17], [0.5, T - 3.2], [0.22, T - 0.5], [0.34, T - 0.45], [0.34, T - 0.1], [0.1, T]], { lid: false }); // prettier-ignore
    g.ink('tiles', 0xa65a42, { age: 0.35 }).flat(line, T);
  });
  // its edge: a white rail where it stands over the valley, a wall that holds the bank where the mountain stands over it. Open where the stairs arrive
  P.part('rail', { near: far(P, 70) }, (g) => {
    edge(P, g, [[18.6, -45.4], [26.5, -48.7], [39.1, -39], [34.1, -22], [30.7, 16], [25.2, 28.8], [14.9, 36.7], [4, 39.7], [-20.9, 40.7], [-20.9, 63.7], [-49.7, 66.2], [-49.7, 18.3], [-44.4, 17.2], [-44.4, 9.6]], T); // prettier-ignore
    edge(
      P,
      g,
      [
        [-29.3, -67],
        [-30.3, -40.3],
        [-24, -41.3],
        [-4, -47.7],
        [8, -51],
      ],
      T,
    );
    edge(
      P,
      g,
      [
        [-44.4, -5],
        [-44.4, -12],
        [-37.8, -20],
        [-37.4, -38],
        [-37.7, -57], // up to the platform of the lift
      ],
      T,
    );
  });
  // bands of pale stone in the floor
  P.part('floor bands', { near: far(P, 90), solid: false }, (g) => {
    g.ink('granite', 0xcabfae, { age: 0.3 });
    const band = (x0, z0, x1, z1) => g.flat([[x0, z0], [x0, z1], [x1, z1], [x1, z0]], T + 0.02); // prettier-ignore
    for (const x of [-22.6, 22.1]) band(x, -27.6, x + 0.5, 27.2);
    for (const z of [-27.6, 26.7]) band(-22.1, z, 22.1, z + 0.5);
    for (let z = 23; z < 62; z += 6) band(-48.6, z, -22, z + 0.4);
    for (let x = -48; x < -22; x += 6.4) band(x, 20, x + 0.4, 63.4);
  });
}
// along a line on the terrace: rail, or wall against the bank, whichever the ground just beyond asks for
function edge(P, g, line, y) {
  const run = [];
  const flush = () => (run.length > 1 && rail(g, [run[0], run.at(-1)], y), (run.length = 0)); // prettier-ignore
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / 2.4)), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; // prettier-ignore
    const p = (k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n],
      high = (k) => { const [x, z] = p(k); return max(P.ground(x + uz * 1.6, z - ux * 1.6), P.ground(x - uz * 1.6, z + ux * 1.6)); }; // prettier-ignore
    for (let k = 0; k < n; k++) {
      const [h0, h1] = [high(k), high(k + 1)], [q, r] = [p(k), p(k + 1)]; // prettier-ignore
      if (max(h0, h1) < y + 0.35) { run.length || run.push(q); run.push(r); continue; } // prettier-ignore
      flush();
      const [t0, t1] = [max(h0 + 0.3, y + 0.5), max(h1 + 0.3, y + 0.5)], w = 0.2; // prettier-ignore
      g.ink('wash', 0xcfc3aa, { age: 0.8, q: 0.5 });
      for (const e of [w, -w]) {
        const A = [q[0] + uz * e, q[1] - ux * e], B = [r[0] + uz * e, r[1] - ux * e], F = [[A[0], y - 0.4, A[1]], [B[0], y - 0.4, B[1]], [B[0], t1, B[1]], [A[0], t0, A[1]]]; // prettier-ignore
        e > 0 ? g.quad(F[1], F[0], F[3], F[2]) : g.quad(...F);
      }
      g.ink('granite', 0xa89c8a, { age: 0.6 }).beam([q[0], t0 + 0.05, q[1]], [r[0], t1 + 0.05, r[1]], 0.56, 0.14);
    }
    flush();
  }
  return g;
}
// a rail of masonry: posts with buds, a coping, a row of balusters between
function rail(g, line, y, h = 1) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], l = hypot(b[0] - a[0], b[1] - a[1]), turn = (atan2(b[0] - a[0], b[1] - a[1]) * 180) / PI; // prettier-ignore
    g.at((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, turn - 90, 1, (g) => {
      g.ink(...WHITE);
      if (!g.fine) return g.box(0, 0, 0, l, h, 0.16);
      const n = max(1, round(l / 3.2)), s = l / n; // prettier-ignore
      g.box(0, 0, 0, l, 0.16, 0.26).box(0, h - 0.14, 0, l, 0.14, 0.28, { under: true });
      for (let k = 0; k <= n; k++) g.at(-l / 2 + k * s, 0, 0, 0, 1, (g) => (g.box(0, 0, 0, 0.32, h + 0.1, 0.32), g.round([[0.1, h + 0.1], [0.17, h + 0.2], [0.13, h + 0.34], [0, h + 0.5]], 8))); // prettier-ignore
      for (let k = 0; k < n; k++) for (let j = 1; j < 7; j++) g.box(-l / 2 + k * s + (j * s) / 7, 0.16, 0, 0.13, h - 0.3, 0.12, { no: 'Y' }); // prettier-ignore
    });
  }
  return g;
}

// ---- the court: cloister, two halls that face one another, the chedi between them ----
function court(P) {
  P.part('court floor', { near: far(P, 200) }, (g) => {
    const Q = [[20.4, 24.2], [20.4, -24.2], [-20.4, -24.2], [-20.4, 24.2]]; // prettier-ignore
    g.ink(...WHITE).courses(Q, [[0.3, T - 0.5], [0.3, T + 0.35], [0.12, T + 0.5], [0, T + 0.6], [0, -0.32], [0.16, -0.22], [0.16, 0.04]], { lid: false }); // prettier-ignore
    g.ink('marble', 0xd8d2c6, { age: 0.2 }).flat(Q, 0.04);
    // a path of red stone on which people go round the chedi
    g.ink('granite', 0x9c5a48, { age: 0.2 });
    const k = 9.6, m = 8.1; // prettier-ignore
    for (const [x0, z0, x1, z1] of [[-k, -k, k, -m], [-k, m, k, k], [-k, -m, -m, m], [m, -m, k, m]]) g.flat([[CX + x0, CZ + z0], [CX + x0, CZ + z1], [CX + x1, CZ + z1], [CX + x1, CZ + z0]], 0.055); // prettier-ignore
  });
  P.part('chedi', { near: far(P, 400), close: 4 }, function* (g) {
    g.push().move(CX, 0.04, CZ);
    relic(g, { steps: [[12, 0.45], [11, 1.15, 0.24]], body: [8.7, 4.3], corners: 4, step: 0.09, eight: true, tiers: [5, 3.75, 2.6, 4.3], bell: [2.3, 3.7], spire: 9.5, parasol: 1.05, foot: 'gold', o: { age: 0.05, glow: 1.1 }, footInk: { age: 0.12, glow: 1 } }); // prettier-ignore
    yield;
    for (let i = 0; i < 4; i++)
      g.at(0, 0, 0, i * 90, 1, (g) => {
        g.at(5.6, 0.45, 5.6, 0, 1, (g) => umbrella(g, 6.4, 1.15));
      });
    g.pop();
  });
  // a small gilded shrine at the middle of each side; for themselves, since nobody sees more than two at once
  P.copies('shrines', { near: 24, far: 90, solid: true }, (g) => { g.ink('gold', undefined, { age: 0.15 }).courses(square(1.7, 1.1), lotus(1.1, 0.12)); g.at(0, 1.1, 0, 0, 1, (g) => buddha(g, 0.95, { manner: 'lanna', base: 0.14 })); }, [[0, 1, 0], [1, 0, 90], [0, -1, 180], [-1, 0, -90]].map(([x, z, a]) => [CX + x * 6.05, 0.04, CZ + z * 6.05, a])); // prettier-ignore
  // a fence of gilded lances round it, with a gate on each side
  P.part('golden fence', { near: far(P, 90) }, (g) => {
    g.push().move(CX, 0.04, CZ);
    for (let i = 0; i < 4; i++)
      g.at(0, 0, 0, i * 90, 1, (g) => {
        g.ink('gold', undefined, { age: 0.2 });
        if (!g.fine) return g.box(0, 0.1, 7.2, 14.4, 1.3, 0.06);
        for (const y of [0.18, 1.12]) g.box(0, y, 7.2, 14.4, 0.07, 0.07, { under: true });
        for (let x = -7.2; x < 7.1; x += 0.36)
          g.box(x, 0, 7.2, 0.04, 1.42, 0.04, { no: 'Y' }).box(x, 1.42, 7.2, 0.09, 0.2, 0.03, { top: 0.1, no: 'Y' });
        for (const x of [-7.2, -1.1, 1.1]) g.box(x, 0, 7.2, 0.2, 1.5, 0.2).ball(x, 1.62, 7.2, 0.13, 0.16, 0.13, 8);
      });
    g.pop();
  });
  // the lances are too thin to hold anybody by themselves, and nobody climbs on to the chedi
  P.bump({ walls: [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].map(([a, b, c, d]) => [CX + a * 7.2, CZ + b * 7.2, CX + c * 7.2, CZ + d * 7.2, 0, 1.8]) }); // prettier-ignore
  P.part('offerings', { near: 26 }, (g) => {
    for (const [x, z, a] of [[CX, CZ - 8.05, 180], [CX, CZ + 8.05, 0], [CX - 8.05, CZ, -90], [CX + 8.05, CZ, 90]]) g.at(x, 0.05, z, a, 1, (g) => incense(g)); // prettier-ignore
  });
  P.lamp(CX, 4, CZ - 9, 0.9, 0xffc060, { spark: false });
  P.lamp(CX, 4, CZ + 9, 0.9, 0xffc060, { spark: false });
  for (const s of [-1, 1]) P.lamp(CX + s * 9, 4, CZ, 0.9, 0xffc060, { spark: false });

  // two halls of carved and gilded wood, open towards the chedi
  const house = (name, z, turn, w, h) => {
    P.part(name, { near: far(P, 110), close: 2.5 }, function* (g) {
      g.push().move(CX, 0.04, z).turn(turn);
      vihara(g, { w, l: 11.6, floor: 0.62, wall: 3.9, bays: 4, porch: [1, 0], aisles: 0, front: 1, steps: 2.6, altar: false, brow: 0.7, dress: 0x6a1610, walls: WHITE, inner: ['mural', 0x8a6a40, { age: 0.15 }], columns: { r: 0.22, mat: 'stencil', colour: 0x74180f }, windows: { w: 0.9, h: 1.7, y: 0.8 }, roof: { h, front: 2, back: 1, field: TILES, board: 'gold', gable: 'gable', ground: 0x741a10, head: 3.4, bands: 3, age: 0.3, chofaHeight: 1.6 } }); // prettier-ignore
      g.pop();
    });
    // the altar for itself: from the other side of the chedi nobody sees every lotus of it
    P.part('altar of the ' + name, { near: 30, close: 2.5 }, (g) => g.at(CX, 0.04, z, turn, 1, (g) => g.at(0, 0.62, -3.6, 0, 1, (g) => altar(g, 4.8, 2.3, { manner: 'lanna' })))); // prettier-ignore
  };
  // small gilded lions before both
  P.copies('lions', { near: 30, far: 120, solid: true }, (g) => (g.ink(...WHITE).courses(square(0.8), lotus(0.5, 0.1)), g.at(0, 0.5, 0, 0, 1, (g) => singha(g, 1.05, { skin: 'gold' }))), [[-18, 1], [18.4, -1]].flatMap(([z, k]) => [-1, 1].map((q) => [CX + q * 2.1, 0.06, z + k * 6.6, k > 0 ? 0 : 180]))); // prettier-ignore
  house('west hall', -18, 0, 8.4, 5.4);
  house('east hall', 18.4, 180, 8.4, 5.4);
  P.lamp(CX, 3.4, -18, 0.7, 0xffb860, { spark: false });
  P.lamp(CX, 3.4, 19, 0.7, 0xffb860, { spark: false });

  // the cloister: images before painted walls all the way round
  const R = { field: TILES, h: 2.5, board: 'gold', ground: 0x741a10, gable: 'gable', soffit: 'paint', soffitColour: 0xc4603c }, G = { d: 4.2, h: 2.75, bay: 3, floor: 0.4, style: 'lanna', close: false, roof: R }, seats = []; // prettier-ignore
  const gallery = (name, x, z, turn, l) => {
    const n = max(1, round(l / 3)), a = (turn * PI) / 180, to = (u, v) => [x + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a)]; // prettier-ignore
    for (let i = 0; i < n; i++) seats.push([to(-l / 2 + ((i + 0.5) * l) / n, 0.85), turn]);
    P.part(name, { near: far(P, 200), close: 12 }, (g) =>
      g.at(x, 0.04, z, turn, 1, (g) => {
        cloister(g, l, G);
        g.ink(...WHITE).box(0, 0, -0.2, l, 3.45, 0.4, { no: 'Y' });
        if (g.fine) g.ink('mural', 0x8a6a40, { age: 0.2, glow: 0.8 }).quad([-l / 2, 0.42, 0.02], [l / 2, 0.42, 0.02], [l / 2, 3.1, 0.02], [-l / 2, 3.1, 0.02]); // prettier-ignore
        // gilded edge under the eaves
        g.ink('gold', undefined, { age: 0.25, glow: 0.7 }).box(0, 2.95, 3.85, l, 0.2, 0.1, { under: true });
      }),
    );
  };
  gallery('south gallery a', -20.1, -12.1, 90, 24);
  gallery('south gallery b', -20.1, 12.1, 90, 24);
  gallery('north gallery a', 20.1, -12.1, -90, 24);
  gallery('north gallery b', 20.1, 12.1, -90, 24);
  gallery('west gallery left', -13.7, -23.9, 0, 4.4);
  gallery('west gallery right', 11.2, -23.9, 0, 9.6);
  gallery('east gallery left', -11.2, 23.9, 180, 9.6);
  gallery('east gallery right', 11.2, 23.9, 180, 9.6);
  P.copies('images', { near: 9, far: 80 }, (g) => { g.ink('gold', undefined, { age: 0.25 }).courses(square(1.35, 1), lotus(0.75, 0.1)); g.at(0, 0.75, 0, 0, 1, (g) => buddha(g, 1.15, { manner: 'lanna', base: 0.12 })); }, seats.map(([[x, z], a]) => [x, 0.44, z, a])); // prettier-ignore
  for (const z of [-15, 0, 15]) for (const s of [-1, 1]) P.lamp(s * 17.4, 2.9, z, 0.4, 0xffc070, { spark: false });

  // the ways in: a gabled gate over a short stair, two on the side of the great stair, one to the view
  for (const [i, [x, z, turn]] of [
    [-9.8, -24.2, 180],
    [4.7, -24.2, 180],
    [4.7, 24.2, 0],
  ].entries())
    // prettier-ignore
    P.part('gate ' + i, { near: far(P, 70), close: 3 }, (g) =>
      // prettier-ignore
      g.at(x, 0.04, z, turn, 1, (g) => {
        g.ink(...WHITE).both((g) => g.box(1.45, 0, -0.35, 0.5, 3.6, 0.9).box(1.45, 0, -3.8, 0.4, 3.6, 0.4)); // prettier-ignore
        g.ink('teak', 0x5a2414, { age: 0.3 }).box(0, 3.3, -0.35, 3.5, 0.3, 0.5, { under: true }).box(0, 3.3, -3.8, 3.5, 0.3, 0.3, { under: true }); // prettier-ignore
        g.push().move(0, 0, -2);
        roof(g, { style: 'lanna', w: 4.4, l: 5.2, y: 3.45, h: 2.6, laps: 2, front: 1, back: 0, field: TILES, board: 'gold', gable: 'gable', ground: 0x741a10, chofaHeight: 1.1 }); // prettier-ignore
        g.pop();
        g.push().move(0, T - 0.04, 0);
        stairs(g, 2.3, -T, 11, 0.3);
        for (const s of [-1, 1]) balustrade(g, s * 1.5, -T, 11, 0.24, { skin: 'scales', colour: 0x2f8a54, head: 1.5, heads: 1 }, 0.3); // prettier-ignore
        g.pop();
      }),
    );
  // the wall that closes the gaps beside gates and halls
  P.part('walls beside the gates', { near: far(P, 70) }, (g) => {
    g.ink(...WHITE);
    for (const [x0, x1, z] of [[-20.2, -15.8, -24], [15.8, 20.2, -24], [-20.2, -15.8, 24], [15.8, 20.2, 24], [-11.5, -11, -24], [-8.6, -5.5, -24], [2.6, 3.4, -24], [6, 6.5, -24], [-6.5, -5.5, 24], [2.6, 3.4, 24], [6, 6.5, 24]]) g.box((x0 + x1) / 2, 0, z, x1 - x0, 3.4, 0.35); // prettier-ignore
  });
}
// a great parasol of pierced and gilded metal at a corner of the chedi
function umbrella(g, h, r) {
  g.ink('gold', undefined, { age: 0.1, glow: 1 }).courses(square(0.7), lotus(0.8, 0.1));
  g.push().move(0, 0.8, 0);
  parasol(g, h - 0.8, r);
  if (g.fine) for (let i = 0; i < 16; i++) g.at(0, (h - 0.8) * 0.72 - 0.38, 0, i * 22.5, 1, (g) => g.ink('gold', undefined, { glow: 1 }).box(0, 0, r * 0.98, 0.16, 0.24, 0.02, { top: 1, no: 'Y' })); // prettier-ignore
  return g.pop();
}

// ---- the way up from the road ----
function climb(P) {
  const { x, z, turn, steps, w } = STAIR, a = (turn * PI) / 180, at = (d, side) => [x - Math.sin(a) * d + Math.cos(a) * side, z - Math.cos(a) * d - Math.sin(a) * side]; // prettier-ignore
  // from the terrace nobody sees it: it lies below the wall. A phone draws it fine only for who is on it or before it
  P.part('naga stair', { near: P.small ? 45 : 340, close: 16 }, (g) =>
    g.at(x, FOOT, z, turn, 1, (g) => {
      greatStair(g, steps, w, { rise: (T - FOOT) / steps, tread: LONG / steps, r: 0.44, head: 5, deep: 3.6 });
      // a hand rail up the middle
      if (!g.fine) return;
      g.ink('metal', 0x8a7040, { age: 0.3 });
      const k = (T - FOOT) / 98.2;
      for (let d = 1; d < 96; d += 7) g.beam([0, d * k + 0.95, -d], [0, min(d + 7, 96) * k + 0.95, -min(d + 7, 96)], 0.06).box(0, d * k - 0.1, -d, 0.06, 1.05, 0.06); // prettier-ignore
    }),
  );
  // two giants where it ends, a pavilion for the tickets, a hall on the slope
  P.part('giants', { near: 60, close: 6 }, (g) => {
    for (const s of [-1, 1]) {
      const [X, Z] = at(100.4, s * 6.4);
      g.at(X, T, Z, turn, 1, (g) => (g.ink(...WHITE).courses(square(1.9), lotus(1.1, 0.2)), g.at(0, 1.1, 0, 0, 1, (g) => yaksha(g, 3.1, { colour: s > 0 ? 0x1f7a4e : 0xb03a24, coat: s > 0 ? 0x8a2a5a : 0x2a5a8a })))); // prettier-ignore
    }
    g.at(1.6, T, -42.6, 14, 1, (g) => sala(g, { style: 'lanna', w: 5.6, l: 7, floor: 0.35, wall: 2.8, roof: { field: TILES, board: 'gold', h: 2.6 } })); // prettier-ignore
  });
  P.part(
    'hall on the slope',
    { near: 60, close: 12 },
    (g) =>
    g.at(29.4, T, -38.8, -127.7, 1, (g) => hall(g, { style: 'lanna', w: 8.6, l: 13.6, floor: 0.6, wall: 3.5, bays: 5, porch: [1, 0], aisles: 0, front: 1, steps: 2.4, altar: false, walls: WHITE, roof: { field: TILES, h: 4.6, front: 1, back: 1, board: 'gold', gable: 'gable' } })), // prettier-ignore
  );
  P.part('altar of the hall on the slope', { near: 30, close: 2.5 }, (g) => g.at(29.4, T, -38.8, -127.7, 1, (g) => g.at(0, 0.6, -4.64, 0, 1, (g) => altar(g, 4.6, 1.9, { manner: 'lanna' })))); // prettier-ignore
  // the hall for prayers below the terrace: it stands on a high base where the slope falls away
  P.part('hall below the terrace', { near: 45, close: 2 }, function* (g) {
    g.push().move(49, -13.2, -32).turn(-2);
    g.ink('wash', 0xe4dccb, { age: 0.75, q: 0.4 }).box(0, -10, 0, 14.6, 10, 32, { top: [0.97, 0.985] });
    g.ink('slabs', 0xb8ae9c, { age: 0.5 }).box(0, 0, 0, 14.4, 0.06, 31.8);
    yield;
    vihara(g, { w: 11.4, l: 26, floor: 0.7, wall: 4.2, bays: 8, porch: [1, 0], aisles: 0, front: 3, steps: 2, altar: false, brow: 0.7, walls: WHITE, roof: { h: 6.6, front: 2, back: 1, field: TILES, board: 'gold' } }); // prettier-ignore
    g.pop();
  });
  P.part('altar of the hall below', { near: 34, close: 2.5 }, (g) => g.at(49, -13.2, -32, -2, 1, (g) => g.at(0, 0.7, -10.36, 0, 1, (g) => altar(g, 6, 2.4, { manner: 'lanna' })))); // prettier-ignore
  // ---- at its foot: a paved place, sheds with stalls, the flight down to the road ----
  P.part('foot', { near: far(P, 150) }, (g) => {
    const Q = [[58, -127], [46, -133], [40, -138], [40, -150], [58, -154], [80, -157], [92, -150], [84, -134], [77, -126]]; // prettier-ignore
    g.ink('concrete', 0xb0a48e, { age: 0.7 }).courses([...Q].reverse(), [[0.6, FOOT - 5], [0.12, FOOT - 0.3], [0.12, FOOT]], { lid: false }); // prettier-ignore
    g.ink('setts', 0xa87c62, { age: 0.4 }).flat([...Q].reverse(), FOOT + 0.02);
    g.at(45, ROAD, -166.3, 180, 1, (g) => {
      foundation(g, 2.72, FOOT - ROAD, 15.4);
      nagaStair(g, 44, 5, { rise: (FOOT - ROAD) / 44, tread: 0.3, landings: 22, r: 0.22, head: 1.9, heads: 1, mat: 'slabs', skin: 'wash' }); // prettier-ignore
    });
    g.at(80.6, FOOT, -145, -64, 1, (g) => {
      g.ink('granite', 0x6e6258, { age: 0.25 }).box(0, 0, 0, 5.4, 0.4, 1.2).box(0, 0.4, 0, 4.9, 1.5, 0.45);
      P.sign(g.move(0, 0.55, 0.24), ['วัดพระธาตุดอยสุเทพ', 'WAT PHRA THAT DOI SUTHEP'], 4.4, 1.15, { back: 0x5c5248, ink: 0xf0d8a0, night: 0.4 }); // prettier-ignore
    });
  });
  P.part('stalls at the foot', { near: 50 }, (g) => {
    const goods = ['cloth', 'food', 'flowers', 'fruit', 'cloth', 'food'];
    for (const [X, Z, A, k] of [
      [58.2, -150, 6, 0],
      [73, -152.6, 5, 2],
    ])
      // prettier-ignore
      g.at(X, FOOT, Z, A, 1, (g) => {
        g.push().turn(90);
        sala(g, { style: 'lanna', w: 4.4, l: 13, bays: 4, floor: 0.12, wall: 2.7, steps: 0, roof: { h: 2, field: 0x6a4a3a, board: 'teak', chofa: null, comb: 0 } }); // prettier-ignore
        g.pop();
        if (g.fine) for (let i = 0; i < 4; i++) g.at(-4.9 + i * 3.25, 0.12, 0.6, 0, 1, (g) => stall(g, 2.4, { goods: goods[i + k], cover: null, seed: i + k })); // prettier-ignore
      });
  });
  P.lamp(58, FOOT + 2.6, -150, 0.5, 0xffd8a0, { spark: false });
  P.lamp(73, FOOT + 2.6, -152, 0.5, 0xffd8a0, { spark: false });
  // lamps up the stair, great trees to either side of it
  const posts = [];
  for (let d = 6; d < 98; d += 13) for (const s of [-1, 1]) posts.push([...at(d, s * 5.6), FOOT + (d * (T - FOOT)) / 98.2 - 1.3]);
  for (const [X, Z, Y] of posts) P.lamp(X, Y + 4.4, Z, 0.45, 0xffcf96);
  P.copies('stair lamps', { near: 60, far: 400 }, (g) => lampPost(g, 4.4, { style: 'lantern', colour: 0x2e2a26 }), posts.map(([X, Z, Y]) => [X, Y, Z, turn])); // prettier-ignore
  // the forest comes down to the walls: great trees at uneven distances, under them bananas, bamboo and bushes, thickest at the foot of the walls
  const r = dice(306), kinds = ['rain', 'angsana', 'fig', 'mast', 'angsana', 'fig'], under = ['shrub', 'banana', 'shrub', 'bamboo', 'shrub', 'banana', 'shrub']; // prettier-ignore
  for (const s of [-1, 1]) {
    // their crowns end where the nagas begin, so that the steps lie in the open
    for (let d = 3; d < 92; d += 6 + r() * 8) { const k = kinds[(r() * 6) | 0], h = (k === 'rain' ? 10 : 11) + r() * (k === 'rain' ? 5 : 9), wide = 1 + r() * 3, [X, Z] = at(d, s * (5.4 + h * CROWN[k] * (0.6 + 0.1 * wide) + r() * 3)); P.tree(k, X, Z, h, { wide }); } // prettier-ignore
    for (let d = 2; d < 95; d += 1.7 + r() * 2.6) { const k = under[(r() * 7) | 0], [X, Z] = at(d, s * (k === 'bamboo' ? 8.5 + r() * 2 : 6 + r() ** 2 * 5)); P.tree(k, X, Z, k === 'bamboo' ? 5 + r() * 2.5 : k === 'banana' ? 2.6 + r() * 1.8 : 0.9 + r() * 1.6, { wide: 3 }); } // prettier-ignore
  }
  // before sunrise the monks go down to the road with their bowls, and come up again
  const step = (d, side) => { const [X, Z] = at(d, side); return [X, FOOT + (d * (T - FOOT)) / LONG + 0.06, Z]; }; // prettier-ignore
  P.file(step(97.6, 1.9), step(0.6, 1.9), 15, { who: 'monk', gap: 2.1, pace: 0.62, at: 30, hours: [5.2, 8.4] });
}

// what the balustrades of a long stair stand on where the slope lies lower: h up over l metres
const foundation = (g, x, h, l) => g.ink('wash', 0xd8ccb4, { age: 0.8, q: 0.5 }).both((g) => g.beam([x, -1.9, 0], [x, h - 1.9, -l], 0.56, 3.6)); // prettier-ignore

// ---- the lift on rails that spares old legs the stair: two cars that pass each other half way ----
const LOW = [-13, -43.6, -161],
  HIGH = [-34.4, -2, -71],
  UP = 1.35; // the floor of a car over the middle of the track
function lift(P) {
  const way = (t, s = 0) => [LOW[0] + (HIGH[0] - LOW[0]) * t + s * 0.973, LOW[1] + (HIGH[1] - LOW[1]) * t, LOW[2] + (HIGH[2] - LOW[2]) * t + s * 0.231], turn = 166.6; // prettier-ignore
  P.part('lift track', { near: far(P, 200) }, (g) => {
    g.ink('concrete', 0xa8a296, { age: 0.6 });
    for (const s of [-1.6, 1.6]) g.beam(way(0, s), way(1, s), 0.9, 0.5);
    for (let i = 0; i <= 10; i++) g.at(...way(i / 10), turn, 1, (g) => g.box(0, -7, 0, 4.4, 6.8, 0.5));
    if (!g.fine) return;
    g.ink('steel', 0x7a7c80);
    for (const s of [-2.15, -1.05, 1.05, 2.15]) { const [a, b] = [way(0, s), way(1, s)]; g.beam([a[0], a[1] + 0.32, a[2]], [b[0], b[1] + 0.32, b[2]], 0.08, 0.14); } // prettier-ignore
  });
  // each platform lies as high as the floor of a car that has arrived, UP over the track; up: over the ground there
  P.part('stations', { near: 45, close: 4 }, (g) => {
    for (const [x, y, z, l, up] of [
      [-10.6, -46, -169, 12, LOW[1] + UP + 46],
      [-35.8, T, -62.9, 12, HIGH[1] + UP - T],
    ]) {
      const low = y < -20,
        white = () => g.ink('wash', 0xe8e0d0, { age: 0.5 });
      g.at(x, y, z, turn, 1, (g) => {
        white().box(0, low ? -5 : -1.5, 0, 7.6, up + (low ? 4.85 : 1.35), l).ink('tiles', 0xa65a42, { age: 0.4 }).box(0, up - 0.15, 0, 7.8, 0.15, l + 0.2); // prettier-ignore
        g.ink('teak', 0x5a2a18, { age: 0.3 });
        for (const s of [-1, 1]) for (const v of [-1, 0, 1]) g.box(s * 3.5, up, v * (l / 2 - 0.4), 0.3, 3.05, 0.3);
        // to the road the steps go down at the side, to the terrace straight on
        g.push();
        if (low) g.move(-3.8, 0, -l / 4).turn(-90);
        else g.move(-2.3, 0, -l / 2).turn(180); // wholly on the terrace, not across its balustrade
        g.ink('slabs', 0xb8ae9c, { age: 0.5 });
        stairs(g, 2.8, up, round(up / 0.165), 0.3);
        if (low) white().box(0, -4, 3.3, 2.7, 4.02, 6.5); // prettier-ignore
        g.pop();
        if (low) {
          // the ticket office under the platform: two windows, a ledge, corners and a foot of darker stone
          g.ink('wash', 0x9a4a34, { age: 0.5 }).box(0, -4, 0, 7.76, 4.6, l + 0.16);
          for (const s of [-1, 1]) for (const v of [-1, 1]) white().box(s * 3.68, 0.6, v * (l / 2 - 0.2), 0.5, up - 0.75, 0.6);
          for (const [z, w, y0, h] of [[0.6, 1.7, 1.45, 1.2], [3.4, 1.7, 1.45, 1.2]]) g.ink('teak', 0x5a2a18, { age: 0.3 }).box(-3.8, y0 - 0.08, z, 0.1, h + 0.16, w + 0.2).ink(y0 > 1 ? 'glass' : 'teak', y0 > 1 ? 0x6a8288 : 0x7a4a2a).box(-3.84, y0, z, 0.08, h, w); // prettier-ignore
          g.ink('slabs', 0xb8ae9c).box(-4, 1.3, 0.6, 0.45, 0.08, 2);
        }
        // rails along the open sides
        if (g.fine) {
          g.ink('steel', 0x9a9ca0);
          const rail = (x0, z0, x1, z1) => { for (const h of [0.5, 0.98]) g.beam([x0, up + h, z0], [x1, up + h, z1], 0.05, 0.05); }; // prettier-ignore
          rail(3.7, -l / 2, 3.7, l / 2);
          if (low) (rail(-3.7, -l / 2, -3.7, -4.5), rail(-3.7, -1.5, -3.7, l / 2), rail(-3.7, l / 2, 3.7, l / 2));
          else (rail(-3.7, -l / 2, -3.7, l / 2), rail(-0.8, -l / 2 + 0.1, 3.7, -l / 2 + 0.1), g.beam([-0.8, up, -l / 2 + 0.1], [-0.8, up + 1, -l / 2 + 0.1], 0.06, 0.06)); // prettier-ignore
          // and at the edge to the track, open where the cabins stand
          for (const [a, b] of [[-3.7, -1.7], [-0.55, 1.5], [2.65, 3.7]]) for (const x of [a, b]) (x === a && rail(a, low ? -l / 2 + 0.1 : l / 2 - 0.1, b, low ? -l / 2 + 0.1 : l / 2 - 0.1), g.beam([x, up, low ? -l / 2 + 0.1 : l / 2 - 0.1], [x, up + 1, low ? -l / 2 + 0.1 : l / 2 - 0.1], 0.06, 0.06)); // prettier-ignore
        }
        g.push();
        roof(g, { style: 'lanna', w: 9, l: l + 1.6, y: up + 3, h: 2.7, laps: 2, front: 1, back: 1, field: TILES, board: 'teak', gable: 'teak', chofaHeight: 1 }); // prettier-ignore
        g.pop();
      });
    }
  });
  // the rails of both platforms are too thin to hold anybody by themselves
  const co = cos((turn * PI) / 180), si = sin((turn * PI) / 180), held = []; // prettier-ignore
  for (const [x, z, end, y, open] of [[-10.6, -169, -1, LOW[1] + UP, true], [-35.8, -62.9, 1, HIGH[1] + UP]]) {
    const wall = (a, b, c, d) => held.push([x + a * co + b * si, z + b * co - a * si, x + c * co + d * si, z + d * co - c * si, y - 0.3, y + 1.05]);
    wall(-3.7, end * 5.9, 3.7, end * 5.9); // firm across the gates too: one gets into a cabin by getting on, not by walking
    wall(3.7, -6, 3.7, 6);
    if (open) (wall(-3.7, -6, -3.7, -4.5), wall(-3.7, -1.5, -3.7, 6), wall(-3.7, 6, 3.7, 6));
    else (wall(-3.7, -6, -3.7, 6), wall(-0.8, -5.9, 3.7, -5.9));
  } // prettier-ignore
  P.bump({ walls: held });
  const TRIP = 50, REST = 25, LAP = 2 * (TRIP + REST); // prettier-ignore
  const row = (time, s) => {
    const t = time % LAP, u = t < TRIP ? t / TRIP : t < TRIP + REST ? 1 : t < 2 * TRIP + REST ? 1 - (t - TRIP - REST) / TRIP : 0, e = u * u * (3 - 2 * u), [x, y, z] = way(s > 0 ? e : 1 - e, s * 1.6); // prettier-ignore
    return [x, y, z, turn, 1];
  };
  // to ride in it: js/th/transit/hoist.js. x runs up the slope there; in at the lower end from the road, at the upper from the temple
  const from = (x, y, z, d, yaw) => ({ out: [x + sin((turn * PI) / 180) * d, y + UP, z + cos((turn * PI) / 180) * d], yaw });
  const ride = {
    id: 'lift',
    label: { th: 'รถรางขึ้นดอย', en: 'Lift' },
    cars: 2,
    where(time, i) {
      const t = time % LAP, s = i ? -1 : 1, up = t >= TRIP && t < TRIP + REST, down = t >= 2 * TRIP + REST;
      return { p: row(time, s).slice(0, 3), turn, stop: up || down ? (up === s > 0 ? 1 : 0) : -1 };
    },
    cabin: { half: 1.66, side: 1.02, floor: UP, back: 9, seats: [-0.9, -0.3, 0.3, 0.9].flatMap((x) => [-1, 1].map((s) => ({ hip: [x, UP + 0.52, s * 0.7], f: 0, side: -s, view: 1 - abs(x) * 0.1 }))), walk: [[-1.5, -0.36, 1.5, 0.36]] },
    stops: [
      { th: 'ถนน', en: 'the road', door: -1.6, ...from(...LOW, 3.4, 180 - turn) },
      { th: 'วัด', en: 'the temple', door: 1.6, ...from(...HIGH, -3.4, -turn) },
    ],
    t: null,
  }; // prettier-ignore
  P.rides = [ride];
  const cars = P.copies('lift cars', { near: 80, far: 700, solid: false }, (g) => {
    // a level cabin on a wedge that runs on the slope of the track; +z looks down to the road
    const k = (HIGH[1] - LOW[1]) / hypot(HIGH[0] - LOW[0], HIGH[2] - LOW[2]), on = (z) => 0.5 - z * k, F = UP - 0.08, red = () => g.ink('paint', 0xa82a22, { age: 0.25 }); // prettier-ignore
    g.ink('steel', 0x4a4c50, { age: 0.5 });
    for (const s of [-0.55, 0.55]) g.quad([s, on(1.6), 1.6], [s, on(-1.6), -1.6], [s, F, -1.6], [s, F, 1.6]).quad([s, F, 1.6], [s, F, -1.6], [s, on(-1.6), -1.6], [s, on(1.6), 1.6]); // prettier-ignore
    g.box(0, F - 0.12, 0, 1.9, 0.12, 3.3);
    if (g.fine) for (const s of [-0.55, 0.55]) for (const z of [-1.25, 1.25]) g.at(s, on(z) + 0.12, z, 0, 1, (g) => g.ball(0, 0, 0, 0.06, 0.2, 0.2, 9)); // prettier-ignore
    red().box(0, F, 0, 2.04, 0.08, 3.3);
    for (const s of [-1, 1]) red().box(s * 0.99, F + 0.08, 0, 0.06, 0.85, 3.3).ink('paint', 0xf0e8d4, { age: 0.2 }).box(s * 1.0, F + 0.8, 0, 0.07, 0.1, 3.3); // prettier-ignore
    for (const s of [-1, 1]) for (const v of [-1, -0.33, 0.33, 1]) red().box(s * 0.98, F + 0.93, v * 1.61, 0.07, 1.2, 0.08); // prettier-ignore
    // the ends: a panel with a window on each side of the door
    for (const v of [-1, 1]) for (const s of [-1, 1]) red().box(s * 0.72, F + 0.08, v * 1.62, 0.5, 0.85, 0.06).box(s * 0.47, F + 0.93, v * 1.62, 0.06, 1.2, 0.06); // prettier-ignore
    // no panes: one looks over the forest, and the wind blows through
    g.ink('paint', 0xe8dcc4, { age: 0.08 }).box(0, F + 2.1, 0, 1.9, 0.03, 3.2, { under: true });
    red().box(0, F + 2.13, 0, 2.1, 0.14, 3.4, { under: true }).ink('paint', 0xf0e8d4, { age: 0.3 }).box(0, F + 2.27, 0, 1.8, 0.1, 3.1); // prettier-ignore
    if (g.fine) for (const s of [-1, 1]) g.ink('teak', 0x8a5a30).box(s * 0.72, F + 0.45, 0, 0.42, 0.06, 2.4); // the benches
  }, [row(0, 1), row(0, -1)]); // prettier-ignore
  // a gate before each cabin, on both platforms: it slides behind the rail when a car has come to rest, and is shut again before that leaves
  const gates = [],
    shut = (time, i, k) => {
      // 1 shut, 0 open
      if (ride.where(time, i).stop !== k) return 1;
      const t = ((time % LAP) % (TRIP + REST)) - TRIP,
        e = max(0, 1 - Math.min(t, REST - t) / 1.4);
      return e * e * (3 - 2 * e);
    };
  for (const [k, x, z, end, y] of [
    [0, -10.6, -169, -1, LOW[1] + UP],
    [1, -35.8, -62.9, 1, HIGH[1] + UP],
  ])
    for (const a of [-1.125, 2.075]) {
      const at = (u) => [x + u * co + end * 5.81 * si, y, z + end * 5.81 * co - u * si, turn, 1], [X, , Z] = at(a), d = (i) => { const [q, , r] = way(k, (i ? -1 : 1) * 1.6); return hypot(q - X, r - Z); }; // prettier-ignore
      gates.push({ at, a, k, i: d(0) < d(1) ? 0 : 1 });
    }
  const place = ({ at, a, k, i }, time) => at(a - 1.2 * (1 - shut(time, i, k)));
  const bars = P.copies('lift gates', { near: 40, far: 160, solid: false }, (g) => {
    g.ink('paint', 0xb03026, { age: 0.25 });
    for (const y of [0.12, 0.96]) g.box(0, y, 0, 1.2, 0.06, 0.05, { under: true });
    for (let i = 0; i <= 6; i++) g.box(-0.575 + i * 0.1917, 0.15, 0, i % 6 ? 0.03 : 0.06, 0.82, 0.04);
    if (g.fine) g.ink('paint', 0xf0e8d4, { age: 0.2 }).box(0, 0.5, 0, 0.5, 0.2, 0.06, { under: true });
  }, gates.map((q) => place(q, 0))); // prettier-ignore
  P.tick((dt, eye, time) => {
    if (hypot(eye.x + 10.6, eye.z + 169) < 160 || hypot(eye.x + 35.8, eye.z + 62.9) < 160)
      gates.forEach((q, n) => bars.set(n, place(q, time)));
    ride.t = time; // whoever rides in it is moved to this very moment
    if (hypot(eye.x + 20, eye.z + 110) < 700) (cars.set(0, row(time, 1)), cars.set(1, row(time, -1)));
  });
}

// ---- what stands on the terrace ----
function around(P) {
  P.part('ordination hall', { near: far(P, 90), close: 3 }, function* (g) {
    g.push().move(-34.3, T, 2.3).turn(90);
    vihara(g, { w: 8.8, l: 14, floor: 0.9, wall: 3.9, bays: 5, porch: [1, 0], aisles: 0, front: 1, steps: 0, altar: false, brow: 0.7, walls: WHITE, roof: { h: 5.6, front: 2, back: 1, field: TILES, board: 'gold', gable: 'gable', ground: 0x5a2014, head: 3.4, chofaHeight: 1.6 } }); // prettier-ignore
    g.push().move(0, 0, 7);
    stairs(g, 2.6, 0.9, 5);
    for (const s of [-1, 1]) balustrade(g, s * 1.6, 0.9, 5, 0.22, { skin: 'gold', head: 1.5, heads: 3 });
    g.pop().pop();
  });
  P.part('altar of the ordination hall', { near: 30, close: 2.5 }, (g) => g.at(-34.3, T, 2.3, 90, 1, (g) => g.at(0, 0.9, -4.8, 0, 1, (g) => altar(g, 5, 2.4, { manner: 'lanna' })))); // prettier-ignore
  P.lamp(-34, 1.6, 2.3, 0.5, 0xffb860, { spark: false });

  // the white elephant that carried the relic up the mountain, with a small shrine on its back
  P.part('white elephant', { near: far(P, 120), close: 14 }, (g) => {
    g.push().move(26, T, -13).turn(188);
    g.ink('granite', 0x8a7a6a, { age: 0.3 }).box(0, 0, 0, 4.6, 0.3, 7).box(0, 0.3, 0, 3.8, 0.3, 6.2);
    g.push().move(0, 0.6, 0).ink(...WHITE).courses(square(2.7, 4.9), lotus(1.15, 0.24)).pop(); // prettier-ignore
    g.push().move(0, 1.75, 0);
    elephant(g, 2.5, { skin: 'wash', saddle: true, o: { age: 0.15, glow: 0.9 } });
    g.push().move(0, 2.75, -0.35).ink('gold', undefined, { age: 0.12, glow: 1 }).courses(square(0.95, 1.05), lotus(0.4, 0.1)); // prettier-ignore
    g.move(0, 0.4, 0).round([[0.36, 0], [0.38, 0.06], [0.3, 0.1], [0.27, 0.3], [0.3, 0.34], [0.26, 0.6], [0.1, 0.78], [0.07, 1.0], [0.03, 1.35], [0, 1.5]], 14).pop().pop(); // prettier-ignore
    for (const s of [-1, 1]) g.at(s * 1.65, 0.6, 2.3, 0, 1, (g) => parasol(g, 3.6, 0.5));
    if (g.fine) g.at(0, 0, 3.9, 0, 1, (g) => (g.ink('granite', 0x5a4a40).box(0, 0, 0, 1.9, 0.75, 0.5), g.at(0, 0.75, 0, 0, 1, (g) => offerings(g, 1.7)))); // prettier-ignore
    g.pop();
    hedge(g, rect(23, -17.8, 29, -8).map(([x, z]) => [x, z, T + 0.25]), 0.5, 0.5, 0x4a6a2c, 0.5); // prettier-ignore
  });
  P.lamp(25.4, T + 1.4, -17.6, 0.6, 0xffd8a0, { spark: false });

  // rows of bells beside the way round, struck one after another for good fortune
  const rows = [[25.6, 5, 90], [25.2, 12.6, 90], [-23.6, -15, -90], [-23.6, -7.4, -90], [-23.6, 15.6, -90]]; // prettier-ignore
  P.copies('bell frames', { near: 50, close: 12, solid: true }, (g) => {
    g.ink('wash', 0xe8dcc6, { age: 0.4 }).box(0, 0, 0, 6.9, 0.3, 1.1);
    g.ink('teak', 0x7a2416, { age: 0.25 });
    for (const s of [-1, 0, 1]) g.box(s * 3.2, 0.3, 0, 0.2, 2.1, 0.2);
    g.box(0, 2.0, 0, 6.8, 0.18, 0.2, { under: true }).push().turn(90);
    roof(g, { style: 'lanna', w: 1.9, l: 7.4, y: 2.45, h: 0.95, laps: 1, front: 0, back: 0, field: TILES, board: 'teak', chofa: null, comb: 0 }); // prettier-ignore
    g.pop();
  }, rows.map(([x, z, a]) => [x, T, z, a])); // prettier-ignore
  P.copies('bells', { near: 22, far: 160 }, (g) => bell(g, 0.95), rows.flatMap(([x, z, a]) => [-2.7, -1.9, -1.1, -0.45, 0.45, 1.1, 1.9, 2.7].map((u) => [x + u * Math.cos((a * PI) / 180), T + 2.0, z - u * Math.sin((a * PI) / 180), a, 0.85 + 0.15 * (Math.abs(u) > 1)]))); // prettier-ignore

  // the great gong by the way to the view, benches, telescopes at the rail, banners and flags
  P.part('small things', { near: far(P, 80) }, (g) => {
    for (const [x, z, a] of [[-47.6, 28, 90], [-47.6, 38, 90], [-47.6, 48, 90], [-41, 63.4, 180], [-31, 62.6, 180], [28.6, 0, -90], [12, 34.6, 140], [-6, 37.8, 180]]) g.at(x, T, z, a, 1, (g) => bench(g, 1.9, 'granite', 0xb0a698)); // prettier-ignore
    for (const [x, z, a] of [[-46.4, 65, -20], [-38, 64.4, -10], [-30, 63.8, 0], [-49, 56, -70], [-49, 43, -80]]) g.at(x, T, z, a, 1, (g) => (g.ink('metal', 0x35506a, { age: 0.3 }).box(0, 0, 0, 0.4, 0.06, 0.4).tube([[0, 0, 0, 0.06], [0, 1.15, 0, 0.05]], 8), g.box(0, 1.2, 0, 0.3, 0.2, 0.44, { under: true }).both((g) => g.at(0.08, 1.33, 0.2, 0, 1, (g) => g.tube([[0, 0, 0, 0.055], [0, 0.03, 0.22, 0.06]], 8))))); // prettier-ignore
    // a gong as wide as a man is tall
    g.at(-25.4, T, 24.4, 40, 1, (g) => { g.ink('teak', 0x7a2416, { age: 0.25 }).both((g) => g.box(1.25, 0, 0, 0.22, 2.9, 0.22)).box(0, 2.8, 0, 3.3, 0.22, 0.26, { under: true }); g.ink('bronze', 0x9a7a3a, { age: 0.25 }).at(0, 1.55, 0, 0, 1, (g) => g.tilt(90).round([[1, -0.12], [1.02, 0.02], [0.9, 0.08], [0.34, 0.08], [0.24, 0.2], [0, 0.24]], 28).round([[0, -0.1], [1, -0.12]], 28)); }); // prettier-ignore
  });
  P.copies('banners', { near: 70, far: 400 }, (g) => tung(g, 6.6, 0.45, COPY), [[14, -41, 0xe8b84a], [19, -38, 0xf0ece0], [-13.4, -28.4, 0xe8b84a], [8.3, -28.4, 0xe8b84a], [-6.2, -28.4, 0xd85a3a], [-24.6, 41, 0xe8b84a], [-46.6, 21, 0xf0ece0], [8.4, 28, 0xe8b84a], [1.2, 28, 0xf0ece0]].map(([x, z, c]) => [x, T, z, 0, 1, c])); // prettier-ignore
  P.copies('flags', { near: 60, far: 400 }, (g) => flag(g, 5.4, 1.4, [[0xf0b020, 1]]), [-48, -41, -34, -27].map((x) => [x, T, 65.4 - (x + 48) * 0.06, -30])); // prettier-ignore
  const strings = lanternStrings(P, 'lanterns', [[[-22, 1.6, -21], [-22, 1.6, 21]], [[22, 1.6, -21], [22, 1.6, 21]], [[-22.4, 2, 26.6], [22, 2, 26.6]], [[-44, 2.2, 20.6], [-22, 2.2, 20.6]], [[10, 2.2, -31], [-32, 2.2, -31]]], { every: 1.5, sag: 0.35 }); // prettier-ignore
  P.part('lantern lines', { near: 60, solid: false }, (g) => {
    strings(g);
    g.ink('bamboo', undefined, { age: 0.4 });
    for (const [x, z] of [[-22, -21], [-22, 0], [-22, 21], [22, -21], [22, 0], [22, 21], [-22.4, 26.6], [22, 26.6], [-44, 20.6], [10, -31], [-11, -31], [-32, -31]]) g.tube([[x, T, z, 0.05], [x, 2.3, z, 0.04]], 5, g.thrift ? { smooth: 0.5 } : {}); // prettier-ignore
  });
  const posts = [[29, -26], [28.4, 20], [20, 31.6], [6, 38], [-12, 39.2], [-22.4, 48], [-22.4, 60], [-34, 63.8], [-48.4, 62], [-48.4, 46], [-48.4, 30], [-42, 14], [-41.6, -8], [-34, -26], [-33.6, -48], [-14, -42], [21, -43]]; // prettier-ignore
  for (const [x, z] of posts) P.lamp(x, T + 3.1, z, 0.55, 0xffcf96);
  P.copies('lamp posts', { near: 60, far: 400 }, (g) => lampPost(g, 3.2, { style: 'lantern', colour: 0x2e2a26 }), posts.map(([x, z]) => [x, T, z])); // prettier-ignore

  // trees on the terrace in round beds
  const trees = [[28.4, -4.6, 'frangipani', 5], [27.6, 21, 'frangipani', 5], [17, 31, 'frangipani', 4.8], [-12, 34, 'fig', 13], [2, 33.6, 'frangipani', 5], [-30, 26, 'mango', 9], [-41, 26, 'frangipani', 5], [-33, -12, 'angsana', 12], [-32, -24, 'rain', 13], [-27, 11.6, 'frangipani', 4.6], [-17, -36, 'fig', 12], [-26, 46, 'frangipani', 5], [-44, 56, 'frangipani', 5], [21.6, -31, 'trumpet', 9]]; // prettier-ignore
  for (const [x, z, k, h] of trees) P.tree(k, x, z, h, { y: T + 0.3, wide: 4 });
  // on the slope behind: lower than the terrace's own trees, so that the chedi stands free in the first view
  for (const [x, z, k, h] of [[2, 49, 'mango', 9], [10, 47, 'rain', 10], [19, 45, 'mango', 8.5], [28, 41, 'angsana', 9], [5, 59, 'fig', 12], [16, 57, 'angsana', 12], [27, 53, 'rain', 12], [10, 69, 'fig', 13], [24, 67, 'fig', 13], [-9, 47, 'mango', 9], [-14, 57, 'rain', 11], [-4, 66, 'fig', 13]]) P.tree(k, x, z, h, { wide: 6 }); // prettier-ignore
  leaves(P, trees.map(([x, z, k, h]) => [k, x, z, h]), T + 0.05); // prettier-ignore
  P.copies('tree beds', { near: 60, far: 300, solid: true }, (g) => { const n = g.sides(18, 8); g.ink('wash', 0xe4d8c0, { age: 0.5 }).round([[1.25, 0], [1.25, 0.42], [1.02, 0.42], [1.02, 0.3]], n).ink('lawn', 0x5a6a30, { p: 0.4 }).round([[1.04, 0.32], [0, 0.36]], n); }, trees.map(([x, z]) => [x, T, z])); // prettier-ignore
}

function life(P) {
  const W = { y: T };
  const c = 8.9;
  P.walk([[CX - c, CZ - c], [CX - c, CZ + c], [CX + c, CZ + c], [CX + c, CZ - c], [CX - c, CZ - c]].map(([x, z]) => [x, 0.05, z]), { width: 1.2, perMetre: 0.3 }); // prettier-ignore
  P.crowd(CX, CZ - 9.6, 4, 2, { y: 0.05, turn: 0 });
  P.crowd(CX + 9.4, CZ, 4, 2, { y: 0.05, turn: -90 });
  P.crowd(CX, CZ + 9.8, 3, 1.8, { y: 0.05, turn: 180 });
  P.crowd(-46, 52, 7, 4, W);
  P.crowd(-36, 60.6, 8, 4, W);
  P.crowd(25, -19, 4, 2.4, W);
  P.crowd(10, -39, 6, 4, W);
  P.crowd(23.4, 9, 3, 2, W);
  P.crowd(66, -138, 9, 6, { y: FOOT });
  P.crowd(64, -147, 6, 3, { y: FOOT });
  P.walk([[13, -44], [5, -31], [-10, -30], [-24, -26], [-24, 20], [-30, 34], [-40, 56]].map(([x, z]) => [x, T, z]), { width: 2, perMetre: 0.1 }); // prettier-ignore
  P.walk([[17.6, -35], [18.8, -28], [23, -20], [23.4, 18], [14, 29], [-20, 31]].map(([x, z]) => [x, T, z]), { width: 1.4, perMetre: 0.08 }); // prettier-ignore
  P.sound('birds', -30, 6, -20, { r: 60 });
  P.sound('birds', 45, -14, -90, { r: 60 });
  P.sound('bell', 24, 0, 6, { r: 40, every: 11 });
  P.sound('still', 0, 0, 0, { r: 90 }); // the street stays outside the walls
  P.point({ id: 'chedi', name: 'The golden chedi', local: 'พระบรมธาตุดอยสุเทพ', x: CX + 9, z: CZ, r: 5, kind: 'shrine', about: { en: 'A copper-gilt chedi of 24 metres over a relic of the Buddha, on the place of the first one of the 1380s. People walk round it three times, clockwise, with lotus, candle and incense.', th: 'เจดีย์หุ้มทองจังโกสูง 24 เมตร บรรจุพระบรมสารีริกธาตุ ตั้งอยู่ในที่ของเจดีย์องค์แรกที่สร้างในคริสต์ทศวรรษ 1380 ผู้คนถือดอกบัวธูปเทียนเดินเวียนขวาสามรอบ' } }); // prettier-ignore
  P.point({ id: 'stair', name: 'The naga stair', local: 'บันไดนาค', x: 66, z: -133, r: 6, kind: 'view', about: { en: 'Two nagas with seven heads each stretch their bodies all the way up. Until the road was dug by hand by thousands of volunteers in the 1930s, people walked up the whole mountain from the town.', th: 'นาคเจ็ดเศียรสองตนทอดตัวขึ้นไปจนสุดบันได ก่อนที่อาสาสมัครหลายพันคนจะช่วยกันขุดถนนด้วยแรงมือในช่วง พ.ศ. 2477–2478 ผู้คนต้องเดินขึ้นดอยจากตัวเมือง' } }); // prettier-ignore
  P.point({ id: 'elephant', name: 'The white elephant', local: 'อนุสาวรีย์ช้างเผือก', x: 24.6, z: -19, r: 4, kind: 'view', about: { en: 'It is told that a white elephant was sent off with the relic on its back to choose the place. It climbed the mountain, trumpeted three times and lay down to die here.', th: 'เล่ากันว่ามีการอัญเชิญพระธาตุขึ้นหลังช้างเผือกแล้วปล่อยให้เลือกที่เอง ช้างเดินขึ้นดอย ร้องสามครั้ง แล้วล้มลงที่นี่' } }); // prettier-ignore
  P.point({ id: 'view', name: 'View over Chiang Mai', local: 'จุดชมวิวเมืองเชียงใหม่', x: -42, z: 58, r: 6, kind: 'view', about: { en: 'The square of the moat, the airport and the river Ping lie seven hundred metres below.', th: 'มองเห็นคูเมืองสี่เหลี่ยม สนามบิน และแม่น้ำปิงอยู่ต่ำลงไปราวเจ็ดร้อยเมตร' } }); // prettier-ignore
}

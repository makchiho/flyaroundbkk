// Wat Phumin, Nan. The open map has only outlines guessed from the air here: the hall with its nagas is 43 m from north to south in them, and stands
// where the way from the gate leads. From Wikipedia, the museum Muang Boran and articles on the temple: the cross-shaped plan, a door on each side
// with a crowned portal, two nagas on the axis north to south only, short stairs with white lions east and west, three tiers of roof, a parasol of
// many tiers over the crossing, twelve lacquered columns, four seated images 2.7 m wide back to back, the library, the round house of the hells, the
// long racing boat. Worked out from the outline: length of the arms and stairs. From memory or guessed: heights, colours, where the small houses stand.
import { roof } from '../kit/roof.js';
import { chattra } from '../kit/chedi.js';
import { column, offerings, wall, hall } from '../kit/halls.js';
import { snake } from '../blue-temple/serpent.js';
import { buddha, singha } from '../kit/figures.js';
import { bench, lampPost, library, precinct } from '../kit/parts.js';
import { painted, skin } from './mural.js';
import { curve } from '../kit/mesh.js';
import { lotus, polygon, square, step } from '../kit/outline.js';
export { place } from './place.js';
const { sin, cos, max, min, round, PI } = Math;
const F = 1.9,
  A = 3.9,
  NS = 9.6,
  EW = 7.8,
  H = 4.05,
  RISE = 11; // floor, half width of an arm, reach of the arms, height of the walls, steps of each stair
const white = (g, o) => g.ink('wash', 0xfdfaf2, { age: 0.08, glow: 0.8, ...o }),
  gilt = (g, o) => g.ink('gold', undefined, { age: 0.2, glow: 0.8, ...o }),
  scroll = (g, o) => g.ink('kanok', undefined, { age: 0.2, glow: 0.8, ...o });
// the plan of the cross, its arms wider and longer by out
const plan = (out) => {
  const a = A + out, n = NS + out, e = EW + out; // prettier-ignore
  return [[a, n], [a, a], [e, a], [e, -a], [a, -a], [a, -n], [-a, -n], [-a, -a], [-e, -a], [-e, a], [-a, a], [-a, n]]; // prettier-ignore
};
const REACH = [NS, EW, NS, EW]; // north, west, south, east as g.ring() goes round

// ---- the hall ----
function* body(g) {
  // the plinth, white and moulded, on a low step
  white(g, { age: 0.4 }).courses(plan(1.5), step(0.25, 0.25));
  g.push().move(0, 0.25, 0);
  white(g, { age: 0.3 }).courses(plan(1), lotus(F - 0.25, 0.32), { lid: false });
  g.pop();
  g.ink('tiles', 0xa8543a, { age: 0.15 }).flat(plan(1.3), F);
  // walls: an end with its door and two sides with a window to each arm
  for (let i = 0; i < 4; i++) {
    const p = REACH[i], s = p - A; // prettier-ignore
    g.push().turn(i * 90);
    const o = {
      mat: 'wash',
      colour: 0xf6f3ea,
      o: { age: 0.2, glow: 0.8 },
      inside: ['mural', 0xffffff, { age: 0.25, glow: 0.8 }],
    };
    g.at(0, F, p, 0, 1, (g) => wall(g, 2 * A, H, 0.6, [{ x: 0, y: 0, w: 1.7, h: 2.9 }], o));
    for (const k of [1, -1])
      g.at(k * A, F, A + s / 2, k * 90, 1, (g) => {
        wall(g, s, H, 0.6, [{ x: 0, y: 1.15, w: 1, h: 1.35 }], o);
        if (!g.fine) return;
        // a small deep window with wooden balusters in a frame of stucco
        white(g).box(0, 0.98, 0.06, 1.5, 0.17, 0.2, { under: true }).box(0, 2.5, 0.06, 1.5, 0.17, 0.2, { under: true });
        for (const x of [-1, 1]) white(g).box(x * 0.62, 1.15, 0.05, 0.2, 1.35, 0.14, { no: 'yY' });
        for (let q = -2; q <= 2; q++)
          g.ink('teak', 0x5a2a1a, { age: 0.3 }).box(q * 0.19, 1.15, -0.25, 0.09, 1.35, 0.09, { no: 'yY' });
        scroll(g).plate([[-0.72, 2.67], [0.72, 2.67], [0.4, 2.9], [0.2, 3.2], [0, 3.6], [-0.2, 3.2], [-0.4, 2.9]], 0.06, 0.08); // prettier-ignore
      });
    // corner piers
    if (g.fine) for (const k of [1, -1]) white(g).box(k * (A - 0.2), F, p + 0.05, 0.5, H, 0.16, { no: 'yYZ' }).box(k * (A + 0.05), F, p - 0.2, 0.16, H, 0.5, { no: 'yY' }); // prettier-ignore
    g.pop();
  }
  yield;
  // two roofs that cross, each stepping down twice on its way out
  const R = { style: 'lanna', mat: 'tile', field: 0x9a5236, border: 'none', bw: 0, age: 0.5, w: 2 * A + 2.3, y: F + H + 0.25, h: 5.6, laps: 2, front: 2, back: 2, drop: 0.05, thin: 0.02, board: 'gold', boardHeight: 0.24, comb: 0.7, chofa: 'bird', chofaMat: 'gold', chofaHeight: 1.7, gable: 'kanok', ground: 0x7a1c14, frame: 'gold', soffit: 'teak', soffitColour: 0x6a2418 }; // prettier-ignore
  const top = roof(g, { ...R, l: 2 * NS + 1.5, runs: [2.2, 2.2], head: F + H });
  yield;
  g.push().turn(90);
  roof(g, { ...R, l: 2 * EW + 1.5, runs: [1.5, 1.5], head: F + H });
  g.pop();
  yield;
  // the parasol of many tiers over the crossing
  g.push().move(0, top.ridge - 0.35, 0);
  white(g).courses(square(1.5), lotus(0.8, 0.16));
  gilt(g).push().move(0, 0.8, 0).courses(square(1.05), lotus(0.6, 0.14)).pop(); // prettier-ignore
  chattra(g.move(0, 1.2, 0), 0.95, 4.2, 7);
  g.pop();
}
// a portal before a door: two piers, an arch, and a crown of small roofs like that of a royal seat
function portal(g) {
  const w = 1.7, h = 2.9, d = 1.25; // prettier-ignore
  g.both((g) => {
    white(g).push().move(w / 2 + 0.42, 0, d / 2).courses(square(0.62, d), [[0.1, 0], [0.1, 0.22], [0.02, 0.34], [0, 0.4], [0, h - 0.3], [0.05, h - 0.2], [0.12, h - 0.05], [0.12, h + 0.1]]).pop(); // prettier-ignore
    if (g.fine) scroll(g).box(w / 2 + 0.42, 0.45, d + 0.02, 0.36, h - 0.9, 0.05, { no: 'Z' });
  });
  white(g).box(0, h, d / 2, w + 1.75, 0.45, d + 0.2, { under: true });
  if (g.fine) scroll(g).plate([[-w / 2, h + 0.02], [-w / 2, h - 0.75], [-w * 0.4, h - 0.36], [-w * 0.22, h - 0.2], [0, h - 0.34], [w * 0.22, h - 0.2], [w * 0.4, h - 0.36], [w / 2, h - 0.75], [w / 2, h + 0.02]], d + 0.05, 0.08); // prettier-ignore
  let y = h + 0.45, a = w + 1.5, b = d + 0.1; // prettier-ignore
  for (let i = 0; i < 5; i++) {
    const t = 0.62 * 0.86 ** i;
    g.push().move(0, y, d / 2);
    (i % 2 ? white(g) : gilt(g)).courses(square(a, b), [[0.1, 0], [0.12, t * 0.12], [0.02, t * 0.3], [-0.04, t * 0.42], [-0.04, t]]); // prettier-ignore
    // leaves at the corners and in the middle of each tier
    if (g.fine) {
      scroll(g);
      for (const [x, s] of [[-a / 2, 0.8], [0, 1.25], [a / 2, 0.8]]) g.push().move(x, t * 0.12, b / 2 + 0.05).size(s * t).plate([[-0.42, 0], [0.42, 0], [0.4, 0.4], [0.16, 0.75], [0, 1.25], [-0.16, 0.75], [-0.4, 0.4]], 0, 0.08).pop(); // prettier-ignore
    }
    g.pop();
    y += t;
    a *= 0.74;
    b *= 0.8;
  }
  const r = 0.34;
  gilt(g).push().move(0, y, d / 2).round([[r, 0], [r * 1.1, 0.12], [r * 0.6, 0.3], [r * 0.85, 0.5], [r * 0.6, 0.85], [r * 0.25, 1.25], [r * 0.3, 1.4], [r * 0.1, 1.8], [0, 2.3]], 14).pop(); // prettier-ignore
  // the door: two carved and gilded leaves, open
  g.both((g) => g.push().move(w / 2, 0, -0.05).turn(82).ink('door', 0x4a1a10, { age: 0.25, glow: 0.5 }).box(-w / 4, 0.02, 0, w / 2, h - 0.05, 0.08).pop()); // prettier-ignore
}
// one of the two nagas, on the side x > 0: neck and head at the northern stair, the tail at the southern one, the hall on its back between them
const SKIN = [0xa9c4a4, 0xe9e2c8];
function serpent(g) {
  const x = 2.2, r = 0.48; // prettier-ignore
  const old = { skin: (g) => g.ink('scales', SKIN[0], { age: 0.35, glow: 0.6 }), gilt, horn: null }; // prettier-ignore
  g.push().move(x, 0, 0);
  snake(g, [[8.8, 1.2, 1], [11.2, 1.7, 1], [13.2, 1.15, 1], [14.9, 0.5, 1], [16.8, 1.62, 1], [18.5, 0.62, 1.02], [19.8, 0.62, 1.05], [20.75, 1.1, 1.08], [20.95, 2, 1.06], [20.5, 2.85, 0.96], [20.25, 3.5, 0.86], [20.55, 4.05, 0.8]], r, { ...old, from: 5, jaw: 13, mane: 0.7, big: 3.7, look: 4 }); // prettier-ignore
  g.pop();
  const T = [[x, 1.2, -8.8], [x, 1.7, -11.2], [x, 1.1, -13.2], [x, 0.5, -14.9], [x, 1.55, -16.6], [x, 0.5, -18.4], [x + 0.1, 0.55, -19.9], [x + 0.1, 1.5, -21], [x, 2.6, -21.3], [x - 0.1, 3.3, -20.8]]; // prettier-ignore
  const R = [1, 1, 1, 1, 0.98, 0.9, 0.72, 0.5, 0.3, 0.04]; // prettier-ignore
  g.ink('scales', SKIN[0], { age: 0.35, glow: 0.6 }).tube(T.map((p, i) => [...p, r * R[i]]), 9, { smooth: 3, up: [1, 0, 0] }); // prettier-ignore
  if (!g.fine) return;
  // the crest of the tail
  gilt(g);
  const Q = curve(T, 4);
  for (let i = 3; i < Q.length - 1; i += 2) {
    const q = Q[i], a = Q[i - 1], b = Q[i + 1], l = Math.hypot(b[1] - a[1], b[2] - a[2]), u = [(b[1] - a[1]) / l, (b[2] - a[2]) / l], k = r * R[min(9, round((i / Q.length) * 9))]; // prettier-ignore
    const n = [-u[1], u[0]], p = (s, o) => [q[0], q[1] + u[0] * s * k + n[0] * o * k, q[2] + u[1] * s * k + n[1] * o * k]; // prettier-ignore
    g.tri(p(-0.8, 0.9), p(0.8, 0.9), p(0.9, 2), { E: false }).tri(p(0.8, 0.9), p(-0.8, 0.9), p(0.9, 2), { E: false });
  }
}
// a flight of steps in front of the plinth at z = 0, w wide
function flight(g, w) {
  const rise = F / RISE, tread = 0.33; // prettier-ignore
  g.ink('terrazzo', 0xc9c0b0, { age: 0.35 });
  if (g.fine)
    for (let i = 0; i < RISE; i++) g.box(0, 0, (i + 0.5) * tread, w, F - (i + 1) * rise + 0.0001, tread, { no: 'yZ' }); // prettier-ignore
  else g.quad([-w / 2, 0, RISE * tread], [w / 2, 0, RISE * tread], [w / 2, F, 0], [-w / 2, F, 0]);
  return RISE * tread;
}
// ---- within ----
function room(g) {
  if (!g.fine) return;
  // the ceiling follows the cross: red lacquer with flowers of gold, beams along the arms
  g.ink('stencil', 0x7a1a12, { age: 0.15, glow: 0.5 });
  const y = F + H - 0.02, a = A - 0.6; // prettier-ignore
  for (const [w, l] of [[a, NS - 0.6], [EW - 0.6, a]]) g.quad([-w, y, -l], [w, y, -l], [w, y, l], [-w, y, l], { E: false }); // prettier-ignore
  for (const [n, f] of [[NS, 0], [EW, 90]]) for (const x of [-2.3, 2.3]) scroll(g).push().turn(f).box(x, y - 0.24, 0, 0.22, 0.24, 2 * n - 1.2, { under: true, no: 'YzZ' }).pop(); // prettier-ignore
  // twelve columns of teak in black and red lacquer with gold; the four round the images are the thickest
  const C = [[2.2, 2.2, 0.28], [2.3, 7.3, 0.23], [6, 2.3, 0.23]]; // prettier-ignore
  for (const [x, z, r] of C) for (const s of [1, -1]) for (const t of [1, -1]) {
    g.push().move(s * x, F, t * z);
    column(g, r, H - 0.05, { mat: 'stencil', colour: r > 0.25 ? 0x6e1610 : 0x2a100c, o: { age: 0.12, glow: 0.7 } });
    g.pop();
  } // prettier-ignore
  // the corners where the arms meet: square piers of red lacquer
  for (const s of [1, -1]) for (const t of [1, -1]) g.ink('stencil', 0x7a1a12, { age: 0.2, glow: 0.7 }).box(s * (A - 0.28), F, t * (A - 0.28), 0.72, H - 0.02, 0.72, { no: 'yY' }); // prettier-ignore
  // four images back to back on one throne, round a gilded shaft that rises to the ceiling
  g.push().move(0, F, 0);
  g.ink('stencil', 0x7a1a12, { age: 0.15, glow: 0.6 }).courses(square(3.8), lotus(0.62, 0.14));
  g.ink('petal', undefined, { age: 0.15, glow: 0.8 }).push().move(0, 0.62, 0).courses(square(3.6), lotus(0.5, 0.12)).pop();
  gilt(g).push().move(0, 1.1, 0).courses(square(0.9), [[0, 0], [0, 2.1], [0.2, 2.3], [0.2, 2.5], [-0.1, 2.7], [-0.15, H - 1.15]]).pop(); // prettier-ignore
  g.pop();
  // the preacher's seat in a corner: a small gilded house on legs
  g.push().move(-2.35, F, 5.3);
  g.ink('carving', 0x8a5a2a, { age: 0.2 }).courses(square(1.15), lotus(0.9, 0.12));
  scroll(g).push().move(0, 0.9, 0).box(0, 0, -0.5, 1.15, 0.9, 0.06).both((g) => g.box(0.52, 0, 0, 0.06, 0.4, 1)); // prettier-ignore
  g.pop();
  g.pop();
}

// one of the four images with its table. Each is a part of its own: from outside one sees that behind the door one looks through, and no other
function image(g) {
  g.move(0, F, 0);
  g.at(0, 1.1, 1.1, 0, 1, (g) =>
    buddha(g, 2.75, { skin: 'gold', manner: 'sukhothai', pose: 'earth', eyes: true, o: { glow: 0.8, age: 0.1 } }),
  );
  if (!g.fine) return;
  g.ink('lacquer', 0x6a1610).box(0, 0.3, 2.4, 1.9, 0.34, 0.5, { under: true }).both((g) => g.box(0.86, 0, 2.4, 0.1, 0.3, 0.42)); // prettier-ignore
  offerings(g.push().move(0, 0.64, 2.4), 1.7);
  g.pop();
}

// ---- the other houses ----
function hells(g) {
  // the round white house of the hells: a drum with small windows under a dome
  white(g, { age: 0.35 }).round([[4.9, 0], [4.9, 0.3], [4.6, 0.45], [4.5, 0.5], [4.5, 2.7], [4.75, 2.85], [4.75, 3.05], [4.4, 3.2], [4.25, 3.9], [3.75, 4.9], [2.9, 5.7], [1.8, 6.25], [0.9, 6.5]], 40); // prettier-ignore
  white(g).push().move(0, 6.45, 0).round([[1, 0], [1, 0.2], [0.6, 0.35], [0.7, 0.7], [0.45, 1.1], [0.12, 1.5]], 20).pop(); // prettier-ignore
  gilt(g).push().move(0, 7.9, 0).round([[0.14, 0], [0.2, 0.15], [0.06, 0.5], [0, 1.1]], 10).pop(); // prettier-ignore
  g.ring(8, (g, i) => {
    g.move(0, 0.5, 4.5);
    if (i === 6) {
      g.ink('room', 0x3a1410).box(0, -0.5, -0.1, 1.3, 2.6, 0.24);
      if (g.fine) white(g).both((g) => g.box(0.8, -0.5, 0.1, 0.3, 2.7, 0.4)).box(0, 2.2, 0.1, 1.9, 0.3, 0.4, { under: true }); // prettier-ignore
    } else {
      g.ink('room', 0x3a1410).box(0, 0.7, -0.08, 0.8, 0.9, 0.16);
      if (g.fine) white(g).box(0, 1.6, 0.02, 1.1, 0.14, 0.2, { under: true }).box(0, 0.56, 0.02, 1.1, 0.14, 0.2, { under: true }); // prettier-ignore
    }
  });
}
// the long boat for the races on the river, 20 m, in its open shed
function boatHouse(g) {
  hall(g, { style: 'plain', w: 4.6, l: 21, floor: 0.15, wall: 2.7, bays: 6, porch: [0, 0], aisles: 0, open: true, steps: 0, brackets: false, floorMat: ['concrete', 0xb0a898, { age: 0.4 }], base: 'concrete', columns: { r: 0.12, mat: 'teak', colour: 0x6a4428, lotus: false }, roof: { mat: 'tile', field: 0x8a4a34, over: 0.6, h: 1.7 } }); // prettier-ignore
  const N = 13, half = (t) => 0.55 * sin(PI * min(0.97, max(0.05, t))) ** 0.6, keel = (t) => 0.62 + 0.9 * Math.abs(t - 0.5) ** 3 * 4; // prettier-ignore
  g.ink('lacquer', 0xb0281c, { age: 0.1 }).sheet((u, v) => { const a = (u - 0.5) * PI, c = cos(a) ** 0.7; return [sin(a) * half(v), keel(v) + 0.42 * (1 - c), (v - 0.5) * 18]; }, 8, N * 2); // prettier-ignore
  if (g.fine) {
    g.ink('teak', 0x8a5a34).sheet((u, v) => { const a = (0.5 - u) * PI, c = cos(a) ** 0.7; return [sin(a) * half(v) * 0.92, keel(v) + 0.05 + 0.38 * (1 - c), (v - 0.5) * 18]; }, 6, N); // prettier-ignore
    for (let i = 1; i < 18; i++) g.ink('teak', 0xa8743c).box(0, keel(i / 18) + 0.33, (i / 18 - 0.5) * 17.4, 2 * half(i / 18) * 0.92, 0.04, 0.16, { under: true }); // prettier-ignore
    for (const z of [-5, 0, 5]) g.ink('teak', 0x5a3a24).box(0, 0.15, z, 1.2, 0.48, 0.2);
  }
  // prow with the head of a naga, stern with its tail
  g.push().move(0, 1.05, 8.6);
  snake(g, [[-1.4, -0.05, 1], [-0.2, -0.02, 1], [0.3, 0.2, 1], [0.44, 0.56, 1], [0.32, 0.9, 0.9], [0.44, 1.14, 0.8]], 0.17, { from: 2, jaw: 16, mane: 0.9, skin: (g) => g.ink('lacquer', 0xb0281c), gilt, horn: null }); // prettier-ignore
  g.pop();
  gilt(g).tube([[0, 1.02, -8.6, 0.16], [0, 1.25, -9.3, 0.13], [0, 1.9, -9.6, 0.08], [0, 2.4, -9.3, 0.01]], 6, { smooth: 3 }); // prettier-ignore
}
const SMALL = { style: 'lanna', porch: [1, 0], floor: 0.6, walls: ['wash', 0xf4f0e4, { age: 0.3 }], inner: ['wash', 0xe8e0cc], windows: { w: 1.1, h: 1.5, y: 0.9 }, doors: { w: 1.6, h: 2.5 }, brackets: false }; // prettier-ignore
const TILE = {
  mat: 'tile',
  field: 0x9a5236,
  border: 'none',
  bw: 0,
  age: 0.45,
  board: 'teak',
  comb: 0.4,
  chofaHeight: 1.1,
  gable: 'carving',
};

export function build(P) {
  P.skin(skin({ a: A - 0.6, A, n: NS, e: EW, f: F }));
  P.here((P) => P.ticks && painted(P));
  P.flood(0xffe2b4, 1.1, 14);
  P.part('hall', { near: 320, close: 12 }, function* (g) {
    yield* body(g);
    yield;
    room(g);
  });
  for (let i = 0; i < 4; i++) P.part(`image ${i + 1}`, { near: 27.5, close: 9 }, (g) => g.at(0, 0, 0, i * 90, 1, image));
  // nobody climbs the throne or walks through the tables of offerings
  P.bump({ boxes: [[0, 0, 0, 1.9, 1.9, F, F + 1.4], ...[0, 90, 180, 270].map((a) => [2.4 * sin((a * PI) / 180), 2.4 * cos((a * PI) / 180), a, 0.95, 0.28, F, F + 1.1])] }); // prettier-ignore
  P.part('stairs and nagas', { near: 240, close: 7 }, (g) => {
    g.ring(4, (g, i) => {
      g.at(0, F, REACH[i], 0, 1, portal);
      g.move(0, 0, REACH[i] + 1.28);
      const l = flight(g, i % 2 ? 2.2 : 3.3); // prettier-ignore
      if (i % 2 === 0) return;
      // east and west: low cheeks and a white lion on each side
      g.both((g) => {
        white(g, { age: 0.35 }).push().move(1.3, 0, 0).turn(-90).plate([[0, 0], [l + 0.2, 0], [l + 0.2, 0.45], [0, F + 0.35]], -0.2, 0.4).pop(); // prettier-ignore
        white(g, { age: 0.35 })
          .push()
          .move(1.55, 0, l + 0.9)
          .courses(square(1, 1.3), step(0.35, 0.08))
          .move(0, 0.35, 0);
        singha(g, 1.9, { skin: 'wash', colour: 0xf6f3ea });
        g.pop();
      });
    });
    g.both(serpent);
  });
  P.part('house of the hells', { near: 220 }, (g) => g.at(-17.4, 0, -13.2, 0, 1, hells));
  P.part('library', { near: 200, close: 12 }, (g) => g.at(22.9, 0, 18.9, 0, 1, (g) => library(g, { w: 3.8, l: 5.4, h: 3.2 })));
  P.part('boat house', { near: 200, close: 20 }, (g) => g.at(19.4, 0, -17.1, 0, 1, boatHouse));
  P.part('southern houses', { near: 30, close: 9 }, function* (g) {
    const at = (x, z, a, o) => (g.push().move(x, 0, z).turn(a), hall(g, { ...SMALL, ...o, roof: { ...TILE, ...o.roof } }), g.pop()); // prettier-ignore
    at(-3.9, -50.3, 90, { w: 8, l: 18, wall: 3.6, bays: 5, altar: true, steps: 2, roof: { front: 1, back: 1 } });
    yield;
    at(-9.3, -79.4, 0, { w: 12, l: 21, wall: 5.6, bays: 6, steps: 3, porch: [0, 0], roof: { front: 1, back: 1, comb: 0.3 } });
    yield;
    at(4.7, -60.6, 90, { w: 5, l: 6, wall: 2.8, bays: 2, steps: 0, porch: [0, 0], roof: { front: 0, back: 0 } });
    at(-6.4, -60.6, 90, { w: 5, l: 11, wall: 2.8, bays: 3, steps: 0, porch: [0, 0], roof: { front: 0, back: 0 } });
    yield;
    at(-19.1, -62.2, 0, {
      w: 6,
      l: 6,
      wall: 2.8,
      bays: 2,
      steps: 0,
      floor: 0.3,
      open: true,
      porch: [0, 0],
      roof: { front: 0, back: 0 },
    });
  });
  // ---- the wall, gates, ground ----
  const line = [[30.6, 0], [31.7, 43.5], [11.1, 45.6], [-7.5, 45.2], [-32.3, 44.4], [-34.8, -69.2], [-35.6, -101.7], [-5.9, -103.7], [30.3, -3.4]]; // prettier-ignore
  P.part('wall', { near: 180, close: 0 }, (g) => {
    const run = (n) => line.slice(1, n + 1).reduce((s, p, i) => s + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0); // prettier-ignore
    const north = run(3), east = run(4) + 76; // prettier-ignore
    precinct(P, g, line, { h: 1.15, t: 0.36, coping: 'flat', posts: 4, cap: 'bud', colour: 0xf6f3ea, ink: { age: 0.3 }, gaps: [[north - 2.6, north + 2.6], [east - 2.4, east + 2.4]] }); // prettier-ignore
    // the piers of the two gates, each with a crown of small tiers
    for (const [x, z, a] of [[-7.5, 45.2, 1], [-33.9, -31.6, 91]]) // prettier-ignore
      g.at(x, 0, z, a, 1, (g) => g.both((g) => {
        white(g, { age: 0.3 }).push().move(2.95, 0, 0).courses(square(0.7), [[0.14, 0], [0.14, 0.3], [0, 0.45], [0, 2.3], [0.16, 2.45], [0.16, 2.6]]);
        for (const [w, y] of [[0.7, 2.6], [0.5, 2.95], [0.32, 3.25]]) white(g).push().move(0, y, 0).courses(square(w), [[0.08, 0], [0, 0.12], [-0.03, 0.35]]).pop(); // prettier-ignore
        gilt(g).move(0, 3.58, 0).round([[0.13, 0], [0.16, 0.12], [0.05, 0.4], [0, 0.8]], 10); // prettier-ignore
        g.pop();
      })); // prettier-ignore
  });
  P.part('ground', { near: 240, close: 0, solid: false }, (g) => {
    const flat = { y: 0, lift: 0.05 };
    P.paving(g, [[-32, 44], [-7.5, 44.8], [11.1, 45.2], [31.2, 43.1], [29.9, -3], [17, -36], [-33.7, -36]], { mat: 'slabs', colour: 0xc4bcac, ink: { age: 0.25 }, ...flat }); // prettier-ignore
    P.paving(g, [[-33.5, -36], [16, -36], [-6.4, -102], [-34.8, -100.8]], { mat: 'concrete', colour: 0xaaa498, ink: { age: 0.45 }, y: 0, lift: 0.03 }); // prettier-ignore
    // lawns: in the angles of the cross, and between the pavement and the wall
    for (const plan of [
      [[-23.5, 13], [-12.5, 13], [-6.5, 18], [-6.5, 28.5], [-23.5, 28]], [[6.5, 18], [9.8, 14], [10.6, 29.4], [6.5, 29.2]],
      [[13.6, 34], [31, 42.6], [11.2, 44.8], [-4.6, 44.6], [-5, 33.4]], [[-31.6, 43.6], [-10.6, 44.5], [-11, 32.4], [-27.4, 31.8], [-26.6, -28.6], [-33.4, -28.8]], [[13.6, 33], [30.6, 41.8], [29.8, -2.8], [13.2, -2]],
    ]) P.paving(g, plan, { mat: 'lawn', kerb: g.fine ? 0.1 : 0, kerbMat: 'concrete', y: 0, lift: 0.08 }); // prettier-ignore
  });
  for (const [kind, x, z, h, wide] of [
    ['royal', -30, 38, 9], ['royal', -30, 24, 9.4], ['royal', -30, 10, 9], ['royal', -30, -4, 9.6], ['royal', -30, -18, 9], ['royal', 27, 36, 9.2], ['coconut', 27, 5, 11],
    ['frangipani', -20, 24, 4.6, 1.2], ['frangipani', -13, 36.5, 4.4], ['frangipani', 1, 38, 4.6, 1.2], ['frangipani', 17, 30, 4.2], ['mango', 16, 6, 6.5], ['angsana', 25, -6.5, 9], ['rain', -28, -42, 12],
    ['tamarind', -28, -84, 9], ['mango', 4, -72, 7.5], ['fig', 10, -42, 11], ['coconut', -27, -56, 11], ['shrub', -8, 20, 0.8], ['shrub', 8, 20.4, 0.8], ['shrub', -22, 14.6, 0.8], ['shrub', 8.6, 28, 0.8],
  ]) P.tree(kind, x, z, h, { wide }); // prettier-ignore
  // ---- lamps, people, the evening market on the square before the gate ----
  const posts = [[12.2, 20], [12, -20], [-25.4, 8], [-25.2, -24]]; // prettier-ignore
  P.copies('lamp posts', { near: 50, close: 0, far: 300, solid: true }, (g) => lampPost(g, 3, { colour: 0x3a2a1e }), posts.map(([x, z]) => [x, 0, z])); // prettier-ignore
  for (const [x, z] of posts) P.lamp(x, 3, z, 0.32, 0xffd8a0);
  for (const [x, z] of [[0, 4.6], [0, -4.6], [5.4, 0], [-5.4, 0]]) P.lamp(x, F + 3.2, z, 0.5, 0xffc27a); // prettier-ignore
  P.copies('benches', { near: 40, close: 0, far: 150, solid: true }, (g) => bench(g, 1.6, 'granite', 0xb8b0a4), [[-24.6, 0, 18, 90], [-24.6, 0, 2, 90], [11.6, 0, 10, -90]]); // prettier-ignore
  const mats = [];
  for (let i = 0; i < 9; i++) mats.push([-24 + (i % 3) * 5 + (i % 2), 0, 50.5 + ((i / 3) | 0) * 3.6, i * 17]);
  P.copies('mats and low tables', { near: 40, close: 12, far: 140, solid: 'floor' }, (g) => {
    g.ink('bamboo', 0xc8a868, { age: 0.2 }).box(0, 0.05, 0, 3, 0.02, 2.2);
    g.ink('lacquer', 0x8a2a1a).round([[0.32, 0.07], [0.16, 0.12], [0.16, 0.3], [0.44, 0.36], [0.46, 0.42], [0.42, 0.4], [0, 0.4]], 18); // prettier-ignore
    if (g.fine) for (let i = 0; i < 5; i++) g.ink('china', [0xf2efe6, 0x8ab068, 0xc86a3a][i % 3]).push().move(cos(i * 1.26) * 0.25, 0.41, sin(i * 1.26) * 0.25).round([[0.04, 0], [0.1, 0.05], [0.09, 0.05], [0, 0.03]], 9).pop(); // prettier-ignore
  }, mats); // prettier-ignore
  P.crowd(-7.6, 35, 8, 3);
  P.crowd(0, 25, 5, 2.4, { turn: 180 });
  P.crowd(-17, 54, 7, 4);
  P.crowd(-17.4, -5.6, 3, 1.2);
  P.crowd(-12.4, 2, 3, 1.4);
  P.walk([[-7.5, 50], [-7.6, 38], [-7.8, 29], [-8, 14], [-15, 9], [-23, 0], [-23, -28], [-1, -28], [9.6, -26], [10.2, 26], [-6, 28.6]], { width: 2, perMetre: 0.12 }); // prettier-ignore
  P.sound('birds', -10, 7, 36, { r: 40 });
  P.point({ id: 'hall', name: 'The hall on two nagas', local: 'พระอุโบสถจตุรมุข', x: 0, z: 24, r: 5, kind: 'temple', about: 'Two nagas glide beneath it from south to north. Where a body lifts off the ground, people stoop and pass under it: whoever does, they say, will come back to Nan.' }); // prettier-ignore
  P.point({ id: 'images', name: 'Four images, four doors', local: 'พระประธานจตุรทิศ', x: 0, y: F, z: 8, r: 3, kind: 'temple', about: 'Whichever door you come in by, one of them looks at you. Twelve columns of lacquered teak hold the roof, and the walls are painted with stories and with the everyday life of Nan.' }); // prettier-ignore
  P.point({ id: 'hells', name: 'House of the hells', local: 'นรกภูมิ', x: -18, z: -6.4, r: 3, kind: 'temple', about: 'Under this white dome figures show what awaits those who do harm.' }); // prettier-ignore
  P.point({ id: 'boat', name: 'Racing boat', local: 'เรือแข่งเมืองน่าน', x: 15.6, z: -14, r: 4, kind: 'view', about: 'Nan races long boats with nagas at the prow when the rains end. Each belongs to a village or a temple.' }); // prettier-ignore
}

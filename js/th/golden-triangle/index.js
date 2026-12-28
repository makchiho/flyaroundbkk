// Sop Ruak, where the Ruak meets the Mekong. The plan comes from the open map: road, the outline of the ship with the great image, the gate, the two
// elephants, the viewpoint on the hill with its curved wall, the old temple above. From articles on the image: seated, touching the earth, in the manner
// of Chiang Saen, 9.99 m across the knees, about 15 m high, on a ship. Guessed: that it faces the river, how ship and gate look, the landing stages, the
// ruins on the hill, all heights. The gate is a design of our own.
import { snake } from '../blue-temple/serpent.js';
import { buddha, elephant } from '../kit/figures.js';
import { hall, offerings, sala, column } from '../kit/halls.js';
import { roof } from '../kit/roof.js';
import { chattra, lanna } from '../kit/chedi.js';
import { bench, flag, lampPost, nagaStair, pot, tung } from '../kit/parts.js';
import { stall } from '../kit/houses.js';
import { boat } from '../kit/town.js';
import { lotus, square, step } from '../kit/outline.js';
import { FRONT, STEPS } from './place.js';
export { place } from './place.js';
const { sin, cos, max, min, round, hypot, atan2, abs, PI } = Math;
const RIVER = -7.95;
const BANK = [[-65, 2], [-62, 13.4], [-40, 25.4], [-20, 32.4], [8, 33.4], [30, 24.4], [46, 9.4], [58, -5], [66, -15]]; // prettier-ignore
const NEW = { age: 0.12, glow: 1 };
const gilt = (g, o) => g.ink('gold', undefined, { ...NEW, ...o }),
  scroll = (g, o) => g.ink('kanok', undefined, { ...NEW, ...o }),
  white = (g, o) => g.ink('wash', 0xf4f0e6, { age: 0.2, glow: 0.8, ...o });

// ---- the image on its ship ----
const SHIP = { l: 27, half: 5.9 };
const beam = (t) => SHIP.half * max(0, sin(PI * t)) ** 0.6, // half its width, from stern (0) to bow (1)
  sheer = (t) => 3.1 + 13 * abs(t - 0.5) ** 3, // the edge of the deck rises to both ends
  keel = (t) => 0.1 + 15 * abs(t - 0.5) ** 4;
function* ship(g) {
  // a plinth, waves of blue glass round the hull
  white(g).courses(square(17.4, 20.4), [[0.2, 0], [0.2, 0.25], [0, 0.4], [0, 0.9], [0.16, 1.02], [0.16, 1.2]]); // prettier-ignore
  g.push().move(0, 1.2, 0);
  const wave = Array.from({ length: 48 }, (_, i) => ((a) => [cos(a) * 7.6 * (1 + 0.03 * sin(a * 9)), sin(a) * 9.6 * (1 + 0.03 * sin(a * 9))])(-(i / 48) * 2 * PI)); // prettier-ignore
  g.ink('mosaic', 0x2a7ab0, NEW).courses(wave, [[0.3, 0], [0.2, 0.3], [-0.5, 0.55], [-1.6, 0.6]]); // prettier-ignore
  // the hull: red lacquer, gilded scrolls along the edge
  const n = g.sides(28, 12), at = (u, v) => { const a = (u - 0.5) * PI, c = max(0, cos(a)) ** 0.65; return [sin(a) * beam(v), sheer(v) + (keel(v) - sheer(v)) * c, (v - 0.5) * SHIP.l]; }; // prettier-ignore
  g.ink('lacquer', 0xa82418, { ...NEW, glow: 0.5 }).sheet(at, g.sides(14, 8), n);
  g.both((g) => {
    for (const [lo, hi, k] of [
      [-0.85, 0.06, 1.012],
      [-1.5, -1.35, 1.0],
    ]) {
      // prettier-ignore
      scroll(g);
      for (let i = 0; i < n; i++) {
        const p = (t, y) => [beam(t) * k + (y > 0 ? 0.03 : 0.02), sheer(t) + y, (t - 0.5) * SHIP.l], a = i / n, b = (i + 1) / n; // prettier-ignore
        g.quad(p(b, lo), p(a, lo), p(a, hi), p(b, hi), { E: false });
      }
    }
    gilt(g).tube(Array.from({ length: n + 1 }, (_, i) => [beam(i / n), sheer(i / n) + 0.06, (i / n - 0.5) * SHIP.l, 0.17]), 7); // prettier-ignore
  });
  // the deck
  const deck = 2.75, D = []; // prettier-ignore
  for (let i = 1; i < n; i++) D.push([beam(i / n) * 0.97, (i / n - 0.5) * SHIP.l]);
  for (let i = n - 1; i > 0; i--) D.push([-beam(i / n) * 0.97, (i / n - 0.5) * SHIP.l]);
  g.ink('teak', 0x8a5a34, { age: 0.2 }).flat(D, deck);
  yield;
  // bow with the head of a naga, stern with its tail
  snake(g, [[8.4, 2.5, 1], [11, 3, 1.1], [13, 4.1, 1.12], [13.9, 5.6, 1.08], [13.5, 7.1, 0.98], [13, 8.3, 0.88], [13.5, 9.3, 0.8]], 0.62, { from: 2, jaw: 20, mane: 1, skin: (g) => g.ink('mosaic', 0x1f7a55, NEW), gilt, horn: null }); // prettier-ignore
  g.ink('mosaic', 0x1f7a55, NEW).tube([[0, 2.8, -9, 0.7], [0, 4, -12, 0.62], [0, 5.6, -13.8, 0.5], [0, 7.6, -14.2, 0.36], [0, 9, -13.2, 0.2], [0, 9.6, -12.4, 0.02]], 9, { smooth: 3 }); // prettier-ignore
  scroll(g).push().turn(-90).plate([[-14.9, 5.2], [-14.6, 7.8], [-15.4, 8.4], [-14.7, 9], [-14.9, 10.4], [-13.6, 9.7], [-13, 10.6], [-12.3, 9.6], [-13.4, 8.9], [-13.9, 7.5], [-13.5, 5.8]], 0, 0.2).pop(); // prettier-ignore
  yield;
  // the throne of lotus petals and the great image
  g.move(0, deck, -0.6);
  g.ink('stencil', 0x7a1a12, NEW).courses(square(9.6, 8), lotus(0.8, 0.2)); // prettier-ignore
  g.ink('petal', undefined, NEW).push().move(0, 0.8, 0).courses(square(9.2, 7.4), lotus(1.1, 0.3)).pop(); // prettier-ignore
  gilt(g).push().move(0, 1.9, -0.2);
  buddha(g, 11.9, { skin: 'gold', manner: 'lanna', pose: 'earth', o: { age: 0.06, glow: 1.2 } });
  g.pop().pop();
}
function approach(g) {
  // the way up to the plinth from the river side, two nagas along it; a table of offerings under a small roof
  g.push().move(-8.4, 0, 18.7);
  nagaStair(g, 7, 5, { rise: 1.2 / 7, tread: 0.4, r: 0.26, head: 2.3, heads: 5, skin: 'mosaic', colour: 0x1f7a55, mat: 'granite', body: 'wash' }); // prettier-ignore
  g.pop();
  g.push().move(-15.2, 0, 26).turn(28); // to one side, so that nothing stands between the river and the image
  hall(g, { style: 'lanna', w: 4.4, l: 3.4, floor: 0.3, wall: 2.7, bays: 1, porch: [0, 0], aisles: 0, open: true, steps: 0, brackets: false, columns: { r: 0.13, mat: 'stencil', colour: 0x7a1a12 }, roof: { mat: 'tile', field: 0xa8482a, front: 0, back: 0, comb: 0.6, board: 'gold', chofaHeight: 1 } }); // prettier-ignore
  g.ink('lacquer', 0x7a1a12).box(0, 0.7, -0.4, 3, 0.4, 0.7, { under: true }).both((g) => g.box(1.35, 0.3, -0.4, 0.12, 0.42, 0.6)); // prettier-ignore
  offerings(g.push().move(0, 1.1, -0.4), 2.7);
  g.pop();
  g.pop();
  // the great bowl for incense
  g.push().move(-3.4, 0, 23);
  g.ink('bronze', undefined, { age: 0.4 }).round([[0.5, 0], [0.42, 0.3], [0.3, 0.42], [0.72, 0.7], [0.8, 1], [0.74, 1.04], [0.6, 0.95], [0, 0.95]], 20); // prettier-ignore
  g.pop();
}

// ---- the gate: a triangle of gold over two piers; you look through it at the meeting of the rivers ----
function gate(g) {
  g.both((g) => {
    g.push().move(4.2, 0, 0);
    white(g).courses(square(1.9, 2.2), lotus(1.1, 0.18));
    g.ink('stencil', 0x7a1a12, NEW).push().move(0, 1.1, 0).courses(square(1.4, 1.7), [[0, 0], [0, 3.5]], { lid: false }).pop(); // prettier-ignore
    gilt(g).push().move(0, 4.6, 0).courses(square(1.4, 1.7), lotus(0.7, 0.24)).pop(); // prettier-ignore
    if (g.fine) for (const t of [0, 180]) scroll(g).push().turn(t).plate([[-0.45, 1.5], [0.45, 1.5], [0.45, 4.2], [0, 4.5], [-0.45, 4.2]], 0.9, 0.06).pop(); // prettier-ignore
    // a small tower on each pier
    let y = 5.3;
    for (const w of [1.5, 1.12, 0.8, 0.55]) {
      (w > 1.3 || w === 0.8 ? g.ink('mosaic', 0x1f7a55, NEW) : gilt(g)).push().move(0, y, 0).courses(square(w, w * 1.15), [[0.12, 0], [0.12, 0.1], [0, 0.22], [-0.05, 0.55]]).pop(); // prettier-ignore
      y += 0.55;
    }
    chattra(g.move(0, y - 0.05, 0), 0.34, 1.7, 5);
    g.pop();
  });
  // the beam with the name, and the triangle on it
  g.ink('stencil', 0x7a1a12, NEW).box(0, 3.2, 0, 7.1, 1.9, 0.7, { under: true });
  gilt(g).box(0, 5.1, 0, 7.3, 0.16, 0.9, { under: true }).box(0, 3.05, 0, 7.1, 0.16, 0.9, { under: true });
  // the two lines apart, each as large as the beam lets it be: together on one board they were too small to be read from the road
  for (const t of [0, 180]) {
    g.push().turn(t);
    for (const [y, h, name] of [[4.05, 1.03, 'สามเหลี่ยมทองคำ'], [3.22, 0.84, 'GOLDEN TRIANGLE']]) P0.sign(g.push().move(0, y, 0.37), [name], 5.9, h, { back: 0x240503, ink: 0xffd873, night: true }), g.pop(); // prettier-ignore
    g.pop();
  }
  g.push().move(0, 0.25, 0);
  gilt(g).plate([[-3.4, 5.01], [3.4, 5.01], [0, 9.2]], 0.16, 0.32, { holes: [[[-2.35, 5.5], [2.35, 5.5], [0, 8.4]]] }); // prettier-ignore
  if (g.fine) {
    // within it the three waters: two bands that run into a third
    g.ink('glaze', 0x1668b4, { age: 0, glow: 1 }).plate([[-1.75, 5.5], [-1, 5.5], [0, 6.55], [1, 5.5], [1.75, 5.5], [0.36, 7.1], [0.3, 7.95], [0, 8.35], [-0.3, 7.95], [-0.36, 7.1]], 0.06, 0.12); // prettier-ignore
    g.both((g) => scroll(g).plate([[3.4, 5], [4.1, 5.4], [3.7, 5.7], [3.9, 6.4], [3.2, 6], [2.7, 6.7], [2.5, 6]], 0.1, 0.12)); // prettier-ignore
  }
  g.pop();
}
let P0; // the place, for the lettering

// ---- up to the road: broad steps ----
function front(g) {
  const L = FRONT.map(([x, z, h], i) => {
      const a = FRONT[max(0, i - 1)], b = FRONT[min(FRONT.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); // prettier-ignore
      return { x, z, h, u: [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] }; // u: towards the road
    }),
    at = (q, d, y) => [q.x + q.u[0] * d, y, q.z + q.u[1] * d],
    D = [-0.45, 0.4, 1.05, 2.4], // where each step begins, and where the pavement does
    top = (q, k) => (q.h * (k + 1)) / 3 + (k === 2 ? 0.03 : 0);
  const stone = (edge) => g.ink('granite', edge ? 0xc4bcae : 0x857d72, { age: edge ? 0.2 : 0.45 }); // a pale edge on dark steps: from above one sees where to put the foot
  for (let i = 0; i + 1 < L.length; i++) {
    const [a, b] = [L[i], L[i + 1]];
    for (let k = 0; k < 3; k++) {
      const from = k ? top(a, k - 1) : -0.1, till = k ? top(b, k - 1) : -0.1; // prettier-ignore
      stone(true).quad(at(a, D[k], from), at(b, D[k], till), at(b, D[k], top(b, k)), at(a, D[k], top(a, k)));
      for (const [d, e, edge] of [[D[k], D[k] + 0.1, true], [D[k] + 0.1, D[k + 1], false]]) stone(edge).quad(at(a, d, top(a, k)), at(b, d, top(b, k)), at(b, e, top(b, k)), at(a, e, top(a, k))); // prettier-ignore
    }
  }
  // closed at both ends
  for (const [q, back] of [
    [L[0], true],
    [L[L.length - 1], false],
  ])
    for (let k = 0; k < 3; k++) {
      const c = [at(q, D[k], -0.3), at(q, D[k + 1], -0.3), at(q, D[k + 1], top(q, k)), at(q, D[k], top(q, k))]; // prettier-ignore
      g.quad(...(back ? c.reverse() : c));
    }
}

// ---- the two elephants with their seats ----
function elephants(g) {
  white(g, { age: 0.35 }).courses(square(11.6, 6.6), [[0.16, 0], [0.16, 0.2], [0, 0.35], [0, 0.95], [0.12, 1.05], [0.12, 1.2]]); // prettier-ignore
  g.both((g) => {
    g.push().move(3.3, 1.2, 0.2);
    elephant(g, 4.1, { skin: 'stucco', colour: 0xb8b0a4, trunk: 'up', saddle: true, o: { age: 0.3 } });
    g.pop();
  });
  // a stair between them up to a landing at the height of the seats
  g.ink('terrazzo', 0xb8a890, { age: 0.3 });
  for (let i = 0; i < 6; i++) g.box(0, 0, 3.4 + (6 - i) * 0.15, 2.2, 0.2 * (i + 1), (6 - i) * 0.3, { no: 'yZ' });
  for (let i = 0; i < 13; i++) g.box(0, 1.2, 2.6 - i * 0.28, 1.5, 0.2 * (i + 1), 0.28, { no: 'yZ' });
  g.box(0, 1.2, -1.7, 2.4, 2.6, 1.4, { no: 'y' });
}

// ---- the bank ----
function bank(P, g) {
  for (let i = 0; i + 1 < BANK.length; i++) {
    const [a, b] = [BANK[i], BANK[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), m = (k) => { const p = BANK[max(0, k - 1)], q = BANK[min(BANK.length - 1, k + 1)], h = hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / h, (q[0] - p[0]) / h]; }, u = m(i), v = m(i + 1); // prettier-ignore
    const p = (q, w, d, y) => [q[0] + w[0] * d, y, q[1] + w[1] * d];
    // a slope of set stones, a step half way down, a coping above
    g.ink('rock', 0x9a9284, { q: 0.2 });
    g.quad(p(a, u, 6.2, -14), p(b, v, 6.2, -14), p(b, v, 3.4, -4.6), p(a, u, 3.4, -4.6));
    g.ink('concrete', 0xb4ac9c, { age: 0.6 }).quad(p(a, u, 3.4, -4.6), p(b, v, 3.4, -4.6), p(b, v, 2, -4.5), p(a, u, 2, -4.5));
    g.ink('rock', 0x9a9284, { q: 0.2 }).quad(p(a, u, 2, -4.5), p(b, v, 2, -4.5), p(b, v, 0.5, -0.15), p(a, u, 0.5, -0.15));
    g.ink('granite', 0xbab2a4, { age: 0.4 }).quad(p(a, u, 0.5, -0.4), p(b, v, 0.5, -0.4), p(b, v, 0.5, 0.12), p(a, u, 0.5, 0.12)).quad(p(a, u, 0.5, 0.12), p(b, v, 0.5, 0.12), p(b, v, -0.4, 0.12), p(a, u, -0.4, 0.12)); // prettier-ignore
    // the two ends of the wall, closed towards the land
    const end = (q, w, back) => {
      const c = [p(q, w, 6.2, -14), p(q, w, 3.4, -4.6), p(q, w, 2, -4.5), p(q, w, 0.5, -0.15), p(q, w, 0.4, 0.12), p(q, w, -0.4, 0.12), p(q, w, -1, -14)]; // prettier-ignore
      g.ink('concrete', 0xb4ac9c, { age: 0.6 });
      for (let k = 1; k + 1 < c.length; k++) back ? g.tri(c[0], c[k], c[k + 1]) : g.tri(c[0], c[k + 1], c[k]);
    };
    if (!i) end(a, u, true);
    if (i + 2 === BANK.length) end(b, v, false);
    // the balustrade: open where the stairs go down
    const n = round(l / 2.2);
    for (let k = 0; k < n; k++) {
      const c = (t) => [a[0] + ((b[0] - a[0]) * t) / n, a[1] + ((b[1] - a[1]) * t) / n], [x, z] = c(k), [X, Z] = c(k + 1); // prettier-ignore
      if (STAIRS.some((s) => abs((x + X) / 2 - s) < 2.6)) continue;
      white(g, { age: 0.3 }).box(x, 0.1, z, 0.2, 1.05, 0.2, { no: 'y' });
      gilt(g).ball(x, 1.25, z, 0.12, 0.14, 0.12, 8);
      white(g, { age: 0.3 }).beam([x, 1, z], [X, 1, Z], 0.12, 0.13).beam([x, 0.3, z], [X, 0.3, Z], 0.1, 0.1);
      if (g.fine) for (let q = 1; q < 6; q++) g.box(x + ((X - x) * q) / 6, 0.3, z + ((Z - z) * q) / 6, 0.07, 0.7, 0.07, { no: 'yY' }); // prettier-ignore
    }
  }
}
const STAIRS = [-30, 20], FOOT = (x) => (x < 0 ? 28.9 : 28.6); // prettier-ignore
// a stair down the bank to a landing stage that floats on the river
function landing(g) {
  const n = 40, rise = 7.5 / n, tread = 0.3; // prettier-ignore
  g.ink('concrete', 0xb4ac9c, { age: 0.5 });
  if (g.fine)
    for (let i = 0; i < n; i++) g.box(0, -(i + 1) * rise - 0.5, (i + 0.5) * tread, 3.6, 0.5, tread, { no: 'yZ' }); // prettier-ignore
  else g.quad([-1.8, -7.5, n * tread], [1.8, -7.5, n * tread], [1.8, 0, 0], [-1.8, 0, 0]);
  g.both((g) => g.beam([1.9, -0.35, 0], [1.9, -7.85, n * tread], 0.3, 0.7).ink('steel', 0xc8ccd0).beam([1.9, 0.9, 0], [1.9, -6.6, n * tread], 0.07, 0.07)); // prettier-ignore
  for (const i of [0, 0.34, 0.67, 1]) g.both((g) => g.ink('steel').box(1.9, -7.5 * i, n * tread * i, 0.07, 0.9, 0.07)); // prettier-ignore
  g.push().move(0, -7.5, n * tread + 2);
  g.ink('teak', 0x9a7a54, { age: 0.6 }).box(0, -0.18, 0, 13, 0.18, 4.4, { under: true });
  for (const x of [-5, -2.5, 0, 2.5, 5]) g.ink('metal', 0x2a5a8a, { age: 0.5 }).box(x, -0.75, 0, 1.6, 0.58, 4, { no: 'Y' });
  for (const x of [-4.6, 4.6]) for (const z of [-1.7, 1.7]) g.ink('teak', 0x6a4a30).box(x, 0, z, 0.12, 2.5, 0.12); // prettier-ignore
  roof(g, { style: 'plain', mat: 'iron', field: 0x9ab0b8, w: 5, l: 11, y: 2.4, h: 0.9, laps: 1, front: 0, back: 0, chofa: null, ground: 0x8a6a4a, age: 0.3 }); // prettier-ignore
  g.pop();
}
// ---- on the hill: brick ruins of the old temple and the terrace with the wide view ----
function ruins(g) {
  const brick = (g) => g.ink('brick', undefined, { p: 0.15, q: 0.25, age: 0.75 });
  // a low brick floor with the stumps of its columns, a roof put over the images in our time
  brick(g).courses(square(9, 15), [
    [0.2, 0],
    [0.2, 0.3],
    [0, 0.45],
    [0, 0.9],
  ]);
  for (const x of [-3, 3]) for (let i = 0; i < 5; i++) brick(g).push().move(x, 0.9, -5.4 + i * 2.7).courses(square(0.7), [[0, 0], [0, [0.8, 1.6, 0.5, 1.1, 0.7][(i + (x > 0 ? 2 : 0)) % 5]]]).pop(); // prettier-ignore
  brick(g).push().move(0, 0.9, -4.6).courses(square(2.9, 2), [[0.15, 0], [0.15, 0.2], [0, 0.3], [0, 0.7], [0.1, 0.8], [0.1, 0.95]]).pop(); // prettier-ignore
  g.push().move(0, 1.85, -4.6);
  buddha(g, 2.4, { skin: 'stone', manner: 'lanna', pose: 'earth', base: 0, o: { age: 0.6 } });
  g.pop();
  for (const x of [-3.9, 3.9]) for (const z of [-7, -2.2]) column(g.push().move(x, 0.9, z), 0.14, 3.6, { mat: 'teak', colour: 0x6a4a30, lotus: false }), g.pop(); // prettier-ignore
  g.push().move(0, 0, -4.6);
  roof(g, { style: 'lanna', w: 10, l: 7.4, y: 4.2, h: 3, front: 0, back: 0, board: 'teak', chofaHeight: 1, age: 0.6 });
  g.pop();
  for (const [x, z, h] of [[-9.5, -2, 7.5], [-9.8, 6.5, 5], [9.6, -5, 5.6], [9.8, 3.4, 4.4]]) g.push().move(x, 0, z), lanna(g, h, { skin: 'brick', foot: 0.52, parasol: false, o: { age: 0.8 } }), g.pop(); // prettier-ignore
}
function lookout(g) {
  // the curved wall of the map, a sala, a board with the name
  const L = [[115.4, -174.4], [118.8, -175.1], [121.9, -176.7], [122.9, -180.1], [122.7, -183.3], [121.9, -187.2], [120, -189.6], [116.7, -191.2], [114.6, -191.8]].map(([x, z]) => [x - 118.6 + 1.4, z + 182.5]); // prettier-ignore
  for (let i = 0; i + 1 < L.length; i++) {
    const [a, b] = [L[i], L[i + 1]];
    white(g, { age: 0.35 })
      .beam([a[0], 0.45, a[1]], [b[0], 0.45, b[1]], 0.3, 0.95)
      .beam([a[0], 0.98, a[1]], [b[0], 0.98, b[1]], 0.42, 0.12);
    white(g, { age: 0.35 }).box(a[0], -0.6, a[1], 0.45, 1.75, 0.45);
  }
  g.push().move(-2, 0, 0.4).turn(70);
  sala(g, {
    style: 'lanna',
    w: 6.4,
    l: 6.8,
    floor: 0.35,
    wall: 2.8,
    steps: 2,
    roof: { mat: 'tile', field: 0x9a4a2c, front: 1, back: 1, board: 'teak' },
  });
  g.pop();
}
/** a stair of concrete lying on a slope along points [x, z], w wide: as many steps as the climb asks for, never lower than the ground at its edges */
function climb(P, g, line, w) {
  const T = [[...line[0], 0]]; // points 0.3 m apart: x, z, height
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), n = round(l / 0.3); // prettier-ignore
    for (let k = i ? 1 : 0; k <= n; k++) {
      const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n, u = [(-(b[1] - a[1]) / l) * w * 0.5, ((b[0] - a[0]) / l) * w * 0.5]; // prettier-ignore
      T[T.length - (i || k ? 0 : 1)] = [x, z, max(P.ground(x, z), P.ground(x + u[0], z + u[1]), P.ground(x - u[0], z - u[1])), u];
    }
  }
  g.ink('concrete', 0xa89e8c, { age: 0.6 });
  // a step ends where the ground has risen or fallen by a riser, or after 1.5 m
  const rise = g.fine ? 0.17 : 0.6;
  const at = (q, s, h) => [q[0] + q[3][0] * s, h, q[1] + q[3][1] * s];
  let from = 0, last = null; // prettier-ignore
  for (let i = 1; i < T.length; i++) {
    if (i < T.length - 1 && abs(T[i][2] - T[from][2]) < rise && i - from < (g.fine ? 5 : 20)) continue;
    const a = T[from], b = T[i], y = max(a[2], b[2]) + 0.2, low = min(a[2], b[2]) - 1; // prettier-ignore
    g.quad(at(a, 1, y), at(b, 1, y), at(b, -1, y), at(a, -1, y));
    g.quad(at(a, 1, low), at(b, 1, low), at(b, 1, y), at(a, 1, y));
    g.quad(at(b, -1, low), at(a, -1, low), at(a, -1, y), at(b, -1, y));
    const p = last ?? y - 1.2;
    if (y > p) g.quad(at(a, -1, p), at(a, 1, p), at(a, 1, y), at(a, -1, y));
    else if (y < p) g.quad(at(a, 1, y), at(a, -1, y), at(a, -1, p), at(a, 1, p));
    [from, last] = [i, y];
  }
}

export function build(P) {
  P0 = P;
  P.flood(0xffdca0, 1.3, 22);
  P.part('ship and image', { near: 420, close: 40 }, function* (g) {
    g.push().move(-8.4, 0, 8.5);
    yield* ship(g);
    g.pop();
  });
  P.part('offerings', { near: 160, close: 12 }, approach);
  P.part('gate', { near: 260, close: 24 }, (g) => g.at(26.6, 0, 5.9, 0, 1, gate));
  P.part('elephants', { near: 200, close: 22 }, (g) => g.at(-93.2, -1, -13, 90, 1, elephants));
  P.part('bank', { near: 260 }, (g) => bank(P, g));
  P.part('landing stages', { near: 200, close: 20 }, (g) => {
    for (const x of STAIRS) g.at(x, 0.1, FOOT(x), 0, 1, landing);
  });
  P.part('terrace', { near: 260, close: 0, solid: false }, (g) => {
    P.paving(g, [[-60, -30], [-60, 14.4], [-40, 25.2], [-20, 32.2], [8, 33.2], [30, 24.2], [45.6, 9.4], [57, -4.6], [57, -36], ...FRONT.map(([x, z]) => [x, z - 0.35]).reverse(), [-24.6, -11.2], [-36, -17]], { mat: 'slabs', colour: 0xc2b8a4, ink: { age: 0.25 }, y: 0, lift: 0.05 }); // prettier-ignore
    // a floor of red and white stone before the image and one behind the gate
    P.paving(g, [[-17, 19.5], [-17, 31.4], [0, 31.6], [0, 19.5]], { mat: 'granite', colour: 0xb07a64, y: 0, lift: 0.07 }); // prettier-ignore
    P.paving(g, [[20.4, 8.4], [20.4, 27.4], [30, 23.2], [33.4, 20], [33.4, 8.4]], { mat: 'granite', colour: 0xa8a49c, y: 0, lift: 0.07 }); // prettier-ignore
    for (const plan of [[[-56, -24], [-40, -15], [-40, -4], [-56, -8]], [[34, 2], [44, 2], [50, -8], [50, -26], [38, -20]], [[2, 12], [6, 26], [17, 25], [17, 12]]]) P.paving(g, plan, { mat: 'lawn', y: 0, lift: 0.1, kerb: g.fine ? 0.14 : 0, kerbMat: 'concrete' }); // prettier-ignore
  });
  P.part('steps to the road', { near: 260 }, front);
  P.part('ground of the elephants', { near: 200, close: 0, solid: false }, (g) => {
    P.paving(g, [[-101, -22], [-101, -4], [-84, -4], [-84, -22]], { mat: 'slabs', colour: 0xc2b8a4, ink: { age: 0.3 }, y: -1, lift: 0.05 }); // prettier-ignore
    P.path(g, [[-85, -11], [-73, -4.6], [-58, -4]], 3, { mat: 'slabs', colour: 0xc2b8a4 }); // prettier-ignore
  });
  P.part('kiosks', { near: 170, close: 12 }, function* (g) {
    // small houses at the road, where the map has them: shops and a shrine
    const shop = (x, z, a, w, l) => (g.push().move(x, 0, z).turn(a), g.nook((g) => hall(g, { style: 'lanna', w, l, floor: 0.2, wall: 2.6, bays: 2, porch: [0, 0], aisles: 0, open: true, steps: 0, brackets: false, columns: { r: 0.11, mat: 'teak', colour: 0x7a4a2a, lotus: false }, roof: { mat: 'tile', field: 0xa8482a, front: 0, back: 0, comb: 0.4, board: 'teak', chofaHeight: 0.9 } }), 12), g.pop()); // prettier-ignore
    shop(9.4, -0.8, 90, 4.6, 6);
    yield;
    shop(-29.8, 1, 0, 3.4, 4.6);
    for (const [x, z, a, c] of [[7.8, -0.8, 180, 0xd05a2a], [11.4, -0.8, 180, 0x2a7a6a], [37.6, -1.4, 200, 0xe0a030], [40.6, -2.6, 200, 0xc0305a], [-29.8, 0.8, 180, 0x3a6aa0]]) g.at(x, x > 20 ? 0.1 : 0.2, z, a, 0.8, (g) => g.nook((g) => stall(g, 2.4, { colour: c }), 12)); // prettier-ignore
  });
  P.part('viewpoint on the hill', { near: 260, close: 12 }, (g) => {
    g.push().move(118.6, 26, -182.5);
    lookout(g);
    g.at(1.6, 0, 6.6, 200, 1, (g) => {
      g.ink('teak', 0x6e4a2c, { age: 0.4 }).both((g) => g.box(1.7, 0, 0, 0.16, 2.3, 0.16)).box(0, 0.95, -0.05, 3.3, 1.2, 0.1, { under: true }); // prettier-ignore
      P.sign(g.push().move(0, 1, 0.01), ['จุดชมวิวสามเหลี่ยมทองคำ', 'GOLDEN TRIANGLE VIEWPOINT'], 3.1, 1.1, { back: 0x4a2e1a, ink: 0xf2e2b0 }); // prettier-ignore
      g.pop();
    });
    P.paving(g.pop(), [[109, -190], [109, -176], [116, -174.6], [122.6, -177], [124, -182], [122.6, -188], [116.6, -191]], { mat: 'slabs', colour: 0xb8ae9c, lift: 0.05, y: 26 }); // prettier-ignore
  });
  P.part('old temple on the hill', { near: 240, close: 24 }, (g) => {
    g.at(29, 40, -130, -13, 1, ruins); // to the river, where the sun rises
  });
  P.part('stairs on the hill', { near: 160 }, (g) => {
    for (const line of STEPS) climb(P, g, line, 2.2);
  });

  // ---- boats: some lie at the stages, two go out to where the rivers meet and back ----
  const moored = [];
  for (const x of STAIRS) moored.push([x - 3.4, RIVER, FOOT(x) + 17.2, 90, 1, 0x2a6a9a], [x + 4, RIVER, FOOT(x) + 19, 86, 1, 0xc8402a], [x - 8.6, RIVER, FOOT(x) + 13.6, 178, 0.92, 0x2a8a5a]); // prettier-ignore
  P.copies('long boats', { near: 60, close: 14, far: 500, solid: true }, (g) => boat(g, 11), moored);
  const course = (t, k) => { const a = (t / 150 + k * 0.5) * 2 * PI; return [-10 + sin(a) * 105, 98 + cos(a) * 34 + sin(2 * a) * 12]; }; // prettier-ignore
  for (const k of [0, 1])
    P.moves('boat under way ' + (k + 1), { at: [0, RIVER, 90], far: 700 }, (g) => boat(g, 11, { colour: k ? 0xe0a030 : 0x3a7ab0 }), (o, t) => {
      const [x, z] = course(t, k), [X, Z] = course(t + 0.5, k); // prettier-ignore
      o.position.set(x, RIVER + 0.05 + sin(t * 1.7 + k) * 0.04, z);
      o.rotation.set(-0.03, atan2(X - x, Z - z), sin(t * 1.3 + k) * 0.03);
    }); // prettier-ignore

  // ---- trees, lamps, banners, people ----
  for (const [kind, x, z, h, wide] of [
    ['royal', -20, 22, 8], ['royal', 3.4, 22, 8], ['royal', -20, -4, 8.4], ['royal', 3.4, -5, 8.4], ['rain', -50, -16, 11, 1.2], ['flame', -48, 4, 8], ['angsana', -50, 14, 9], ['frangipani', 5, 25.4, 4.2],
    ['frangipani', 14.6, 14, 4.2], ['rain', 44, -16, 12, 1.2], ['flame', 40, -4, 7.5], ['trumpet', 48, 0, 6.5], ['coconut', 37, -14, 10], ['shrub', 19, 4.6, 0.9], ['shrub', 34.4, 4.6, 0.9],
    ['fig', 14, -146, 13], ['tamarind', 48, -118, 10], ['rain', 12, -112, 12], ['mango', 54, -140, 9], ['rain', 108, -196, 11], ['angsana', 104, -172, 9],
  ]) P.tree(kind, x, z, h, { wide }); // prettier-ignore
  const posts = [[-56, 12.4], [-44, 21], [-22, 30], [-1, 31.6], [14, 29.4], [33.6, 18.8], [44, 7.6], [-34, -12], [-3, -7.4], [18, -14], [36, -23.4]]; // prettier-ignore
  P.copies('lamp posts', { near: 60, close: 0, far: 500, solid: true }, (g) => lampPost(g, 3.8, { colour: 0x3a3028 }), posts.map(([x, z]) => [x, 0, z])); // prettier-ignore
  for (const [x, z] of posts) P.lamp(x, 3.8, z, 0.35, 0xffd8a0);
  P.copies('banners', { near: 60, close: 0, far: 220 }, (g) => tung(g, 6, 0.5, 0xe8b84a), [[-14.6, 0, 22, 0], [-2.2, 0, 21, 0], [-18, 0, 18, 90], [1.4, 0, 14, 90], [20.4, 0, 3, 0], [32.8, 0, 3, 0]]); // prettier-ignore
  P.copies('flags', { near: 60, close: 0, far: 260 }, (g) => flag(g, 7, 1.8, [[0xa51931, 1], [0xf4f5f8, 1], [0x2d2a4a, 2], [0xf4f5f8, 1], [0xa51931, 1]]), [[36, 0, 14, 40], [-36, 0, 22, 20]]); // prettier-ignore
  P.copies('benches', { near: 40, close: 0, far: 160, solid: true }, (g) => bench(g, 1.7, 'granite', 0xb8b0a4), [[-48, 0, 18.4, 150], [-12, 0, 31.4, 0], [2, 0, 31.6, 0], [38, 0, 13, 45], [118.4, 26, -178.4, 40]]); // prettier-ignore
  P.copies('pots', { near: 36, close: 0, far: 90, solid: true }, (g) => pot(g, 0.8, 0x4a7a34), [[-11.4, 0, 20.4], [-5.4, 0, 20.4], [21, 0, 8], [32.4, 0, 8], [-17.6, 0, -3], [0.8, 0, -3]]); // prettier-ignore
  P.crowd(-7.6, 26.6, 7, 2.6, { turn: 180 });
  P.crowd(27, 13, 8, 3);
  P.crowd(8, 28, 5, 2.4);
  P.crowd(-93, -5, 4, 2);
  P.crowd(120, -179.6, 5, 2, { y: 26 });
  P.walk([[-56, 6], [-36, 18], [-20, 27], [-9, 29.6], [8, 29.8], [19, 24], [27, 18], [27, 0], [32, -14], [12, -7], [-8, -4.4], [-26, -6], [-50, -11]], { width: 2.6, perMetre: 0.12 }); // prettier-ignore
  P.sound('water', -10, RIVER + 1, 40, { r: 60, gain: 0.5 });
  P.point({ id: 'image', name: 'Phra Chiang Saen Si Phaendin', local: 'พระเชียงแสนสี่แผ่นดิน', x: -8.4, z: 24.6, r: 5, kind: 'temple', about: 'The golden image is 9.99 metres wide from knee to knee and sits on a ship. It was made in place of a great image that is said to lie on the bed of the Mekong.' }); // prettier-ignore
  P.point({ id: 'gate', name: 'Golden Triangle gate', local: 'ซุ้มประตูสามเหลี่ยมทองคำ', x: 26.6, z: 14, r: 5, kind: 'view', about: 'Left, the Ruak comes down between Thailand and Myanmar. Straight ahead, across the Mekong, is Laos.' }); // prettier-ignore
  P.point({ id: 'viewpoint', name: 'Viewpoint on the hill', local: 'จุดชมวิวพระธาตุปูเข้า', x: 119, z: -181, r: 5, kind: 'view', about: 'From up here you see both rivers and the tongue of land between them.' }); // prettier-ignore
  P.point({ id: 'phu-khao', name: 'Wat Phra That Pu Khao', local: 'วัดพระธาตุปูเข้า', x: 30, z: -121, r: 6, kind: 'temple', about: 'Brick chedis and the floor of a hall, all that is left of an old temple of the Chiang Saen country.' }); // prettier-ignore
}

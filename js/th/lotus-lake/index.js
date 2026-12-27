// Red lotus lake, the pier of Ban Diam. Plan: the open map (outline of the lake, the spit, the road). The flowers further out lie in the water's
// own shader, js/shade/lotus.js, which also holds the way the boats keep open. From general knowledge: what the flowers and the boats are like.
// Guessed: how the pier, the stalls, the look-out and the boats' way are laid out; no plan or picture of them was at hand.
import { sala } from '../kit/halls.js';
import { jetty, boat } from '../kit/town.js';
import { bench, lampPost, flag } from '../kit/parts.js';
import { polygon } from '../kit/outline.js';
import { WAY, BOATS } from '../../shade/lotus.js';
import { boards } from './boards.js';
import { ROUND, hire } from './ride.js';
import { clock } from '../../play/online/clock.js';
export { place } from './place.js';
const { min, max, sin, cos, PI, hypot, floor, abs, round } = Math;
const PINK = 0xf2549c, PALE = 0xfbb4d2, WOOD = 0x8a7258; // prettier-ignore
const LAND = 1.1, PLAZA = 1.5, DECK = 0.75; // prettier-ignore
const LAMPS = [[-26, -74], [-16, -54], [-14, -32], [-3.5, -12], [24, -96], [-38, -80]]; // prettier-ignore
// the short piers: x, z of the end on land, length, side
const FINGERS = [[3, -22, 24, 1], [-3, -40, 24, 1], [-9, -58, 22, 1], [-20, -18, 20, -1], [-30, -38, 20, -1]]; // prettier-ignore
const SPEED_OF = 2.1; // metres a second of the boats under way
// the same number for the same place in every game
const dice = (x, z, k = 0) => ((s) => s - floor(s))(sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453);
export function build(P) {
  P.flood(0xffe0c0, 1, 12);
  P.part('spit', { near: 180, close: 0 }, (g) => spit(P, g));
  P.part('piers', { near: 200, close: 18 }, piers);
  P.part('house on the water', { near: 200, close: 14 }, house);
  P.part('boat house', { near: 180, close: 14 }, office);
  P.part('stalls', { near: 130, close: 12 }, stalls);
  P.part('look-out', { near: 240, close: 14 }, tower);
  P.part('great lotus', { near: 260, close: 16 }, monument);
  P.part('name', { near: 200, close: 12 }, (g) => name(P, g));
  P.part('gate', { near: 260, close: 14 }, (g) => gate(P, g));
  // ---- boats at the piers ----
  const moored = [];
  FINGERS.forEach(([x, z, , s], f) => {
    for (let i = 0; i < 4; i++)
      if (dice(f, i) > 0.22) moored.push([x + s * (6 + i * 4.6), 0.02, z + 5.2, 180 + 6 * (dice(f, i, 1) - 0.5), 0.94 + 0.1 * dice(f, i, 2), [0xffffff, 0xe8f0ff, 0xfff0dc][(f + i) % 3]]); // prettier-ignore
  });
  P.copies(
    'boats',
    { near: 80, close: 14, far: 900, solid: true },
    (g) => boards(boat(g, 8.4, { colour: 0xe0457a, ribbons: false }), 8.4),
    moored,
  );
  // ---- flowers of solid form: along the boats' way, thinner further from it ----
  P.copies('lilies', { near: 32, close: 9, far: 150, solid: false }, raft, field());
  P.copies('egrets', { near: 45, close: 10, far: 260, solid: false }, egret, WAY.flatMap(([x, z], i) => (i % 2 ? [] : [[x + (i % 4 ? 9 : -9), 0.05, z + 5, i * 67, 1], [x + (i % 4 ? 12 : -13), 0.05, z - 3, i * 131, 0.9]]))); // prettier-ignore
  // ---- boats on their way: one ring, one behind the other, by the clock all players share ----
  const ring = path(WAY); // prettier-ignore
  const under = [0, 1, 2, 3, 4].map((k) => ({ k, x: 0, z: 0, a: 0 }));
  const sail = (b) => {
    [b.x, b.z, b.a] = ring.at((((clock.time() * SPEED_OF) / ring.length + b.k / 5) % 1) * ring.length);
    return b;
  };
  for (const b of under)
    P.moves(
      'boat under way ' + (b.k + 1),
      { at: [WAY[0][0], 0, WAY[0][1]], far: 700 },
      (g) => trip(g, HULLS[b.k]),
      (o) => {
        const c = clock.time() % 1000, { x, z, a } = sail(b); // prettier-ignore
        o.position.set(x, 0.02 + 0.025 * sin(c * 1.1 + b.k * 2), z);
        o.rotation.set(0.012 * sin(c * 0.9 + b.k), a, 0.018 * sin(c * 0.7 + b.k * 1.7));
      },
    );
  // ---- the one for hire, beside the ladder of the house on the water ----
  const round = path(ROUND), [hx, hz, ha] = round.at(0), own = { x: hx, z: hz, a: ha, v: 0, y: 0, busy: false, next: null }; // prettier-ignore
  const mover = P.moves(
    'boat for hire',
    { at: [10, 0, 120], far: 420 },
    (g) => trip(g, 0xe8a020),
    (o) => {
      own.y = 0.02 + 0.02 * sin((clock.time() % 1000) * 1.2);
      o.position.set(own.x, own.y, own.z);
      o.rotation.set(0, own.a, 0);
    },
  );
  own.draw = () => {
    mover.move(mover.o);
    mover.o.updateMatrix();
    for (const q of mover.mesh || []) q.matrixWorld.copy(q.matrix.multiplyMatrices(P.node, mover.o.matrix));
  };
  if (P.look && typeof window !== 'undefined')
    hire(P, round, own, under).catch((e) => console.error('boat for hire', e.stack || e));
  company(P, under, sail, own);
  life(P);
}
// a smooth ring through the points: at(metres) -> x, z, the way it looks
function path(W) {
  const n = W.length, Q = [0], L = []; // prettier-ignore
  const c = (i, t) => { const [a, b, d, e] = [-1, 0, 1, 2].map((k) => W[(i + k + n) % n]); return [0, 1].map((j) => 0.5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t ** 3)); }; // prettier-ignore
  for (let i = 0; i < n; i++) for (let k = 0; k < 12; k++) L.push(c(i, k / 12));
  for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; Q.push(Q[i] + hypot(b[0] - a[0], b[1] - a[1])); } // prettier-ignore
  const length = Q[L.length];
  const pos = (s) => {
    s = ((s % length) + length) % length;
    let lo = 0, hi = L.length; // prettier-ignore
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (Q[m] <= s) lo = m; else hi = m; } // prettier-ignore
    const f = (s - Q[lo]) / (Q[lo + 1] - Q[lo]), a = L[lo], b = L[(lo + 1) % L.length]; // prettier-ignore
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  };
  return { length, L, at: (s) => { const [x, z] = pos(s), [p, q] = pos(s + 3), [u, v] = pos(s - 3); return [x, z, Math.atan2(p - u, q - v)]; } }; // prettier-ignore
}
// where the solid flowers stand: a grid 2.7 m wide, shaken; near the way all of it, further off less and less
function field() {
  const M = [...path(WAY).L.filter((_, i) => i % 2 === 0), ...path(ROUND).L.filter(([, z]) => z > 60)], rows = [], d = 2.7; // prettier-ignore
  for (let i = -78; i < 106; i++)
    for (let j = -6; j < 252; j++) {
      const x = (i + dice(i, j) * 0.8) * d, z = (j + dice(i, j, 1) * 0.8) * d; // prettier-ignore
      let e = 1e9;
      for (const [a, b] of M) e = min(e, hypot(a - x, b - z));
      if (e < 3.3 || e > 22 || (e > 8 && dice(i, j, 2) > 1.25 - e / 17)) continue;
      if (hypot(x - 6, (z - 2) * 0.8) < 38) continue; // open water round the piers, as in the shader
      if (dice(floor(i / 7), floor(j / 7), 3) < 0.1) continue; // a gap here and there
      rows.push([x, 0.03, z, dice(i, j, 4) * 360, 0.85 + 0.35 * dice(i, j, 5), [0xffffff, 0xffe6f0, 0xffd2e6][floor(dice(i, j, 6) * 3)]]); // prettier-ignore
    }
  return rows;
}
// ------------------------------------------------ flowers, birds, boats ----
// some 4 m across: leaves that lie on the water, flowers on their stalks a hand's breadth over it, buds
export function raft(g) {
  const leaves = g.level ? 15 : 7, flowers = g.level ? 6 : 5; // prettier-ignore
  for (let i = 0; i < leaves; i++) {
    const a = i * 2.39996, r = 0.32 + 1.75 * ((i + 0.5) / leaves) ** 0.6, s = (g.level ? 0.24 : 0.36) + 0.13 * dice(i, 3); // prettier-ignore
    g.ink('cloth', [0x47763a, 0x587d3e, 0x74703a, 0x3d6a33][i % 4], { p: 0 }); // matt, and the light comes through
    g.at(r * cos(a), 0.012 * (i % 4), r * sin(a), dice(i, 5) * 360, s, leaf);
  }
  for (let i = 0; i < flowers; i++) {
    const a = i * 2.39996 + 1.1, r = 0.25 + 1.6 * ((i + 0.5) / flowers) ** 0.6, y = 0.1 + 0.09 * dice(i, 7), x = r * cos(a), z = r * sin(a); // prettier-ignore
    g.at(x, y, z, dice(i, 9) * 360, 0.115 + 0.045 * dice(i, 8), flower);
    if (g.fine) g.ink('plain', 0x6a4030).tube([[x, -0.02, z, 0.007], [x, y, z, 0.007]], 4); // prettier-ignore
  }
  if (!g.level) return;
  g.ink('plain', 0xb03468);
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4, r = 0.7 + 0.45 * i; g.push().move(r * cos(a), 0.05, r * sin(a)).round([[0.004, 0], [0.024, 0.035], [0.02, 0.07], [0, 0.11]], g.fine ? 8 : 5).pop(); } // prettier-ignore
}
// a leaf of radius 1 with its notch, the rim turned up a little
function leaf(g) {
  const n = g.fine ? 18 : g.level ? 9 : 5;
  const p = (i, r, y) => { const a = 0.14 + (i / n) * (2 * PI - 0.28); return [r * sin(a), y + (g.fine ? 0.012 * sin(a * 5) * r : 0), r * cos(a)]; }; // prettier-ignore
  for (let i = 0; i < n; i++) {
    if (!g.fine) g.tri([0, 0, 0], p(i, 1, 0.01), p(i + 1, 1, 0.01));
    else g.tri([0, 0, 0], p(i, 0.9, 0.004), p(i + 1, 0.9, 0.004)).quad(p(i, 0.9, 0.004), p(i, 1, 0.022), p(i + 1, 1, 0.022), p(i + 1, 0.9, 0.004)); // prettier-ignore
  }
}
// a flower of radius 1: rings of pointed petals round a yellow heart
function flower(g) {
  const ring = (n, lean, l, w, c, o) => {
    g.ink('cloth', c, { p: 0, glow: 0.3 }); // the sun shines through petals
    const c1 = cos(lean), s1 = sin(lean); // prettier-ignore
    for (let i = 0; i < n; i++) {
      const a = ((i + o) / n) * 2 * PI, at = (r, s, y) => [r * sin(a) + s * cos(a), y, r * cos(a) - s * sin(a)]; // prettier-ignore
      const A = at(0.1, 0, 0.02), B = at(0.55 * l * c1, w, 0.55 * l * s1 + 0.06), C = at(l * c1, 0, l * s1 + 0.14), D = at(0.55 * l * c1, -w, 0.55 * l * s1 + 0.06); // prettier-ignore
      g.quad(A, D, C, B);
      if (g.level) g.quad(A, B, C, D);
    }
  };
  if (!g.level) return ring(4, 0.55, 1.2, 0.5, PINK, 0);
  if (!g.fine) return (ring(6, 0.25, 1.1, 0.27, PINK, 0), ring(5, 0.85, 1, 0.24, PALE, 0.5));
  ring(9, 0.12, 1.12, 0.2, 0xe8408c, 0);
  ring(8, 0.48, 1.05, 0.2, PINK, 0.5);
  ring(7, 0.86, 0.95, 0.18, 0xf77cb2, 0.2);
  ring(5, 1.15, 0.8, 0.15, PALE, 0.6);
  g.ink('plain', 0xf0b428, { glow: 0.4 }).ball(0, 0.18, 0, 0.17, 0.2, 0.17, 7);
}
// a white egret that waits on the leaves
export function egret(g) {
  g.ink('plain', 0xf6f5f0, { glow: 0.3 });
  if (!g.level)
    return g.tri([-0.1, 0.25, 0], [0.12, 0.3, 0], [0.05, 0.75, 0]).tri([0.12, 0.3, 0], [-0.1, 0.25, 0], [0.05, 0.75, 0]);
  g.tube([[0, 0.24, -0.26, 0.01], [0, 0.32, -0.12, 0.07], [0, 0.38, 0.02, 0.085], [0, 0.44, 0.12, 0.05], [0, 0.56, 0.16, 0.026], [0, 0.66, 0.1, 0.022], [0, 0.75, 0.13, 0.03], [0, 0.76, 0.18, 0.018]], g.fine ? 9 : 5, { smooth: 2 }); // prettier-ignore
  g.ink('plain', 0x2a2824).both((g) => g.tube([[0.03, 0, 0, 0.008], [0.03, 0.28, -0.02, 0.01]], 4)); // prettier-ignore
  g.ink('plain', 0xe0a020).tube([[0, 0.758, 0.18, 0.012], [0, 0.745, 0.29, 0.002]], 4); // prettier-ignore
}
// the boat of an outing
const HULLS = [0xe0457a, 0x2a7ab0, 0xf0b030, 0x3a9a5a, 0xc8402c];
const trip = (g, colour) => boards(boat(g, 9, { colour }), 9).ink('teak', 0x7a5030, { q: 1 }).box(0, 0.28, -3.1, 1.05, 0.06, 0.36, { under: true }); // prettier-ignore
// who sits in it: guests in life jackets on the thwarts, a boatman at the engine
const THWARTS = [1.44, 0.36, -0.72, -1.8], STERN = -3.1; // prettier-ignore
function company(P, under, sail, own) {
  let folk = null;
  if (P.look && typeof document !== 'undefined') import('../market/folk.js').then((m) => (folk = m)).catch((e) => console.error('guests', e.message)); // prettier-ignore
  const JACKET = [0xf0641c, 0xe8502c, 0xf07a1c].map((c) => ((c >> 16) & 255) + 256 * ((c >> 8) & 255) + 65536 * (c & 255));
  const had = new Map();
  const guest = (n) => {
    if (!had.has(n)) {
      const D = [...(folk.guest(n) ?? [])];
      D[4] = JACKET[n % 3];
      had.set(n, D);
    }
    return had.get(n);
  };
  P.tick((dt, eye) => {
    for (const b of under) {
      const { k, x, z, a } = sail(b), s = sin(a), c = cos(a), turn = (a * 180) / PI; // prettier-ignore
      BOATS.set([x, z, s * SPEED_OF, c * SPEED_OF], k * 4);
      if (!folk || hypot(x - eye.x, z - eye.z) > 240) continue;
      THWARTS.forEach((l, i) => {
        for (const e of [-1, 1]) {
          const n = 300 + k * 10 + i * 2 + (e > 0 ? 1 : 0);
          if (dice(k, i, e) > 0.22) folk.sit(P, x + s * l + c * e * 0.24, -0.17, z + c * l - s * e * 0.24, turn + (dice(k, i, e + 5) - 0.5) * 24, n, guest(n)); // prettier-ignore
        }
      });
      folk.sit(P, x + s * STERN, -0.06, z + c * STERN, turn, 380 + k, folk.seller(380 + k));
    }
    const [ox, oz, oa] = own.next ?? [own.x, own.z, own.a], s = sin(oa), c = cos(oa); // prettier-ignore
    BOATS.set([own.x, own.z, sin(own.a) * own.v, cos(own.a) * own.v], 20);
    if (folk && hypot(ox - eye.x, oz - eye.z) < 240)
      folk.sit(P, ox + s * STERN, -0.06, oz + c * STERN, (oa * 180) / PI, 386, folk.seller(386));
  });
}
// ------------------------------------------------------------ on land ----
function* spit(P, g) {
  P.paving(g, [[-46, -76], [-14, -84], [16, -87], [36, -101], [28, -122], [-22, -103]], { mat: 'slabs', lift: 0.06, kerb: 0.12 }); // prettier-ignore
  yield;
  P.path(g, [[-24, -84], [-20, -58], [-10, -28], [-3, -3]], 4.6, { mat: 'bricks', smooth: 3, edge: 0.25 }); // prettier-ignore
  yield;
  // stones along the water, open where the piers begin
  g.ink('rock', 0x9a9284, { q: 0.3 });
  for (const [a, b, n] of [
    [[-14, -82], [7, -6], g.level ? 46 : 14],
    [[-51, -72], [-12, 7], g.level ? 50 : 14],
  ])
    // prettier-ignore
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; // prettier-ignore
      if (FINGERS.some(([u, v]) => abs(v - z) < 2.2 && abs(u - x) < 9)) continue;
      const big = 0.35 + 0.95 * dice(i, a[1]) ** 2, side = (dice(i, a[0], 4) - 0.5) * 1.5; // prettier-ignore
      g.push().move(x + side, 0.12 - 0.35 * big, z).turn(dice(i, a[0]) * 360).size(big).ball(0, 0, 0, 1.15, 0.7, 0.75, g.level ? 7 : 4).pop(); // prettier-ignore
      if (g.level && dice(i, a[0], 5) > 0.45) reeds(g, x + side * 1.6 + (a[0] < 0 && b[0] < 0 ? -0.9 : 0.9), z + 0.6, i);
      g.ink('rock', 0x9a9284, { q: 0.3 });
    }
  yield;
  for (const [x, z, t] of [[-22.5, -66, 70], [-13.6, -48, -108], [-16.6, -36, 72], [-6.4, -22, -108]]) g.at(x, LAND + 0.04, z, t, 1, (g) => bench(g, 1.8, 'teak')); // prettier-ignore
  for (const [x, z] of LAMPS) g.at(x, z < -76 ? PLAZA : LAND, z, 0, 1, (g) => lampPost(g, 3.4));
  [0xe0457a, 0xf0c030, 0x2a7ab0, 0x3a9a5a].forEach((c, i) => g.at(20 + i * 3.4, PLAZA, -92 - i * 2.2, -30, 1, (g) => flag(g, 5.4, 1.2, [[c, 1]]))); // prettier-ignore
}
// a tuft of reeds at the edge of the water
function reeds(g, x, z, k) {
  g.ink('plain', [0x6f7d34, 0x82823c, 0x5c7030][k % 3]);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4 + k, r = 0.08 + 0.05 * i, h = 0.9 + 0.8 * dice(i, k, 2), l = 0.25 + 0.3 * dice(i, k, 3), u = x + r * cos(a), v = z + r * sin(a), c = cos(a + 1.57) * 0.022, s = sin(a + 1.57) * 0.022; // prettier-ignore
    const p = [u + cos(a) * l * 0.35, h * 0.6, v + sin(a) * l * 0.35], q = [u + cos(a) * l, h, v + sin(a) * l]; // prettier-ignore
    g.quad([u - c, -0.3, v - s], [u + c, -0.3, v + s], [p[0] + c, p[1], p[2] + s], [p[0] - c, p[1], p[2] - s]).tri([p[0] - c, p[1], p[2] - s], [p[0] + c, p[1], p[2] + s], q); // prettier-ignore
    g.quad([p[0] - c, p[1], p[2] - s], [p[0] + c, p[1], p[2] + s], [u + c, -0.3, v + s], [u - c, -0.3, v - s]).tri(q, [p[0] + c, p[1], p[2] + s], [p[0] - c, p[1], p[2] - s]); // prettier-ignore
  }
}
function* piers(g) {
  // the long one from the tip out to the house on the water, short ones where the boats lie
  jetty(g, [[-3, -2], [-1, 16], [-1, 34]], DECK, 2.8, { down: 3, rail: 1, lamps: 9 }); // prettier-ignore
  yield;
  for (const [x, z, l, s] of FINGERS) {
    jetty(g, [[x, z], [x + s * l, z]], DECK, 1.6, { down: 3, every: 3.2 }); // prettier-ignore
    // a step from the land, posts to tie up to
    g.ink('teak', WOOD, { age: 0.7, q: 1 }).box(x - s * 0.7, DECK + 0.02, z, 1.4, 0.2, 1.6, { under: true });
    if (g.level)
      for (let i = 0; i < 4; i++) {
        g.push().move(x + s * (3.7 + i * 4.6), -2, z + 0.95).ink('teak', 0x6a5440, { age: 0.6 }).round([[0.08, 0], [0.08, 3.5], [0, 3.6]], 6); // prettier-ignore
        g.ink('cloth', [0xe0457a, 0xf0c030][i & 1]).round([[0.1, 3.15], [0.1, 3.27]], 6).pop(); // prettier-ignore
      }
    yield;
  }
}
// four slopes of thatch to a short ridge
function thatch(g, w, l, y, h, over = 0.9) {
  const a = w / 2 + over, b = l / 2 + over, r = max(0.2, (l - w) / 2), e = [[-a, y, b], [a, y, b], [a, y, -b], [-a, y, -b]]; // prettier-ignore
  const p = [0, y + h, r], q = [0, y + h, -r], d = (v) => [v[0], v[1] - 0.18, v[2]]; // prettier-ignore
  g.ink('thatch', 0xa89060, { age: 0.4 });
  g.tri(e[0], e[1], p).quad(e[1], e[2], q, p).tri(e[2], e[3], q).quad(e[3], e[0], p, q);
  if (!g.level) return;
  g.ink('bamboo', 0x8a6a40, { age: 0.4 });
  g.tri(e[1], e[0], d(p)).quad(e[2], e[1], d(p), d(q)).tri(e[3], e[2], d(q)).quad(e[0], e[3], d(q), d(p));
  g.ink('thatch', 0x8a744c, { age: 0.5 }).tube([[0, y + h, r + 0.2, 0.17], [0, y + h, -r - 0.2, 0.17]], 7); // prettier-ignore
  e.forEach((c, i) => ((f) => g.beam([c[0], y - 0.06, c[2]], [f[0], y - 0.06, f[2]], 0.18, 0.2))(e[(i + 1) % 4]));
}
// a rail from a to b over a floor at height y
function rail(g, a, b, y = 0) {
  g.beam([a[0], y + 1, a[1]], [b[0], y + 1, b[1]], 0.1, 0.08);
  if (!g.level) return;
  g.beam([a[0], y + 0.55, a[1]], [b[0], y + 0.55, b[1]], 0.05, 0.06);
  const n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 1.5));
  for (let i = 0; i <= n; i++) g.box(a[0] + ((b[0] - a[0]) * i) / n, y, a[1] + ((b[1] - a[1]) * i) / n, 0.09, 1.04, 0.09);
}
// a house without walls at the end of the pier, to sit and look at the flowers
function house(g) {
  g.push().move(-1, DECK, 39.5);
  g.ink('teak', WOOD, { age: 0.6, q: 1 }).box(0, -0.18, 0, 11, 0.2, 11, { under: true });
  for (const x of [-5.2, -1.75, 1.75, 5.2]) for (const z of [-5.2, -1.75, 1.75, 5.2]) g.box(x, -3.4, z, 0.2, 3.3, 0.2);
  g.ink('teak', 0x6a4a30, { age: 0.4 });
  for (const [x, z] of [[-4.6, -4.6], [4.6, -4.6], [4.6, 4.6], [-4.6, 4.6], [-4.6, 0], [4.6, 0]]) g.box(x, 0, z, 0.22, 2.9, 0.22); // prettier-ignore
  for (const s of [-4.6, 4.6])
    g.box(0, 2.75, s, 9.6, 0.2, 0.16, { under: true }).box(s, 2.75, 0, 0.16, 0.2, 9.6, { under: true });
  thatch(g, 9.4, 9.6, 2.9, 3.1, 1.2);
  // rail all round, open to the pier and on one side, where a ladder goes down to the boats
  g.ink('teak', WOOD, { age: 0.6 });
  for (const [a, b] of [[[-5.3, -5.3], [-1.5, -5.3]], [[1.5, -5.3], [5.3, -5.3]], [[-5.3, -5.3], [-5.3, 5.3]], [[-5.3, 5.3], [5.3, 5.3]], [[5.3, -5.3], [5.3, -1.2]], [[5.3, 1.2], [5.3, 5.3]]]) rail(g, a, b); // prettier-ignore
  if (g.level) {
    for (let i = 0; i < 4; i++) g.box(5.65 + i * 0.24, -0.25 - i * 0.24, 0, 0.26, 0.06, 1.7, { under: true });
    for (const [x, z, t] of [[-3.6, 0, 90], [0, 3.8, 180], [3.6, 3, -90], [3.6, -3, -90]]) g.at(x, 0.02, z, t, 1, (g) => bench(g, 2.4, 'teak')); // prettier-ignore
    // pots with lilies
    for (const x of [-4.2, 4.2]) {
      g.ink('glaze', 0x6a4028).push().move(x, 0.02, -3.6).round([[0.24, 0], [0.4, 0.22], [0.42, 0.42], [0.36, 0.5]], 12).pop(); // prettier-ignore
      g.ink('glaze', 0x3f6a34).at(x, 0.5, -3.6, 0, 0.3, leaf);
      g.at(x, 0.62, -3.6, 0, 0.17, flower);
    }
  }
  return g.pop();
}
// where one pays for the boat: an open hall, a counter, life jackets on their rack
function office(g) {
  g.push().move(-27, PLAZA, -92).turn(-20);
  sala(g, { w: 7, l: 12, bays: 3, floor: 0.3, wall: 3.1, roof: { style: 'plain', field: 0x9a4a30, board: null, h: 2.6 }, columns: { mat: 'teak', kind: 'square' } }); // prettier-ignore
  if (g.level) {
    g.ink('teak', 0x7a5434, { q: 1 }).box(-1.4, 0.3, -3.6, 3, 1, 0.7).box(-1.4, 1.3, -3.6, 3.3, 0.07, 0.95, { under: true });
    g.ink('steel').beam([2.6, 1.9, -4.6], [2.6, 1.9, 2.4], 0.05, 0.05);
    for (let i = 0; i < 9; i++) g.ink('cloth', [0xf07a1c, 0xe8502c][i & 1]).box(2.6, 1.18, -4.2 + i * 0.75, 0.42, 0.68, 0.14);
    for (const z of [0.4, 2.8]) g.at(-1.9, 0.3, z, 90, 1, (g) => bench(g, 2, 'teak'));
  }
  return g.pop();
}
// five stalls along the court: a counter, a roof of cloth, what is sold there
const STALLS = [0, 1, 2, 3, 4].map((i) => [-3 + i * 5.6, -104.5 - i * 3.1 + (i > 3 ? 1 : 0)]);
function stalls(g) {
  STALLS.forEach(([x, z], i) => g.at(x, PLAZA + 0.04, z, -28, 1, (g) => stall(g, i)));
}
function stall(g, i) {
  g.ink('steel', 0xa8acb0);
  for (const x of [-1.8, 1.8]) for (const z of [-1.2, 1.2]) g.box(x, 0, z, 0.06, z > 0 ? 2.3 : 2.7, 0.06);
  const y = (z) => 2.52 - z * 0.17;
  for (let s = 0; s < 6; s++) {
    const a = -2 + (s * 4) / 6, b = a + 4 / 6; // prettier-ignore
    g.ink('cloth', s & 1 ? 0xf4efe4 : [PINK, 0xf0c030, 0x2a7ab0, 0x3a9a5a, 0xe8763a][i], { p: 0.1 });
    g.quad([a, y(1.7), 1.7], [b, y(1.7), 1.7], [b, y(-1.4), -1.4], [a, y(-1.4), -1.4]);
    g.quad([b, y(1.7) - 0.01, 1.7], [a, y(1.7) - 0.01, 1.7], [a, y(-1.4) - 0.01, -1.4], [b, y(-1.4) - 0.01, -1.4]);
    g.quad([a, y(1.7) - 0.24, 1.71], [b, y(1.7) - 0.24, 1.71], [b, y(1.7), 1.7], [a, y(1.7), 1.7]);
  }
  g.ink('teak', 0x8a6240, { q: 1 }).box(0, 0, 0.7, 3.5, 0.86, 0.8);
  if (!g.level) return;
  // flowers, fruit, pots of soup, hats
  for (let k = 0; k < 7; k++) {
    const x = -1.45 + k * 0.48;
    if (i === 0 || i === 3) g.at(x, 0.92, 0.7, k * 40, 0.13, flower);
    else if (i === 1) for (let q = 0; q < 3; q++) g.ink('plain', [0xe89030, 0xd8c040, 0x8ab040][k % 3]).ball(x + 0.1 * (q - 1), 0.93 + (q === 1 ? 0.1 : 0), 0.7, 0.09, 0.085, 0.09, 6); // prettier-ignore
    else if (i === 2) g.ink('steel', 0xc8ccd0).push().move(x, 0.86, 0.7).round([[0.16, 0], [0.18, 0.2], [0.19, 0.22]], 9).pop(); // prettier-ignore
    else g.ink('bamboo', 0xd8bc80).push().move(x, 0.88 + 0.03 * (k % 3), 0.7).round([[0.24, 0], [0.1, 0.1], [0, 0.15]], 9).pop(); // prettier-ignore
  }
}
// a look-out of wood, its stair in two flights along the back
function* tower(g) {
  const a = 2.3, R = a + 0.35, h = 5.4, m = 2.7, n = 15, t = 0.28, x0 = -1.6, x1 = x0 + n * t; // prettier-ignore
  const post = () => g.ink('teak', 0x7a5a3c, { age: 0.5 }), plank = () => g.ink('teak', WOOD, { age: 0.5, q: 1 }); // prettier-ignore
  g.push().move(-37, PLAZA, -79).turn(-18);
  post();
  for (const x of [-a, a]) for (const z of [-a, a]) g.box(x, 0, z, 0.26, h + 3, 0.26);
  if (g.level) for (const s of [-a, a]) g.beam([s, 0.4, -a], [s, h - 0.4, a], 0.09, 0.14);
  plank().box(0, h - 0.16, 0, 2 * R, 0.18, 2 * R, { under: true });
  thatch(g, 2 * a, 2 * a + 0.4, h + 2.9, 1.9);
  yield;
  // the floor reaches out to the head of the stair; rail, open where one comes up
  plank().box(x0 - 0.5, h - 0.14, -R - 0.65, 1.1, 0.14, 1.3, { under: true });
  post();
  for (const [p, q] of [[[-R, R], [R, R]], [[-R, -R], [-R, R]], [[R, -R], [R, R]], [[-1, -R], [R, -R]], [[x0 - 1, -R - 1.25], [x0, -R - 1.25]], [[x0 - 1, -R - 1.25], [x0 - 1, -R]]]) rail(g, p, q, h); // prettier-ignore
  yield;
  const z1 = -R - 1.85, z2 = -R - 0.65; // prettier-ignore
  for (const [x, z, y0, y1, s] of [
    [x0, z1, 0, m, 1],
    [x1, z2, m, h, -1],
  ]) {
    // prettier-ignore
    if (g.level) for (let i = 0; i < n; i++) plank().box(x + s * t * (i + 0.5), y0 + ((y1 - y0) * (i + 1)) / n - 0.055, z, t + 0.03, 0.055, 1.1, { under: true }); // prettier-ignore
    post();
    for (const e of [z - 0.57, z + 0.57]) g.beam([x, y0, e], [x + s * t * n, y1 - 0.1, e], 0.06, 0.22).beam([x, y0 + 0.95, e], [x + s * t * n, y1 + 0.95, e], 0.06, 0.06); // prettier-ignore
  }
  plank().box(x1 + 0.6, m - 0.14, (z1 + z2) / 2, 1.3, 0.14, 2.4, { under: true });
  post();
  for (const e of [z1 - 0.55, z2 + 0.55]) g.box(x1 + 1.2, 0, e, 0.16, m + 1, 0.16);
  rail(g, [x1 + 1.2, z1 - 0.55], [x1 + 1.2, z2 + 0.55], m);
  g.pop();
}
// a great water lily of glazed metal in a round basin of stone: everybody has their picture taken before it
function* monument(g) {
  g.push().move(4, PLAZA, -96);
  g.ink('granite', 0xa89c90, { age: 0.25 }).round([[2.9, 0], [2.9, 0.45], [2.6, 0.45], [2.6, 0.3]], g.sides(28, 10)); // prettier-ignore
  g.ink('water', 0x24483a).flat(polygon(2.62, g.sides(28, 10)), 0.33);
  g.ink('glaze', 0x3f7038, { age: 0.1 });
  for (let i = 0; i < 5; i++) g.at(1.55 * cos(i * 1.257), 0.37 + 0.03 * i, 1.55 * sin(i * 1.257), i * 80, 0.85, leaf);
  yield;
  const nu = g.level ? 5 : 2, nv = g.fine ? 10 : g.level ? 7 : 3; // prettier-ignore
  [
    [10, 0.12, 2.3, 0xc82a70],
    [9, 0.5, 2.25, PINK],
    [8, 0.9, 2.1, 0xee6aa6],
    [6, 1.22, 1.8, PALE],
  ].forEach(([n, lean, l, c], k) => {
    // prettier-ignore
    g.ink('glaze', c, { age: 0.08, glow: 1 });
    const petal = (u, v) => { const q = u * 2 - 1, w = 0.21 * l * sin(PI * min(1, 0.08 + v * 0.92)) ** 0.7 * (1 - 0.25 * v), up = lean + 0.35 * v, r = 0.18 + l * v; return [q * w, r * sin(up) + 0.35 * q * q * w, r * cos(up) - 0.05 * q * q]; }; // prettier-ignore
    for (let i = 0; i < n; i++) g.at(0, 0.7, 0, ((i + (k & 1) / 2) / n) * 360, 1, (g) => g.sheet(petal, nu, nv, { thick: 0.03 }));
  });
  g.ink('gold', undefined, { glow: 1 }).ball(0, 1.15, 0, 0.42, 0.45, 0.42, g.sides(12, 6));
  g.pop();
}
function name(P, g) {
  g.push().move(15, PLAZA, -90.5).turn(-22);
  g.ink('granite', 0xb8a898, { age: 0.25 }).box(0, 0, 0, 9.6, 0.5, 0.9);
  g.ink('wash', 0xf6eef0, { age: 0.12 }).box(0, 0.5, 0, 9, 1.7, 0.3);
  for (const t of [0, 180]) {
    g.push().turn(t).move(0, 0.56, 0.16);
    P.sign(g, ['ทะเลบัวแดง', 'RED LOTUS LAKE'], 8.8, 1.58, { back: 0xf6eef0, ink: 0xc8246c, night: true });
    g.pop();
  }
  if (g.level) for (const s of [-1, 1]) g.at(s * 4.75, 0.55, 0.2, 0, 0.42, flower);
  return g.pop();
}
// the road of the open map passes behind the stalls (from [12.5, -131.8] to [-129, -70], 5.6 m wide): from its near edge to the court, under an
// arch between two flowers on stalks (guessed)
const COME = [[-9.2, -117.9], [-9.6, -116.2], [-10.4, -112], [-11.2, -107.4]]; // prettier-ignore
const GATE = [-10.1, -113.2, 20]; // x, z, turn of its inner side
function gate(P, g) {
  P.path(g, COME, 5.2, { mat: 'slabs', colour: 0xc8bcae, ink: { age: 0.4 }, lift: 0.06, edge: 0.1, smooth: 3, step: 1.2 });
  g.ink('granite', 0xb8a898, { age: 0.3 }).at(-11.2, PLAZA, -107.1, 20.8, 1, (g) => g.box(0, -0.2, 0, 5.7, 0.4, 0.8)); // over the kerb of the court
  g.at(GATE[0], P.ground(GATE[0], GATE[1]), GATE[1], GATE[2], 1, (g) => {
    for (const s of [-1, 1]) {
      g.ink('granite', 0xb8a898, { age: 0.3 }).round([[0.62, -0.4], [0.62, 0.35], [0.5, 0.5], [0, 0.5]], g.sides(14, 8), { at: [s * 3.7, 0] }); // prettier-ignore
      g.ink('wash', 0x5c8a4c, { age: 0.15 }).tube([[s * 3.7, 0.4, 0, 0.24], [s * 3.86, 1.8, 0, 0.19], [s * 3.78, 3.2, 0, 0.16], [s * 3.5, 4.3, 0, 0.17]], g.sides(10, 6)); // prettier-ignore
      g.at(s * 3.5, 4.2, 0, 0, 1.15, flower);
      // a leaf at the foot
      g.ink('wash', 0x4c7a44, { age: 0.2 }).round([[0, 0.62], [0.9, 0.56], [1.15, 0.66], [1.1, 0.58], [0.9, 0.5], [0, 0.5]], g.sides(16, 8), { at: [s * 4.1, 0.2] }); // prettier-ignore
    }
    // the board hangs between the stalks
    g.ink('wash', 0xb01c5c, { age: 0.12 }).box(0, 3.1, 0, 7.3, 0.95, 0.16, { under: true });
    for (const [t, th, en] of [[180, 'ทะเลบัวแดง', 'RED LOTUS LAKE'], [0, 'ขอบคุณที่มาเยือน', 'THANK YOU · SAFE TRAVELS']]) { g.push().turn(t).move(0, 3.14, 0.09); P.sign(g, [th, en], 6.9, 0.87, { back: 0xb01c5c, ink: 0xfff0f6, night: true }); g.pop(); } // prettier-ignore
  });
}
function life(P) {
  P.walk(COME, { width: 2.6, perMetre: 0.07, hours: [5.5, 17] });
  P.crowd(-6.4, -112.6, 4, 1.2, { turn: 20, hours: [5.5, 16] });
  P.lamp(GATE[0], P.ground(GATE[0], GATE[1]) + 2.9, GATE[1], 0.7, 0xffe0b0);
  for (const [kind, x, z, h] of [['rain', -44, -84, 9], ['rain', -28, -106, 9], ['tamarind', 33, -112, 8], ['coconut', 40, -96, 9], ['coconut', -54, -80, 10], ['coconut', -26, -62, 6], ['frangipani', -19, -70, 5], ['frangipani', 13, -92, 5], ['coconut', -12, -14, 5], ['coconut', -23, -48, 7], ['mango', 52, -112, 8], ['bamboo', -66, -74, 8]]) P.tree(kind, x, z, h, { turn: x * 23 }); // prettier-ignore
  P.crowd(-8, -92, 7, 3.5, { y: PLAZA });
  P.crowd(8, -101, 6, 4, { y: PLAZA, turn: 180 });
  P.crowd(4, -91, 4, 1.4, { y: PLAZA, turn: 180 });
  P.crowd(-27, -92, 5, 2.2, { y: PLAZA + 0.3 });
  P.crowd(-1, 40, 6, 3, { y: DECK, turn: 0 });
  P.crowd(-1, 22, 2, 0.8, { y: DECK });
  P.crowd(-37, -79, 2, 1.2, { y: PLAZA + 5.4, turn: 0 });
  P.walk([[-24, -84], [-20, -58], [-10, -28], [-3, -3]], { width: 2.4, perMetre: 0.06 }); // prettier-ignore
  for (const [x, z] of LAMPS) P.lamp(x, (z < -76 ? PLAZA : LAND) + 3.3, z, 0.7, 0xffe0b0);
  P.lamp(-1, DECK + 2.5, 39.5, 1.3, 0xffd09a);
  for (const [x, z] of [[-1.6, 4], [-0.2, 13], [0.1, 22], [0.1, 31]]) P.lamp(x, DECK + 2, z, 0.55, 0xffd8a8); // prettier-ignore
  for (const [x, z, l, s] of FINGERS) P.lamp(x + s * (l - 1), DECK + 1.6, z, 0.4, 0xffd8a8);
  for (const [x, z] of STALLS) P.lamp(x, PLAZA + 2.2, z, 0.4, 0xffe6c0);
  P.sound('water', -1, 0.5, 30, { r: 40 });
  P.sound('birds', 30, 1, 140, { r: 160 });
  P.sound('market', 8, PLAZA, -104, { r: 22 });
  P.point({ id: 'pier', name: 'Boats to the flowers', local: 'ท่าเรือบ้านเดียม', x: -3, z: -4, y: LAND, r: 4, kind: 'door', about: 'Boats leave here for the flowers. Early morning is best: the water lilies open in the night and close before noon.' }); // prettier-ignore
  P.point({ id: 'house', name: 'House on the water', local: 'ศาลาชมบัว', x: -1, z: 40, y: DECK, r: 4, kind: 'view', about: 'The lake is shallow. That is why water lilies can root nearly everywhere in it.' }); // prettier-ignore
  P.point({ id: 'tower', name: 'Look-out', local: 'หอชมวิว', x: -37, z: -79, y: PLAZA + 5.4, r: 2.5, kind: 'view', about: 'A view over the spit, the boats and the lake.' }); // prettier-ignore
}

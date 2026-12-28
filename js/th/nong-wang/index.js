// Wat Nong Wang, Phra Mahathat Kaen Nakhon. Plan: outlines of the open map (foot of the tower, wall, the four small towers in its corners);
// nine storeys, 80 m high on a foot of 50 m after general knowledge. The upper part follows the shape of Phra That Phanom, as in reality.
// Guessed: heights of the single storeys, how the rooms are furnished, where the stairs run (here they stand one over the other in the middle).
import { wall, frame, column, altar, offerings } from '../kit/halls.js';
import { square, lotus } from '../kit/outline.js';
import { buddha } from '../kit/figures.js';
import { nagaStair, bells, bench } from '../kit/parts.js';
import { roof } from '../kit/roof.js';
import { that } from '../kit/chedi.js';
import { flames, petals, body, white, gold, WHITE, Y3 } from '../that-phanom/lao.js';
import { seated } from '../that-phanom/plain.js';
import { forecourt } from './forecourt.js';
export { place } from './place.js';
const { min, max, round, floor } = Math;
const RED = 0x7a1a12, WARM = 0xf3e6c8; // prettier-ignore
// the storeys: height of the floor, half its width; the tenth is the roof the body stands on
const A = [20.5, 16.9, 14.3, 12.2, 10.4, 8.9, 7.6, 6.6, 5.7], H = [7.2, 5.2, 4.7, 4.4, 4.2, 4, 3.9, 3.8, 3.7], Y = [2.2]; // prettier-ignore
for (const h of H) Y.push(Y[Y.length - 1] + h);
const T = 0.5; // thickness of the walls
// two lanes of stairs, one behind the other: flight i leads from floor i to floor i + 1
const LANE = [-4.0, -2.55], RUN = (i) => { const r = max(5.4, H[i] * 1.32), e = 2.9; return i & 1 ? [r - e, -e] : [e - r, e]; }; // prettier-ignore
export function build(P) {
  P.flood(0xffe2b0, 1.6, 95);
  P.part('terrace', { near: 300, close: 16 }, terrace);
  // each a part of its own: from the hall nobody sees the nagas, and from outside only one stair is near
  STAIRS.forEach((s, i) => P.part('naga stair ' + (i + 1), { near: 300, close: 14 }, (g) => approach(g, ...s)));
  // a storey is closed towards the one below: fine only for who stands on its floor or its ledge
  for (let i = 0; i < 9; i++) {
    P.part('storey ' + (i + 1), { near: i < 3 ? 260 : 320, close: i ? 3 : 11 }, (g) => storey(g, i));
    if (i < 8) P.part('stair ' + (i + 1), { near: 60, close: 10, far: 90 }, (g) => (g.level ? flight(g, i) : g));
  }
  P.part('rooms below', { near: 60, close: 7 }, (g) => rooms(g, 0, 2));
  // from afar this one is a lid 40 m up, and the distance counts to that: phones halve it, and whoever comes in below is 38 m away
  P.part('rooms above', { near: P.small ? 80 : 60, close: 7 }, (g) => rooms(g, 2, 9));
  // an image on every floor, each a part of its own: what stands behind a floor or a wall costs nothing
  for (let i = 0; i < 9; i++)
    P.part('image ' + (i + 1), { near: (A[i] + 3) * (P.small ? (i ? 1.25 : 1.6) : 1), close: i ? 3.2 : 5 }, (g) => shrine(g, i));
  P.part('body', { near: 460, close: 30 }, function* (g) { g.push().move(0, Y[9] + 0.5 - Y3, 0); yield* body(g); g.pop(); }); // prettier-ignore
  P.part('court', { near: 180, close: 0 }, (g) => court(P, g));
  P.copies('small towers', { near: 140, close: 14, far: 1500, solid: true }, corner, [[-32.4, 0, -33.3], [32.3, 0, -34], [32.3, 0, 33.4], [-32.5, 0, 33.1]].map((r, i) => [...r, i * 90, 1])); // prettier-ignore
  life(P);
}
// ---------------------------------------------------------------- the tower ----
function* terrace(g) {
  const h = Y[0]; // prettier-ignore
  white(g, { age: 0.3 }).courses(square(48.6, 47.6), lotus(h, 0.6), { lid: false });
  g.ink('marble', 0xd8cfc0, { age: 0.2 }).ring(4, (g) => { const a = A[0] - T, b = 24.6; g.quad([-b, h, b], [b, h, b], [a, h, a], [-a, h, a]); }); // prettier-ignore
  yield;
  balustrade(g, 23.9, 3.4, h);
}
// stairs between nagas on all four sides, the widest to the lake: the way they look, metres from the middle
const STAIRS = [[0, 23.8], [90, 24.3], [180, 23.8], [-90, 24.3]]; // prettier-ignore
function approach(g, t, d) {
  // they begin before the moulding of the terrace, which swells out over them; a landing leads across it
  g.push().turn(t).move(0, 0, d);
  const h = Y[0], n = 13, out = 0.75, w = t ? 4 : 6; // prettier-ignore
  g.ink('marble', 0xd8cfc0, { age: 0.2 }).box(0, h - 0.3, out / 2 - 0.1, w, 0.305, out + 0.2, { under: true });
  g.move(0, 0, n * 0.32 + out);
  nagaStair(g, n, w, { rise: h / n, tread: 0.32, heads: t ? 5 : 7 });
  g.pop();
}
/** a balustrade round a square, its middle line at b from the middle, gaps of half width q in the middle of each side: white, with gilt leaves like boundary stones */
function balustrade(g, b, q, y, h = 0.95) {
  g.push().move(0, y, 0);
  g.ring(4, (g) => {
    white(g, { age: 0.25 });
    const parts = q ? [[-b, -q], [q, b]] : [[-b, b]]; // prettier-ignore
    for (const [x0, x1] of parts) {
      const l = x1 - x0, m = (x0 + x1) / 2, n = max(1, round(l / 2.1)); // prettier-ignore
      white(g, { age: 0.25 })
        .box(m, 0, b, l, 0.2, 0.3)
        .box(m, h - 0.14, b, l, 0.14, 0.32, { under: true });
      if (!g.level) { gold(g).box(m, 0.2, b, l, h - 0.34, 0.12); continue; } // prettier-ignore
      for (let i = 0; i <= n; i++) {
        const x = x0 + (l * i) / n;
        white(g, { age: 0.25 }).box(min(x1 - 0.14, max(x0 + 0.14, x)), 0.2, b, 0.28, h - 0.1, 0.3);
        if (i === n) break;
        g.ink('kanok', undefined, { age: 0.15, glow: 1 }).box(x + l / n / 2, 0.2, b, l / n - 0.36, h - 0.34, 0.08);
        gold(g).at(x + l / n / 2, h, b, 0, 1, (g) => leaf(g, min(0.9, (l / n) * 0.5), 0.72));
      }
    }
  });
  return g.pop();
}
const leaf = (g, w, h) => (g.fine ? g.plate([[-w * 0.4, 0], [w * 0.4, 0], [w * 0.5, h * 0.3], [w * 0.34, h * 0.62], [0, h], [-w * 0.34, h * 0.62], [-w * 0.5, h * 0.3]], 0.05, 0.1) : g.quad([-w / 2, 0, 0], [w / 2, 0, 0], [0.02, h, 0], [-0.02, h, 0], { E: false })); // prettier-ignore
function* storey(g, i) {
  const a = A[i], h = H[i], y = Y[i], top = Y[i + 1], up = A[i + 1] ?? 4.6, big = i < 2, door = { w: big ? 2.2 : 1.5, h: big ? 3.1 : 2.4 }; // prettier-ignore
  const n = max(0, floor((a - door.w * 1.5) / (big ? 3.9 : 3.1))), win = { w: big ? 1.25 : 1, h: big ? 2.3 : 1.7, y: big ? 1.1 : 0.9 }; // prettier-ignore
  const xs = []; // prettier-ignore
  for (let k = 0; k < n; k++) xs.push(door.w * 1.35 + ((k + 0.5) * (a - 0.9 - door.w * 1.35)) / n);
  for (let r = 0; r < 4; r++) {
    g.push().turn(r * 90).move(0, y, a); // prettier-ignore
    const holes = [
      { x: 0, y: 0, ...door },
      ...xs.flatMap((x) => [
        { x, ...win },
        { x: -x, ...win },
      ]),
    ];
    wall(g, 2 * a, h, T, g.level ? holes : [], { mat: 'wash', colour: WHITE, o: { age: 0.16, glow: 1 }, inside: i % 3 ? ['paint', i < 3 ? 0xe8d8b4 : 0xefe6d0, { age: 0.1 }] : ['mural', 0x8a7448, { age: 0.1 }] }); // prettier-ignore
    if (!g.level) {
      // from afar: red openings, a golden gable over the door
      g.ink('door', RED, { glow: 1 });
      for (const q of holes) g.quad([q.x - q.w / 2, q.y, 0.05], [q.x + q.w / 2, q.y, 0.05], [q.x + q.w / 2, q.y + q.h, 0.05], [q.x - q.w / 2, q.y + q.h, 0.05], { E: false }); // prettier-ignore
      for (const x of [a - 0.42, ...xs.slice(0, -1).map((x, k) => (x + xs[k + 1]) / 2)]) for (const m of [x, -x]) g.quad([m - 0.3, 0.4, 0.06], [m + 0.3, 0.4, 0.06], [m + 0.3, h - 1, 0.06], [m - 0.3, h - 1, 0.06], { E: false }); // prettier-ignore
    } else {
      for (const q of holes) g.at(q.x, q.y, 0, 0, 1, (g) => frame(g, q.w, q.h, { crown: q.y ? 'flame' : 'spire', leaves: 'open', t: T, sill: q.y > 0, doorColour: RED })); // prettier-ignore
      // piers of red lacquer and gold between the windows, a foot
      g.ink('stencil', RED, { age: 0.12, glow: 1 });
      const e = [a - 0.42, ...xs.slice(0, -1).map((x, k) => (x + xs[k + 1]) / 2)];
      for (const x of e) g.both((g) => g.box(x, 0.5, 0.08, big ? 0.62 : 0.46, h - 1.3, 0.2));
      gold(g);
      if (g.fine) for (const x of e) g.both((g) => g.box(x, 0.4, 0.1, big ? 0.8 : 0.6, 0.18, 0.3).box(x, h - 0.95, 0.1, big ? 0.8 : 0.6, 0.18, 0.3, { under: true })); // prettier-ignore
      white(g, { age: 0.25 }).both((g) => g.box((a + door.w * 0.8) / 2, 0, 0.12, a - door.w * 0.8, 0.4, 0.26, { top: [1, 0.6] }));
    }
    g.pop();
    if (r & 1) yield;
  }
  // cornice, and the ledge people walk on above it
  const o = i === 8 ? 0.7 : 0.95, c = min(1.1, h * 0.22); // prettier-ignore
  white(g).push().move(0, top - c, 0).courses(square(2 * a), [[0, 0], [0.12, c * 0.08], [0.12, c * 0.2], [0.04, c * 0.24], [0.1, c * 0.4], [0.45, c * 0.62, 0.8], [0.6, c * 0.68], [0.6, c * 0.76], [o, c * 0.86], [o, c]], { lid: false }).pop(); // prettier-ignore
  g.ink('marble', 0xd8cfc0, { age: 0.25 }).ring(4, (g) => { const p = up - (i < 8 ? T : 0), b = a + o, y = top + 0.01; g.quad([-b, y, b], [b, y, b], [p, y, p], [-p, y, p]); }); // prettier-ignore
  if (g.level) g.ring(4, (g) => petals(g.push().move(0, top - c * 0.98, 0), 0, a + 0.1, big ? 0.62 : 0.5) && g.pop());
  balustrade(g, a + o - 0.22, 0, top, 0.9);
  yield;
  // gables over the doors, small towers on the corners
  for (let r = 0; r < 4; r++) g.at(0, 0, 0, r * 90, 1, (g) => { // prettier-ignore
    if (i < 3) g.at(0, 0, a + 0.9, 0, 1, (g) => {
      const w = i ? 5 : 7, e = y + door.h + (i ? 0.9 : 1.6); // prettier-ignore
      g.both((g) => white(g, { age: 0.2 }).push().move(w * 0.36, y, i ? 0.25 : 1.2).courses(square(0.5), [[0.1, 0], [0.1, 0.3], [0, 0.4], [0, e - y - 0.3], [0.1, e - y - 0.15], [0.1, e - y]]).pop()); // prettier-ignore
      roof(g.push().move(0, 0, i ? 0.25 : 1.1), { style: 'central', field: 0xb8441c, border: 'green', w, l: i ? 1.7 : 3.4, y: e - 0.25, h: i ? 3 : 4.4, laps: 2, front: 0, back: 0, comb: 1 });
      g.pop();
    });
    else g.at(0, top - 0.1, a + o - 0.1, 0, 1, (g) => flames(g, max(2.2, a * 0.4), i === 7 ? 1.35 : h * 0.66, 0));
    if (i < 8) g.at(a + o - 0.75, top, a + o - 0.75, 0, 1, (g) => (g.fine || !g.level ? that(g, h * 0.95, { skin: 'wash', foot: 0.3, base: 0.26, flowers: g.fine, parasol: false }) : g)); // prettier-ignore
  }); // prettier-ignore
}
// ---------------------------------------------------------------- inside ----
// a floor with a hole over the stair that comes up, seen from above and below
function slab(g, y, b, hole, t = 0.3) {
  const [x0, x1, z0, z1] = hole, R = [[-b, x0, -b, b], [x1, b, -b, b], [x0, x1, -b, z0], [x0, x1, z1, b]]; // prettier-ignore
  g.ink('marble', 0xe4d8c4, { age: 0.08 });
  for (const [a, c, d, e] of R) g.flat([[a, d], [c, d], [c, e], [a, e]], y); // prettier-ignore
  g.ink('stencil', RED, { age: 0.05, glow: 0.2 });
  for (const [a, c, d, e] of R) g.flat([[a, d], [c, d], [c, e], [a, e]], y - t, { down: true, ao: 0.35 }); // prettier-ignore
  g.ink('teak', 0x5a3018, { q: 1 });
  for (const [a, c, d, e] of [[x0, x1, z0, 1], [x1, x0, z1, -1]]) g.quad([a, y - t, d], [c, y - t, d], [c, y, d], [a, y, d]); // prettier-ignore
  for (const [x, s] of [[x0, 1], [x1, -1]]) g.quad([x, y - t, s > 0 ? z1 : z0], [x, y - t, s > 0 ? z0 : z1], [x, y, s > 0 ? z0 : z1], [x, y, s > 0 ? z1 : z0]); // prettier-ignore
}
const holeOf = (i) => { const [a, b] = RUN(i), k = 1 - 1.0 / H[i]; return [min(a + (b - a) * 0.12, b) , max(a + (b - a) * 0.12, b), LANE[i & 1] - 0.68, LANE[i & 1] + 0.68, k]; }; // prettier-ignore
function flight(g, i) {
  const [x0, x1] = RUN(i), z = LANE[i & 1], h = H[i], n = round(h / 0.185), y = Y[i], d = (x1 - x0) / n, w = 1.3; // prettier-ignore
  g.push().move(0, y, z);
  for (let k = 0; k < n; k++) {
    const a = x0 + d * k, b = a + d, v = (h * (k + 1)) / n, u = (h * k) / n; // prettier-ignore
    g.ink('teak', 0x7a4a26, { age: 0.12 });
    g.box((a + b) / 2, v - 0.05, 0, Math.abs(d) + 0.03, 0.05, w, { under: true });
    g.ink('teak', 0x5a3018, { q: 1, age: 0.1 }).box(a + Math.sign(d) * 0.015, u, 0, 0.03, v - u - 0.05, w - 0.1);
  }
  // strings and rails
  const q = h / Math.abs(x1 - x0); // prettier-ignore
  g.ink('teak', 0x5a3018, { q: 1, age: 0.1 });
  for (const s of [-1, 1]) {
    g.beam([x0, 0.02, s * (w / 2 + 0.03)], [x1, h - 0.1, s * (w / 2 + 0.03)], 0.06, 0.3);
    g.beam([x0, 0.95, s * (w / 2 + 0.03)], [x1, h + 0.9, s * (w / 2 + 0.03)], 0.07, 0.07);
    if (g.fine) for (let k = 0; k <= n; k += 2) g.box(x0 + d * k, (h * k) / n, s * (w / 2 + 0.03), 0.045, 0.92, 0.045); // prettier-ignore
  }
  g.pop();
  // a rail round the opening above, open where the steps arrive
  const [a, b, c, e] = holeOf(i), Y1 = Y[i + 1]; // prettier-ignore
  const from = x1 > x0 ? a : b;
  g.ink('teak', 0x5a3018, { q: 1, age: 0.1 });
  for (const zz of [c - 0.04, e + 0.04]) { g.box((a + b) / 2, Y1 + 0.88, zz, b - a, 0.07, 0.07, { under: true }); if (g.fine) for (let k = 0; k <= 8; k++) g.box(a + ((b - a) * k) / 8, Y1, zz, 0.045, 0.9, 0.045); } // prettier-ignore
  g.box(from, Y1 + 0.88, (c + e) / 2, 0.07, 0.07, e - c, { under: true });
  if (g.fine) for (let k = 0; k <= 3; k++) g.box(from, Y1, c + ((e - c) * k) / 3, 0.045, 0.9, 0.045);
  return g;
}
// beams of red and gold under the floor above, a gilt flower in the middle of each field
function ceiling(g, b, y, hole, i) {
  const n = i < 2 ? 3 : i < 5 ? 2 : 1, d = (2 * b) / (2 * n + 1), w = i ? 0.22 : 0.34; // prettier-ignore
  const clear = (a, c) => !hole || a > hole[1] + w || a < hole[0] - w || c > hole[3] + w || c < hole[2] - w; // prettier-ignore
  g.ink('stencil', 0x8a2016, { age: 0.05, glow: 0.35 });
  for (let k = -n; k < n; k++) {
    const x = (k + 0.5) * d; // prettier-ignore
    if (!hole || x > hole[1] + w || x < hole[0] - w) g.box(x, y - w * 0.9, 0, w, w * 0.9, 2 * b, { under: true });
    else { g.box(x, y - w * 0.9, (hole[3] + b) / 2, w, w * 0.9, b - hole[3], { under: true }); g.box(x, y - w * 0.9, (hole[2] - b) / 2, w, w * 0.9, b + hole[2], { under: true }); } // prettier-ignore
    if (!hole || x > hole[3] + w || x < hole[2] - w) g.box(0, y - w * 0.8, x, 2 * b, w * 0.8, w, { under: true });
    else { g.box((hole[1] + b) / 2, y - w * 0.8, x, b - hole[1], w * 0.8, w, { under: true }); g.box((hole[0] - b) / 2, y - w * 0.8, x, b + hole[0], w * 0.8, w, { under: true }); } // prettier-ignore
  }
  if (!g.fine) return;
  gold(g, { glow: 0.5 });
  for (let k = -n; k <= n; k++)
    for (let m = -n; m <= n; m++)
      if (clear(k * d, m * d)) {
        // prettier-ignore
        const r = d * 0.2; // prettier-ignore
        for (let q = 0; q < 8; q++) g.at(k * d, y - 0.02, m * d, q * 45, 1, (g) => g.tri([0, -0.09, 0], [r * 0.32, 0, r * 0.6], [0, 0, r]).tri([0, -0.09, 0], [0, 0, r], [-r * 0.32, 0, r * 0.6])); // prettier-ignore
      }
}
function* rooms(g, i0, i1) {
  // from afar only a lid under the roof: without it the sky would shine through the slit round the body down to the lowest floor (cover.js)
  if (!g.level) return void (i0 && white(g).flat(square(2 * A[8] + 1.5), Y[9] - 0.15));
  for (let i = i0; i < i1; i++) {
    const b = A[i] - T, y = Y[i], h = H[i]; // prettier-ignore
    if (i) slab(g, y, A[i] - T, holeOf(i - 1));
    else g.ink('marble', 0xe4d8c4, { age: 0.08 }).flat(square(2 * b).map(([x, z]) => [x, z]), y); // prettier-ignore
    if (i === 8) g.ink('stencil', RED, { age: 0.05, glow: 0.3 }).flat(square(2 * b), Y[9] - 0.3, { down: true, ao: 0.4 });
    ceiling(g, b, Y[i + 1] - 0.3, i < 8 ? holeOf(i) : null, i);
    g.ink('cloth', 0x9a2a1c, { age: 0.1 }).box(0, y, (b + 3.4) / 2 + 0.2, i ? 1.6 : 2.6, 0.015, b - 3.8);
    // before the stairs a screen with an image: every storey is a room to sit down in
    const w = i ? min(6.4, b * 1.1) : 9;
    g.ink('lacquer', 0x5a1410, { age: 0.1 }).box(0, y, -1.62, w, h - 0.9, 0.16);
    if (g.fine) { g.ink('kanok', undefined, { age: 0.1, glow: 0.4 }).box(0, y + h * 0.12, -1.53, w * 0.86, h * 0.56, 0.05); gold(g, { glow: 0.4 }).box(0, y + h - 0.95, -1.62, w + 0.3, 0.12, 0.3, { under: true }); } // prettier-ignore
    // columns of lacquer and gold where the room is wide
    if (i < 4) for (const x of i ? [b * 0.62] : [6.8, 13.4]) for (const z of i ? [b * 0.62, -b * 0.62] : [13.4, 6.8, -6.8, -13.4]) g.both((g) => g.at(x, y, z, 0, 1, (g) => column(g, i ? 0.26 : 0.36, h - 0.3, { mat: 'stencil', colour: RED, kind: 'round' }))); // prettier-ignore
    // glass cases along the walls of the lower rooms: the old things of the villages
    if (i && i < 6 && g.fine) g.both((g) => { for (const z of [-b * 0.4, b * 0.3]) { g.ink('teak', 0x6a3c1c, { q: 1 }).box(b - 0.75, y, z, 0.7, 0.8, 1.8); g.ink('glass', 0x9ab0b0, { p: 0.6 }).box(b - 0.75, y + 0.8, z, 0.64, 0.7, 1.7); g.ink('glaze', 0x9a5a30).push().move(b - 0.75, y + 0.8, z).round([[0.1, 0], [0.2, 0.15], [0.16, 0.3], [0.08, 0.36], [0.12, 0.42]], 10).pop(); } }); // prettier-ignore
    if (g.fine && !i) for (const x of [-16, 16]) g.at(x, y, 4, x > 0 ? -90 : 90, 1, (g) => (g.ink('lacquer', RED).box(0, 0, 0, 5, 0.8, 0.9), offerings(g.push().move(0, 0.8, 0), 4.4), g.pop())); // prettier-ignore
    yield;
  }
}
function shrine(g, i) {
  const w = i ? min(6.4, (A[i] - T) * 1.1) : 9, k = i ? min(H[i] * 0.4, 1.75) : 3.1; // prettier-ignore
  // the plain one shows as soon as one is in the room: on a phone the full one comes only half way across it
  if (!g.level) return g.at(0, Y[i], -0.75, 0, 1, (g) => { gold(g).courses(square(k * 1.25, k * 0.85), [[0, 0], [-0.12 * k, 0.2 * k], [0, 0.42 * k], [-0.08 * k, 0.55 * k]], { lid: true }); seated(g.push().move(0, k * 0.55, 0), gold, k * 0.9, i % 3 === 1 ? 'meditation' : 'earth').pop(); }); // prettier-ignore
  return g.at(0, Y[i], -0.75, 0, 1, (g) => altar(g, w * 0.7, k, { manner: 'lanna', pose: i % 3 === 1 ? 'meditation' : 'earth', attend: i < 1, rug: i < 4 })); // prettier-ignore
}
// ---------------------------------------------------------------- the court ----
function corner(g) {
  // the four small towers in the corners of the wall
  g.ink('granite', 0xb8a898, { age: 0.3 }).courses(square(7), [
    [0, 0],
    [0, 0.35],
    [-0.4, 0.35],
    [-0.4, 0.7],
  ]);
  g.at(0, 0.7, 0, 0, 1, (g) => that(g, 13.5, { skin: 'wash', foot: 0.36, base: 0.3, o: { age: 0.2 } }));
}
function* court(P, g) {
  P.paving(g, [[-41, -41], [41, -41], [41, 41], [-41, 41]], { mat: 'slabs', lift: 0.05 }); // prettier-ignore
  yield;
  // the wall: white, with gilt leaves; gates on all sides
  g.push();
  for (const [t, l, d, gaps] of [
    [0, 72, 36.8, [[0, 4]]],
    [180, 72, 36.8, [[0, 3]]],
    [
      90,
      73.6,
      36.1,
      [
        [-16, 2.4],
        [0, 3],
        [16, 2.4],
      ],
    ],
    [
      -90,
      73.6,
      36.1,
      [
        [-16, 2.4],
        [0, 3],
        [16, 2.4],
      ],
    ],
  ]) {
    // prettier-ignore
    g.push().turn(t).move(0, 0, d);
    let x = -l / 2;
    for (const [m, q] of [...gaps, [l / 2 + 99, 99]]) {
      const e = m - q, w = e - x, n = max(1, round(w / 3)); // prettier-ignore
      white(g, { age: 0.35, glow: 0.7 }).box(x + w / 2, 0, 0, w, 0.5, 0.6).box(x + w / 2, 0.5, 0, w, 1.1, 0.3).box(x + w / 2, 1.6, 0, w, 0.18, 0.55, { under: true }); // prettier-ignore
      if (g.level) for (let i = 0; i <= n; i++) { white(g, { age: 0.35, glow: 0.7 }).box(x + (w * i) / n, 0, 0, 0.5, 2, 0.62); gold(g, { glow: 0.8 }).at(x + (w * i) / n, 2, 0, 0, 1, (g) => leaf(g, 0.5, 0.7)); if (i < n) g.ink('kanok', undefined, { age: 0.2, glow: 0.7 }).box(x + (w * (i + 0.5)) / n, 0.7, 0, w / n - 1, 0.7, 0.36); } // prettier-ignore
      if (m < l) {
        // two piers and a flame between them
        white(g, { age: 0.25 });
        for (const s of [-1, 1]) g.push().move(m + s * (q + 0.35), 0, 0).courses(square(0.9), [[0.12, 0], [0.12, 0.4], [0, 0.55], [0, 3.6], [0.14, 3.8], [0.14, 4.1]]).pop(); // prettier-ignore
        if (q > 2.5) { g.box(m, 4.1, 0, 2 * q + 1.8, 0.4, 0.9, { under: true }); for (const s of [0, 180]) g.at(m, 4.5, 0, s, 1, (g) => flames(g, 2 * q + 1, 2.2, 0)); } // prettier-ignore
      }
      x = m + q;
    }
    g.pop();
    yield;
  }
  g.pop();
  // beds and benches
  for (const [x, z, w, l] of [
    [14, 32, 18, 3],
    [-14, 32, 18, 3],
    [14, -32, 18, 3],
    [-14, -32, 18, 3],
  ]) {
    // prettier-ignore
    g.ink('granite', 0xb0a090, { age: 0.3 }).box(x, 0, z, w + 0.4, 0.3, l + 0.4);
    g.ink('leaf', 0x4a6a2c, { q: 0.6 }).box(x, 0.3, z, w, 0.4, l, { top: 0.97 });
  }
  g.at(31.5, 0, 12, -90, 1, (g) => bells(g, 9));
  for (const [x, z, t] of [[-31, 10, 90], [-31, -10, 90], [31, -10, -90], [-20, 28.6, 0], [20, 28.6, 0]]) g.at(x, 0.03, z, t, 1, (g) => bench(g, 2)); // prettier-ignore
}
function life(P) {
  forecourt(P);
  for (const [x, z, h, k] of [[-22, 32, 5, 'frangipani'], [22, 32, 5, 'frangipani'], [-7, 32, 5, 'frangipani'], [7.5, 32, 5, 'frangipani'], [-20, -32, 5, 'frangipani'], [20, -32, 5, 'frangipani'], [-40, 40, 9, 'mast'], [-40, 28, 9, 'mast'], [-40, 6, 9, 'mast'], [-40, -8, 9, 'mast'], [-40, -28, 9, 'mast'], [-26, 51, 11, 'rain'], [-14, 53, 10, 'rain'], [12, 51, 9, 'tamarind']]) P.tree(k, x, z, h, { turn: x * 37 }); // prettier-ignore
  P.crowd(0, 33, 9, 4, { turn: 180 });
  P.crowd(8, 8, 5, 3, { y: Y[0], turn: 222, hall: true });
  P.crowd(-6, 15, 5, 2.6, { y: Y[0], turn: 160, hall: true });
  P.crowd(0, A[8] + 0.5, 3, 0.9, { y: Y[8], turn: 180, hall: true });
  P.crowd(3, 7, 3, 1.6, { y: Y[1], turn: 201, hall: true });
  P.walk([[29, 29], [29, -29], [-29, -29], [-29, 29], [29, 29]], { width: 3, perMetre: 0.05 }); // prettier-ignore
  for (let i = 0; i < 9; i++) for (const [x, z] of i < 3 ? [[0, 6.5], [7.5, 2], [-7.5, 2], [0, -7]] : [[0, 2.6], [0, -4.8]]) P.lamp(x, Y[i] + H[i] - 0.7, z, 0.5, 0xffd8a0); // prettier-ignore
  for (const [x, z] of [[-30, 30], [30, 30], [30, -30], [-30, -30], [0, 34], [34, 0], [-34, 0], [0, -34]]) P.lamp(x, 1.2, z, 0.8, 0xffe0b0); // prettier-ignore
  P.sound('bells', 31, 2, 12, { r: 40 });
  P.sound('chant', 0, 4, 6, { r: 24 });
  P.point({ id: 'relic', name: 'The great hall', local: 'พระธาตุเก้าชั้น', x: 0, z: 9, r: 4, kind: 'shrine', about: 'The lowest of the nine storeys is a hall for prayer. Behind the image a stair begins that leads through all of them.' }); // prettier-ignore
  P.point({ id: 'top', name: 'The ninth storey', local: 'ชั้น 9', x: 0, z: A[8] - 1.4, y: Y[8], r: 3, kind: 'view', about: 'Open doors on all four sides: the lake Bueng Kaen Nakhon to the east and Khon Kaen all round.' }); // prettier-ignore
}

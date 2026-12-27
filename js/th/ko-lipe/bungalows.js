// Where one sleeps beside the gate: huts on posts in two gardens, under palm leaf or painted iron, each with a veranda, a hammock and
// bougainvillea at the steps, instead of the two long blocks of the map.   bungalows(P, y, put)
import { COPY } from '../kit/mats.js';
import { bougainvillea } from '../phuket-old-town/vine.js';
import { kayak } from '../andaman.js';
const { sin, cos, atan2, PI, min, max } = Math;
const any = (i, k = 0) => (((sin(i * 91.7 + k * 47.3) * 43758.5) % 1) + 1) % 1;

// points along a line [[d, s], ...], every so many metres, not quite even: [d, s, and its direction]
const trail = (L, every, loose, seed = 0) => {
  const out = [];
  for (let i = 0; i + 1 < L.length; i++) {
    const [a, b] = [L[i], L[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l; // prettier-ignore
    for (let t = every / 2, k = 0; t < l; t += every, k++) { const o = loose * (any(k + i * 31, seed) - 0.5); out.push([a[0] + u * t - v * o, a[1] + v * t + u * o, u, v]); } // prettier-ignore
  }
  return out;
};
// a direction given along the way of the street and to its right, in metres of the place
const U = (d, s) => [0.617 * d + 0.787 * s, -0.787 * d + 0.617 * s];

/** a roof, its ridge along x: a half length, z0 and z1 its eaves, r the ridge at zr */
function roof(g, a, [z0, e0], [zr, r], [z1, e1], palm) {
  g.solid(false);
  const slope = (zA, yA, zB, yB, s) => {
    // from the eave A to the ridge B; s: 1 looks to +z
    const N = palm && g.fine ? 4 : 1;
    if (palm) g.ink('thatch', 0x746852, { age: 0.6 });
    else g.ink('iron', COPY, { p: 1, age: 0.45 });
    for (let i = 0; i < N; i++) {
      const u = max(0, i / N - 0.04), v = (i + 1) / N, h = palm ? 0.06 * (i ? 1 : 0) : 0, z = (t) => zA + (zB - zA) * t, y = (t) => yA + (yB - yA) * t; // prettier-ignore
      const q = [[-a * s, y(u) + h, z(u)], [a * s, y(u) + h, z(u)], [a * s, y(v), z(v)], [-a * s, y(v), z(v)]]; // prettier-ignore
      g.quad(...q);
      if (palm && g.fine) g.quad([-a * s, y(u) + h - 0.1, z(u)], [a * s, y(u) + h - 0.1, z(u)], q[1], q[0]);
    }
    // seen from below
    g.ink('teak', 0x6a5238, { age: 0.6 }).quad([a * s, yA - 0.08, zA], [-a * s, yA - 0.08, zA], [-a * s, yB - 0.08, zB], [a * s, yB - 0.08, zB]); // prettier-ignore
    if (palm && g.fine)
      // the leaves hang over the edge, no two alike
      for (let i = 0; i < 24; i++) {
        const x = (-a + ((i + 0.5) / 24) * 2 * a) * s, d = 0.1 + 0.2 * any(i, zA), o = s * 0.03, w = 0.15 * s; // prettier-ignore
        const t = [[x - w, yA, zA], [x + w * 0.2, yA - d, zA + o], [x + w, yA, zA]]; // prettier-ignore
        g.ink('thatch', 0x746852, { age: 0.8 })
          .tri(...t)
          .tri(t[2], t[1], t[0]);
      }
  };
  slope(z1, e1, zr, r, 1);
  slope(z0, e0, zr, r, -1);
  g.solid(true);
}
/** a cloth between two posts, at rest and empty */
function hammock(g, a, b, colour) {
  const n = g.close ? 12 : 6, at = (t, s) => [a[0] + (b[0] - a[0]) * t, a[1] - 0.75 * (1 - (2 * t - 1) ** 2) + 0.1 * s * s * sin(PI * t), a[2] + (b[2] - a[2]) * t + s * 0.34 * sin(PI * t) ** 0.6]; // prettier-ignore
  g.solid(false).ink('cloth', colour, { age: 0.3 });
  for (let i = 0; i < n; i++)
    for (const [p, q] of [[-1, 0], [0, 1]]) { const [t, u] = [i / n, (i + 1) / n], f = [at(t, q), at(u, q), at(u, p), at(t, p)]; g.quad(...f, { E: false }).quad(f[1], f[0], f[3], f[2], { E: false }); } // prettier-ignore
  g.solid(true);
}
const W = 4.6,
  D = 3.8,
  F = 0.75,
  H = 2.35,
  V = 2; // width and depth of the room, its floor, its height, the veranda // prettier-ignore
/** the hut, its veranda to +z; k 1 has walls, k 2 a roof of iron in the colour of the copy */
const hut = (k) => (g) => {
  const palm = k < 2, w = W / 2, d = D / 2, y = F, wall = [['bamboo', 0xb79c66], ['teak', COPY], ['teak', 0x9a7a54]][k]; // prettier-ignore
  g.ink('teak', 0x6b5236, { age: 0.6 });
  if (g.fine)
    for (const x of [-w + 0.15, 0, w - 0.15]) for (const z of [-d + 0.15, d, d + V - 0.15]) g.box(x, -1.3, z, 0.16, F + 1.25, 0.16); // prettier-ignore
  else g.box(0, -1.3, 0.8, W - 0.5, F + 1.2, D + V - 0.8);
  g.ink('teak', 0x97805c, { q: 1, age: 0.55 }).box(0, y - 0.12, V / 2, W + 0.1, 0.12, D + V, { under: true });
  g.ink(wall[0], wall[1], { age: 0.45 });
  if (!g.fine) g.box(0, y, 0, W, H, D);
  else {
    const hole = (x, y0, a, b) => [[x - a / 2, y0], [x + a / 2, y0], [x + a / 2, y0 + b], [x - a / 2, y0 + b]]; // prettier-ignore
    const side = (g, l, holes) => g.plate([[-l / 2, 0], [l / 2, 0], [l / 2, H], [-l / 2, H]], 0, 0.07, { holes }); // prettier-ignore
    g.at(0, y, d, 0, 1, (g) => side(g, W, [hole(-0.9, 0.02, 0.9, 2), hole(1, 0.85, 1.3, 1.05)]));
    g.at(0, y, -d, 180, 1, (g) => side(g, W, []));
    for (const s of [-1, 1]) g.at(s * w, y, 0, 90 * s, 1, (g) => side(g, D, [hole(0, 0.9, 1.1, 0.95)]));
    // behind the door and the windows: a dim room with a lamp in it
    g.solid(false).ink('glass', 0x4a5a58, { p: 0.75 });
    g.box(1, y + 0.85, d - 0.06, 1.3, 1.05, 0.02).both((g) => g.box(w - 0.06, y + 0.9, 0, 0.02, 0.95, 1.1));
    g.ink('teak', 0x5a4028, { age: 0.4 })
      .box(-0.9, y, d - 0.02, 0.88, 1.98, 0.05)
      .solid(true);
    g.ink('teak', 0xe6dcc4, { age: 0.4 });
    for (const x of [0.32, 1, 1.68]) g.box(x, y + 0.82, d + 0.05, 0.06, 1.1, 0.05);
    for (const h of [0.8, 1.88]) g.box(1, y + h, d + 0.05, 1.44, 0.06, 0.06);
    for (const x of [-1.39, -0.41]) g.box(x, y, d + 0.05, 0.07, 2.05, 0.05);
  }
  // corner posts, the posts and the railing of the veranda
  const z1 = d + V - 0.12;
  g.ink('teak', 0x6b5236, { age: 0.5 }).both((g) => {
    g.box(w, y, d, 0.13, H, 0.13).box(w - 0.06, y, z1, 0.11, H - 0.32, 0.11);
    if (g.fine) for (const h of [0.45, 0.85]) g.box(w - 0.06, y + h, d + V / 2, 0.05, 0.06, V - 0.2, { under: true });
  });
  if (g.fine) {
    g.box(0, y + H - 0.42, z1, W - 0.1, 0.12, 0.1, { under: true });
    for (const h of [0.45, 0.85]) g.box(0.85, y + h, z1, W - 1.9, 0.06, 0.05, { under: true });
    g.box(-0.12, y, z1, 0.08, 0.9, 0.08);
    // steps down to the garden
    for (let i = 0; i < 3; i++) g.ink('teak', 0x8a7254, { age: 0.6 }).box(-1.15, y - 0.3 - 0.25 * i, d + V + 0.16 + 0.27 * i, 1.1, 0.07, 0.27, { under: true }); // prettier-ignore
  }
  // gables
  const r = palm ? 1.65 : 0.95, out = palm ? 0.65 : 0.4; // prettier-ignore
  g.ink(wall[0], wall[1], { age: 0.45 });
  for (const s of [-1, 1]) g.at(s * (w - 0.03), y + H, 0, 90 * s, 1, (g) => g.plate([[-d, 0], [d, 0], [0, r - 0.1]], 0, 0.06)); // prettier-ignore
  roof(g, w + out, [-d - out, y + H - (r * out) / d], [0, y + H + r], [d + V + 0.45, y + H - (palm ? 0.42 : 0.32)], palm);
  if (!g.fine) return;
  hammock(g, [w - 0.15, y + 1.5, d + 0.75], [-0.5, y + 1.5, d + 1.35], [0xc8503a, 0x3a7f96, 0xd8a838][k]);
  g.solid(false).ink('rope', 0xd8d0b8).tube([[-0.5, y + 1.5, d + 1.35, 0.012], [-1.3, y + H - 0.1, d + 1.5, 0.012]], 4); // prettier-ignore
  g.ink('lamp', 0xffd6a0).ball(-0.9, y + H - 0.2, d + 0.7, 0.08, 0.11, 0.08, 8);
  if (g.close) {
    // towels over the railing, shoes before the door, a jar of water for the feet
    g.ink('cloth', [0xe8b040, 0x4a9ab0, 0xd8605a][k], { p: 0.2 }).box(1.1, y + 0.42, z1 + 0.035, 0.7, 0.5, 0.015).box(1.1, y + 0.9, z1, 0.7, 0.02, 0.1); // prettier-ignore
    for (const x of [-0.75, -0.62, -1.05, -1.18]) g.ink('plain', x > -0.9 ? 0x2a4a7a : 0x7a3a2a).box(x, y, d + 0.32, 0.09, 0.03, 0.25); // prettier-ignore
  }
  g.solid(true);
  g.at(-2.05, -0.05, d + V + 0.5, 0, 1, (g) => g.ink('plain', 0x8a4a2e, { age: 0.4 }).round([[0.17, 0], [0.27, 0.22], [0.2, 0.48], [0.23, 0.52], [0.17, 0.5]], 10)); // prettier-ignore
};
const PAINT = [0x4f9a98, 0xd8b45c, 0xc87058, 0x5a86a8, 0x9ab890];
// metres along the way and to its right, the turn away from it, which hut
const HUTS = [
  [12, -23, 10, 0], [11, -32.5, 4, 1], [12.5, -42, -6, 0], [10.5, -52, 5, 2], [25, -28, 12, 1], [26, -38, 0, 0], [24.5, -48, -8, 1], [38, -25, 24, 2], [39, -36, 6, 0],
  [16, 32.5, -14, 0], [18, 43, -22, 1], [28.5, 34, -26, 2], [31, 45, -20, 0], [41, 35, -34, 1], [53, 36, -38, 0],
]; // prettier-ignore

export function bungalows(P, y, put) {
  const rows = HUTS.map(([d, s, t, k], i) => {
    const [x, , z, turn] = put(d, s, t);
    // the floor clears the highest corner
    let h = -9;
    for (const a of [-2, 2]) for (const b of [-2, 3.5]) h = max(h, y(x + a, z + b));
    return { x, z, t: turn, h: min(h, y(x, z) + 0.45), k, i };
  });
  const on = (q, a, b) => { const r = (q.t * PI) / 180; return [q.x + a * cos(r) + b * sin(r), q.z - a * sin(r) + b * cos(r)]; }; // prettier-ignore
  for (const k of [0, 1, 2])
    P.copies(`bungalows ${k}`, { near: 60, close: 14, far: 900, solid: true }, hut(k), rows.filter((q) => q.k === k).map((q) => [q.x, q.h, q.z, q.t, 1, PAINT[q.i % 5]])); // prettier-ignore
  P.copies('bougainvillea', { near: 30, close: 7, far: 260 }, (g) => bougainvillea(g.ink('plain', 0x9a5434, { age: 0.5 }).round([[0.2, -0.1], [0.31, 0.4], [0.35, 0.42], [0.35, 0.5], [0.29, 0.5], [0.28, 0.44], [0, 0.44]], 12), 3), rows.flatMap((q) => [[2.6, 4.3, 1], [-2.7, 2.9, 0.8]].slice(0, 1 + (q.i % 2)).map(([a, b, s]) => { const [x, z] = on(q, a, b); return [x, y(x, z), z, q.i * 77, s * (0.9 + 0.3 * any(q.i))]; }))); // prettier-ignore
  // stepping stones from hut to hut and out to the beach
  const stones = [[[3, -20], [7.5, -28], [7, -40], [5.5, -52]], [[7.5, -28], [18, -33], [20, -44]], [[18, -33], [32, -31]], [[6, 24], [11, 30], [23, 38.5], [36, 40], [47, 41]]].flatMap((L) => trail(L, 0.78, 0.12)); // prettier-ignore
  P.copies('stepping stones', { near: 30, far: 110 }, (g) => g.ink('granite', 0x9a948a, { age: 0.5 }).round([[0.27, -0.2], [0.27, 0.035], [0.25, 0.05], [0, 0.05]], g.fine ? 9 : 6), stones.map(([d, s], i) => { const [x, h, z] = put(d, s); return [x, h, z, i * 67, [0.85 + 0.35 * any(i), 1, 0.8 + 0.3 * any(i, 2)]]; })); // prettier-ignore
  // palms between them, a tree or two that gives shade
  for (const [d, s, h, kind] of [[17, -27.5, 11], [6, -37, 9], [18.5, -47, 12], [31, -33.5, 10], [32, -43, 12], [44, -30, 11], [5.5, -57, 10], [23, 28.5, 10], [23, 38.5, 12], [35.5, 29.5, 9], [36.5, 40, 11], [48, 41, 12], [10, 38, 10], [18, -36.5, 5.5, 'frangipani'], [47, 30, 6, 'frangipani'], [31.5, -51, 9, 'mango'], [24, 50, 9, 'mango']]) { const [x, , z] = put(d, s); P.tree(kind ?? 'coconut', x, z, h, { lamp: 0 }); } // prettier-ignore
  // who has nothing to do today
  for (const q of rows) {
    if (q.i % 3 === 2) continue;
    const [x, z] = on(q, -0.95, 3.3);
    P.crowd(x, z, 1 + (q.i % 2), 0.45, { y: q.h + F, turn: q.t, who: 'beach', hours: q.i % 2 ? [7, 12] : [15.5, 22.5] });
  }
  for (const q of rows) if (q.i % 2 === 0) { const [x, z] = on(q, -0.9, 2.6); P.lamp(x, q.h + F + H - 0.25, z, 0.17, 0xffd6a0, { r: 6, spark: false }); } // prettier-ignore
}

/** what lies on the sand before the gate: kayaks for hire with their paddles against a rack, coconuts, the prints of feet from the water up */
export function strand(P, y, put) {
  const set = (d, s, t, ...o) => { const [x, h, z, q] = put(d, s, t); return [x, h, z, q, ...o]; }; // prettier-ignore
  // the feet of all who came up here since the last tide
  const feet = [
    [[-7, 1.6], [-4, 0.9], [2, 0.3]], [[-6.5, 0.2], [-2, -0.6], [2, -0.8]], [[-6, -9], [-3, -4], [2, -1.2]], [[-5, 11], [-2, 5], [2, 1.2]], [[1.5, -1], [-1, 3], [1.5, 9.5]], [[-5, -3], [-1, -4.5], [3.5, -7.5]],
  ].flatMap((L, k) => trail(L, 0.36 + 0.02 * k, 0.1, k)); // prettier-ignore
  const print = (g) => {
    const oval = (z, a, b, n) => { for (let i = 0; i < n; i++) { const p = (j) => [a * cos((j / n) * 2 * PI), 0, z + b * sin((j / n) * 2 * PI)]; g.tri([0, 0, z], p(i + 1), p(i)); } }; // prettier-ignore
    g.solid(false).ink('sand', 0x8f7f64);
    oval(0.045, 0.047, 0.078, g.fine ? 9 : 5);
    oval(-0.075, 0.034, 0.045, g.fine ? 7 : 4);
  };
  P.copies('footprints', { near: 14, far: 45 }, print, feet.map(([d, s, u, v], i) => { const e = i % 2 ? 0.09 : -0.09, [x, h, z] = put(d - v * e, s + u * e); return [x, h + 0.02, z, (atan2(U(u, v)[0], U(u, v)[1]) * 180) / PI + 14 * (any(i, 4) - 0.5) + (i % 2 ? 8 : -8), 0.9 + 0.25 * any(i, 7)]; })); // prettier-ignore
  P.copies('kayaks on the sand', { near: 45, far: 300, solid: true }, kayak, [[-0.5, 10.5, 60, 0xe8842a], [0.7, 10.9, 66, 0xe0c030], [1.9, 11.2, 58, 0x2f9ab0], [3.1, 11.8, 64, 0xd8452f]].map(([d, s, t, c]) => set(d, s, t, 1, c))); // prettier-ignore
  P.part('paddles', { near: 60, close: 8 }, (g) => {
    const [x, h, z, t] = put(4.6, 12.6, 20);
    g.at(x, h, z, t, 1, (g) => {
      g.ink('bamboo', 0xa88a54).both((g) => g.box(1.3, -0.4, 0, 0.09, 1.75, 0.09)).box(0, 1.22, 0, 2.9, 0.08, 0.08, { under: true }); // prettier-ignore
      if (!g.fine) return;
      g.solid(false);
      for (let i = 0; i < 6; i++) {
        const X = -1.05 + i * 0.42, a = 0.1 * (any(i) - 0.5), C = [0xe8842a, 0xf0ece0, 0x2f9ab0][i % 3]; // prettier-ignore
        g.ink('metal', 0x2a2e30).tube([[X, 0.35, 0.62, 0.016], [X + a, 1.75, -0.12, 0.016]], 6); // prettier-ignore
        for (const [px, py, pz, e] of [[X, 0.35, 0.62, -1], [X + a, 1.75, -0.12, 1]]) { const w = 0.095, l = 0.42 * e, n = -0.22 * e, q = [[px - w, py, pz], [px + w, py, pz], [px + w * 0.8, py + l, pz + n], [px - w * 0.8, py + l, pz + n]]; g.ink('glaze', C).quad(...q, { E: false }).quad(q[1], q[0], q[3], q[2], { E: false }); } // prettier-ignore
      }
      P.sign(g.push().move(0, 1.36, 0.06), ['เช่าเรือคายัค', 'KAYAKS'], 1.5, 0.42, { back: 0xf0b030, ink: 0x1a4a5c });
      g.pop();
    });
  });
  P.copies('coconuts', { near: 25, far: 90 }, (g) => g.ink('bark', 0x7a6040, { age: 0.8 }).ball(0, 0.09, 0, 0.13, 0.11, 0.11, g.fine ? 9 : 5), [[1.2, -6.8], [1.5, -7.1], [-3, 7.5], [6, 13.5], [-1, -11]].map(([d, s], i) => set(d, s, i * 80))); // prettier-ignore
}

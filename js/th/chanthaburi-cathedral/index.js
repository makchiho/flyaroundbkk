// A Gothic church: nave and aisles, buttresses with pinnacles between tall windows of coloured glass, a rose
// over the door and two octagonal spires.
import { bench, lampPost, pot } from '../kit/parts.js';
export { place } from './place.js';
const { sin, cos, PI } = Math;
const WALL = 0xf0e6cc,
  TRIM = 0xfbf8f0,
  ROOF = 0x9a4a34,
  LEAD = 0x7d8a8c;
const Z0 = -23, // where the straight part begins, at the apse
  Z1 = 23.4, // and ends, at the towers
  N = 8, // bays
  BAY = (Z1 - Z0) / N,
  NAVE = 6.2, // half its width
  AISLE = 10.6, // half the width with the aisles
  TX = 8.1, // the towers off the middle
  TW = 6.4,
  FRONT = 29.8;
const GLASS = [0x2a5aa8, 0xb8322c, 0xe0a828, 0x2f8a5a, 0x7a3a8a, 0x2f8ab0];

/** a pointed arch: [x, y] round it, w wide, h high to the tip, standing on 0 */
function lancet(w, h, n = 7) {
  const s = h - w * 0.9, // where the curve begins
    P = [[-w / 2, 0], [w / 2, 0]]; // prettier-ignore
  // two arcs, each struck from beyond the other side
  const R = (0.25 * w * w + (h - s) ** 2) / w,
    top = Math.asin((h - s) / R);
  for (let i = 0; i <= n; i++) P.push([w / 2 - R + R * cos((top * i) / n), s + R * sin((top * i) / n)]);
  for (let i = n - 1; i >= 0; i--) P.push([-w / 2 + R - R * cos((top * i) / n), s + R * sin((top * i) / n)]);
  return P;
}
/** a window on a wall that looks to +z: panes in rows, a stone frame round them, a mullion and a sill. two: a pair under one arch */
function pane(g, w, h, seed = 0) {
  const s = h - w * 0.9,
    rows = g.level ? 5 : 1;
  for (let i = 0; i < rows; i++)
    for (const k of g.level ? [-1, 1] : [0]) {
      const c = GLASS[(seed + i * 2 + (k > 0 ? 3 : 0)) % 6];
      g.ink('glass', c, { p: 0.9 }).box(k * w * 0.25, (i * s) / rows, 0.02, k ? w / 2 : w, s / rows, 0.04, { no: 'xXyY' });
    }
  g.ink('glass', GLASS[(seed + 1) % 6], { p: 0.9 }).plate(lancet(w, h).map(([x, y]) => [x, Math.max(y, s)]).slice(1, -1), 0.02, 0.04, { back: false }); // prettier-ignore
  if (!g.level) return;
  g.ink('paint', TRIM, { age: 0.25 }).plate(
    lancet(w + 0.5, h + 0.42).map(([x, y]) => [x, y - 0.0]),
    0,
    0.22,
    { holes: [lancet(w, h).map(([x, y]) => [x, Math.max(y, 0.02)])], back: false },
  );
  g.box(0, -0.22, 0.12, w + 0.7, 0.24, 0.44);
  g.box(0, 0, 0.05, 0.1, s + w * 0.35, 0.12);
  if (g.fine) for (let i = 1; i <= 5; i++) g.ink('metal', 0x2a2a2c).box(0, (i * s) / 5 - 0.02, 0.05, w, 0.04, 0.05);
}
/** eight sides, r from the middle to a side */
const eight = (r) => Array.from({ length: 8 }, (_, i) => [(r / cos(PI / 8)) * sin((i + 0.5) * (PI / 4)), (r / cos(PI / 8)) * cos((i + 0.5) * (PI / 4))]); // prettier-ignore
/** a small spire on a square shaft */
function pinnacle(g, w, h, up) {
  g.ink('paint', TRIM, { age: 0.12 }).box(0, 0, 0, w, h, w);
  if (g.level) g.box(0, h, 0, w * 1.3, w * 0.22, w * 1.3);
  g.box(0, h + (g.level ? w * 0.22 : 0), 0, w * 0.92, up, w * 0.92, { top: 0.04 });
  if (g.fine) g.ball(0, h + up + w * 0.2, 0, w * 0.13, w * 0.2, w * 0.13, 7);
}
/** a cross of iron, its foot at 0 */
const cross = (g, h) => g.ink('gold').box(0, 0, 0, h * 0.09, h, h * 0.09).box(0, h * 0.62, 0, h * 0.56, h * 0.09, h * 0.09, { under: true }); // prettier-ignore
/** wall that stands on a gable: from -w to w, its foot at y, its tip at h, looking to +z */
const gable = (g, w, y, h, z, t) => g.plate([[-w, y], [w, y], [0, h]], z, t); // prettier-ignore

function tower(g, s) {
  const H = 21.5,
    a = TW / 2;
  g.ink('paint', WALL, { age: 0.2, glow: 0.8 }).box(0, 0, 0, TW, H, TW);
  g.ink('paint', TRIM, { age: 0.12, glow: 0.8 });
  for (const y of g.level ? [1.1, 8.6, 14.6, H - 0.4] : [H - 0.4]) g.box(0, y, 0, TW + 0.5, 0.42, TW + 0.5, { under: true });
  // corner buttresses that step back twice
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      g.box(x * a, 0, z * a, 1.5, 8.6, 1.5)
        .box(x * a, 8.6, z * a, 1.2, 6, 1.2)
        .box(x * a, 14.6, z * a, 0.95, H - 14.6, 0.95);
      g.at(x * a, H, z * a, 0, 1, (g) => pinnacle(g, 0.95, 2, 3.2));
    }
  for (const t of [0, 90, 180, -90]) {
    const out = t === 0 || t === s * 90;
    g.at(0, 0, 0, t, 1, (g) => {
      if (out) g.at(0, 2.6, a, 0, 1, (g) => pane(g, 1.5, 5, t ? 2 : 0));
      if (out) g.at(0, 9.8, a, 0, 1, (g) => pane(g, 1.3, 3.9, 4));
      // where the bells hang: open louvres
      for (const x of [-1.05, 1.05])
        g.at(x, 15.7, a + 0.01, 0, 1, (g) => {
          g.ink('plain', 0x2e2a28).plate(lancet(1.25, 4.6), 0, 0.02, { back: false });
          if (!g.level) return;
          for (let i = 0; i < 9; i++) g.ink('teak', 0x6d6258, { age: 0.6 }).push().move(0, 0.25 + i * 0.4, 0.06).tilt(38).box(0, 0, 0, 1.2, 0.05, 0.3).pop(); // prettier-ignore
          g.ink('paint', TRIM, { age: 0.12, glow: 0.8 }).plate(lancet(1.6, 4.95), 0, 0.2, { holes: [lancet(1.25, 4.6).map(([x, y]) => [x, y + 0.02])], back: false }); // prettier-ignore
        });
      // a parapet of small gables
      if (g.level) g.ink('paint', TRIM, { age: 0.12, glow: 0.8 }).plate([[-2.4, H], [2.4, H], [2.4, H + 0.7], [1.2, H + 0.7], [0, H + 2.5], [-1.2, H + 0.7], [-2.4, H + 0.7]], a - 0.2, 0.3); // prettier-ignore
    });
  }
  // the lantern of eight sides and the spire
  g.at(0, H, 0, 0, 1, (g) => {
    g.ink('paint', WALL, { age: 0.2, glow: 0.7 }).courses(eight(2.3), [[0, 0], [0, 3.8], [0.25, 3.95], [0.25, 4.3], [-0.1, 4.3]]); // prettier-ignore
    if (g.level) g.ring(8, (g) => g.at(0, 0.7, 2.31, 0, 1, (g) => (g.ink('plain', 0x2e2a28).plate(lancet(0.85, 2.7), 0, 0.03, { back: false }), g.ink('paint', TRIM, { glow: 0.7 }).plate(lancet(1.15, 3), 0, 0.12, { holes: [lancet(0.85, 2.7).map(([x, y]) => [x, y + 0.02])], back: false })))); // prettier-ignore
    g.ink('shingle', LEAD, { age: 0.3, glow: 0.35 }).loft([[2.35, 4.3], [1.5, 8.4], [0.72, 12.8], [0.08, 17]], eight(1)); // prettier-ignore
    if (g.level) for (let i = 0; i < 8; i++) { const a = (i + 0.5) * (PI / 4), q = 1 / cos(PI / 8), p = (r, y) => [r * q * sin(a), y, r * q * cos(a), 0.09]; g.ink('paint', TRIM, { glow: 0.5 }).tube([p(2.35, 4.3), p(1.5, 8.4), p(0.72, 12.8), p(0.08, 17)], 5); } // prettier-ignore
    if (g.level) for (const t of [0, 90, 180, 270]) g.at(0, 5.4, 0, t, 1, (g) => { g.ink('paint', TRIM, { glow: 0.5 }).box(0, 0, 1.75, 0.9, 1.1, 0.9); gable(g, 0.62, 1.1, 2.4, 1.3, 0.95); g.ink('plain', 0x2e2a28).at(0, 0.15, 2.21, 0, 1, (g) => g.plate(lancet(0.5, 1.2), 0, 0.02, { back: false })); }); // prettier-ignore
    g.at(0, 16.9, 0, 0, 1, (g) => cross(g, 2.1));
  });
}

export function build(P) {
  P.flood(0xffdfae, 1.1, 30);
  P.part('nave', { near: 420, close: 40 }, (g) => {
    const L = Z1 - Z0 + 1,
      zc = (Z0 + Z1) / 2;
    g.ink('granite', 0x9a958c, { age: 0.4 }).box(0, 0, zc, 2 * AISLE + 1, 1, L);
    g.ink('paint', WALL, { age: 0.2, glow: 0.7 }).box(0, 1, zc, 2 * AISLE, 6.6, L, { no: 'Y' });
    g.box(0, 7, zc, 2 * NAVE, 7.2, L, { no: 'Y' });
    // aisle roofs lean against the nave, which has its own
    for (const s of [-1, 1]) {
      const [a, b] = s > 0 ? [Z1, Z0] : [Z0, Z1],
        q = (x, y, z) => [s * x, y, z];
      g.ink('tile', ROOF, { age: 0.5 }).quad(q(AISLE + 0.5, 7.4, a), q(AISLE + 0.5, 7.4, b), q(NAVE, 10, b), q(NAVE, 10, a));
      g.quad(q(NAVE + 0.55, 13.9, a), q(NAVE + 0.55, 13.9, b), q(0, 20.4, b), q(0, 20.4, a));
      g.ink('paint', TRIM, { age: 0.12, glow: 0.6 }).box(s * (AISLE + 0.2), 7.05, zc, 0.5, 0.4, L, { under: true });
      g.box(s * (NAVE + 0.2), 13.5, zc, 0.5, 0.45, L, { under: true });
      for (let i = 0; i < N; i++) {
        const z = Z0 + (i + 0.5) * BAY;
        g.at(s * AISLE, 2.3, z, s * 90, 1, (g) => pane(g, 1.7, 4.3, i));
        for (const d of g.level ? [-0.85, 0.85] : [0]) g.at(s * NAVE, 10.5, z + d, s * 90, 1, (g) => pane(g, g.level ? 0.95 : 2, 2.7, i + 2)); // prettier-ignore
      }
      for (let i = 1; i < N; i++) {
        const z = Z0 + i * BAY;
        g.ink('paint', TRIM, { age: 0.12, glow: 0.7 }).box(s * (AISLE + 0.6), 0, z, 1.3, 5.6, 0.8);
        g.box(s * (AISLE + 0.4), 5.6, z, 0.9, 2.4, 0.7);
        g.at(s * (AISLE + 0.35), 8, z, 0, 1, (g) => pinnacle(g, 0.65, 0.7, 1.9));
        // an arch flies from it to the wall of the nave
        if (g.level) g.beam([s * (AISLE + 0.2), 8.6, z], [s * NAVE, 12.2, z], 0.4, 0.5);
      }
    }
    if (g.level) g.ink('gold').box(0, 20.35, zc, 0.14, 0.4, L);
    g.ink('paint', WALL, { age: 0.2, glow: 0.7 });
    g.push()
      .move(0, 0, Z0 - 0.3)
      .turn(180);
    gable(g, NAVE + 0.4, 13.9, 20.2, 0, 0.3);
    g.pop();
  });
  P.part('choir', { near: 420, close: 40 }, (g) => {
    // two wings, and the end of eight sides
    for (const s of [-1, 1]) {
      g.at(0, 0, Z0 + 3.4, s * 90, 1, (g) => {
        g.ink('paint', WALL, { age: 0.2, glow: 0.7 }).box(0, 0, 6.8, 8.6, 13.6, 13.6);
        gable(g, 4.3, 13.6, 18.9, 13.3, 0.3);
        g.ink('tile', ROOF, { age: 0.5 });
        g.quad([-4.8, 13.1, 13.5], [0, 19.1, 13.5], [0, 19.1, 0], [-4.8, 13.1, 0]);
        g.quad([4.8, 13.1, 0], [0, 19.1, 0], [0, 19.1, 13.5], [4.8, 13.1, 13.5]);
        g.at(0, 3.2, 13.6, 0, 1, (g) => pane(g, 2.6, 8.6, s + 3));
        for (const x of [-1, 1]) g.at(x * 4.3, 0, 13.6, 0, 1, (g) => pinnacle(g, 1.1, 14.4, 3));
        g.at(0, 18.9, 13.45, 0, 1, (g) => cross(g, 1.3));
      });
    }
    g.at(0, 0, Z0 - 1.6, 0, 1, (g) => {
      g.ink('paint', WALL, { age: 0.2, glow: 0.7 }).courses(eight(5.6), [[0.3, 0], [0.3, 1], [0, 1.1], [0, 11.6], [0.35, 11.8], [0.35, 12.2]]); // prettier-ignore
      g.ink('tile', ROOF, { age: 0.5 }).loft([[6.1, 12.1], [0.05, 17.2]], eight(1)); // prettier-ignore
      for (const t of [135, 180, 225]) g.at(0, 0, 0, t, 1, (g) => g.at(0, 3, 5.6, 0, 1, (g) => pane(g, 1.7, 7, t / 45)));
      for (const t of [112.5, 157.5, 202.5, 247.5])
        g.at(0, 0, 0, t, 1, (g) => g.at(0, 0, 6.2, 0, 1, (g) => pinnacle(g, 0.8, 11, 2.2)));
    });
  });
  P.part('front', { near: 500, close: 40 }, (g) => {
    for (const s of [-1, 1]) g.at(s * TX, 0, FRONT - TW / 2 - 0.4, 0, 1, (g) => tower(g, s));
    const z = FRONT - 1.4,
      w = TX - TW / 2 + 0.3;
    g.ink('paint', WALL, { age: 0.2, glow: 0.9 }).box(0, 0, z - 2.6, 2 * w, 15, 5.2);
    gable(g, w, 15, 20.8, z - 0.4, 0.4);
    g.ink('tile', ROOF, { age: 0.5 }).quad([-w, 15, z - 0.3], [0, 20.7, z - 0.3], [0, 20.7, z - 6], [-w, 15, z - 6]);
    g.quad([w, 15, z - 6], [0, 20.7, z - 6], [0, 20.7, z - 0.3], [w, 15, z - 0.3]);
    g.ink('paint', TRIM, { age: 0.12, glow: 0.9 });
    for (const s of [-1, 1]) g.beam([s * w, 15, z + 0.05], [0, 20.95, z + 0.05], 0.5, 0.4);
    g.box(0, 7.6, z, 2 * w, 0.4, 0.7, { under: true });
    g.at(0, 20.8, z, 0, 1, (g) => cross(g, 2.4));
    rose(g, 0, 11.4, z + 0.02, 2.7);
    g.at(0, 16.2, z, 0, 1, (g) => pane(g, 0.9, 2.4, 2));
    // the porch: arch within arch, two leaves of teak
    for (let i = 0; i < (g.level ? 4 : 1); i++) {
      const k = i * 0.42;
      g.ink('paint', i % 2 ? WALL : TRIM, { age: 0.12, glow: 0.9 }).plate(lancet(5.2 - 2 * k, 6.9 - 1.1 * k), z + 0.9 - i * 0.3, 0.32, { holes: [lancet(5.2 - 2 * k - 0.84, 6.9 - 1.1 * k - 0.46).map(([x, y]) => [x, y + 0.02])] }); // prettier-ignore
    }
    g.ink('teak', 0x5a3420, { age: 0.3 }).plate(lancet(2.6, 5.4), z + 0.01, 0.05, { back: false });
    if (g.level) {
      g.ink('metal', 0x26221e).box(0, 0, z + 0.07, 0.05, 5, 0.03);
      for (const s of [-1, 1]) for (const y of [0.7, 2, 3.3]) g.box(s * 0.62, y, z + 0.07, 1.05, 0.09, 0.03);
      gable(g.ink('paint', TRIM, { age: 0.12, glow: 0.9 }), 2.9, 6.6, 9.6, z + 0.5, 0.35);
    }
    for (let i = 0; i < 4; i++)
      g.ink('granite', 0xa8a298, { age: 0.3 }).box(0, 0, z + 1.4 + i * 0.4, 9 + i * 0.8, 0.6 - i * 0.15, 0.4 + 0.0);
  });
  P.part('court', { solid: false }, (g) => P.paving(g, [[-13, 30], [13, 30], [13, 46], [-13, 46]], { mat: 'slabs' })); // prettier-ignore
  P.copies('lamps', { near: 60, far: 260 }, (g) => lampPost(g, 3.6), [[-9, 0, 34], [9, 0, 34], [-9, 0, 43], [9, 0, 43]]); // prettier-ignore
  for (const [x, z] of [[-9, 34], [9, 34], [-9, 43], [9, 43]]) P.lamp(x, 3.5, z, 0.7, 0xffd8a0); // prettier-ignore
  P.copies('benches', { near: 40, far: 140 }, (g) => bench(g, 1.8), [[-11.6, 0, 37, 90], [-11.6, 0, 40.5, 90], [11.6, 0, 37, -90], [11.6, 0, 40.5, -90]]); // prettier-ignore
  P.copies('pots', { near: 40, far: 140 }, (g) => pot(g, 0.9), [[-5.6, 0, 31.4], [5.6, 0, 31.4], [-5.6, 0, 33.4], [5.6, 0, 33.4]]); // prettier-ignore
  P.tree('mast', -14.6, 33, 9);
  P.tree('mast', 14.6, 33, 9);
  P.tree('frangipani', -14.4, 42, 4.5);
  P.tree('frangipani', 14.4, 42, 4.5);
  P.crowd(0, 38, 7, 6, { hours: [6.5, 19] });
  P.sound('bell', 0, 18, 26, { r: 260, gain: 0.5, every: 900 });
  P.point({ id: 'front', name: 'The front', local: 'หน้าโบสถ์', x: 0, z: 40, r: 8, kind: 'view', about: 'Two spires, a rose window, and somebody always waiting for somebody on the steps.' }); // prettier-ignore
}
/** a round window: petals of glass round an eye */
function rose(g, x, y, z, r) {
  const ring = (R, n = 28) => Array.from({ length: n }, (_, i) => [x + R * sin((i * 2 * PI) / n), y + R * cos((i * 2 * PI) / n)]);
  if (!g.level) return g.ink('glass', GLASS[0], { p: 0.9 }).plate(ring(r, 12), z, 0.05, { back: false });
  const n = 12,
    at = (R, a) => [x + R * sin(a), y + R * cos(a)];
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * PI) / n,
      b = ((i + 1) * 2 * PI) / n,
      m = (a + b) / 2;
    g.ink('glass', GLASS[i % 2 ? 0 : 1], { p: 0.9 }).plate([at(r, a), at(r, m), at(r, b), at(r * 0.62, b), at(r * 0.62, a)].reverse(), z, 0.05, { back: false }); // prettier-ignore
    g.ink('glass', GLASS[i % 2 ? 2 : 5], { p: 0.9 }).plate([at(r * 0.62, a), at(r * 0.62, b), at(r * 0.24, b), at(r * 0.24, a)].reverse(), z, 0.05, { back: false }); // prettier-ignore
    const [p, q] = [at(r * 0.24, a), at(r, a)];
    g.ink('paint', TRIM, { glow: 0.9 }).beam([p[0], p[1], z + 0.1], [q[0], q[1], z + 0.1], 0.11, 0.12);
  }
  g.ink('glass', GLASS[2], { p: 0.9 }).plate(ring(r * 0.24, 14), z, 0.06, { back: false });
  g.ink('paint', TRIM, { age: 0.2, glow: 0.9 });
  g.plate(ring(r + 0.42), z, 0.3, { holes: [ring(r)], back: false });
  g.plate(ring(r * 0.62 + 0.06), z, 0.18, { holes: [ring(r * 0.62 - 0.06)], back: false });
  g.plate(ring(r * 0.24 + 0.08, 16), z, 0.2, { holes: [ring(r * 0.24 - 0.03, 16)], back: false });
}

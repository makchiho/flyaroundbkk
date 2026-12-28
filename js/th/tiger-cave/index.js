// Wat Tham Suea near Krabi: stair, terrace, halls, pagoda and forest path from the open map; number of steps and height of the summit (278 m) as
// commonly given. What stands on the terrace is known (the great golden image, a golden chedi, the shrine of the footprint), where exactly is a guess,
// and so are the height of the pagoda in the court and its storeys.
import { karst, stone } from '../karst.js';
import { hall, sala, wall, offerings } from '../kit/halls.js';
import { chedi } from '../kit/chedi.js';
import { buddha, throne } from '../kit/figures.js';
import { bells, bench, gate, lampPost, precinct, pot, spiritHouse } from '../kit/parts.js';
import { roof } from '../kit/roof.js';
import { stilt } from '../kit/houses.js';
import { octagon, lotus, scaled } from '../kit/outline.js';
import { COPY } from '../kit/mats.js';
import { shack } from '../andaman.js';
import { place, COURT, TOP } from './place.js';
export { place };
const { hypot, round, max, min, atan2, PI, sin, cos } = Math;
const turnTo = (x, z) => (atan2(x, z) * 180) / PI;
// ---- the stair: the line of the map; its steps are shared out so that there are 1237 of them ----
const LINE = [[47, 72], [16, 67], [15, 47], [11, 43], [8, 36], [0, 23], [-14, 16], [-22, 3], [-40, 0], [-38, -16], [-64, -11], [-86, 11], [-107, 5], [-127, 20], [-128, 30], [-142, 45], [-151, 47], [-159, 57], [-172, 55], [-181, 42]], // prettier-ignore
  STEPS = 1237,
  REST = 1.3; // metres of landing at both ends of a flight
const flights = (() => {
  const L = LINE.slice(1).map((b, i) => max(1, hypot(b[0] - LINE[i][0], b[1] - LINE[i][1]) - 2 * REST)), all = L.reduce((s, l) => s + l, 0); // prettier-ignore
  let n = 0, run = 0, y = COURT + 0.1; // prettier-ignore
  return L.map((l, i) => {
    run += l;
    const to = round((STEPS * run) / all), k = to - n, h = ((TOP - COURT - 0.1) * k) / STEPS, a = LINE[i], b = LINE[i + 1], d = hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / d, v = (b[1] - a[1]) / d, e = (d - l) / 2; // prettier-ignore
    const f = { n: k, from: n, a: [a[0] + u * e, y, a[1] + v * e], b: [b[0] - u * e, y + h, b[1] - v * e], u, v, l, h, end: [b[0], y + h, b[1]], start: [a[0], y, a[1]] }; // prettier-ignore
    n = to;
    y += h;
    return f;
  });
})();
const under = (list) => list.flatMap((f) => [f.start, f.a, f.b]).concat([list[list.length - 1].end]).map(([x, y, z]) => [x, y - 0.95, z]); // prettier-ignore
const VALLEY = [[43, 27.5, 24], [30, 37, 2], [-1, 88, -33], [-26, 99, -47]]; // prettier-ignore
const W = 2;
/** one flight with its landings and rails */
function flight(g, f, ends = true) {
  const { a, b, u, v, n, start, end } = f, p = (t, s, y) => [a[0] + (b[0] - a[0]) * t - v * s, y, a[2] + (b[2] - a[2]) * t + u * s], h = W / 2, rise = (b[1] - a[1]) / n; // prettier-ignore
  g.ink('concrete', 0xb8b2a4, { age: 0.65 }).solid(false); // one walks on the slope of ramps(): so steep a stair would stop the feet at every step
  if (!g.fine) g.quad(p(0, h, a[1]), p(1, h, b[1]), p(1, -h, b[1]), p(0, -h, a[1]));
  else
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n, y0 = a[1] + k * rise, y1 = y0 + rise; // prettier-ignore
      g.quad(p(t0, -h, y0), p(t0, h, y0), p(t0, h, y1), p(t0, -h, y1)).quad(p(t0, h, y1), p(t1, h, y1), p(t1, -h, y1), p(t0, -h, y1)); // prettier-ignore
    }
  g.solid(true);
  if (g.fine) {
    // cheeks, a hand's breadth higher than the steps
    for (const s of [-1, 1]) {
      const A = [p(0, s * h, a[1] - 1.2), p(1, s * h, b[1] - 1.2), p(1, s * h, b[1] + 0.12), p(0, s * h, a[1] + 0.3)];
      s > 0 ? g.quad(...A) : g.quad(A[1], A[0], A[3], A[2]);
    }
  }
  const flat = (q, y) => { const m = REST + h; g.push().move(q[0], y, q[2]).turn(turnTo(u, v)).box(0, -0.5, 0, W, 0.5, m * 1.4, { under: false }).pop(); }; // prettier-ignore
  g.solid(false);
  if (ends) flat(end, end[1]);
  // where the stair turns the landing reaches along this flight too, or there is a gap at the corner
  flat(start, start[1] - 0.012);
  g.solid(true);
  if (!g.shows(0.06)) return;
  g.ink('metal', 0xc8cac6, { age: 0.5 });
  const m = max(1, round(f.l / 1.9)); // prettier-ignore
  for (const s of [-h + 0.08, h - 0.08]) {
    if (g.fine) for (let i = 0; i <= m; i++) { const y = a[1] + ((b[1] - a[1]) * i) / m; g.tube([[...p(i / m, s, y - 0.1).slice(0, 3), 0.026], [...p(i / m, s, y + 1.02), 0.026]], 4); } // prettier-ignore
    for (const y of [1, 0.55]) g.tube([[...p(0, s, a[1] + y), 0.026], [...p(1, s, b[1] + y), 0.026]], 4); // prettier-ignore
  }
}
/** what one walks on: the slope through the middle of the treads, and landings without edges that would catch a foot */
const ramps = (P, list) =>
  P.bump({
    floors: list.flatMap(({ a, b, u, v, n, start, end }) => {
      const at = (q, s, t, y = 0) => [q[0] - (v * s * W) / 2 + u * t, q[1] + y, q[2] + (u * s * W) / 2 + v * t],
        half = (b[1] - a[1]) / n / 2, r = (REST + W / 2) * 0.7, two = (A, B, C, D) => [[A, B, C], [A, C, D]]; // prettier-ignore
      return [
        ...two(at(a, 1, 0, half), at(a, -1, 0, half), at(b, -1, 0, half), at(b, 1, 0, half)),
        ...[start, end].flatMap((q) => two(at(q, 1, -r), at(q, -1, -r), at(q, -1, r), at(q, 1, r))),
      ];
    }),
  });
/** a tiger of painted cement, sitting up, h to its ears, looking to +z */
function tiger(g, h) {
  const O = 0xd88a2c, B = 0x241c18, C = 0xf0e4cc, ink = (c) => g.ink('plain', c, { age: 0.35 }); // prettier-ignore
  g.at(0, 0, 0, 0, h / 2, (g) => {
    // body from haunch to shoulder in bands
    const spine = [[-0.62, 0.42, 0.44], [-0.5, 0.62, 0.47], [-0.34, 0.82, 0.45], [-0.16, 1.02, 0.42], [0.02, 1.2, 0.39], [0.16, 1.36, 0.34], [0.26, 1.48, 0.27]]; // prettier-ignore
    for (let i = 0; i + 1 < spine.length; i++) {
      const [z0, y0, r0] = spine[i], [z1, y1, r1] = spine[i + 1]; // prettier-ignore
      for (const [s, e, c] of [[0, 0.72, O], [0.72, 1, B]]) ink(c).tube([[0, y0 + (y1 - y0) * s, z0 + (z1 - z0) * s, r0 + (r1 - r0) * s], [0, y0 + (y1 - y0) * e, z0 + (z1 - z0) * e, r0 + (r1 - r0) * e]], 14); // prettier-ignore
    }
    ink(O).ball(0, 0.4, -0.6, 0.44, 0.4, 0.36, 12);
    ink(C).ball(0, 1, 0.24, 0.24, 0.36, 0.2, 10);
    g.both((g) => {
      ink(O).ball(0.32, 0.34, -0.36, 0.22, 0.34, 0.4, 10).tube([[0.2, 1.1, 0.24, 0.17], [0.22, 0.6, 0.36, 0.13], [0.22, 0.12, 0.38, 0.11]], 9); // prettier-ignore
      for (const y of [0.9, 0.7, 0.5]) ink(B).tube([[0.21, y, 0.3, 0.155], [0.21, y - 0.05, 0.31, 0.15]], 9);
      ink(C).ball(0.22, 0.08, 0.46, 0.13, 0.09, 0.18, 8).ball(0.36, 0.08, 0.02, 0.13, 0.09, 0.24, 8);
      ink(O).ball(0.2, 1.98, 0.3, 0.09, 0.12, 0.05, 8);
      ink(B).ball(0.13, 1.76, 0.63, 0.035, 0.04, 0.03, 6);
      ink(C).ball(0.09, 1.6, 0.68, 0.1, 0.08, 0.1, 8);
      if (g.fine) for (const y of [1.72, 1.62, 1.54]) ink(B).ball(0.27, y, 0.42, 0.035, 0.022, 0.1, 5);
    });
    ink(O).ball(0, 1.72, 0.38, 0.29, 0.28, 0.28, 12);
    ink(B).ball(0, 1.67, 0.77, 0.05, 0.035, 0.03, 6).ball(0, 1.95, 0.42, 0.05, 0.05, 0.14, 6);
    ink(O).tube([[0.1, 0.12, -0.9, 0.08], [0.5, 0.09, -0.9, 0.07], [0.7, 0.09, -0.5, 0.07], [0.66, 0.1, -0.1, 0.05]], 7);
    ink(B).ball(0.65, 0.1, -0.04, 0.07, 0.06, 0.11, 6);
  });
} // prettier-ignore
export function* build(P) {
  stone(P);
  if (P.flat) P.part('ground', { solid: false }, (g) => g.ink('lawn', 0x5a7040).flat([[-500, -400], [400, -400], [400, 500], [-500, 500]], COURT - 0.05)); // prettier-ignore
  P.flood(0xffc890, 0.8, 22);
  const near = (L, r) => (x, z) => L.every(([a, b], i) => {
    const q = L[i + 1];
    if (!q) return true;
    const dx = q[0] - a, dz = q[1] - b, t = min(1, max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
    return hypot(x - a - dx * t, z - b - dz * t) > r;
  }); // prettier-ignore
  const off = near(LINE, 3), off2 = near(VALLEY.map(([x, , z]) => [x, z]), 3), free = (x, z) => off(x, z) && off2(x, z) && !(x > -204 && x < -174 && z > -12 && z < 68); // prettier-ignore
  const split = flights.findIndex((f) => f.end[0] < -39); // the cliff carries the lower flights, the horn the others
  const big = { tile: 90, near: 300, close: 38, trees: 8, tall: [6, 12], notch: 0, keep: free };
  yield* karst(P, 'cliff', {
    ...big, cells: [10, 3, 1.8],
    plan: [[45, -14], [44, 40], [38, 66], [22, 78], [18, 108], [34, 124], [34, 166], [14, 182], [2, 206], [-20, 256], [-40, 306], [-84, 316], [-112, 200], [-116, 60], [-104, -40], [-60, -62], [-26, -58], [8, -50], [30, -30]],
    h: 128, foot: 14, seed: 61, lean: 0.06, shoulder: 0.76, round: 0.45, hollow: 1.2,
    peaks: [[-40, 30, 132, 80], [-30, 140, 128, 90], [-60, 250, 104, 80]],
    cuts: [
      // the cave of the tiger behind the hall, and a smaller one
      { pts: [[42, COURT + 3.5, 146, 5.5], [30, COURT + 4, 146, 6.5], [16, COURT + 4, 143, 6], [4, COURT + 3, 140, 4]], rough: 1.2 },
      { pts: [[24, COURT + 2, 92, 3], [10, COURT + 2.4, 92, 3.4], [2, COURT + 2, 96, 2.4]], rough: 0.8 },
    ],
    ways: [{ pts: under(flights.slice(0, split + 1)), w: 4.6, up: 34, down: 40 }, { pts: VALLEY.map(([x, y, z]) => [x, y - 0.95, z]), w: 4.6, up: 34, down: 40 }, { pts: [[60, COURT - 0.1, 146], [14, COURT - 0.1, 143]], w: 9, up: 4, down: 6 }],
  }); // prettier-ignore
  yield* karst(P, 'horn', {
    ...big, cells: [10, 3, 1.8],
    plan: [[-214, -34], [-166, -38], [-120, -30], [-70, -34], [-40, -26], [-34, 8], [-60, 30], [-96, 52], [-130, 74], [-170, 92], [-208, 92], [-232, 60], [-236, 10]],
    h: 262, foot: 88, seed: 67, lean: 0.08, shoulder: 0.66, round: 0.6, hollow: 1.3,
    peaks: [[-190, 26, 276, 100], [-130, 30, 214, 60], [-84, 0, 190, 50]],
    ways: [{ pts: under(flights.slice(split)).map(([x, y, z]) => [x, y - 0.06, z]), w: 4.6, up: 24, down: 60 }, { pts: [[-189, TOP - 1.5, -2], [-189, TOP - 1.5, 58]], w: 10, up: 14, down: 70 }, { pts: [[-189, TOP - 0.7, -4], [-189, TOP - 0.7, 60]], w: 19, up: 14, down: 0 }], // the last only takes away: no rock through the paving
  }); // prettier-ignore
  // ---- the stair in six pieces ----
  ramps(P, flights);
  for (let i = 0; i < flights.length; i += 3)
    P.part('stair ' + i, { near: 170, close: 30 }, (g) => {
      for (const f of flights.slice(i, i + 3)) flight(g, f, f !== flights[flights.length - 1]);
    });
  // every hundredth step has its number; one stops and counts
  P.part('numbers', { near: 60 }, (g) => {
    for (let k = 100; k <= 1200; k += 100) {
      const f = flights.find((f) => k > f.from && k <= f.from + f.n), t = (k - f.from) / f.n, x = f.a[0] + (f.b[0] - f.a[0]) * t - f.v * 0.98, z = f.a[2] + (f.b[2] - f.a[2]) * t + f.u * 0.98, y = f.a[1] + f.h * t; // prettier-ignore
      g.at(x, y, z, turnTo(-f.u, -f.v), 1, (g) => {
        g.ink('metal', 0x8a8c88).box(0, 0, 0, 0.05, 1.3, 0.05);
        g.push().move(0, 1.36, 0.03);
        P.sign(g, ['ขั้นที่ ' + k, k + ' / 1237'], 0.62, 0.34, { back: 0x8a1f1a, ink: 0xf6e6b0 });
        g.pop();
      });
    }
  });
  P.part('foot', { near: 160, close: 12 }, (g) => {
    g.at(48.5, COURT, 72.2, 81, 1, (g) => {
      gate(g, 2.6, 6.6, { kind: 'roof' });
      g.push().move(0, 2.75, 0.45);
      P.sign(g, ['ทางขึ้นยอดเขา ๑,๒๓๗ ขั้น', '1,237 STEPS TO THE TOP'], 3, 0.62, { back: 0x7a1c18, ink: 0xf8e2a0, night: true });
      g.pop();
      g.at(-3.4, 0, 1, 12, 1, (g) => {
        g.ink('metal', 0x7a7c78).both((g) => g.box(0.9, 0, 0, 0.07, 2.2, 0.07));
        g.push().move(0, 0.95, 0.05);
        P.sign(g, ['โปรดแต่งกายสุภาพ', 'Please dress modestly', 'ระวังลิง · Mind the monkeys', 'พกน้ำดื่ม · Carry water'], 1.9, 1.25, { back: 0xf4f0e2, ink: 0x3a2a1c }); // prettier-ignore
        g.pop();
      });
    });
    g.at(56, COURT, 82, 100, 1, (g) => shack(P, g, 'bar', { w: 5, d: 3.4, sign: ['น้ำเย็น', 'COLD WATER'], seed: 5, roof: true }));
    g.at(54.5, COURT, 62, 60, 1, (g) => bench(g, 2)).at(52, COURT, 58, 80, 1, (g) => spiritHouse(g, 2.2));
  });
  // ---- the summit ----
  const T = TOP;
  P.part('terrace', { near: 260, close: 40 }, (g) => {
    const plan = [[-194.5, 61], [-182.6, 61], [-182.6, 42], [-180, 41], [-180, 23.5], [-183.6, 23.5], [-186, -5], [-194, -5], [-195, 23], [-197.5, 23.5], [-197.5, 41], [-194.5, 41.5]]; // prettier-ignore
    g.ink('tiles', 0xb0603c, { p: 0.4, q: 0.015, age: 0.35 }).flat(plan, T);
    g.ink('concrete', 0xc2bcae, { age: 0.6 });
    plan.forEach(([x, z], i) => { const [a, b] = plan[(i + 1) % plan.length]; g.quad([x, T - 1.6, z], [a, T - 1.6, b], [a, T, b], [x, T, z]); }); // prettier-ignore
    g.flat(plan, T - 1.6, { down: true });
    if (g.fine) for (const [x, z] of plan) g.box(x > -189 ? x - 0.6 : x + 0.6, T - 9, max(-4.4, min(60.4, z)), 0.5, 7.4, 0.5);
    // parapet of small columns, open where the stair comes up
    plan.forEach(([x, z], i) => {
      const [a, b] = plan[(i + 1) % plan.length], l = hypot(a - x, b - z), n = max(1, round(l / 2.2)); // prettier-ignore
      if (l < 1) return;
      if (!g.fine) return void g.ink('wash', 0xe0d8c6, { glow: 0.8 }).quad([x, T, z], [a, T, b], [a, T + 1, b], [x, T + 1, z]);
      for (let k = 0; k < n; k++) {
        const s = k / n, e = (k + 1) / n, p = (t) => [x + (a - x) * t, z + (b - z) * t], m = p((s + e) / 2); // prettier-ignore
        if (hypot(m[0] + 181.3, m[1] - 42) < 2.2) continue;
        g.at(m[0], T, m[1], turnTo(a - x, b - z), 1, (g) => {
          const w = l / n;
          g.ink('wash', 0xf0e8d6, { age: 0.4, glow: 0.8 }).box(0, 0.86, 0, 0.2, 0.14, w).box(0, 0, 0, 0.18, 0.1, w);
          if (g.fine) for (let q = 0; q < 6; q++) g.box(0, 0.1, (-0.5 + (q + 0.5) / 6) * w, 0.09, 0.76, 0.12); else g.box(0, 0.1, 0, 0.06, 0.76, w); // prettier-ignore
          g.box(0, 0, -w / 2, 0.26, 1.12, 0.26);
        });
      }
    });
  }); // prettier-ignore
  P.part('image', { near: 420, close: 45 }, (g) => {
    g.at(-190.8, T, 32.2, 90, 1, (g) => {
      g.ink('marble', 0xe6ded0, { age: 0.2 }).box(0, 0, 0, 9.6, 0.5, 8.6).box(0, 0.5, 0, 8.8, 0.4, 7.8);
      g.at(0, 0.9, -0.2, 0, 1, (g) => throne(g, 8, 6.4, 1.5));
      g.at(0, 2.4, -0.2, 0, 1, (g) => buddha(g, 7.2, { pose: 'earth', skin: 'gold', manner: 'sukhothai', o: { glow: 1 } }));
      g.at(0, 0.5, 4.4, 0, 1, (g) => {
        g.ink('lacquer', 0x7a1c18).box(0, 0, 0, 3.4, 0.9, 0.9);
        g.push().move(0, 0.9, 0);
        offerings(g, 3.2);
        g.pop();
      });
    });
  });
  P.part('chedi', { near: 380, close: 40 }, (g) => {
    g.at(-189.6, T, 8, 0, 1, (g) => {
      g.ink('marble', 0xe6ded0, { age: 0.2 }).box(0, 0, 0, 7.2, 0.6, 7.2);
      g.move(0, 0.6, 0);
      chedi(g, 12.5, { skin: 'gold', foot: 0.48, base: 'indented', ringCount: 14 });
    });
    if (g.fine) g.at(-190, T, -1.6, 90, 1, (g) => bells(g, 5, { gap: 1, h: 1.9 }));
  });
  P.part('footprint', { near: 260, close: 12 }, (g) => {
    g.at(-189.4, T, 53.5, 90, 1, (g) => {
      sala(g, { w: 5.4, l: 6, floor: 0.4, wall: 3, bays: 2, roof: { laps: 1 } });
      // the print: a long shallow basin with the wheel in its middle
      g.push().move(0, 0.4, -0.4).ink('marble', 0xdcd2c0).box(0, 0, 0, 1.5, 0.55, 2.5);
      g.ink('bronze', undefined, { glow: 0.6 }).box(0, 0.55, 0, 1.2, 0.05, 2.2);
      g.ink('gold').push().move(0, 0.6, 0).round([[0.32, 0], [0.32, 0.03], [0.22, 0.03], [0.2, 0.01], [0.08, 0.01], [0.06, 0.04], [0, 0.04]], 20).pop(); // prettier-ignore
      if (g.fine) for (let i = 0; i < 5; i++) g.box(-0.42 + i * 0.21, 0.6, -0.94, 0.16, 0.02, 0.24);
      g.pop();
    });
    g.at(-184, T, 58.6, 180, 1, (g) => bench(g, 2)).at(-192.6, T, 59.8, 180, 1, (g) => bench(g, 2));
    // the tap where everybody drinks
    g.at(-184.4, T, 45.4, 90, 1, (g) => {
      g.ink('tiles', 0x9fc0c8, { p: 0.15, q: 0.01 }).box(0, 0, 0, 1.8, 0.85, 0.6);
      g.ink('steel').box(0, 0.85, -0.2, 1.8, 0.5, 0.06);
      if (g.fine)
        for (const x of [-0.6, 0, 0.6])
          g.tube(
            [
              [x, 1.2, -0.16, 0.025],
              [x, 1.2, 0.06, 0.025],
              [x, 1.1, 0.08, 0.02],
            ],
            5,
          );
    });
  });
  P.flood(0xffc878, 1, 14);
  // ---- the hall before the cave ----
  P.part('cave hall', { near: 240, close: 12 }, (g) => {
    g.at(55, COURT, 147.4, 81, 1, (g) => {
      hall(g, { style: 'central', w: 25, l: 32, floor: 0.6, wall: 5, bays: 6, porch: [1, 0], aisles: 2, open: 'half', steps: 6, windows: false, doors: false, roof: { laps: 3, h: 8.5, front: 1, back: 1, age: 0.4 }, altar: false, floorMat: ['marble', 0xd6d0c4, {}], P }); // prettier-ignore
    });
    if (g.fine) for (const [z, t] of [[134.5, 74], [161, 90]]) g.at(79.5, COURT, z, t, 1, (g) => { g.ink('wash', 0xe8dcc0, { age: 0.4 }).box(0, 0, 0, 2, 0.9, 2.6); g.push().move(0, 0.9, 0); tiger(g, 2.2); g.pop(); }); // prettier-ignore
    g.at(82, COURT, 142, 81, 1, (g) => {
      g.ink('teak', 0x5a2c18, { age: 0.3 }).both((g) => g.box(1.7, 0, 0, 0.16, 2.6, 0.16));
      g.push().move(0, 1.1, 0.05);
      P.sign(g, ['วัดถ้ำเสือวิปัสสนา', 'WAT THAM SUEA'], 3.3, 1.2, { back: 0x5a2414, ink: 0xf4d890, night: true });
      g.pop();
    });
  }); // prettier-ignore
  P.part('cave', { near: 90, close: 24 }, (g) => {
    if (!g.fine) return; // nobody sees it from outside
    g.at(15, COURT, 143, 84, 1, (g) => {
      g.ink('lacquer', 0x7a1c18, { age: 0.2 }).box(0, 0, -2, 7, 0.8, 4).box(0, 0.8, -2.8, 5, 0.7, 2.4);
      g.at(0, 1.5, -3, 0, 1, (g) => buddha(g, 2.2, { pose: 'earth' }));
      g.both((g) => g.at(2.3, 0.8, -1.4, 0, 1, (g) => buddha(g, 1, { pose: 'meditation' })).at(3, 0.8, -2.6, 0, 1, (g) => buddha(g, 1.2, { pose: 'earth', skin: 'bronze' }))); // prettier-ignore
      g.push().move(0, 0.8, -0.4);
      offerings(g, 4);
      g.pop();
      g.at(4.6, 0, 2.4, -30, 1, (g) => tiger(g, 1.3));
    });
  });
  P.lamp(18, COURT + 5, 144, 0.7, 0xffd8a0);
  P.lamp(34, COURT + 6, 146, 0.5, 0xffd8a0);
  P.lamp(55, COURT + 5, 147, 0.8, 0xffe0b0);
  // ---- the pagoda in the court: two storeys with eight sides, terrace over terrace, a white bell and gold above ----
  P.part('pagoda', { near: 420, close: 40 }, function* (g) {
    g.push().move(107.5, COURT, 245.5).turn(21);
    const R = [58, 44], H = [9.5, 7.5], white = { age: 0.2, glow: 0.9 }; // prettier-ignore
    let y = 0;
    for (const k of [0, 1]) {
      const w = R[k], h = H[k], face = w * Math.tan(PI / 8), body = w - 7; // prettier-ignore
      g.push().move(0, y, 0);
      g.ink('marble', 0xddd6c8, { age: 0.25 }).courses(octagon(w - 1.6), lotus(1.1, 0.7));
      g.ink('tiles', 0xc8b89a, { p: 0.6, q: 0.015 }).flat(octagon(w - 1.7), 1.1);
      g.ink('wash', undefined, white).courses(octagon(body), [[0, 1.1], [0, h - 1.2], [1.1, h - 0.9], [1.4, h - 0.3], [1.1, h]]); // prettier-ignore
      g.ink('gold', undefined, { age: 0.2 }).courses(octagon(body), [
        [1.42, h - 0.72],
        [1.5, h - 0.6],
        [1.42, h - 0.48],
      ]);
      g.ink('tiles', 0xc8b89a, { p: 0.6, q: 0.015 }).flat(octagon(body + 2.2), h);
      for (let i = 0; i < 8; i++)
        g.at(0, 0, 0, i * 45, 1, (g) => {
          g.move(0, 1.1, w / 2 - 0.9);
          const n = k ? 4 : 5, f = face - 1.6; // prettier-ignore
          // a parapet with pots of gold, doors in every other side, windows between pilasters
          g.ink('wash', undefined, white);
          const door = i % 2 === 0;
          for (const s of door ? [-1, 1] : [0]) { const l = door ? f / 2 - 2 : f; g.box(s * (f / 4 + 1), 0, 0, l, 1, 0.24); } // prettier-ignore
          if (g.fine) g.ink('gold', undefined, { age: 0.2 }).both((g) => g.round([[0.16, 1], [0.28, 1.25], [0.2, 1.5], [0.06, 1.75], [0, 2]], 8, { at: 0 })); // prettier-ignore
          g.move(0, 0, -2.6);
          const bf = body * Math.tan(PI / 8);
          for (let q = 0; q <= n; q++) g.ink('wash', undefined, white).box((q / n - 0.5) * (bf - 1), 0, 0, 0.7, h - 2.3, 0.5);
          for (let q = 0; q < n; q++) {
            const x = ((q + 0.5) / n - 0.5) * (bf - 1), mid = door && (n % 2 ? q === (n - 1) / 2 : false), t = mid ? 4.4 : 3, a = 0.62 * ((bf - 1) / n - 0.7); // prettier-ignore
            g.ink('niche' in {} ? 'wash' : 'glass', 0x2a2018, { p: 0.6 }).box(x, mid ? 0 : 1.1, -0.02, a, t, 0.1);
            g.ink('gold', undefined, { age: 0.25 }).tri([x - a * 0.75, (mid ? 0 : 1.1) + t, 0.1], [x + a * 0.75, (mid ? 0 : 1.1) + t, 0.1], [x, (mid ? 0 : 1.1) + t + a * 0.9, 0.1]); // prettier-ignore
          }
        });
      // stairs on the four doors; the small chedis on every corner above are copies
      g.pop();
      y += h;
      yield;
    }
    for (let i = 0; i < 4; i++) g.at(0, 0, 0, i * 90, 1, (g) => { g.ink('granite', undefined, { age: 0.3 }); for (let s = 0; s < 7; s++) g.box(0, 0, 28 + (6 - s) * 0.34, 5, 0.157 * (s + 1), 0.36); }); // prettier-ignore
    g.move(0, y, 0);
    chedi(g, 45, { skin: (g, where) => (['spire', 'tip', 'petal', 'neck'].includes(where) ? g.ink(where === 'petal' ? 'petal' : 'gold', undefined, { age: 0.2, glow: 1 }) : g.ink('wash', undefined, { age: 0.2, glow: 1 })), foot: 0.74, base: 'octagon', terraces: 0, ringCount: 20 }); // prettier-ignore
    g.pop();
  });
  // a small chedi on every corner above: sixteen of one model, in the part itself they were three quarters of its triangles
  // (base: the floodlights stand in the court, not at the foot of each)
  const corners = [];
  for (const k of [0, 1])
    for (let i = 0; i < 8; i++) {
      const t = ((21 + i * 45 + 22.5) * PI) / 180, r = ([58, 44][k] - 7) / 2 / cos(PI / 8) - 1.4; // prettier-ignore
      corners.push([107.5 + r * sin(t), COURT + (k ? 17 : 9.5), 245.5 + r * cos(t), 21 + i * 45 + 22.5, k ? 6.5 / 7.5 : 1]);
    }
  P.copies('corner chedis', { near: 130, close: 30, far: 900, solid: true }, (g) => chedi(g.base(-11), 7.5, { skin: 'wash', foot: 0.34, base: 'octagon', o: { age: 0.2, glow: 0.9 }, ringCount: 8 }), corners); // prettier-ignore
  P.part('court wall', { near: 240 }, (g) => {
    const w = [[143, 266], [128, 303], [43, 268], [78, 182], [164, 217], [148, 254]]; // prettier-ignore
    precinct(P, g, w, {
      h: 1.7,
      posts: 4.6,
      close: true,
      coping: 'tile',
      gaps: [
        [78, 83],
        [166, 171],
        [220, 225],
      ],
      ink: { age: 0.35 },
    });
  });
  P.part('ways', { near: 220, solid: false }, (g) => {
    if (P.flat) g.push().move(0, COURT, 0);
    P.path(
      g,
      [
        [-10, 316],
        [20, 210],
        [40, 172],
        [84, 168],
        [90, 120],
        [56, 100],
        [51, 70],
      ],
      6,
      { mat: 'slabs', smooth: 2, colour: 0xa8a294 },
    );
    P.path(
      g,
      [
        [88, 168],
        [122, 200],
        [107, 245],
      ],
      5,
      { mat: 'slabs' },
    );
    P.path(
      g,
      [
        [50, 66],
        [46, 30],
        [42, 24],
      ],
      2.4,
      { mat: 'slabs' },
    );
    if (P.flat) g.pop();
    if (P.flat) return;
    // the valley behind the wall, where the monks live under old trees
    P.path(g, [[-26, -47], [-48, -55], [-107, -77], [-145, -94], [-151, -110], [-143, -152], [-143, -176], [-147, -196], [-74, -198], [-36, -218], [-18, -215], [12, -182], [-4, -134], [-34, -98], [-48, -55]], 1.6, { mat: 'concrete', smooth: 2 }); // prettier-ignore
  });
  const down = VALLEY.slice(1).map((b, i) => {
    const a = VALLEY[i], l = hypot(b[0] - a[0], b[2] - a[2]), u = (b[0] - a[0]) / l, v = (b[2] - a[2]) / l; // prettier-ignore
    return { a, b, u, v, l, n: max(2, round(Math.abs(b[1] - a[1]) / 0.2)), start: a, end: b };
  });
  ramps(P, down);
  P.part('valley stair', { near: 140 }, (g) => down.forEach((f) => flight(g, f)));
  P.part('huts', { near: 160 }, (g) => {
    if (P.flat) return;
    [[-60, -90, 30], [-90, -120, 80], [-20, -120, 200], [-110, -170, 120], [-50, -180, 10], [-10, -160, 250]].forEach(([x, z, t], i) => g.at(x, P.ground(x, z), z, t, 1, (g) => stilt(g, { w: 3.4, l: 4.4, h: 1.2, seed: 60 + i }))); // prettier-ignore
  });
  for (const [x, z, h] of [[-15.5, -231, 38], [-209.7, -287, 40], [-70, -150, 32], [-120, -130, 30], [-30, -160, 34], [0, -150, 28]]) P.tree('fig', x, z, h, { lamp: 0 }); // prettier-ignore
  for (const [x, z, h] of [[96, 176, 14], [66, 190, 12], [150, 200, 13], [84, 104, 13], [98, 130, 12]]) P.tree('bodhi', x, z, h, { y: P.flat ? COURT : undefined, roots: true }); // prettier-ignore
  const posts = [[60, 78], [62, 106], [84, 160], [34, 184], [20, 220], [4, 262], [120, 196]]; // prettier-ignore
  // where the macaques of the temple sit, round the foot of the stair; they find the floor themselves
  [[51.5, 67], [45.6, 70.4], [49, 78], [53, 86.5], [58.5, 78], [60, 66], [50.5, 61], [55, 55], [62, 84], [57, 92], [64, 74], [47.6, 65]].forEach(([x, z], i) =>
    P.point({ id: `perch-${i}`, name: '', local: '', x, y: 0, z, r: 0.6, kind: 'perch' }),
  ); // prettier-ignore
  P.copies('lamps', { near: 60, far: 400 }, (g) => lampPost(g, 4, { style: 'globe' }), posts.map(([x, z]) => [x, COURT, z, 0])); // prettier-ignore
  for (const [x, z] of posts) P.lamp(x, COURT + 4, z, 0.5);
  for (const f of flights.filter((_, i) => i % 3 === 2)) P.lamp(f.end[0], f.end[1] + 2.6, f.end[2], 0.3, 0xffe4b8);
  for (const [x, z] of [
    [-184, 26],
    [-184, 50],
    [-192, 2],
  ])
    P.lamp(x, T + 3, z, 0.4, 0xffe0b0);
  // ---- life ----
  P.crowd(56, 74, 8, 4, { y: COURT });
  P.crowd(88, 147, 10, 6, { y: COURT });
  P.crowd(-184.5, 33, 8, 3, { y: T, turn: 270 });
  P.crowd(-187.5, 57.6, 5, 2, { y: T });
  P.crowd(-185, 20, 4, 2, { y: T });
  P.walk(
    [
      [-10, 316],
      [20, 210],
      [40, 172],
      [84, 168],
      [90, 120],
      [56, 100],
      [51, 70],
    ].map(([x, z]) => [x, COURT, z]),
    { width: 4, perMetre: 0.06 },
  );
  P.walk(flights.flatMap((f) => [f.a, f.b]), { width: 1, perMetre: 0.08 }); // prettier-ignore
  P.sound('bell', -190, T + 2, -1, { r: 50 });
  P.sound('birds', -60, 120, -120, { r: 160 });
  P.sound('birds', -150, 230, 40, { r: 120 });
  P.point({ id: 'top', name: 'The golden image on the peak', local: 'ยอดเขาวัดถ้ำเสือ', x: -183.4, y: T, z: 32, r: 6, kind: 'temple', about: 'Shoes off, breath back. On clear days one sees the towers of Krabi one behind the other as far as the sea, and the islands beyond.' }); // prettier-ignore
  P.point({ id: 'foot', name: '1,237 steps', local: 'บันได ๑,๒๓๗ ขั้น', x: 51, y: COURT, z: 72.6, r: 4, kind: 'path', about: 'Some rise more than thirty centimetres. Go early or towards evening, and hold on to your bag: the monkeys know zips.' }); // prettier-ignore
  P.point({ id: 'cave', name: "The tiger's cave", local: 'ถ้ำเสือ', x: 40, y: COURT, z: 146.4, r: 6, kind: 'cave', about: 'A hall in front, the cave behind it. The name is told in two ways: a tiger lived here, or it is for the print of a paw in the stone.' }); // prettier-ignore
  P.point({ id: 'pagoda', name: 'The great pagoda', local: 'พระมหาธาตุเจดีย์', x: 122, y: COURT, z: 206, r: 6, kind: 'temple', about: 'New, white and gold, and with eight sides.' }); // prettier-ignore
}

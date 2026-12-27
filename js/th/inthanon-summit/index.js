// The summit of Doi Inthanon and the boardwalk of Ang Ka. The plan comes from the open map: the loop of the boardwalk, its way in, the stairs to the
// top, the visitor house, the temperature board, the car park along the road. Height: Wikipedia; length of the trail and its plants (sphagnum, ferns,
// red rhododendron): articles on the trail. The houses, the look of the signs and the small chedi are guessed.
import { cabin } from '../inthanon/cabin.js';
import { lanna } from '../kit/chedi.js';
import { bench, lampPost } from '../kit/parts.js';
import { COPY } from '../kit/mats.js';
import { square, step } from '../kit/outline.js';
export { place } from './place.js';
const { sin, cos, max, min, round, hypot, atan2, PI } = Math;
const DEG = 180 / PI;
const LOOP = [[-88.4, -53.7], [-92.4, -61.8], [-95.5, -79.3], [-97, -88.2], [-97.9, -93.7], [-103.3, -103], [-122, -112.1], [-138.7, -109.3], [-162.2, -104.4], [-183.1, -91.4], [-189, -79.6], [-189.9, -77.9], [-188.1, -69.5], [-177.7, -46.7], [-168.5, -48.5], [-148.9, -47.7], [-124.8, -52], [-104.4, -55.1], [-88.4, -53.7]]; // prettier-ignore
const WAY_IN = [[-35.5, -17.4], [-42, -21.6], [-55.6, -20.4], [-67.7, -22.9], [-80.7, -22.7], [-82.1, -40.7], [-88.4, -53.7]]; // prettier-ignore
const SPUR = [[-97, -88.2], [-109.7, -84.7], [-128, -88]]; // prettier-ignore
const TOP = [[5.7, -1.1], [20.1, -5.2], [41, -11.3], [52.6, -25.3], [58.3, -30.2], [65.4, -32], [76.1, -41], [80, -46]]; // prettier-ignore

// points every so many metres along a line
function walked(line, every) {
  const out = [[...line[0], 0]];
  let run = 0;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / every)); // prettier-ignore
    for (let k = 1; k <= n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, run + (l * k) / n]);
    run += l;
  }
  return out;
}
/** the height of a boardwalk along its points: an even line over the hollows, never less than lift over the ground */
function decked(P, pts, lift, ring) {
  const n = pts.length, G = pts.map(([x, z]) => P.ground(x, z)), at = (A, i) => A[ring ? (i + n) % n : max(0, min(n - 1, i))]; // prettier-ignore
  const mean = (A, r) => A.map((_, i) => { let s = 0; for (let k = -r; k <= r; k++) s += at(A, i + k); return s / (2 * r + 1); }); // prettier-ignore
  let Y = mean(G, 5);
  const short = Y.map((y, i) => max(0, G[i] - y)), need = short.map((_, i) => max(...[-3, -2, -1, 0, 1, 2, 3].map((k) => at(short, i + k)))); // prettier-ignore
  Y = mean(Y.map((y, i) => y + need[i]), 2); // prettier-ignore
  return pts.map(([x, z], i) => [x, max(Y[i], G[i]) + lift, z]);
}
// how far a point is from the middle of the nearest of all these ways
const off = (x, z) => {
  let d = 1e9;
  for (const way of [LOOP, SPUR, WAY_IN])
    for (let i = 1; i < way.length; i++) {
      const [a, b] = [way[i - 1], way[i]], u = b[0] - a[0], v = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v))); // prettier-ignore
      d = min(d, hypot(x - a[0] - u * t, z - a[1] - v * t));
    }
  return d;
};
/** planks on posts with a rail on both sides, along points [x, y, z]; where another way comes in the rail is open */
function boardwalk(P, g, pts, w = 1.5) {
  const side = pts.map((p, i) => {
    const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], l = hypot(b[0] - a[0], b[2] - a[2]) || 1; // prettier-ignore
    return [-(b[2] - a[2]) / l, (b[0] - a[0]) / l];
  });
  const on = (i, s, up) => [pts[i][0] + side[i][0] * s, pts[i][1] + up, pts[i][2] + side[i][1] * s];
  let run = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const l = hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][2] - pts[i][2]);
    g.ink('teak', 0x8a7a62, { age: 0.75, q: 0 });
    g.quad(on(i, w / 2, 0), on(i + 1, w / 2, 0), on(i + 1, -w / 2, 0), on(i, -w / 2, 0), { U: [[run, 0], [run + l, 0], [run + l, w], [run, w]] }); // prettier-ignore
    run += l;
    g.ink('teak', 0x6e604c, { age: 0.8, q: 1 });
    for (const s of [w / 2, -w / 2]) {
      const A = on(i, s, 0), B = on(i + 1, s, 0), open = [0, 0.25, 0.5, 0.75, 1].some((t) => off(A[0] + (B[0] - A[0]) * t, A[2] + (B[2] - A[2]) * t) < w * 0.4); // prettier-ignore
      if (open) {
        g.quad([A[0], A[1] - 0.2, A[2]], [B[0], B[1] - 0.2, B[2]], B, A);
        continue;
      }
      if (!g.fine) {
        g.quad([A[0], A[1] - 0.2, A[2]], [B[0], B[1] - 0.2, B[2]], B, A).quad([A[0], A[1] + 0.82, A[2]], [B[0], B[1] + 0.82, B[2]], [B[0], B[1] + 0.94, B[2]], [A[0], A[1] + 0.94, A[2]]); // prettier-ignore
        continue;
      }
      g.beam([A[0], A[1] - 0.12, A[2]], [B[0], B[1] - 0.12, B[2]], 0.09, 0.2);
      g.beam([A[0], A[1] + 0.92, A[2]], [B[0], B[1] + 0.92, B[2]], 0.12, 0.08).beam([A[0], A[1] + 0.48, A[2]], [B[0], B[1] + 0.48, B[2]], 0.05, 0.1); // prettier-ignore
      const y = P.ground(A[0], A[2]) - 0.3;
      g.box(A[0], y, A[2], 0.12, A[1] + 0.94 - y, 0.12);
    }
  }
}
/** steps of logs and earth up a slope along points [x, z] */
function logs(P, g, line, w) {
  const pts = walked(line, 0.42);
  g.ink('gravel', 0x8a7860, { age: 0.5 });
  let y = P.ground(pts[0][0], pts[0][1]) + 0.05;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), u = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], c = P.ground(b[0], b[1]) + 0.06; // prettier-ignore
    const e = Math.abs(c - y) > 0.12 ? c : y, p = (q, s, h) => [q[0] + (u[0] * s * w) / 2, h, q[1] + (u[1] * s * w) / 2]; // prettier-ignore
    g.ink('gravel', 0x8a7860, { age: 0.5 }).quad(p(a, 1, e), p(b, 1, e), p(b, -1, e), p(a, -1, e));
    if (e !== y && g.fine) g.ink('bark', 0x6a563c, { age: 0.5 }).beam(p(a, 1.06, max(e, y) - 0.08), p(a, -1.06, max(e, y) - 0.08), 0.16, 0.2); // prettier-ignore
    y = e;
  }
}
// ---- the wood ----
// a loose bunch of leaves round x, y, z: n pointed leaves that stand outward from its middle and hang a little, the upper ones lighter
function spray(g, x, y, z, r, h, n, tints, l = 0.3) {
  for (let i = 0; i < n; i++) {
    const v = 1 - (1.6 * (i + 0.5)) / n, a = i * 2.39996, s = Math.sqrt(1 - v * v), d = 0.55 + ((i * 7) % 5) * 0.11; // prettier-ignore
    const c = cos(a), e = sin(a), X = x + c * s * r * d, Y = y + v * h * d, Z = z + e * s * r * d, w = l * 0.2; // prettier-ignore
    const m = l * 0.45, dip = 0.12 - ((i * 3) % 4) * 0.09, k = s * 0.6 + 0.4; // prettier-ignore
    if (i % 8 === 0) g.ink('leaf', tints[((i / 8) | 0) % tints.length]);
    g.quad([X, Y, Z], [X + c * m * k + e * w, Y + l * dip + v * 0.08, Z + e * m * k - c * w], [X + c * l * k, Y + l * (dip * 2 - 0.25) + v * 0.12, Z + e * l * k], [X + c * m * k - e * w, Y + l * dip + v * 0.08, Z + e * m * k + c * w]); // prettier-ignore
  }
}
// an old tree furred with moss; its crown goes up into the leaves of the taller trees round it
function mossy(g, k) {
  const h = [5.6, 6.8, 4.8][k], r = [0.26, 0.32, 0.2][k], lean = [0.5, -0.4, 0.9][k], q = (i) => ((i * 7 + k * 5) % 11) / 11; // prettier-ignore
  g.ink('bark', 0x56603a, { age: 0.8 });
  const T = [[0, -0.4, 0, r * 1.9], [0.04, 0.35, 0, r * 1.2], [lean * 0.35, h * 0.4, 0.15, r], [lean * 0.6, h * 0.7, -0.1, r * 0.75], [lean, h, 0.2, r * 0.35]]; // prettier-ignore
  g.tube(T, g.sides(8, 4), { smooth: g.fine ? 3 : 1 });
  const limbs = [];
  for (let i = 0; i < 6; i++) {
    const a = i * 2.2 + k, t = 0.38 + i * 0.1, x = lean * t * 0.9, y = h * t, l = 1.5 + q(i) * 1.4; // prettier-ignore
    const E = [x + cos(a) * l, y + 0.7 + q(i + 3) * 0.9, sin(a) * l], M = [x + cos(a) * l * 0.5, y + 0.18, sin(a) * l * 0.5]; // prettier-ignore
    limbs.push([M, E, a]);
    if (g.fine)
      g.tube(
        [
          [x, y, 0, r * 0.5],
          [...M, r * 0.36],
          [...E, r * 0.14],
        ],
        5,
        { smooth: 2 },
      );
  }
  for (const [, E] of limbs) spray(g, ...E, 1.05, 0.6, g.close ? 88 : g.fine ? 44 : 9, [0x476a2a, 0x3c5c28, 0x5b7a34], g.close ? 0.3 : g.fine ? 0.42 : 0.95); // prettier-ignore
  if (!g.fine) return;
  // cushions of moss and tufts of fern along trunk and limbs, beards of lichen under them
  for (let i = 0; i < 16; i++) {
    const t = 0.02 + i * 0.048, a = i * 2.4 + k, c = Math.min(3, ((t * h) / (h * 0.36)) | 0), o = r * (0.95 - t * 0.5) * 0.8, s = r * (0.35 + 0.35 * q(i)); // prettier-ignore
    const p = T[c + 1], n = T[Math.min(4, c + 2)], f = Math.max(0, Math.min(1, (t * h - p[1]) / (n[1] - p[1] || 1))); // prettier-ignore
    g.ink('lawn', [0x4a5c26, 0x5a6c2c, 0x3f5224][i % 3]);
    g.ball(p[0] + (n[0] - p[0]) * f + cos(a) * o, t * h, p[2] + (n[2] - p[2]) * f + sin(a) * o, s, s * (0.9 + q(i + 4)), s, 5);
  }
  for (const [M, E, a] of limbs) {
    g.ink('lawn', 0x55682a).ball(M[0], M[1] + r * 0.2, M[2], 0.34, 0.09, 0.2, 6);
    g.ink('leaf', 0x7d8c4a);
    for (let i = 0; i < 4; i++) { const t = 0.2 + i * 0.22, x = M[0] + (E[0] - M[0]) * t, y = M[1] + (E[1] - M[1]) * t, z = M[2] + (E[2] - M[2]) * t; g.tri([x - 0.08, y, z], [x + 0.08, y, z], [x + 0.02, y - 0.45 - q(i) * 0.4, z]); } // prettier-ignore
    frond(g.push().move(M[0], M[1] + 0.1, M[2]).turn(-a * DEG), 0.5, 5); // prettier-ignore
    g.pop();
  }
}
// a fern: n fronds that arch out and down
function frond(g, l, n = 9) {
  g.ink('plain', 0x4c7a2a, { age: 0.2 });
  for (let i = 0; i < n; i++)
    g.at(0, 0, 0, (i * 360) / n + i * 11, 0.8 + ((i * 3) % 4) * 0.1, (g) => {
      const w = l * 0.13, a = [[0, 0.02], [l * 0.45, l * 0.52], [l * 0.85, l * 0.5], [l * 1.15, l * 0.18]]; // prettier-ignore
      for (let k = 0; k < 3; k++) { const [p, q] = [a[k], a[k + 1]], u = w * [0.4, 1, 0.8][k], v = w * [1, 0.8, 0.05][k]; g.quad([p[0], p[1], u], [q[0], q[1], v], [q[0], q[1], -v], [p[0], p[1], -u]); } // prettier-ignore
    });
}
// a rhododendron: a small crooked tree with trusses of red flowers
function rhododendron(g) {
  g.ink('bark', 0x6a5a44, { age: 0.6 });
  for (const [x, z] of [[0.5, 0.2], [-0.4, 0.4], [0, -0.5]]) g.tube([[0, -0.2, 0, 0.13], [x * 0.7, 0.9, z * 0.7, 0.09], [x * 1.6, 2, z * 1.6, 0.04]], g.sides(6, 3), { smooth: 2 }); // prettier-ignore
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, d = 0.35 + (i % 3) * 0.45, x = cos(a) * d, z = sin(a) * d, y = 2.3 - d * 0.35 + (i % 2) * 0.3; // prettier-ignore
    spray(
      g,
      x,
      y,
      z,
      0.62,
      0.36,
      g.close ? 64 : g.fine ? 32 : 10,
      [0x3f5f2c, 0x34522a, 0x4d6c34],
      g.close ? 0.2 : g.fine ? 0.28 : 0.5,
    );
    if (g.fine) for (let k = 0; k < 4; k++) g.ink('petal', 0xc4182c, { p: 1, glow: 0.4 }).ball(x + cos(k * 1.9 + i) * 0.4, y + 0.27 - (k % 2) * 0.12, z + sin(k * 1.9 + i) * 0.4, 0.13, 0.11, 0.13, 5); // prettier-ignore
  }
}

export function build(P) {
  const ring = decked(P, walked(LOOP, 1.5), 0.45, true);
  // the boardwalk in four stretches, so that only the nearest is drawn in full
  for (let k = 0; k < 4; k++) {
    const n = ring.length - 1, a = round((n * k) / 4), b = round((n * (k + 1)) / 4); // prettier-ignore
    P.part('boardwalk ' + (k + 1), { near: 90 }, (g) => boardwalk(P, g, ring.slice(a, b + 1)));
  }
  const spur = decked(P, walked(SPUR, 1.5), 0.45); // prettier-ignore
  const joint = ring.reduce((m, p) => (hypot(p[0] + 97, p[2] + 88.2) < hypot(m[0] + 97, m[2] + 88.2) ? p : m))[1]; // height of the loop where the spur leaves it
  for (let i = 0; i < 9 && i < spur.length; i++) spur[i][1] = max(P.ground(spur[i][0], spur[i][2]) + 0.3, joint + (spur[i][1] - joint) * (i / 9)); // prettier-ignore
  P.part('lookout over the bog', { near: 90 }, (g) => {
    boardwalk(P, g, spur);
    const [x, y, z] = spur[spur.length - 1];
    g.ink('teak', 0x8a7a62, { age: 0.75 }).box(x - 1, y - 0.12, z, 3.4, 0.12, 3.4, { under: true });
    for (const s of [1, -1])
      g.box(x - 1, y + 0.86, z + s * 1.6, 3.3, 0.1, 0.12, { under: true }).box(x - 1, y + 0.45, z + s * 1.6, 3.3, 0.1, 0.05, {
        under: true,
      });
    g.box(x - 2.6, y + 0.86, z, 0.12, 0.1, 3.3, { under: true }).box(x - 2.6, y + 0.45, z, 0.05, 0.1, 3.3, { under: true });
    for (const s of [1, -1]) for (const t of [1, -1]) g.box(x - 1 + s * 1.6, y - 2, z + t * 1.6, 0.14, 2.95, 0.14);
  });
  P.part('ways', { near: 120, solid: true }, (g) => {
    logs(P, g, TOP, 2.2);
    logs(P, g, WAY_IN, 1.8);
    logs(P, g, [[-1, 4.7], [-7, 1.8], [-14.4, -9.9], [-7, -20.2]], 2); // prettier-ignore
    logs(P, g, [[80, -58], [70, -72], [71.4, -86.2]], 1.8); // prettier-ignore
  });
  // ---- the summit ----
  P.part('top', { near: 200 }, (g) => {
    const y = 1.8;
    P.paving(g, [[73, -58], [73, -46], [88, -46], [88, -58]], { mat: 'gravel', colour: 0x8a7a64, lift: 0.05 }); // prettier-ignore
    // the sign everybody wants to stand beside
    g.push().move(80.5, y, -56.4);
    g.ink('rock', 0x7a766c, { p: 0.2 }).courses(square(4.6, 1), step(0.5, 0.15));
    g.ink('bark', 0x5a4632, { age: 0.6 });
    for (const s of [1, -1]) g.push().move(s * 2, 0, 0).round([[0.2, 0], [0.17, 2.9], [0, 3]], 9).pop(); // prettier-ignore
    g.ink('teak', 0x6e4a2c, { age: 0.4 }).box(0, 0.95, 0, 4, 1.7, 0.14, { under: true });
    g.at(0, 1, 0.08, 0, 1, (g) =>
      P.sign(g, ['สูงสุดแดนสยาม', 'THE HIGHEST SPOT IN THAILAND', '2,565.3341 m'], 3.8, 1.6, { back: 0x4a2e1a, ink: 0xf2e2b0 }),
    );
    g.pop();
    // a small old chedi among the trees, with a fence round it
    g.push().move(75, y, -50.4);
    lanna(g, 4.6, { skin: 'wash', foot: 0.5, o: { age: 0.45 } });
    g.ink('wash', 0xe8e4d8, { age: 0.5 });
    for (const [x, z, l, w] of [[0, 1.9, 3.9, 0.12], [0, -1.9, 3.9, 0.12], [1.9, 0, 0.12, 3.9], [-1.9, 0, 0.12, 3.9]]) g.box(x, 0, z, l, 0.6, w); // prettier-ignore
    g.pop();
  });
  // ---- houses by the road ----
  P.part('houses', { near: 180 }, (g) => {
    g.at(1.6, 0, 6.4, 45, 1, (g) => cabin(g, 8, 11, 3.2));
    g.at(-20.4, -0.6, 10.4, 35, 1, (g) => cabin(g, 6.4, 12, 3, { colour: 0x4a5a44 }));
    // the shelter where the trail begins
    g.push().move(-51.6, -1.2, -27.2).turn(15); // prettier-ignore
    g.ink('teak', 0x6a5238, { age: 0.6 });
    for (const x of [-4.4, 0, 4.4]) for (const z of [-2, 2]) g.box(x, 0, z, 0.2, 2.6, 0.2);
    g.pop().push().move(-51.6, -1.2, -27.2).turn(105); // prettier-ignore
    g.ink('shingle', 0x5a4a3c, { age: 0.6 });
    for (const s of [1, -1]) g.quad([s * 3, 2.3, s * 5.4], [s * 3, 2.3, -s * 5.4], [0, 4.1, -s * 5.4], [0, 4.1, s * 5.4]); // prettier-ignore
    g.pop();
    g.at(-46.8, -1.2, -22.6, 20, 1, (g) => {
      g.ink('teak', 0x6e4a2c, { age: 0.5 }).both((g) => g.box(1.1, 0, 0, 0.14, 2.1, 0.14));
      P.sign(g.push().move(0, 0.9, 0.08), ['อ่างกา', 'ANG KA NATURE TRAIL', '360 m'], 2.2, 1.1, { back: 0x2f4a2c, ink: 0xf4ecd0 });
      g.pop();
    });
    // the board with the temperature of the morning
    g.at(8.6, 0, -4, 200, 1, (g) => {
      g.ink('teak', 0x6e4a2c, { age: 0.5 })
        .both((g) => g.box(1.25, 0, 0, 0.16, 2.5, 0.16))
        .box(0, 0.9, -0.04, 2.5, 1.5, 0.08, { under: true });
      P.sign(g.push().move(0, 0.95, 0.03), ['ยอดดอยอินทนนท์', 'DOI INTHANON', '8 °C'], 2.4, 1.4, { back: 0xf2efe4, ink: 0x22301e });
      g.pop();
    });
  });
  P.part('bog', { near: 120, solid: false }, (g) => {
    P.basin(g, Array.from({ length: 14 }, (_, i) => ((a) => [-139 + cos(a) * (3.4 + (i % 3) * 0.7), -91.5 - sin(a) * (2.4 + (i % 4) * 0.5)])((i / 14) * 2 * PI)), -3.22, { rim: 0, colour: 0x2a2a18 }); // prettier-ignore
  });

  // ---- the wood round the boardwalk ----
  const off = (x, z) => ring.reduce((m, p) => min(m, hypot(p[0] - x, p[2] - z)), 1e9),
    trail = [...walked(WAY_IN, 3), ...walked(SPUR, 3), ...walked(TOP, 3)],
    clear = (x, z) => off(x, z) > 1.5 && trail.every((p) => hypot(p[0] - x, p[1] - z) > 1.9);
  const wood = [[-84, -40], [-82, -62], [-90, -100], [-120, -118], [-166, -112], [-192, -94], [-198, -74], [-184, -40], [-130, -42]]; // prettier-ignore
  const old = [[], [], []], ferns = [], cushions = []; // prettier-ignore
  P.scatter(wood, 6.4, (x, z, q) => {
    const d = off(x, z);
    if (d < 1.9 || !clear(x, z) || hypot(x + 139, z + 91) < 6) return;
    const y = P.ground(x, z);
    if (d < 13) old[(q * 3) | 0].push([x, y, z, q * 1440, 0.85 + ((q * 7) % 1) * 0.4]);
    if (((q * 13) % 1) < 0.62 && off(x + 1.5, z + 1.2) > 3.4 && clear(x + 1.5, z + 1.2)) P.tree(q < 0.5 ? 'rain2' : 'angsana', x + 1.5, z + 1.2, 8.5 + ((q * 5) % 1) * 4.5, { turn: q * 360, wide: 3 }); // prettier-ignore
  }, { seed: 7 }); // prettier-ignore
  P.scatter(wood, 1.9, (x, z, q) => {
    const d = off(x, z), wet = hypot(x + 139, z + 91);
    if (d < 1.1 || (d > 9 && wet > 13) || !clear(x, z) || wet < 3.6) return;
    (((q * 17) % 1) < (wet < 13 ? 0.2 : 0.55) ? ferns : cushions).push([x, P.ground(x, z) + 0.02, z, q * 720, 0.7 + ((q * 3) % 1) * 0.8]);
  }, { seed: 3 }); // prettier-ignore
  old.forEach((rows, k) => P.copies('old trees ' + (k + 1), { near: 38, close: 9, far: 170, solid: true }, (g) => mossy(g, k), rows)); // prettier-ignore
  P.copies('ferns', { near: 16, close: 0, far: 55 }, (g) => (g.solid(false), frond(g, 0.6, g.fine ? 9 : 4)), ferns); // prettier-ignore
  P.copies('moss', { near: 20, close: 0, far: 80 }, (g) => {
    g.solid(false).ink('lawn', COPY);
    for (const [x, z, r] of [[0, 0, 0.5], [0.42, 0.2, 0.34], [-0.3, 0.34, 0.3]].slice(0, g.fine ? 3 : 1)) g.ball(x, 0, z, r, r * 0.42, r, g.fine ? 8 : 5); // prettier-ignore
  }, cushions.map((r, i) => [...r, [0x7d9434, 0x6a8a2e, 0x75783a, 0x93a04a][i % 4]])); // prettier-ignore
  const red = [[-83.6, -48], [-79, -33], [-63, -17.6], [-101, -50.6], [-86.6, -66], [-150, -43.6], [71, -49], [88.4, -53], [60, -25.6], [34, -5], [14.6, 2], [-8, -6], [-31.6, 5]]; // prettier-ignore
  P.copies('rhododendrons', { near: 40, close: 0, far: 220 }, rhododendron, red.map(([x, z], i) => [x, P.ground(x, z), z, i * 77, 0.9 + (i % 3) * 0.2])); // prettier-ignore
  for (const [x, z, h] of [[68, -60, 10], [92, -62, 11], [95, -52, 10], [90, -42, 11], [69, -42, 10], [60, -40, 11], [48, -10, 10], [30, -14, 11], [22, 4, 10], [-14, 22, 11], [-28, 20, 11], [8, 17, 12], [16, 10, 11], [-60, -36, 10], [-44, -35, 11], [-72, -30, 10], [-76, -16, 11]]) P.tree(z % 3 ? 'rain2' : 'rain', x, z, h); // prettier-ignore

  // ---- lamps, benches, people ----
  const posts = [[-9.5, 0.5], [9, 1], [-13, 3.4], [-45.4, -25], [84.6, -47.4]].map(([x, z]) => [x, P.ground(x, z), z]); // prettier-ignore
  P.copies('lamp posts', { near: 50, far: 300, solid: true }, (g) => lampPost(g, 2.6, { colour: 0x3a3024 }), posts);
  for (const [x, y, z] of posts) P.lamp(x, y + 2.6, z, 0.3, 0xffd8a0);
  P.copies('benches', { near: 40, far: 140, solid: true }, (g) => bench(g, 1.6, 'teak', 0x7a6248), [[-6.6, 0, 6.6, -45], [-52, -1.2, -28.4, 15], [87, 1.8, -51, -90]]); // prettier-ignore
  P.crowd(80.5, -52.6, 7, 2, { turn: 180 });
  P.crowd(7.4, -1.6, 5, 1.6, { turn: 0 });
  P.crowd(-44.6, -19.4, 4, 1.6);
  P.walk(ring.filter((_, i) => i % 3 === 0), { width: 0.9, perMetre: 0.09 }); // prettier-ignore
  P.walk(TOP, { width: 1.4, perMetre: 0.14 });
  P.walk(WAY_IN, { width: 1, perMetre: 0.12 });
  for (const [x, z] of [[-110, -60], [-150, -100], [-180, -70], [78, -50]]) P.sound('birds', x, P.ground(x, z) + 6, z, { r: 45 }); // prettier-ignore
  P.point({ id: 'top', name: 'The highest spot in Thailand', local: 'สูงสุดแดนสยาม', x: 80.5, z: -54, r: 4, kind: 'view', about: '2565 metres above the sea. Trees stand all round: the view is the sign.' }); // prettier-ignore
  P.point({ id: 'trail', name: 'Ang Ka boardwalk', local: 'เส้นทางศึกษาธรรมชาติอ่างกา', x: -88, z: -53, r: 5, kind: 'view', about: 'About 360 metres of planks round a cold bog. Sphagnum moss holds the water here like a sponge, and lets it go to the streams below all through the dry season.' }); // prettier-ignore
  P.point({ id: 'cold', name: 'The temperature board', local: 'ป้ายอุณหภูมิ', x: 7.6, z: -5.6, r: 3, kind: 'view', about: 'People from the hot plains come to feel the cold. In January it is about 6 degrees here on average, and some nights it freezes.' }); // prettier-ignore
}

// The summit of Doi Inthanon and the boardwalk of Ang Ka. The plan comes from the open map: the loop of the boardwalk, its way in, the stairs to the
// top, the visitor house, the temperature board, the car park along the road. Height: Wikipedia; length of the trail and its plants (sphagnum, ferns,
// red rhododendron): articles on the trail. The houses, the look of the signs and the small chedi are guessed.
import { frame, ring as strike } from './bell.js';
import { cabin } from '../inthanon/cabin.js';
import { lanna } from '../kit/chedi.js';
import { bloom, mound } from '../kit/flowers.js';
import { bench, lampPost } from '../kit/parts.js';
import { COPY } from '../kit/mats.js';
import { nestFern, perched } from '../kit/ferns.js';
import { square, step } from '../kit/outline.js';
import { GIRTH, slotOf } from '../../species.js';
export { place } from './place.js';
const { sin, cos, max, min, round, hypot, atan2, PI } = Math;
const DEG = 180 / PI;
const BELLS = [84.6, 1.85, -48, 330]; // x, height, z, turn: beside the way in, on the slabs
const LOOP = [[-88.4, -53.7], [-92.4, -61.8], [-95.5, -79.3], [-97, -88.2], [-97.9, -93.7], [-103.3, -103], [-122, -112.1], [-138.7, -109.3], [-162.2, -104.4], [-183.1, -91.4], [-189, -79.6], [-189.9, -77.9], [-188.1, -69.5], [-177.7, -46.7], [-168.5, -48.5], [-148.9, -47.7], [-124.8, -52], [-104.4, -55.1], [-88.4, -53.7]]; // prettier-ignore
const WAY_IN = [[-46, -21.2], [-55.6, -20.4], [-67.7, -22.9], [-80.7, -22.7], [-82.1, -40.7], [-88.4, -53.7]]; // prettier-ignore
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
  g.ink('gravel', 0x5e4d3a, { age: 0.5 });
  // the ground under the whole width of a step: a slope across the way would bury one side of it
  const under = (a, b, u) =>
    max(...[-0.5, 0, 0.5].flatMap((s) => [a, b].map((q) => P.ground(q[0] + u[0] * s * w, q[1] + u[1] * s * w))));
  let y = P.ground(pts[0][0], pts[0][1]) + 0.05;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), u = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], c = under(a, b, u) + 0.05; // prettier-ignore
    const e = c > y ? c + 0.07 : c < y - 0.16 ? c : y, p = (q, s, h) => [q[0] + (u[0] * s * w) / 2, h, q[1] + (u[1] * s * w) / 2]; // prettier-ignore
    g.ink('gravel', 0x5e4d3a, { age: 0.5 }).quad(p(a, 1, e), p(b, 1, e), p(b, -1, e), p(a, -1, e));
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
// a low swell of peat moss
function peat(g) {
  g.solid(false).ink('lawn', COPY);
  for (const [x, z, r] of [[0, 0, 0.5], [0.46, 0.2, 0.36], [-0.34, 0.36, 0.33], [-0.2, -0.42, 0.28], [0.3, -0.38, 0.22]].slice(0, g.fine ? 5 : 1)) g.ball(x, 0, z, r, r * 0.3, r, g.fine ? 9 : 5); // prettier-ignore
}
// a trunk that fell long ago: moss all over, and small things growing out of it
function fallen(g) {
  g.ink('lawn', 0x4c5f22);
  g.tube([[-2.6, 0.1, 0.1, 0.17], [-1.2, 0.16, 0, 0.21], [0.4, 0.17, 0.12, 0.22], [2.1, 0.06, -0.06, 0.27]], g.sides(9, 5), { smooth: g.fine ? 3 : 1 }); // prettier-ignore
  if (!g.fine) return;
  for (let i = 0; i < 9; i++) g.ink('lawn', [0x5d7428, 0x46591f, 0x6d8030][i % 3]).ball(-2.3 + i * 0.52, 0.27 + 0.04 * (i % 3), 0.07 * ((i % 4) - 1.5), 0.24, 0.1, 0.17, 7); // prettier-ignore
}
// a rhododendron: a small crooked tree with trusses of red flowers
function rhododendron(g) {
  g.ink('plain', 0x5c4c3a, { age: 0.6 });
  for (const [x, z] of [[0.5, 0.2], [-0.4, 0.4], [0, -0.5]]) g.tube([[0, -0.2, 0, 0.1], [x * 0.5, 0.7, z * 0.7, 0.07], [x * 1.1, 1.4, z * 1.0, 0.05], [x * 1.6, 2.1, z * 1.6, 0.03]], g.sides(7, 3), { smooth: 2 }); // prettier-ignore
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
    // the trusses: domes of open bells, for whoever stands under them each with its petals
    for (let k = 0; k < (g.fine ? 3 : 1); k++) {
      const X = x + cos(k * 2.1 + i) * 0.4, Y = y + 0.2 - (k % 2) * 0.12, Z = z + sin(k * 2.1 + i) * 0.4, red = [0xc0182c, 0xa81226, 0xd42c40][(i + k) % 3]; // prettier-ignore
      if (!g.close) mound(g, X, Y, Z, 0.14, 0.13, red, g.fine ? 12 : 1);
      else
        for (let b = 0; b < 8; b++) {
          const tilt = b ? (b < 4 ? 48 : 88) : 0, turn = b * 120 + (b > 3 ? b * -30 : 0), r = 0.11 * sin(tilt / DEG); // prettier-ignore
          g.at(X + sin(turn / DEG) * r, Y + 0.11 * cos(tilt / DEG), Z + cos(turn / DEG) * r, turn, 1, (g) =>
            bloom(g.tilt(tilt), 0, 0, 0, 0.068, red, 'rose'),
          );
        }
    }
  }
}

export function build(P) {
  strike(P, ...BELLS); // what moves comes first: js/th/README.md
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
    P.paving(g, [[73.4, -57.4], [72.7, -53], [73, -47.4], [75.4, -45.8], [82.4, -45.4], [87, -46.6], [88.3, -51], [87.6, -56], [85, -58], [77, -58.2]], { mat: 'slabs', colour: 0x8d8878, lift: 0.05 }); // prettier-ignore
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
    g.at(BELLS[0], BELLS[1], BELLS[2], BELLS[3], 1, frame);
    // a small old chedi among the trees, with a fence round it
    g.push().move(75, y, -50.4);
    lanna(g, 4.6, { skin: 'wash', foot: 0.5, o: { age: 0.45 } });
    // marigolds that people have brought, in pots before it
    for (const x of [-1.25, -0.45, 0.45, 1.25]) {
      g.push().move(x, 0.02, 2.4);
      g.ink('plain', 0x9a4f30, { age: 0.3 }).round([[0.1, 0], [0.17, 0.26], [0.19, 0.3], [0.15, 0.3]], g.sides(12, 6)).pop(); // prettier-ignore
      mound(g, x, 0.3, 2.4, 0.24, 0.24, x > 0 === x > 1 ? 0xf0a010 : 0xf7c52a, g.fine ? 22 : 7);
    }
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
  // the bog: black puddles between cushions of peat moss, each as level as the ground lets it lie
  const puddles = [];
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, d = 0.95 * Math.sqrt(i + 0.4), x = -139 + cos(a) * d * 1.25, z = -91.5 - sin(a) * d, r = 0.42 + ((i * 7) % 5) * 0.11; // prettier-ignore
    puddles.push([x, z, r]);
  }
  P.part('bog', { near: 60, solid: false, cast: false }, (g) => {
    g.ink('mud', 0x17130c, { age: 0.2 }); // no light of the sky comes down here
    for (const [x, z, r] of puddles) {
      const rim = Array.from({ length: 11 }, (_, k) => ((a, q) => [x + cos(a) * q, z - sin(a) * q])((k / 11) * 2 * PI, r * (0.9 + 0.13 * sin((k / 11) * 4 * PI + x * 5) + 0.07 * sin((k / 11) * 6 * PI + z * 3)))), // prettier-ignore
        y = rim.map(([x, z]) => P.ground(x, z)).sort((a, b) => a - b)[5];
      g.flat(rim, y + 0.035);
    }
  });

  // tree ferns round it, old and young, where no crown hides theirs
  for (const [x, z, h] of [[-133.8, -90, 4.6], [-134.6, -94.6, 3.3], [-138, -96.9, 5.2], [-142.6, -95.4, 3.9], [-144.9, -91.2, 4.8], [-143, -87, 3], [-137, -86.6, 4]]) P.tree('treefern', x, z, h, { turn: x * 77, wide: 4 }); // prettier-ignore

  // ---- the wood round the boardwalk ----
  const off = (x, z) => ring.reduce((m, p) => min(m, hypot(p[0] - x, p[2] - z)), 1e9),
    trail = [...walked(WAY_IN, 3), ...walked(SPUR, 3), ...walked(TOP, 3)],
    clear = (x, z) => off(x, z) > 1.5 && trail.every((p) => hypot(p[0] - x, p[1] - z) > 1.9);
  const wood = [[-84, -40], [-82, -62], [-90, -100], [-120, -118], [-166, -112], [-192, -94], [-198, -74], [-184, -40], [-130, -42]]; // prettier-ignore
  // old crooked trees near enough to touch: their moss is painted by js/shade/tree.js, ferns sit on their trunks
  const nests = [], logs_ = [], cushions = [], kinds = ['mango', 'tamarind', 'fig', 'angsana', 'mango']; // prettier-ignore
  P.scatter(wood, 6.2, (x, z, q) => {
    const d = off(x, z), kind = kinds[(q * 50) % 5 | 0], h = 7.5 + ((q * 7) % 1) * 6, thick = GIRTH[slotOf[kind]] * h; // prettier-ignore
    if (d < 2.4 + thick || !clear(x, z) || hypot(x + 139, z + 91) < 6) return;
    P.tree(kind, x, z, h, { turn: q * 360, wide: 5 });
    if (d < 16) nests.push(...perched(x, P.ground(x, z), z, thick, 2 + ((q * 31) % 4 | 0), q * 97, 1.1));
    // tree ferns stand in between, where it is wettest: see js/land/woods.js
    if ((q * 13) % 1 < 0.62 && off(x + 2.4, z + 1.6) > 2.6 && clear(x + 2.4, z + 1.6)) P.tree('treefern', x + 2.4, z + 1.6, 2.6 + ((q * 5) % 1) * 3, { turn: q * 720, wide: 3 }); // prettier-ignore
    if ((q * 23) % 1 < 0.3 && off(x - 3, z) > 4.4 && clear(x - 3, z)) logs_.push([x - 3, P.ground(x - 3, z), z, q * 900, 0.8 + ((q * 3) % 1) * 0.6]); // prettier-ignore
  }, { seed: 7 }); // prettier-ignore
  P.scatter(wood, 1.5, (x, z, q) => {
    const d = off(x, z), wet = hypot(x + 139, z + 91);
    if (d < 1.1 || (d > 9 && wet > 13) || !clear(x, z) || (wet > 6 && (q * 17) % 1 < 0.35)) return;
    if (puddles.some((p) => hypot(p[0] - x, p[1] - z) < p[2] * 0.8)) return;
    cushions.push([x, P.ground(x, z) - 0.03, z, q * 720, 0.45 + ((q * 3) % 1) * 0.75]);
  }, { seed: 3 }); // prettier-ignore
  P.copies('ferns on trunks', { near: 26, close: 7, far: 80, solid: false }, nestFern, nests);
  P.copies('fallen trunks', { near: 30, close: 0, far: 120, solid: true }, fallen, logs_);
  // peat moss: low swells that run into one another
  P.copies('moss', { near: 20, close: 0, far: 80 }, peat, cushions.map((r, i) => [...r, [0x54681f, 0x465c1e, 0x5f5f28, 0x6c7a2c][i % 4]])); // prettier-ignore
  const red = [[-83.6, -48], [-79, -33], [-63, -17.6], [-101, -50.6], [-86.6, -66], [-150, -43.6], [71, -50.4], [72, -45], [71.4, -54.4], [79.6, -42.4], [76.6, -59.8], [84.2, -59.6], [89.6, -53], [60, -25.6], [34, -5], [14.6, 2], [-8, -6], [-31.6, 5]]; // prettier-ignore
  P.copies('rhododendrons', { near: 40, close: 9, far: 220 }, rhododendron, red.map(([x, z], i) => [x, P.ground(x, z), z, i * 77, 0.9 + (i % 3) * 0.2])); // prettier-ignore
  for (const [x, z, h] of [[48, -10, 10], [30, -14, 11], [22, 4, 10], [-14, 22, 11], [-28, 20, 11], [8, 17, 12], [16, 10, 11], [-60, -36, 10], [-44, -35, 11], [-72, -30, 10], [-76, -16, 11]]) P.tree(z % 3 ? 'rain2' : 'rain', x, z, h); // prettier-ignore

  // ---- the wood round the top ----
  // one comes up the steps out of it: old crooked trees with ferns on them, tree ferns behind the sign, moss up to the slabs
  const old = [[66.6, -44.4, 11, 'fig'], [84.6, -38.6, 12, 'tamarind'], [67.4, -57.6, 12, 'mango'], [76, -65.6, 12, 'fig'], [87.6, -64, 13, 'tamarind'], [94.6, -54.6, 12, 'mango'], [94, -43.6, 11, 'fig'], [62, -36.6, 11, 'tamarind'], [77.6, -30.6, 12, 'mango']]; // prettier-ignore
  const sit = [];
  for (const [x, z, h, kind] of old) {
    P.tree(kind, x, z, h, { turn: x * 53, wide: 5 });
    sit.push(...perched(x, P.ground(x, z), z, GIRTH[slotOf[kind]] * h, 4, x * 7 + z, 1.2));
  }
  P.copies('ferns on trunks at the top', { near: 26, close: 7, far: 80, solid: false }, nestFern, sit);
  for (const [x, z, h] of [[69.4, -47.6, 3.4], [70.6, -56.4, 4.6], [74.6, -61, 3.8], [79.6, -61.6, 5], [84.4, -61.2, 4], [89.8, -58.6, 4.6], [91, -48.4, 3.6], [82.6, -41.6, 3], [67.8, -36.8, 3.2]]) P.tree('treefern', x, z, h, { turn: x * 77, wide: 4 }); // prettier-ignore
  const hem = [];
  P.scatter([[64, -30], [62, -46], [68, -62], [90, -63], [95, -46], [86, -38], [72, -28]], 0.95, (x, z, q) => {
    const court = max(73 - x, x - 88, z + 45.6, -58 - z); // how far outside the slabs
    if (court < 0.75 || court > 9 || trail.some((p) => hypot(p[0] - x, p[1] - z) < 1.75) || (q * 17) % 1 < 0.05 + court * 0.09) return;
    hem.push([x, P.ground(x, z) - 0.03, z, q * 720, 0.6 + ((q * 3) % 1) * 0.8]);
  }, { seed: 11 }); // prettier-ignore
  P.copies('moss at the top', { near: 24, close: 0, far: 80, solid: false }, peat, hem.map((r, i) => [...r, [0x54681f, 0x465c1e, 0x5f5f28, 0x6c7a2c][i % 4]])); // prettier-ignore

  // ---- lamps, benches, people ----
  const posts = [[-9.5, 0.5], [9, 1], [-13, 3.4]].map(([x, z]) => [x, P.ground(x, z), z]); // prettier-ignore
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
  P.point({ id: 'bells', name: 'Three bells', local: 'ระฆัง', x: 84.2, z: -47.2, r: 2, kind: 'shrine', about: { en: 'One stroke, one good wish. Whoever hears it has a share in it.', th: 'ตีหนึ่งครั้ง ตั้งจิตหนึ่งอย่าง ใครได้ยินก็ได้ร่วมบุญด้วย' } }); // prettier-ignore
  P.point({ id: 'top', name: 'The highest spot in Thailand', local: 'สูงสุดแดนสยาม', x: 80.5, z: -54, r: 4, kind: 'view', about: '2565 metres above the sea. Trees stand all round: the view is the sign.' }); // prettier-ignore
  P.point({ id: 'trail', name: 'Ang Ka boardwalk', local: 'เส้นทางศึกษาธรรมชาติอ่างกา', x: -88, z: -53, r: 5, kind: 'view', about: 'About 360 metres of planks round a cold bog. Sphagnum moss holds the water here like a sponge, and lets it go to the streams below all through the dry season.' }); // prettier-ignore
  P.point({ id: 'cold', name: 'The temperature board', local: 'ป้ายอุณหภูมิ', x: 7.6, z: -5.6, r: 3, kind: 'view', about: 'People from the hot plains come to feel the cold. In January it is about 6 degrees here on average, and some nights it freezes.' }); // prettier-ignore
}

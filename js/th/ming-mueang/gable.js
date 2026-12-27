// The roofs of both halls, drawn here because no other temple of the game has them like this: slopes that hang through, a ridge that climbs towards its
// front gable, and on every gable a barge board that comes down in steps, each step ending in the painted head of a naga that looks up.
// The hall itself reckons with its own roof (roof: { mute: true }), which has the same cross-section; canopy() draws over it.
import { chofa } from '../kit/roof.js';
import { bird, gilt } from './ornament.js';
const { hypot, max, min, round, PI, sin } = Math;
/** the tiles lie so far above the roof the hall reckons with, which keeps its brackets and beams under them though they hang through */
export const SKIN = 0.16;
// a point on a slope t = [x, y upper, x, y lower], k from the ridge down, that hangs through by the share s of its length
const on = (t, k, s) => {
  const [a, b, c, d] = t, l = hypot(c - a, d - b), e = 4 * s * l * k * (1 - k); // prettier-ignore
  return [a + (c - a) * k - (e * (b - d)) / l, b + (d - b) * k - (e * (c - a)) / l];
};
const line = (t, n, s) => Array.from({ length: n + 1 }, (_, i) => on(t, i / n, s));
/** RO: what the muted hall says of its roof. S: { tile, sag, lift, soffit, cap, edge: board colours, w: height of the boards, faces: [front wall z, back wall z],
 *  wall(g, outline, z, k): fills a gable, chofa: height, birds }. -> { peaks, ridge(z), slope } */
export function canopy(g, RO, S) {
  const sag = S.sag, half = RO.shape(0).at(-1)[2], ridges = []; // prettier-ignore
  RO.steps.forEach(([a, b, k, way], q) => {
    const T = RO.shape(k).map(([a, b, c, d]) => [a, b + SKIN, c, d + SKIN]), over = 0.5, A = way > 0 ? a - over : a, Z = way < 0 ? b + over : b,
      lift = (z) => S.lift * max(0, (z - A) / (Z - A)) ** 2, // the ridge climbs to the front
      up = (x, z) => lift(z) * max(0, 1 - x / half) ** 1.2,
      p = (t, v, z, d = 0) => { const [x, y] = on(t, v, sag); return [x, y + up(x, z) - d, z]; }; // prettier-ignore
    ridges.push([A, Z, (z) => T[0][1] + lift(z), k]);
    g.both((g) => {
      T.forEach((t, i) => {
        const len = hypot(t[2] - t[0], t[3] - t[1]), n = g.fine ? 4 : 3, m = g.fine ? 4 : 2; // prettier-ignore
        g.ink(...S.tile);
        g.sheet((u, v) => p(t, 1 - v, Z + (A - Z) * u), m, n, { E: false, U: (u, v) => [-(Z + (A - Z) * u), v * len] });
        if (!g.fine) return;
        g.ink(...S.soffit);
        g.sheet((u, v) => p(t, 1 - v, A + (Z - A) * u, 0.12), m, n, { E: false, ao: () => 0.55, U: (u, v) => [A + (Z - A) * u, v * len] }); // prettier-ignore
        // the edge of the eaves, and what closes the gap over a lower lap
        g.ink(...S.eave);
        const c = (z, d) => p(t, 1, z, d);
        g.quad(c(Z, 0.14), c(A, 0.14), c(A, -0.02), c(Z, -0.02), { E: false });
        if (i) {
          const u = T[i - 1], w = (z) => p(t, 0, z, 0.05), v = (z) => { const e = p(u, 0.93, z, 0.02); return [t[0], e[1], z]; }; // prettier-ignore
          g.quad(w(Z), w(A), v(A), v(Z), { E: false, ao: 0.6 });
        }
      });
    });
    g.ink(...S.cap);
    g.tube(Array.from({ length: 6 }, (_, i) => { const z = A + ((Z - A) * i) / 5; return [0, T[0][1] + lift(z) + 0.05, z, 0.13]; }), g.sides(6, 4), { up: [0, 1, 0] }); // prettier-ignore
    for (const e of way ? [way] : [1, -1]) {
      const z = e > 0 ? Z : A, h = lift(z); // prettier-ignore
      g.push().move(0, 0, z);
      if (e < 0) g.turn(180);
      const E = T.map((t) => [t[0], t[1] + h * (1 - t[0] / half) ** 1.2, t[2], t[3] + h * max(0, 1 - t[2] / half) ** 1.2]);
      g.both((g) => E.forEach((t, i) => (i || g.fine || true) && board(g, t, S, sag)));
      if (S.chofa) g.at(0, E[0][1] + S.w * 0.5, 0.02, 0, 1, (g) => chofa(g, S.chofa * (e < 0 ? 0.7 : 1), 'naga', 'gold'));
      // the wall in the gable stands back over the columns, so that the boards throw a shadow
      const back = e > 0 ? (k ? z - S.faces[0] : 0.5) : z ? S.faces[1] - z : 0.5; // prettier-ignore
      g.move(0, 0, -max(0.3, back));
      const P = E.map((t) => line(t, g.fine ? 5 : 2, sag).map(([x, y]) => [x, y - 0.13]));
      S.wall(g, P, k, e);
      g.pop();
    }
    void q;
  });
  const ridge = (z) => max(...ridges.filter(([a, b]) => z >= a && z <= b).map((r) => r[2](z)), -9);
  if (S.birds && g.fine) {
    const [a, b] = [min(...ridges.map((r) => r[0])), max(...ridges.map((r) => r[1]))]; // prettier-ignore
    for (let z = a + 0.9; z < b - 0.8; z += 1.05) if (Math.abs(z - S.birds.z) > S.birds.free) g.at(0, ridge(z) + 0.16, z, 0, 1, (g) => bird(g, 0.42)); // prettier-ignore
  }
  const t = RO.shape(0)[0],
    s = on(t, 0.3, sag); // prettier-ignore
  return { ridge, slope: [s[0], t[1] - s[1]] };
}
// one step of a barge board, on the +x side of the gable, facing +z at z = 0
function board(g, t, S, sag) {
  const n = g.close ? 9 : g.fine ? 6 : 3, C = line(t, n, sag), w = S.w, d = 0.12, len = hypot(t[2] - t[0], t[3] - t[1]); // prettier-ignore
  // out of the slope at each point
  const N = C.map((_, i) => { const a = C[max(0, i - 1)], b = C[min(n, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]; }); // prettier-ignore
  if (t[0] < 0.01) N[0] = [0, 1.15];
  const at = (i, k) => [C[i][0] + N[i][0] * k * w, C[i][1] + N[i][1] * k * w];
  let run = 0;
  for (let i = 0; i < n; i++) {
    const l = hypot(C[i + 1][0] - C[i][0], C[i + 1][1] - C[i][1]), q = (k, z) => [[...at(i, k), z], [...at(i + 1, k), z]]; // prettier-ignore
    const [a, b] = q(-0.5, d), [e, f] = q(0.6, d), [e2, f2] = q(0.6, -0.1), [a2, b2] = q(-0.5, -0.1); // prettier-ignore
    g.ink(...S.edge.field).quad(a, b, f, e, { E: false, U: [[run, 0], [run + l, 0], [run + l, w], [run, w]] }); // prettier-ignore
    if (g.fine)
      g.ink(...S.edge.rim)
        .quad(e, f, f2, e2, { E: false })
        .quad(b, a, a2, b2, { E: false });
    run += l;
  }
  if (g.fine) {
    g.ink(...S.edge.rim);
    for (const k of [-0.46, 0.56]) g.tube(C.map((_, i) => [...at(i, k), d + 0.01, w * 0.09]), g.close ? 6 : 4); // prettier-ignore
  }
  // flames above, short drops below, a row of gilt lozenges on the board
  const m = round(len / (w * (g.fine ? 0.5 : 1.1))), along = (k) => { const j = min(n - 1, Math.floor(k * n)), f = k * n - j, m = (a, b) => a + (b - a) * f; return [m(C[j][0], C[j + 1][0]), m(C[j][1], C[j + 1][1]), m(N[j][0], N[j + 1][0]), m(N[j][1], N[j + 1][1])]; }; // prettier-ignore
  if (g.shows(w * 0.4))
    for (let i = 0; i < m; i++) {
      const [x, y, u, v] = along((i + 0.5) / m), s = (w * (g.fine ? 0.5 : 1.1)) / 2, P = (a, b) => [x + v * a + u * b, y - u * a + v * b], h = w * 0.55; // prettier-ignore
      g.ink(...S.edge.rim).plate([P(-s, w * 0.58), P(-s * 1.5, w * 0.58 + h), P(-s * 0.2, w * 0.58 + h * 0.62), P(s, w * 0.58)].reverse(), d * 0.5, g.close ? 0.05 : 0, { back: true, E: false }); // prettier-ignore
      if (g.fine) g.ink(...S.edge.gem).plate([P(0, -w * 0.2), P(s * 0.62, w * 0.05), P(0, w * 0.3), P(-s * 0.62, w * 0.05)], d + 0.02, 0, { E: false }); // prettier-ignore
    }
  g.at(C[n][0], C[n][1], d * 0.4, 0, S.head, (g) => head(g, S.edge));
}
const ROUND = (cx, cy, r, n = 10) =>
  Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * PI), cy + r * sin((i / n) * 2 * PI)]);
// the head at the end of a board: about 1.6 high, 1.3 wide, it comes in from the upper left, swings out and rises to a point
function head(g, E) {
  g.ink(...E.rim).plate([[-0.62, 0.42], [-0.7, -0.02], [-0.3, -0.36], [0.12, -0.5], [0.52, -0.42], [0.8, -0.12], [0.88, 0.26], [0.78, 0.56], [0.86, 0.72], [0.68, 0.82], [0.7, 1], [0.54, 1.04], [0.42, 1.5], [0.26, 1.12], [0.24, 0.86], [-0.02, 0.8], [0.14, 0.62], [0.02, 0.5], [0.3, 0.42], [0.28, 0.16], [0.02, 0.06], [-0.24, 0.2]], 0, 0.16, { back: true }); // prettier-ignore
  if (!g.fine) return;
  const put = (c, P, z) => g.ink('paint', c, { age: 0.08, glow: 0.7 }).plate(P, z, 0, { E: false }); // prettier-ignore
  for (const s of [1, -1]) {
    g.push();
    if (s < 0) g.turn(180).size(-1, 1, 1);
    if (s > 0) {
      gilt(g).plate([[-0.3, 0.1], [-0.24, -0.2], [0.14, -0.38], [0.48, -0.32], [0.68, -0.06], [0.74, 0.24], [0.6, 0.02], [0.4, -0.12], [0.1, -0.12]], 0.095, 0, { E: false }); // prettier-ignore
      put(E.deep, [[0.38, 0.0], [0.6, 0.14], [0.72, 0.36], [0.66, 0.58], [0.42, 0.74], [0.3, 0.62], [0.42, 0.44], [0.4, 0.2]], 0.095); // prettier-ignore
      put(
        E.leaf,
        [
          [0.36, 0.8],
          [0.58, 0.7],
          [0.6, 0.92],
          [0.44, 1.3],
          [0.36, 1.04],
        ],
        0.095,
      );
      put(0xb02a20, ROUND(0.52, 0.48, 0.13, 8), 0.105);
      put(0xf6f2e6, ROUND(0.52, 0.48, 0.09, 8), 0.112);
      put(0x14120f, ROUND(0.52, 0.49, 0.045, 6), 0.118);
    }
    g.pop();
  }
}
/** Rows of framed panels that fill a gable. P: its outline from the ridge down [[x, y], ...]; rows: heights from the foot up; o: { fields: [ink, ...], frame: ink, flower: ink, cell: width of a panel } */
export function panels(g, P, rows, { fields, frame, flower, cell = 1.2, t = 0.07 }) {
  const wide = (y) => { for (let i = 0; i + 1 < P.length; i++) if (y <= P[i][1] && y >= P[i + 1][1]) return P[i][0] + ((P[i + 1][0] - P[i][0]) * (P[i][1] - y)) / (P[i][1] - P[i + 1][1] || 1); return y > P[0][1] ? 0 : P.at(-1)[0]; }; // prettier-ignore
  for (let r = 0; r + 1 < rows.length; r++) {
    const [y0, y1] = [rows[r], rows[r + 1]], a = wide(y0) - 0.06, b = max(0.02, wide(y1) - 0.06), n = max(1, round(b / cell)); // prettier-ignore
    // an even number of panels between posts, the last one leans with the roof
    const X = Array.from({ length: n + 1 }, (_, i) => (b * i) / n);
    if (a - b > 0.3) X.push(a);
    g.both((g) => {
      for (let i = 0; i + 1 < X.length; i++) {
        const [x0, x1] = [X[i], X[i + 1]], last = x1 > b + 0.01, Q = last ? [[x0, y0], [x1, y0], [x0, y1]] : [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; // prettier-ignore
        g.ink(...fields[(r + i) % fields.length]).plate(Q, 0, 0, { E: false });
        if (!g.fine) continue;
        g.ink(...frame);
        for (let j = 0; j < Q.length; j++) { const [p, q] = [Q[j], Q[(j + 1) % Q.length]]; if (j || !i || last) g.beam([...p, 0.02], [...q, 0.02], t, t); } // prettier-ignore
        if (last || !flower) continue;
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, s = min(x1 - x0, y1 - y0) * 0.36; // prettier-ignore
        g.ink(...flower).plate(Array.from({ length: 16 }, (_, j) => { const q = (j / 16) * 2 * PI, k = s * (j % 2 ? 0.62 : 1); return [cx + k * Math.cos(q), cy + k * sin(q)]; }), 0.05, 0.03); // prettier-ignore
        if (g.close) g.ball(cx, cy, 0.07, s * 0.34, s * 0.34, 0.05, 8);
      }
    });
  }
}
/** what hangs between the columns under a gable: two deep curves that meet in a drop in the middle. w: between the columns, y = 0 its upper edge, d: how far it comes down at the sides */
export function valance(g, w, d, inks, { drop = 0.95, crown = 0.3 } = {}) {
  const n = g.sides(9, 4), H = []; // prettier-ignore
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = -w / 2 + (w / 2) * t; // prettier-ignore
    H.push([x, -d * (crown + (1 - crown) * (t < 0.5 ? (1 - t * 2) ** 2.2 : drop * (t * 2 - 1) ** 2.2))]);
  }
  const L = [...H, ...H.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; // prettier-ignore
  g.ink(...inks.field).plate([...L, [w / 2, 0], [-w / 2, 0]], 0, 0.08, { E: false });
  if (g.fine)
    g.ink(...inks.rim).tube(
      L.map(([x, y]) => [x, y, 0.05, 0.05]),
      5,
    );
  if (g.fine) for (let i = 1; i < L.length - 1; i++) g.plate([[L[i][0] - 0.06, L[i][1]], [L[i][0], L[i][1] - 0.13], [L[i][0] + 0.06, L[i][1]]], 0.05, 0); // prettier-ignore
}

// The carving of a gable, as one composition: a wheel in the middle, and tendrils that grow out of it until they fill the outline.
// Every tendril is a spiral that starts where it touches the one it springs from. Gilt ribbons with a ridge, laid on a ground of lacquer.
import { hypot } from './root.js';
const { sin, cos, PI, max, min, atan2 } = Math;
const packs = new Map();
// circles that fill one half of a gable, the largest first: [x, y, r, the one it grows from]. P: the outline from the ridge down, [x, y]
function pack(P, foot, tall, most) {
  const half = P[P.length - 1][0], gap = tall * 0.008; // prettier-ignore
  const at = (y) => { for (let i = 0; i + 1 < P.length; i++) if (y <= P[i][1] && y >= P[i + 1][1]) return P[i][0] + ((P[i + 1][0] - P[i][0]) * (P[i][1] - y)) / (P[i][1] - P[i + 1][1] || 1); return y < foot ? half : 0; }; // prettier-ignore
  const free = (x, y) => {
    if (x >= at(y)) return 0;
    let d = y - foot;
    for (let i = 0; i + 1 < P.length; i++) {
      const [a, b] = P[i], u = P[i + 1][0] - a, v = P[i + 1][1] - b, t = min(1, max(0, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); // prettier-ignore
      d = min(d, hypot(x - a - u * t, y - b - v * t));
    }
    return d;
  };
  const key = [foot, most, ...P.flat()].map((q) => q.toFixed(2)).join();
  if (packs.has(key)) return packs.get(key);
  // the wheel sits a little under the middle, where the gable is still wide
  const y0 = foot + tall * 0.34, C = [[0, y0, min(tall * 0.17, free(0, y0) * 0.6), -1]]; // prettier-ignore
  // how large a circle has room at each of 44 times 43 spots; every circle that is laid takes some of it
  const n = 44, room = new Float64Array(n * (n - 1)); // prettier-ignore
  for (let j = 1, k = 0; j < n; j++)
    for (let i = 1; i <= n; i++) {
      const x = (half * i) / n;
      room[k++] = min(tall * 0.165, free(x, foot + (tall * j) / n) - gap * 2, x - gap);
    }
  while (C.length <= most) {
    const [cx, cy, cr] = C[C.length - 1];
    let best = null;
    for (let j = 1, k = 0; j < n; j++)
      for (let i = 1; i <= n; i++, k++) {
        if (room[k] <= tall * 0.022) continue;
        const x = (half * i) / n, y = foot + (tall * j) / n, r = (room[k] = min(room[k], hypot(x - cx, y - cy) - cr - gap)); // prettier-ignore
        if (r > tall * 0.022 && (!best || r > best[2] * 1.02)) best = [x, y, r];
      }
    if (!best) break;
    let from = 0, near = 1e9; // prettier-ignore
    C.forEach((c, i) => { const d = hypot(best[0] - c[0], best[1] - c[1]) - c[2]; if (d < near) ((near = d), (from = i)); }); // prettier-ignore
    C.push([...best, from]);
  }
  if (packs.size > 200) packs.clear();
  packs.set(key, C);
  return C;
}
// a ribbon along points [x, y, half width], `up` high, over the plane z = 0: with a ridge, else flat and only shaded round, which looks the same
// unless one stands right before it
function ribbon(g, L, up, ridge, full = L[1][2]) {
  let was = null;
  const last = L.length - 1;
  L.forEach(([x, y, w], i) => {
    const p = L[max(0, i - 1)], q = L[min(last, i + 1)], l = hypot(q[0] - p[0], q[1] - p[1]) || 1, u = -(q[1] - p[1]) / l, v = (q[0] - p[0]) / l, h = 0.004 + up * min(1, w / full), e = ridge ? 0.004 : h * 0.7, o = ridge ? 0.6 : 0.85; // prettier-ignore
    const now = [g.v([x + u * w, y + v * w, e], [u * 0.8, v * 0.8, 0.6], x, y, undefined, o), ridge ? g.v([x, y, h], [0, 0, 1], x, y) : 0, g.v([x - u * w, y - v * w, e], [-u * 0.8, -v * 0.8, 0.6], x, y, undefined, o)]; // prettier-ignore
    if (was)
      for (const [a, b] of ridge
        ? [
            [0, 1],
            [1, 2],
          ]
        : [[0, 2]]) {
        g.face(was[a], was[b], now[b]);
        if (w > 2e-4) g.face(was[a], now[b], now[a]); // a point needs no second one
      }
    was = now;
  });
}
// a leaf of the ornament: from x, y along the angle a, l long and at most w wide, curling to the side s
function tongue(g, x, y, a, l, w, up, s, rich) {
  const n = rich ? 3 : 2, L = []; // prettier-ignore
  for (let i = 0, e = a; i <= n; i++) {
    const t = i / n;
    L.push([x, y, w * (0.55 + 1.7 * t) * (1 - t) ** 0.8 + 1e-4]);
    ((x += (cos(e) * l) / n), (y += (sin(e) * l) / n), (e += (s * 1.5) / n));
  }
  ribbon(g, L, up, false, w);
}
/** fills the gable whose outline runs from the ridge down along P = [[x, y], ...] to the height foot; it lies on z = 0 and looks to +z. The ink is set before.
 *  rich: for who stands before it (as a rule at level 2) */
export function tendrils(g, P, foot, tall, rich = g.close) {
  const C = pack(P, foot, tall, rich ? 20 : 11), [, y0, R] = C[0]; // prettier-ignore
  g.both((g) => {
    for (let i = 1; i < C.length; i++) {
      const big = C[i][2] > tall * 0.07, few = g.thrift && !rich, steps = !big ? (few ? 10 : 14) : C[i][2] > tall * 0.12 ? (rich ? 40 : few ? 22 : 30) : rich ? 28 : few ? 16 : 22; // prettier-ignore
      const [x, y, r, from] = C[i], q = C[from], a = atan2(q[1] - y, q[0] - x), s = i % 2 ? 1 : -1, turns = 1.55, w = r * 0.085; // prettier-ignore
      const on = (t) => { const e = a + s * 2 * PI * turns * t, k = r * (0.93 - 0.72 * t + (t < 0 ? 1.6 * t * t * 4 : 0)); return [x + cos(e) * k, y + sin(e) * k, w * (1.2 - 0.6 * t) * min(1, 0.12 + (t + 0.12) * 5), e]; }; // prettier-ignore
      ribbon(g, Array.from({ length: steps + 1 }, (_, j) => on(-0.12 + (1.12 * j) / steps)), r * 0.13, rich && big, w); // prettier-ignore
      // leaves on both sides, all blown the way it grows: the outer ones fill the corners, the inner ones the space between the coils
      const n = rich ? (big ? 11 : 5) : big ? 5 : few ? 2 : 3;
      for (let j = 0; j < n; j++) {
        const t = 0.02 + (0.9 * j) / n, p = on(t), ahead = p[3] + s * (PI / 2), long = r * (0.46 - 0.2 * t); // prettier-ignore
        tongue(g, p[0], p[1], ahead - s * 0.55, long, r * 0.062, r * 0.09, -s * 0.8, rich && big);
        if (rich && big && j % 3 === 1) tongue(g, p[0], p[1], ahead + s * 0.6, long * 0.8, r * 0.055, r * 0.08, s * 0.9, true);
      }
      // it ends in a flower
      const m = rich && big ? 6 : 4, e = on(1); // prettier-ignore
      const fx = x + (e[0] - x) * 0.15, fy = y + (e[1] - y) * 0.15; // prettier-ignore
      for (let j = 0; j < m; j++) tongue(g, fx, fy, a + (j / m) * 2 * PI, r * 0.24, r * 0.06, r * 0.1, 0);
    }
  });
  wheel(g.push().move(0, y0, 0), R, rich);
  g.pop();
}
// the wheel of the teaching: eight spokes, in a wreath of flames
function wheel(g, R, rich) {
  const n = rich ? 40 : 24, ring = (r, w) => ribbon(g, Array.from({ length: n + 1 }, (_, i) => [cos((i / n) * 2 * PI) * r, sin((i / n) * 2 * PI) * r, w]), R * 0.16, rich); // prettier-ignore
  ring(R * 0.66, R * 0.075);
  if (rich) ring(R * 0.52, R * 0.025);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * PI + PI / 8, c = cos(a), s = sin(a); // prettier-ignore
    ribbon(g, [[c * R * 0.14, s * R * 0.14, R * 0.05], [c * R * 0.36, s * R * 0.36, R * 0.03], [c * R * 0.62, s * R * 0.62, R * 0.05]], R * 0.1, rich); // prettier-ignore
  }
  g.push().tilt(90).round([[R * 0.19, 0], [R * 0.17, R * 0.12], [R * 0.08, R * 0.2], [0, R * 0.22]], 12).pop(); // prettier-ignore
  const m = rich ? 20 : 12;
  for (let i = 0; i < m; i++) { const a = (i / m) * 2 * PI + PI / 2; tongue(g, cos(a) * R * 0.7, sin(a) * R * 0.7, a, R * (i ? 0.3 : 0.55), R * 0.075, R * 0.09, i ? (i < m / 2 ? 0.5 : -0.5) : 0, rich); } // prettier-ignore
}

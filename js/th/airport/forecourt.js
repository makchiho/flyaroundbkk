// What lies before the hall of an airport: roads with their lines, the kerb with a zebra, a roof over the rank, palm beds, a car park, the wall with
// the name of the province. All on level ground, in metres of the place; y 0 is the road.
import { COPY } from '../kit/mats.js';
const { floor } = Math;
const TAR = 0x4b4c4e, WHITE = 0xe9e7de, YELLOW = 0xe2ab2a; // prettier-ignore
export const KERB = 0.16;
/** asphalt under a level outline */
export const tar = (g, plan, y = 0.03) => g.ink('gravel', TAR, { age: 0.5 }).flat(plan, y);
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; // prettier-ignore
export { rect };
const mark = (g, x0, z0, x1, z1, c = WHITE, y = 0.05) => g.ink('paint', c, { age: 0.6 }).quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], { E: false }); // prettier-ignore
/** a road along x between z0 and z1 in so many lanes: broken lines between them */
export function lanes(g, x0, x1, z0, z1, n, skip = []) {
  if (!g.fine) return;
  for (let k = 1; k < n; k++) { const z = z0 + ((z1 - z0) * k) / n; for (let x = x0 + 1; x < x1 - 2; x += 6) if (!skip.some((q) => Math.abs(q - x - 1) < 4)) mark(g, x, z - 0.06, x + 2.4, z + 0.06); } // prettier-ignore
}
/** an arrow on the road at x, z that points to +x (turn it with g.at) */
export const arrow = (g) => { mark(g, -1.6, -0.1, 0.6, 0.1); g.tri([0.6, 0.05, 0.42], [1.8, 0.05, 0], [0.6, 0.05, -0.42], { E: false }); }; // prettier-ignore
/** a zebra over a road from z0 to z1, w wide */
export function zebra(g, x, z0, z1, w = 4) {
  for (let z = z0 + 0.4; z < z1 - 0.3; z += 1.1) mark(g, x - w / 2, z, x + w / 2, z + 0.55, WHITE, 0.055);
}
/** pavement with its kerb painted yellow and white where nobody may wait; gaps: x where it goes down to a zebra */
export function pavement(g, plan, { kerbs = [], gaps = [], wide = 4 } = {}) {
  g.ink('slabs', 0xb9b2a6, { age: 0.35 }).flat(plan, KERB);
  for (const [x0, x1, z, s] of kerbs) {
    const n = floor((x1 - x0) / 2);
    for (let i = 0; i < n; i++) {
      const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n, low = gaps.some((q) => (a + b) / 2 > q - wide / 2 && (a + b) / 2 < q + wide / 2), c = low ? 0x9a968e : i % 2 ? WHITE : 0xc23a2c; // prettier-ignore
      if (!g.fine && i % 4) continue;
      const e = g.fine ? b : b + (b - a) * 3;
      g.ink('paint', g.fine ? c : 0xd8b0a4, { age: 0.5 });
      s > 0 ? g.quad([a, 0, z], [e, 0, z], [e, KERB, z], [a, KERB, z]) : g.quad([e, 0, z], [a, 0, z], [a, KERB, z], [e, KERB, z]);
      s > 0 ? g.quad([a, KERB + 0.004, z], [e, KERB + 0.004, z], [e, KERB + 0.004, z - 0.2], [a, KERB + 0.004, z - 0.2]) : g.quad([a, KERB + 0.004, z + 0.2], [e, KERB + 0.004, z + 0.2], [e, KERB + 0.004, z], [a, KERB + 0.004, z]); // prettier-ignore
    }
  }
}
/** a light roof on one row of posts, along x, l long and w wide: the wings go up like a gull's */
export function gull(g, l, w = 7, h = 3.7, colour = 0xf2f1ec) {
  const a = l / 2, b = w / 2, n = Math.max(1, Math.round(l / 9)); // prettier-ignore
  g.solid(false).ink('metal', colour, { age: 0.15, glow: 0.4 });
  for (const s of [1, -1]) {
    const P = [[-a, h, 0], [a, h, 0], [a, h + 0.75, s * b], [-a, h + 0.75, s * b]]; // prettier-ignore
    s > 0 ? g.quad(P[3], P[2], P[1], P[0]).quad(...P.map(([x, y, z]) => [x, y - 0.12, z])) : g.quad(...P).quad(...P.map(([x, y, z]) => [x, y - 0.12, z]).reverse()); // prettier-ignore
    g.box(0, h + 0.6, s * b, l, 0.2, 0.08, { under: true });
  }
  g.solid(true);
  for (let i = 0; i < n; i++) {
    const x = -a + (l * (i + 0.5)) / n;
    g.ink('paint', 0xe6e8e8, { age: 0.15, glow: 0.4 }).box(x, 0, 0, 0.2, h, 0.2, { no: 'yY' });
    if (g.fine) for (const s of [1, -1]) g.solid(false).beam([x, h - 0.9, 0], [x, h + 0.42, s * b * 0.72], 0.09).solid(true); // prettier-ignore
    g.solid(false).ink('lamp', 0xfff0d6, { glow: 0.7 }).box(x + l / n / 2 - 0.4, h - 0.18, 0, 1.6, 0.07, 0.16, { under: true }).solid(true); // prettier-ignore
  }
}
/** a post at a bay of the rank: number and where the car goes. It is read from -z, from the hall */
export function bay(g, P, no, th, en) {
  g.ink('steel', 0x4a5458).box(0, 0, 0, 0.1, 2.5, 0.1).solid(false); // the board over the heads is in nobody's way, or the camera climbs over it
  for (const f of [180, 0])
    g.at(0, 1.75, 0, f, 1, (g) => {
      g.ink('paint', 0xf2c230, { age: 0.1, glow: 0.4 }).box(-0.62, 0, 0.05, 0.44, 0.78, 0.06, { under: true }).ink('paint', 0x17333c, { glow: 0.4 }).box(0.2, 0, 0.05, 1.2, 0.78, 0.06, { under: true }); // prettier-ignore
      P.sign(g.push().move(-0.62, 0.1, 0.085), [String(no)], 0.4, 0.58, { back: 0xf2c230, ink: 0x17181a, night: 1 });
      P.sign(g.pop().push().move(0.2, 0.06, 0.085), [th, en], 1.12, 0.66, { back: 0x17333c, ink: 0xffffff, night: 1 });
      g.pop();
    });
  g.solid(true);
}
/** a bed with a stone rim, l by w, planted with flowers; the palms are the caller's */
export function bed(g, l, w, flower = 0xe8557a) {
  g.ink('granite', 0x8f8a82, { age: 0.3 }).box(0, 0, 0, l, 0.42, w, { no: 'yY' }).ink('mud', 0x5a4632).flat(rect(-l / 2 + 0.2, -w / 2 + 0.2, l / 2 - 0.2, w / 2 - 0.2), 0.36); // prettier-ignore
  g.ink('granite', 0x9a958c)
    .box(0, 0.38, w / 2 - 0.12, l, 0.08, 0.26)
    .box(0, 0.38, -w / 2 + 0.12, l, 0.08, 0.26);
  g.solid(false).ink('leaf', 0x47702f, { q: 0.75 }).box(0, 0.36, 0, l - 0.9, 0.5, w - 0.9, { top: [0.98, 0.7] }).ink('leaf', flower, { q: 1 }).box(0, 0.36, 0, l - 1.6, 0.72, (w - 0.9) * 0.4, { top: [0.98, 0.6] }).solid(true); // prettier-ignore
}
/** a trolley with two cases on it, pushed to +z */
export function trolley(g) {
  g.ink('metal', 0xb4babe).box(0, 0.16, 0.1, 0.56, 0.05, 0.95, { under: true });
  g.both((g) => g.beam([0.26, 0.2, -0.36], [0.26, 1.02, -0.5], 0.04)).beam([-0.27, 1.02, -0.5], [0.27, 1.02, -0.5], 0.05);
  g.ink('glaze', COPY, { glow: 0.2 }).box(0, 0.22, 0.12, 0.5, 0.28, 0.72, { top: 0.97 }).ink('glaze', 0x2b2e36).box(0.02, 0.5, 0.08, 0.42, 0.24, 0.6, { top: 0.95 }); // prettier-ignore
}
/** a small car for a car park, along z, nose to +z: only to be looked at */
export function car(g) {
  const w = 0.84, y = [0.28, 0.86, 1.44]; // prettier-ignore
  g.ink('glaze', COPY, { age: 0.12, glow: 0.2 });
  const low = [
    [y[0], 2.08],
    [y[1] - 0.12, 2.12],
    [y[1], 1.95],
    [y[1] + 0.06, 1.0],
    [y[1] + 0.06, -1.55],
    [y[1], -2.05],
    [y[0], -2.08],
  ]; // prettier-ignore y, z
  for (let i = 1; i < low.length; i++) { const [a, b] = [low[i - 1], low[i]]; g.quad([-w, ...a], [w, ...a], [w, ...b], [-w, ...b]); } // prettier-ignore
  g.both((g) => g.quad([w, y[0], 2.08], [w, y[0], -2.08], [w, y[1] + 0.04, -2.0], [w, y[1], 1.95]));
  g.box(0, y[2] - 0.04, -0.35, 1.22, 0.05, 1.5);
  g.ink('glass', 0x1f292e, { p: 0 });
  const A = [[-0.78, y[1] + 0.05, 1.05], [0.78, y[1] + 0.05, 1.05], [0.61, y[2], 0.4], [-0.61, y[2], 0.4]], B = [[0.78, y[1] + 0.05, -1.75], [-0.78, y[1] + 0.05, -1.75], [-0.61, y[2], -1.1], [0.61, y[2], -1.1]]; // prettier-ignore
  g.quad(...A)
    .quad(...B)
    .quad(A[1], B[0], B[3], A[2])
    .quad(B[1], A[0], A[3], B[2]);
  if (!g.fine) return;
  g.ink('plain', 0x141517).box(0, 0.16, 0, 1.5, 0.14, 4, { under: true });
  g.both((g) => { for (const z of [1.3, -1.3]) g.at(0.76, 0.31, z, 0, 1, (g) => g.push().roll(90).round([[0, -0.1], [0.31, -0.1], [0.31, 0.1], [0, 0.1]], g.sides(12, 7)).pop()); }); // prettier-ignore
  g.ink('lamp', 0xfff2dc, { p: 0 }).both((g) => g.box(0.6, 0.66, 2.1, 0.34, 0.13, 0.05)).ink('lamp', 0xc02418, { p: 0 }).both((g) => g.box(0.66, 0.7, -2.07, 0.26, 0.13, 0.05)); // prettier-ignore
}
/** the wall that says where one is, l long, words of [Thai, English] towards +z and `back` the other way, on white stone with a wave of tiles below */
export function welcome(g, P, l, words, { colour = 0x2a7f96, back = words } = {}) {
  g.ink('marble', 0xf2efe6, { glow: 0.6 })
    .box(0, 0, 0, l, 3.1, 0.7)
    .ink('granite', 0x6a6c6e)
    .box(0, 0, 0, l + 1, 0.5, 1.5);
  g.solid(false);
  const n = g.fine ? 40 : 10;
  for (const s of [0, 180])
    g.at(0, 0, 0, s, 1, (g) => {
      for (const [k, c, h] of [
        [0, 0x7cc4c8, 1.0],
        [1, colour, 0.8],
      ]) {
        // prettier-ignore
        g.ink('glaze', c, { glow: 0.5 });
        const f = (x) => 0.5 + h * 0.55 + 0.2 * Math.sin(x * 0.9 + k * 2);
        for (let i = 0; i < n; i++) { const a = -l / 2 + (l * i) / n, b = a + l / n, z = 0.36 + k * 0.02; g.quad([a, 0.5, z], [b, 0.5, z], [b, f(b), z], [a, f(a), z], { E: false }); } // prettier-ignore
      }
      P.sign(g.push().move(0, 1.35, 0.37), s ? back : words, l * 0.86, 1.5, { back: 0xf2efe6, ink: 0x1d4f60, night: 0.4 });
      g.pop();
    });
  g.solid(true);
}
/** what somebody holds up who has come to fetch a stranger; it looks to +z */
export function board(g, P, words) {
  // on a slim foot: whoever waits beside it can turn round and step aside
  g.ink('steel', 0x9aa2a8).box(0, 0, 0, 0.34, 0.025, 0.26).box(0, 0.02, -0.012, 0.026, 1.12, 0.018);
  g.ink('paint', 0xf6f4ee, { glow: 0.3 }).box(0, 1.08, 0, 0.62, 0.36, 0.015, { under: true });
  P.sign(g.push().move(0, 1.11, 0.012), words, 0.56, 0.3, { back: 0xf6f4ee, ink: 0x1b1d20, night: 0.4 });
  g.pop();
}

// node tools/test/roadbed.mjs : roads on a hillside
import assert from 'node:assert/strict';
import { beds, BRIDGE } from '../../js/roadbed.js';
const line = (pts, o = {}) => ({
  x: Float32Array.from(pts, (p) => p[0]),
  y: Float32Array.from(pts, (p) => p[1]),
  h: null,
  w: 6,
  c: 5,
  f: 0,
  ox: 1000,
  oy: 2000,
  ...o,
});
const hill = (E, N) => 100 + E * 0.05 + 6 * Math.sin(N / 30) + 2 * Math.sin(E / 9),
  steep = (L) =>
    Math.max(...[...L.g].slice(1).map((g, i) => Math.abs(g - L.g[i]) / Math.hypot(L.x[i + 1] - L.x[i], L.y[i + 1] - L.y[i])));
// smoother than the ground, and never far from it
const A = line([[0, 0], [300, 0], [300, 200]]), // prettier-ignore
  B = line([[150.05, 0.3], [150, -200]]), // ends beside A, not at one of its points
  C = line([[299.9, 0], [500, 0]], { ox: 1000.1 }); // prettier-ignore
beds([A, B, C], { at: hill, box: [-1e6, -1e6, 1e6, 1e6] });
assert(steep(A) < 0.2, 'steep ' + steep(A));
A.g.forEach((g, i) => assert(Math.abs(g - hill(1000 + A.x[i], 2000 + A.y[i])) < 4));
const near = (L, x, y) => {
  let b = 0;
  L.x.forEach((_, i) => Math.hypot(L.x[i] - x, L.y[i] - y) < Math.hypot(L.x[b] - x, L.y[b] - y) && (b = i));
  return L.g[b];
};
assert(Math.abs(B.g[0] - near(A, 150, 0)) < 0.7, 'a side street meets the road');
assert(Math.abs(C.g[0] - near(A, 300, 0)) < 1e-4, 'ends meet');
// a bridge in two pieces over a valley of water
const vale = (E) => (Math.abs(E - 1100) < 60 ? -5 : 12),
  P = [
    line([[0, 0], [30, 0]]),
    line([[30, 0], [100, 0]], { f: BRIDGE }),
    line([[100, 0], [170, 0]], { f: BRIDGE }),
    line([[170, 0], [260, 0]]),
  ]; // prettier-ignore
beds(P, { at: vale, water: (E) => (Math.abs(E - 1100) < 60 ? 0 : null) });
for (const L of [P[1], P[2]]) L.g.forEach((g, i) => assert(g + L.h[i] > 2.9, 'above the water'));
const top = (L, i) => L.g.at(i) + (L.h ? L.h.at(i) : 0);
assert(Math.abs(top(P[1], 0) - top(P[0], -1)) < 1e-4 && Math.abs(top(P[2], -1) - top(P[3], 0)) < 1e-4, 'it meets the banks');
// a lane that the map leads through a pond without a bridge
const D = line([[0, 0], [300, 0]]); // prettier-ignore
beds([D], { at: (E) => (Math.abs(E - 1150) < 40 ? 0 : 3), water: (E) => (Math.abs(E - 1150) < 40 ? 2 : null) });
D.g.forEach((g, i) => assert(Math.abs(D.x[i] - 150) > 40 || g > 2.1, `a lane keeps out of the pond: ${g.toFixed(2)} over a water at 2`));
// and one that runs 5 m beside a pond and lower than it: half of it would be wet
const B2 = line([[0, 0], [300, 0]]); // prettier-ignore
beds([B2], { at: () => 1, water: (E, N) => (N > 2005 - 0.01 ? 2 : null) });
B2.g.forEach((g) => assert(g > 2.1, `a lane beside a pond lies higher than it: ${g.toFixed(2)}`));
// a flyover that rises above the line between its ends
const F = line([[0, 0], [100, 0], [200, 0]], { f: BRIDGE | 4, h: Float32Array.of(0, 6, 0) }); // prettier-ignore
beds([F], { at: (E) => (Math.abs(E - 1100) < 60 ? -4 : 2 + (E - 1000) / 100), box: [-1e6, -1e6, 1e6, 1e6] });
const mid = F.x.findIndex((x) => x > 99);
assert(Math.abs(top(F, 0) - 2) < 1e-4 && Math.abs(top(F, -1) - 4) < 1e-4 && Math.abs(top(F, mid) - 9) < 0.5 && F.h[mid] > 12);
// up a steep mountain with the points of the map now close together, now far apart: no steeper than a highway is, and no kinks
const way = [0];
for (let i = 0; way.at(-1) < 900; i++) way.push(way.at(-1) + [3, 4, 22, 11, 2, 5, 18][i % 7]);
const M = line(
  way.map((x) => [x, 0]),
  { c: 3 },
);
beds([M], { at: (E) => 500 + (E - 1000) * 0.1 + 5 * Math.sin(E / 26), box: [-1e6, -1e6, 1e6, 1e6] });
const rise = [...M.g].slice(1).map((g, i) => (g - M.g[i]) / (M.x[i + 1] - M.x[i])),
  kink = Math.max(...rise.slice(1).map((g, i) => Math.abs(g - rise[i])));
assert(
  Math.max(...rise.map(Math.abs)) < 0.17 && kink < 0.07,
  `a mountain road: ${Math.max(...rise).toFixed(2)}, kink ${kink.toFixed(2)}`,
);
console.log('roadbed ok');

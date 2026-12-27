// A lawn that somebody mows and people walk on: stripes of the mower and tired patches (MOWN, for the skin), blades that stand up where the eye is
// near, longer ones along the kerbs where no mower gets to, and leaves under the trees.
import { M } from '../kit/mats.js';
const { cos, sin, hypot, max, min } = Math;
export const MOWN = `
  if (id == ${M.lawn}) {
    float run = vL.x * .94 + vL.z * .34 + (ns(vL.xz * .11).r - .5) * .5, lane = smoothstep(-.35, .35, sin(run * 2.6)); // there and back, 1.2 m wide
    float tired = smoothstep(.52, .80, ns(vL.xz * .035).g * .65 + ns(vL.zx * .16).r * .35);
    alb *= mix(.86, 1.12, lane * smoothstep(.5, .1, px) + .5 * (1. - smoothstep(.5, .1, px)));
    alb = mix(alb, vec3(.23, .21, .075), tired * .5);
    alb *= .84 + .32 * ns(vL.xz * .55).g;
  }
  if (id == ${M.wash}) { // rain splashes the earth up against everything white, and moss follows
    float up = vL.y + (ns(vec2(vL.x + vL.z, vL.y * 2.) * .9).r - .5) * .34 + (ns(vL.xz * 4.).g - .5) * .12;
    float foot = 1. - smoothstep(.02, .26, up);
    alb = mix(alb, mix(vec3(.30, .28, .22), vec3(.16, .19, .09), ns(vL.xz * 1.7).r), foot * .55);
  }`;
const near = (x, z, L, closed = true) => {
  let d = 1e9;
  for (let i = closed ? 0 : 1, j = closed ? L.length - 1 : 0; i < L.length; j = i++) {
    const [a, b] = L[j], u = L[i][0] - a, v = L[i][1] - b, t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); // prettier-ignore
    d = min(d, hypot(x - a - u * t, z - b - v * t));
  }
  return d;
};
const within = (x, z, L) => {
  let on = false;
  for (let i = 0, j = L.length - 1; i < L.length; j = i++) if (L[i][1] > z !== L[j][1] > z && x < ((L[j][0] - L[i][0]) * (z - L[i][1])) / (L[j][1] - L[i][1]) + L[i][0]) on = !on; // prettier-ignore
  return on;
};
// a hand's breadth of grass, blades 1 high
const blades = (g) => {
  g.solid(false).ink('plain', 0xff00ff, { age: 0.1 });
  for (let i = 0, n = g.close ? 30 : g.fine ? 16 : 5; i < n; i++) {
    const a = i * 2.399, r = 0.36 * Math.sqrt((i + 0.5) / n), h = 0.55 + 0.45 * ((i * 0.618) % 1), w = g.close ? 0.006 : 0.011, b = a * 3.7, k = 0.05 + 0.05 * ((i * 0.38) % 1); // prettier-ignore
    const x = cos(a) * r,
      z = sin(a) * r,
      c = cos(b),
      s = sin(b);
    g.tri([x - s * w, 0, z + c * w], [x + s * w, 0, z - c * w], [x + c * k, h, z + s * k], { E: false });
  }
};
// a few leaves that came down together
const fallen = (g) => {
  g.solid(false).ink('plain', 0xff00ff, { age: 0.3 });
  for (let i = 0; i < (g.fine ? 7 : 3); i++) {
    const a = i * 2.399, r = 0.12 + 0.13 * i, x = cos(a) * r, z = sin(a) * r, b = a * 1.7, c = cos(b) * 0.055, s = sin(b) * 0.055, up = 0.012 + 0.022 * ((i * 0.62) % 1); // prettier-ignore
    g.quad([x - c, 0.008, z - s], [x + s * 0.45, up, z - c * 0.45], [x + c, 0.012, z + s], [x - s * 0.45, up, z + c * 0.45], {
      E: false,
    });
  }
};
/** lawn: outline; ponds: outlines with a kerb; ways: [[line, width], ...]; trees: [[x, z, height], ...]; free(x, z): paved ground beside the ways */
export function lawn(P, { ponds, ways, trees, free = () => false, seed = 11 }) {
  const y = 0.03, rows = [], TINT = [0x86ad4c, 0x97b752, 0x7a9f44, 0xb0b064], main = ponds[0]; // prettier-ignore
  const paved = (x, z) =>
    ponds.some((p) => within(x, z, p)) || free(x, z) || ways.some(([l, w]) => near(x, z, l, false) < w / 2 + 0.12);
  // along the kerbs
  for (const p of ponds)
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length], l = hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; // prettier-ignore
      for (let t = 0.1, k = 0; t < l; t += 0.2, k++)
        for (const s of [1, -1]) {
          const d = 0.46 + 0.05 * sin(k * 2.1 + i), x = a[0] + u[0] * t - u[1] * s * d, z = a[1] + u[1] * t + u[0] * s * d, q = (k * 0.618 + i * 0.37) % 1; // prettier-ignore
          if (paved(x, z) || near(x, z, p) < 0.4) continue;
          rows.push([x, y, z, k * 137, [0.4, 0.09 + 0.17 * q * q, 0.4], TINT[(k * 7 + i) & 3]]);
        }
    });
  P.copies('grass by the kerb', { near: 13, close: 4, far: 60 }, blades, rows);
  // on the lawn round the great pond, cut short
  const X = main.map((p) => p[0]), Z = main.map((p) => p[1]), x0 = min(...X) - 9, x1 = max(...X) + 9, z0 = min(...Z) - 9, z1 = max(...Z) + 9, cut = []; // prettier-ignore
  P.scatter([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0.62, (x, z, q, r) => {
    const a = r(), b = r();
    if (near(x, z, main) > 9 - 3 * a || near(x, z, main) < 0.8 || paved(x, z)) return;
    cut.push([x, y, z, b * 360, [1.05, 0.035 + 0.04 * a, 1.05], TINT[(q * 97) & 3]]);
  }, { seed }); // prettier-ignore
  P.copies('blades of the lawn', { near: 9, close: 3, far: 22 }, blades, cut);
  // under the trees, most of them on the side the wind blows to
  const leaves = [];
  trees.forEach(([x, z, h], i) => {
    for (let k = 0; k < h * 2.2; k++) {
      const a = k * 2.399 + i, r = h * 0.5 * Math.sqrt(((k * 0.618) % 1) * 1.3), X = x + cos(a) * r + 0.6, Z = z + sin(a) * r; // prettier-ignore
      if (ponds.some((p) => within(X, Z, p) || near(X, Z, p) < 0.6)) continue;
      leaves.push([X, paved(X, Z) ? 0.085 : 0.05, Z, k * 97, 0.8 + 0.5 * ((k * 0.38) % 1), [0x8a6a2c, 0xa8842e, 0x6a4a22, 0x9a9a3a][(k + i) & 3]]); // prettier-ignore
    }
  });
  P.copies('fallen leaves', { near: 20, close: 0, far: 70 }, fallen, leaves);
}

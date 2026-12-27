// Things of the cape: sugar palms, boulders, the last crag, the image of Brahma, telescopes, boats.
import { head } from '../kit/figures.js';
import { mix } from '../kit/mesh.js';
import { COPY } from '../kit/mats.js';
const { PI, sin, cos, abs, floor, max, min, hypot } = Math;
const hash = (x, z) => { const s = sin(x * 127.1 + z * 311.7) * 43758.5453; return s - floor(s); }; // prettier-ignore
/** smooth noise from 0 to 1 */
export function rough(x, z) {
  const X = floor(x), Z = floor(z), a = x - X, b = z - Z, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b); // prettier-ignore
  return mix(mix(hash(X, Z), hash(X + 1, Z), s), mix(hash(X, Z + 1), hash(X + 1, Z + 1), s), t);
}
/** a sugar palm, 11 m high: a straight dark trunk, a round head of stiff fans, some dry ones hanging under it */
export function sugarPalm(g) {
  const H = 10.2, n = g.level === 0 ? 19 : g.close ? 34 : 28; // prettier-ignore
  g.ink('bark', 0x5c5248, { age: 0.5 }).tube(g.level === 0 ? [[0, -0.6, 0, 0.3], [0.12, 10.2, 0.04, 0.2]] : [[0, -0.6, 0, 0.36], [0.02, 0.5, 0, 0.27], [0.06, 4, 0.03, 0.2], [0.1, 7, 0.04, 0.24], [0.12, H, 0.04, 0.2]], g.sides(9, 3)); // prettier-ignore
  g.solid(false);
  if (g.fine) g.ink('plain', 0x2c2018);
  for (let i = 0; i < 5; i++) { const a = i * 2.4; g.ball(0.12 + 0.34 * cos(a), H - 0.25 - 0.07 * (i % 2), 0.04 + 0.34 * sin(a), 0.13, 0.13, 0.13, 6); } // prettier-ignore
  for (let i = 0; i < n; i++) {
    const dry = i >= n * 0.8, a = i * 2.39996, up = dry ? -0.95 : mix(1.35, -0.45, (i + 0.5) / (n * 0.8)); // prettier-ignore
    const d = [cos(a) * cos(up), sin(up), sin(a) * cos(up)], l = dry ? 0.9 : 1.15 + 0.25 * hash(i, 3), w = (dry ? 0.7 : 1.05) * (g.level === 0 ? 1.18 : 1); // prettier-ignore
    const c = [0.12 + d[0] * l, H + d[1] * l, 0.04 + d[2] * l], r = [-sin(a), 0, cos(a)], q = [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]]; // prettier-ignore
    const at = (t, k, dip) => [0, 1, 2].map((j) => c[j] + (d[j] * cos(t) + r[j] * sin(t)) * k + q[j] * dip);
    g.ink('leaf', dry ? 0x8a6a3a : [0x5f7a38, 0x54702f, 0x6c843e][i % 3]);
    if (g.level === 0) {
      // from afar: a fan of four points
      for (let k = 0; k < 4; k++) { const t = -1.9 + k * 0.95, a0 = at(t, w * 0.82, 0.05), a1 = at(t + 0.95, w * (k % 2 ? 1.05 : 0.9), 0); g.tri(c, a1, a0).tri(c, a0, a1); } // prettier-ignore
      continue;
    }
    const m = g.close ? 13 : 8;
    for (let k = 0; k < m; k++) {
      const s = (k + 0.5) / m, t0 = mix(-2.35, 2.35, k / m), t1 = mix(-2.35, 2.35, (k + 1) / m), tm = (t0 + t1) / 2; // prettier-ignore
      const e = w * (0.92 + 0.16 * hash(i, k)), dip = 0.12 * (1 - abs(s - 0.5)) * w; // prettier-ignore
      // each blade is folded along its middle and pointed
      g.tri(c, at(t1, e * 0.78, dip), at(tm, e, 0)).tri(c, at(tm, e, 0), at(t0, e * 0.78, dip)).tri(c, at(tm, e, 0), at(t1, e * 0.78, dip)).tri(c, at(t0, e * 0.78, dip), at(tm, e, 0)); // prettier-ignore
    }
    // the stalk that carries the fan
    g.ink('bark', dry ? 0x6a5638 : 0x7a7a44).tube([[0.12, H - 0.12, 0.04, 0.05], [...c, 0.024]], 3, { caps: false }); // prettier-ignore
  }
  g.solid(true);
}
/** a boulder about 2 m across */
export function boulder(g, colour = COPY) {
  const n = g.fine ? 9 : 5, seed = 1; // prettier-ignore
  const ring = Array.from({ length: n }, (_, i) => { const a = (-i / n) * 2 * PI, r = 1 + 0.35 * (hash(i, seed) - 0.5); return [cos(a) * r, sin(a) * r]; }); // prettier-ignore
  const L = g.fine ? [[0.9, -0.7], [1.06, 0], [0.98, 0.42], [0.7, 0.8], [0.3, 0.98], [0, 1]] : [[1, -0.7], [0.95, 0.4], [0.5, 0.9], [0, 0.95]]; // prettier-ignore
  g.ink('rock', colour, { q: 0.05, age: 0.4 }).loft(L, ring);
}
/** a ridge of rock that runs from a to b and sinks into the sea; w: half its width, h: [height at a, at b], y: the level of the sea */
export function crag(g, a, b, w, h, y, seed = 1) {
  const d = [b[0] - a[0], b[1] - a[1]], l = hypot(...d), t = [d[0] / l, d[1] / l]; // prettier-ignore
  const edge = (q) => 1 - abs(2 * q - 1); // a crest where the noise is in the middle
  g.ink('rock', 0x84705a, { q: 0.02, age: 0.3 }).sheet(
    (u, v) => {
      const s = u * l, k = v * 2 - 1, W = mix(w[0], w[1], u) * (0.55 + 0.75 * rough(s * 0.11 + seed, 7 + (k > 0 ? 3 : 0))); // prettier-ignore
      const x = a[0] + t[0] * s + t[1] * k * W, z = a[1] + t[1] * s - t[0] * k * W; // prettier-ignore
      // slabs that all lean the same way, broken across: teeth, not mounds
      const tooth = edge(rough(s * 0.17 + k * 0.5, seed)), blade = edge(rough((s + k * W * 0.6) * 0.3, seed + 4)), chip = rough(x * 0.9, z * 0.9); // prettier-ignore
      const flank = max(0, 1 - abs(k + 0.6 * (rough(s * 0.07, seed) - 0.5)) ** 1.3), end = min(1, (1 - u) * 5), top = mix(h[0], h[1], u ** 0.8); // prettier-ignore
      let q = top * flank ** 0.7 * end * (0.18 + 0.8 * tooth ** 1.7 + 0.45 * blade ** 2) + 0.7 * chip * flank;
      const s0 = (q + 0.5 * k) / 1.3, f = s0 - floor(s0); // prettier-ignore
      q = mix(q, (floor(s0) + f ** 4) * 1.3 - 0.5 * k, 0.55 * flank);
      return [x + 0.6 * (chip - 0.5), y - 1.2 + q + (abs(k) > 0.99 ? -7 : 0), z + 0.6 * (rough(x * 1.1, z * 0.8) - 0.5)];
    },
    max(10, l / (g.fine ? 0.9 : 3)),
    max(8, (w[0] + w[1]) / (g.fine ? 1.1 : 3)),
    { E: false },
  );
}
/** Brahma, seated, with four faces and four pairs of arms, h high */
export function brahma(g, h) {
  const gold = () => g.ink('gold', undefined, { glow: 0.9, age: 0.15 });
  g.push().size(h);
  gold().loft(
    [
      [0.44, 0],
      [0.46, 0.03],
      [0.4, 0.07],
      [0.42, 0.1],
    ],
    [
      [1, 0.8],
      [1, -0.8],
      [-1, -0.8],
      [-1, 0.8],
    ],
  );
  g.ball(0, 0.17, 0.06, 0.34, 0.085, 0.24, 14).both((g) => g.ball(0.24, 0.17, 0.12, 0.16, 0.075, 0.13, 10));
  g.tube([[0, 0.14, 0, 0.15], [0, 0.26, 0, 0.12], [0, 0.36, 0, 0.13], [0, 0.46, 0, 0.165], [0, 0.53, 0, 0.1], [0, 0.57, 0, 0.055], [0, 0.62, 0, 0.055]], 14, { smooth: 2 }); // prettier-ignore
  if (g.fine) {
    // four arms to a side, each hand with something in it
    g.both((g) => [[0.36, 0.2, 0.2], [0.42, 0.36, 0.16], [0.42, 0.52, 0.1], [0.32, 0.68, 0.06]].forEach(([x, y, z], i) => { g.tube([[0.15, 0.49, 0, 0.045], [0.25 + 0.02 * i, 0.4 + 0.07 * i, 0.02, 0.037], [x, y, z, 0.026]], 7, { smooth: 2 }).ball(x, y + 0.03, z, 0.035, 0.05, 0.035, 8); })); // prettier-ignore
    g.round(
      [
        [0.13, 0.49],
        [0.16, 0.505],
        [0.155, 0.525],
        [0.08, 0.55],
      ],
      18,
    );
    for (let i = 0; i < 4; i++) g.push().turn(i * 90).move(0, 0.6, 0.03).ink('gold', undefined, { glow: 0.9 }), g.close ? head(g, 0.19, { flame: 0.001, ink: () => g.ink('gold', undefined, { glow: 0.9 }) }) : g.ball(0, 0.09, 0, 0.075, 0.1, 0.075, 8), g.pop(); // prettier-ignore
    gold().round(
      [
        [0.13, 0.745],
        [0.135, 0.775],
        [0.1, 0.785],
        [0.105, 0.81],
        [0.075, 0.82],
        [0.08, 0.85],
        [0.05, 0.86],
        [0.03, 0.93],
        [0, 1],
      ],
      14,
    );
  } else
    g.ball(0, 0.7, 0, 0.1, 0.12, 0.1, 6).round(
      [
        [0.11, 0.76],
        [0, 1],
      ],
      5,
    );
  g.pop();
}
/** a telescope for a coin */
export function telescope(g) {
  g.ink('paint', 0x2a5a8a, { age: 0.3 }).round([[0.2, 0], [0.2, 0.06], [0.07, 0.1], [0.06, 1.1], [0.1, 1.16], [0, 1.2]], 10).box(0, 0.75, 0.09, 0.2, 0.26, 0.14); // prettier-ignore
  g.push().move(0, 1.3, 0).tilt(4).ink('paint', 0xd8d4c8, { age: 0.2 }).tube([[0, 0, -0.35, 0.05], [0, 0, 0.1, 0.075], [0, 0, 0.45, 0.095]], 10, { flat: true }).ink('glass', 0x304858).ball(0, 0, 0.44, 0.08, 0.08, 0.03, 8).pop(); // prettier-ignore
}
/** a sailing yacht, its deck at y = 0.9 */
export function yacht(g) {
  g.ink('glaze', 0xf4f2ea).loft([[1, 1], [0.86, 0.3], [0.3, -0.5]], [[-1.2, -5], [1.2, -5], [1.6, -1], [1.3, 2.4], [0, 6], [-1.3, 2.4], [-1.6, -1]].reverse()).ink('teak', 0xa8814e).flat([[-1.1, -4.8], [1.1, -4.8], [1.4, -1], [1.1, 2.2], [0, 5.4], [-1.1, 2.2], [-1.4, -1]].reverse(), 1.02); // prettier-ignore
  g.ink('glaze', 0xe8e4da).box(0, 1, -0.4, 1.7, 0.6, 3.4, { top: [0.8, 0.85] }).ink('metal', 0xc8ccd0).tube([[0, 1, 0.8, 0.09], [0, 14.5, 0.8, 0.05]], 6).tube([[0, 2.1, 0.8, 0.07], [0, 2, -4.2, 0.05]], 5); // prettier-ignore
  g.ink('cloth', 0xf8f6ee, { p: 0.2 });
  const main = (u, v) => [0.5 * sin(PI * u) * (1 - v * 0.6), mix(2.2, 14, v), mix(0.7, mix(-4, 0.6, v), u)], jib = (u, v) => [0.6 * sin(PI * u) * (1 - v), mix(1.4, 12.4, v), mix(0.95, mix(5.6, 0.95, v), 1 - u)]; // prettier-ignore
  for (const f of [main, jib])
    g.sheet(f, 5, 6, { E: false }).sheet((u, v) => f(1 - u, v), 5, 6, {
      E: false,
    });
}

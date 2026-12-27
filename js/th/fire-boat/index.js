// The picture stands along z, seen from the bank in the west and from the other side: x across, y up. Every dot is a lamp.
import { COPY } from '../kit/mats.js';
import { eye } from './state.js';
export { place } from './place.js';
const { sin, cos, PI, hypot, max, floor } = Math;
const noise = (i) => (((sin(i * 127.1 + 11.7) * 43758.5453) % 1) + 1) % 1;
const WARM = 0xffb648,
  RED = 0xff6a28,
  PALE = 0xffe0a0;
export const EYE = [0, 11.25, -13.75];
export const RAFT = -101; // the middle of the raft at the bank
// ---- the picture: lists of [z, y] ----
const smooth = (P, n = 14) => {
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b, c, d] = [P[max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push(
        b.map(
          (_, j) =>
            0.5 *
            (2 * b[j] +
              (c[j] - a[j]) * t +
              (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
              (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3),
        ),
      );
    }
  }
  return [...out, P.at(-1)];
};
function picture() {
  const dots = [];
  const dot = (z, y, c = WARM, s = 1) =>
    dots.push([(noise(dots.length) - 0.5) * 0.12, y, z, 0, s * (0.85 + 0.3 * noise(dots.length + 7)), c]);
  // lamps along a line, so many metres from one to the next
  const line = (P, step, c, s) => {
    let left = 0;
    for (let i = 1; i < P.length; i++) {
      const [a, b] = [P[i - 1], P[i]],
        l = hypot(b[0] - a[0], b[1] - a[1]);
      for (; left < l; left += step) dot(a[0] + ((b[0] - a[0]) * left) / l, a[1] + ((b[1] - a[1]) * left) / l, c, s);
      left -= l;
    }
  };
  // the body, [z, y, half as wide]
  const body = smooth([[17, 3.4, 0.08], [14, 5.1, 0.42], [10.6, 3.5, 0.72], [7, 5.1, 0.92], [3.4, 3.6, 1.02], [-0.4, 5.1, 1.08], [-4.2, 3.8, 1.12], [-7.8, 4.7, 1.16], [-10.6, 6.9, 1.12], [-11.3, 9, 1.0], [-12.2, 10.6, 0.95]]); // prettier-ignore
  const side = (s) => body.map(([z, y, w], i) => { const [a, b] = [body[max(0, i - 1)], body[Math.min(body.length - 1, i + 1)]], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [z - (s * w * (b[1] - a[1])) / l, y + (s * w * (b[0] - a[0])) / l]; }); // prettier-ignore
  const [up, low] = [side(-1), side(1)];
  line(up, 0.2, WARM, 1.1);
  line(low, 0.2, WARM, 1.1);
  // scales: bows between the two
  for (let i = 6; i < body.length - 3; i += 4) {
    const [a, b, c] = [up[i], body[Math.min(body.length - 1, i + 4)], low[i]];
    line(smooth([a, [b[0], b[1]], c], 6), 0.26, RED, 0.8);
  }
  // a comb of flames along the back
  for (let i = 8; i < body.length - 4; i += 6) {
    const a = up[i], b = up[i + 3], d = [(a[0] - body[i][0]) * 0.6, (a[1] - body[i][1]) * 0.6]; // prettier-ignore
    const l = hypot(...d) || 1, h = 0.75; // prettier-ignore
    line([a, [b[0] + 0.35 + (d[0] / l) * h, b[1] + (d[1] / l) * h], b], 0.2, PALE, 0.75);
  }
  // the head looks up the river
  line(smooth([[-11.4, 11.4], [-12.4, 12.3], [-13.8, 12.35], [-15.3, 11.7], [-16.7, 11.35], [-17.5, 11.9], [-17.9, 12.7]]), 0.17, WARM, 1.15); // prettier-ignore
  line(smooth([[-17.5, 11.9], [-17.3, 11], [-16.2, 10.65], [-14.9, 10.55], [-14.2, 10.3]]), 0.17, WARM, 1.1); // prettier-ignore
  line(smooth([[-14.2, 10.3], [-15.2, 9.75], [-16.4, 9.5], [-16.9, 9.85]]), 0.17, WARM, 1.1); // prettier-ignore
  line(smooth([[-16.9, 9.85], [-16.2, 9.1], [-14.8, 8.8], [-13.3, 9.1], [-12.6, 9.7]]), 0.17, WARM, 1.1); // prettier-ignore
  for (const z of [-15.1, -15.8, -16.5])
    line(
      [
        [z, 10.5],
        [z - 0.1, 10.05],
      ],
      0.16,
      PALE,
      0.8,
    ); // teeth
  line(smooth([[-15.4, 9.9], [-17.4, 9.6], [-18.3, 10.2], [-19, 9.7]]), 0.18, RED, 0.9); // prettier-ignore
  // the crown: three flames, the greatest in front
  for (const [z, y, h, d] of [
    [-13.2, 12.4, 3.3, 1.5],
    [-12.1, 12.2, 2.5, 1.7],
    [-11.2, 11.3, 1.8, 1.7],
  ]) {
    // prettier-ignore
    line(smooth([[z - 0.45, y], [z - 0.25, y + h * 0.5], [z + d, y + h]]), 0.18, PALE, 0.95); // prettier-ignore
    line(smooth([[z + 0.55, y - 0.2], [z + 0.75, y + h * 0.38], [z + d, y + h]]), 0.18, WARM, 0.95); // prettier-ignore
  }
  // the rim of the eye: the eye itself is still to be lit
  for (let k = 0; k < 13; k++) dot(EYE[2] + 0.55 * cos((k / 13) * 2 * PI), EYE[1] + 0.38 * sin((k / 13) * 2 * PI), RED, 0.8);
  // a stupa over the middle of the back, in outline
  for (const s of [1, -1]) {
    line(smooth([[4 + 3.4 * s, 6.9], [4 + 3.4 * s, 7.6], [4 + 2.7 * s, 7.7], [4 + 2.6 * s, 8.5], [4 + 1.9 * s, 8.7], [4 + 1.75 * s, 9.9], [4 + 0.9 * s, 11.1], [4 + 0.5 * s, 11.6], [4 + 0.32 * s, 13.4], [4, 16]], 8), 0.21, PALE, 1); // prettier-ignore
  }
  for (const [y, w] of [[6.9, 3.4], [7.65, 3], [8.6, 2.2], [9.9, 1.7], [11.6, 0.45]]) line([[4 - w, y], [4 + w, y]], 0.23, WARM, 0.8); // prettier-ignore
  for (const z of [-5.5, 11.8]) for (let k = 0; k < 8; k++) line([[z, z < 0 ? 10.6 : 9.6], [z + 0.95 * cos((k * PI) / 4), (z < 0 ? 10.6 : 9.6) + 0.95 * sin((k * PI) / 4)]], 0.23, k % 2 ? RED : PALE, 0.8); // prettier-ignore
  // the river below it, three rows of waves
  for (const [y, h, q] of [[1.0, 0.22, 0], [1.55, 0.26, 1.1], [2.15, 0.3, 2.3]]) line(Array.from({ length: 150 }, (_, i) => [-18 + i * 0.242, y + h * sin(i * 0.38 + q)]), 0.21, y > 2 ? WARM : RED, 0.85); // prettier-ignore
  return dots;
}
export function build(P) {
  P.moves('eye', { at: EYE, far: 1500, cast: false }, (g) => g.ink('lamp', 0xfff2d0).ball(0, 0, 0, 0.2, 0.22, 0.3, 12), (o, t) => {
    // it catches, sinks once, and burns
    const s = eye.until > Date.now() ? 1 + 0.12 * sin((t % 100) * 9) : 0.001;
    o.scale.set(s, s, s);
  }); // prettier-ignore
  const dots = picture();
  // a flame over a little cup; from afar a point
  P.copies('lamps', { near: 700, close: 34, far: 1800, cast: false }, (g) => {
    const r = 0.052;
    if (!g.close) return g.ink('lamp', COPY).round([[0, -0.1], [0.1, 0], [0, 0.13]], 4);
    g.ink('lamp', COPY).round([[0, -0.05], [r * 0.8, -0.01], [r * 0.7, 0.05], [r * 0.25, 0.12], [0, 0.17]], 7); // prettier-ignore
    if (g.close) g.ink('steel', 0x7a6a58).round([[0.04, -0.13], [0.055, -0.05], [0.05, -0.05], [0.03, -0.12]], 8); // prettier-ignore
  }, dots); // prettier-ignore
  // ---- what carries it ----
  P.part('frame', { near: 130, close: 24, far: 700 }, (g) => {
    g.ink('bamboo', 0x8a7448, { age: 0.5 });
    const top = (z) => (z < -10 ? 15.4 : z > 0 && z < 8 ? 16 : z < -3 || z > 13.6 ? 8.6 : 12);
    for (let z = -18; z <= 18.01; z += 2.25) {
      g.tube([[0.14, 0.3, z, 0.055], [0.14, top(z), z, 0.035]], 5); // prettier-ignore
      if (Math.round((z + 18) / 2.25) % 2 === 0) for (const s of [-1, 1]) g.tube([[s * 2.3, 0.5, z, 0.05], [0.14, top(z) * 0.72, z, 0.04]], 5); // prettier-ignore
    }
    for (let y = 1.4; y < 16; y += 1.6) {
      const Z = [];
      for (let z = -18; z <= 18.01; z += 2.25) (top(z) > y ? Z : []).push(z);
      let from = null;
      for (let z = -18; z <= 20.3; z += 2.25) {
        const on = z <= 18.01 && Z.some((q) => Math.abs(q - z) < 0.1);
        if (on && from === null) from = z;
        if (!on && from !== null) (g.tube([[0.2, y, from - 0.3, 0.035], [0.2, y, z - 2.25 + 0.3, 0.035]], 4), (from = null)); // prettier-ignore
      }
    }
  });
  P.part('rafts', { near: 130, far: 900, solid: true }, (g) => {
    for (const s of [-1, 1]) {
      g.ink('metal', 0x3a5a78, { age: 0.7 });
      for (let z = -17; z <= 17; z += 1.9) g.push().move(s * 2, 0.12, z).tilt(90).round([[0, -0.86], [0.3, -0.86], [0.31, 0], [0.3, 0.86], [0, 0.86]], 12).pop(); // prettier-ignore
    }
    g.ink('bamboo', 0x9a8454, { age: 0.5 });
    g.box(0, 0.4, 0, 5, 0.074, 36.4);
    for (let z = -18; z <= 18.1; z += g.fine ? 0.5 : 2) g.box(0, 0.4, z, 5.2, 0.08, g.fine ? 0.34 : 1.6);
    g.ink('teak', 0x5e4632);
    for (const x of [-2.3, 0, 2.3]) g.box(x, 0.3, 0, 0.14, 0.12, 37);
  });
  // ---- the raft at the bank: a deck, a rail, lamps still to be hung ----
  P.part('landing', { near: 90, close: 16, far: 400, solid: true }, (g) => {
    g.ink('teak', 0x7a6048, { age: 0.6 });
    g.box(RAFT, 0.5, 0, 10.9, 0.117, 7.9); // one falls through the smallest gap between boards
    const n = g.fine ? 30 : 8;
    for (let i = 0; i < n; i++) g.box(RAFT, 0.5, -4 + (8 * (i + 0.5)) / n, 11, 0.12, (8 / n) * 0.93);
    g.ink('metal', 0x3a5a78, { age: 0.7 });
    for (let x = -4.4; x <= 4.5; x += 2.2) for (const z of [-2.6, 2.6]) g.push().move(RAFT + x, 0.18, z).tilt(90).round([[0, -1], [0.3, -1], [0.31, 0], [0.3, 1], [0, 1]], 12).pop(); // prettier-ignore
    g.ink('bamboo', 0xa89058);
    for (const x of [-5.3, -1.8, 1.8, 5.3]) g.tube([[RAFT + x, 0.6, -3.9, 0.04], [RAFT + x, 3, -3.9, 0.035]], 6); // prettier-ignore
    g.tube([[RAFT - 5.5, 2.9, -3.9, 0.03], [RAFT + 5.5, 2.9, -3.9, 0.03]], 6).tube([[RAFT - 5.5, 1.5, -3.9, 0.03], [RAFT + 5.5, 1.5, -3.9, 0.03]], 6); // prettier-ignore
    // the way up the bank
    g.ink('teak', 0x6e543c, { age: 0.7 }).box(RAFT - 8, 0.5, 0, 6, 0.12, 1.8);
    // a bench with cups in rows, a can of oil
    g.ink('teak', 0x6a4e36).box(RAFT - 3, 0.62, -2.7, 2.6, 0.62, 0.8, { under: true });
    if (g.fine) for (let i = 0; i < 40; i++) g.ink('steel', 0x9a8c78).push().move(RAFT - 4.1 + (i % 10) * 0.24, 1.24, -2.98 + floor(i / 10) * 0.18).round([[0.045, 0], [0.06, 0.07], [0.05, 0.07], [0, 0.03]], 8).pop(); // prettier-ignore
    g.ink('metal', 0xb8902a).box(RAFT - 0.9, 0.62, -2.7, 0.34, 0.5, 0.24);
  });
  const strung = [];
  for (let i = 0; i < 44; i++)
    strung.push([RAFT - 5.3 + (i % 22) * 0.505, i < 22 ? 2.76 : 1.36, -3.9, 0, 1.1, i % 3 ? WARM : PALE]);
  for (let i = 0; i < 40; i++) if (noise(i + 60) < 0.45) strung.push([RAFT - 4.1 + (i % 10) * 0.24, 1.33, -2.98 + floor(i / 10) * 0.18, 0, 0.8, WARM]); // prettier-ignore
  P.copies('strung', { near: 400, far: 500, cast: false }, (g) => g.ink('lamp', COPY).round([[0, -0.05], [0.042, -0.01], [0.036, 0.05], [0.013, 0.12], [0, 0.17]], 6), strung); // prettier-ignore
  // ---- light ----
  P.flood(0xffa040, 0.55, 8);
  for (const z of [-15, -9, -2, 4, 11]) P.lamp(-1.2, 4.5, z, 2.2, 0xffa040, { spark: false });
  P.lamp(RAFT - 2.4, 2.5, -2.9, 1.1, 0xffb050, { spark: false });
  P.lamp(RAFT + 3, 2.6, -3.2, 0.9, 0xffb050, { spark: false });
  P.point({ id: 'raft', name: 'The raft at the bank', local: 'แพริมโขง', x: RAFT, y: 0.62, z: 0.6, r: 5, kind: 'view', about: 'From here the lamps are carried out, a crate at a time.' }); // prettier-ignore
}

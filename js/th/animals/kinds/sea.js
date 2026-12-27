// What swims: fish of rivers, reefs and temple piers, sharks, rays, dolphins, jellyfish. Rows of cross sections, fins as leaves.
import { ss, mix } from '../field.js';
import { smooth } from './buffalo.js';
const { sin, cos, PI, sqrt, max, abs } = Math;
// profile: [share of the length from the nose, middle, up, down, half width] in shares of the length
const line = (P, n) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      x = P[0][0] + (P.at(-1)[0] - P[0][0]) * (t < 0.5 ? 2 * t * t * 0.8 + t * 0.2 : t); // denser at the head
    let k = 0;
    while (k < P.length - 2 && P[k + 1][0] < x) k++;
    const q = (j) => P[max(0, Math.min(P.length - 1, j))],
      f = (x - P[k][0]) / (P[k + 1][0] - P[k][0]);
    return P[0].map((_, m) => {
      if (!m) return x;
      const [a, b, c, d] = [q(k - 1)[m], q(k)[m], q(k + 1)[m], q(k + 2)[m]];
      return max(m > 1 ? 0.0004 : -9, b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))));
    });
  });
const NB = 6;
export function fish(S) {
  const L = S.long,
    X = (t) => (0.5 - t) * L,
    B = [0.06, 0.3, 0.48, 0.64, 0.79, 0.93].map((t, i) => ['s' + i, X(t)]),
    a = S.stiff ?? 1,
    tall = S.whale ? 'pitch' : 'yaw';
  const tie = (x) => {
    for (let k = 0; k < NB - 1; k++) if (x <= B[k][1] && x >= B[k + 1][1]) { const t = (B[k][1] - x) / (B[k][1] - B[k + 1][1]); return [[B[k][0], 1 - t], [B[k + 1][0], t]]; }
    return [[x > B[0][1] ? 's0' : 's' + (NB - 1), 1]];
  }; // prettier-ignore
  return {
    size: L,
    height: L * 0.3,
    afloat: true,
    fish: true,
    thin: true,
    sheds: 0,
    trunk: [L * 0.4, L * 0.1],
    lods: [0, 0, 0],
    bones: {
      ...Object.fromEntries(B.map(([n, x], i) => [n, [i ? B[i - 1][0] : null, x, 0, 0]])),
      finR: ['s1', X(S.pec?.at[0] ?? 0.3), (S.pec?.at[1] ?? -0.05) * L, (S.pec?.at[2] ?? 0.08) * L],
      ...S.bones?.(L, X),
    },
    swing: {
      ...Object.fromEntries(B.map(([n], i) => [n, { [tall]: [(S.wag ?? [0.05, 0.05, 0.1, 0.18, 0.26, 0.34])[i] * a * (S.whale ? 0.8 : 1), i * 0.85, 0, 0], ...(S.whale ? { yaw: [0, 0, 0, 0.16] } : { yaw: [(S.wag ?? [0.05, 0.05, 0.1, 0.18, 0.26, 0.34])[i] * a, i * 0.85, 0, i ? 0.22 : 0] }) }])), // prettier-ignore
      finR: { roll: [S.pec?.row ?? 0.12, 0.6, 0], yaw: [(S.pec?.row ?? 0.12) * 1.2, 2, 0] },
      ...S.swing,
    },
    build(F) {
      const n = (S.rows ?? [26, 14, 7])[F.fine],
        seg = (S.round ?? [16, 10, 6])[F.fine],
        P = line(S.profile, n);
      const [nose] = P,
        cap = [
          [nose[0] - 0.004, nose[1], 0.0002, 0.0002, 0.0002],
          [nose[0] - 0.003, nose[1], nose[2] * 0.7, nose[3] * 0.7, nose[4] * 0.7],
        ]; // the snout is closed
      F.loft([...cap, ...P].map(([t, y, u, d, w]) => [X(t), y * L, u * L, d * L, w * L, typeof S.square === 'function' ? S.square(t) : (S.square ?? 1)]), seg, B, { over: S.over, skin: S.skinAt, swell: S.swell }); // prettier-ignore
      // unpaired fins: outline points [share of the length at the root, height of the root, share at the edge, height of the edge]
      for (const f of S.fins || []) {
        const line = smooth(f.line, [4, 2, 1][F.fine]),
          R = line.length;
        F.fin(line.map(([t, y]) => [X(t), y * L, 0]), line.map(([, , t, y]) => [X(t), y * L, 0]), { ties: (u, v) => { const q = line[Math.round(u * (R - 1))]; return tie(X(mix(q[0], q[2], v * (f.limp ?? 0.6)))); }, cols: F.fine ? 1 : 3, over: f.over ?? S.finOver ?? (() => [0, 0, 1]), matter: S.solid ? 0 : 6 }); // prettier-ignore
      }
      F.pair(() => {
        // the eyeball sits in the head: only the cornea stands out
        const e = S.eye,
          k = P.reduce((a, q) => (Math.abs(q[0] - e.at[0]) < Math.abs(a[0] - e.at[0]) ? q : a)),
          dy = e.at[1] - k[1],
          wide = k[4] * sqrt(max(0.05, 1 - (dy / (dy > 0 ? k[2] : k[3])) ** 2));
        F.eye('s0', [X(e.at[0]), e.at[1] * L, (wide - e.r * 0.72) * L], e.r * L, [0.25, 0.05, 1], e.colour);
        for (const f of S.pairs || []) F.fin(smooth(f.line, [3, 2, 1][F.fine]).map(([t, y, z]) => [X(t), y * L, z * L]), smooth(f.line, [3, 2, 1][F.fine]).map(([, , , t, y, z]) => [X(t), y * L, z * L]), { ties: f.bone ?? 'finR', cols: F.fine ? 1 : 3, over: f.over ?? S.finOver ?? (() => [0, 0, 1]), matter: S.solid ? 0 : 6, up: [0, 1, 0.3] }); // prettier-ignore
      });
      S.extras?.(F, { L, X, B, tie });
    },
    skin: S.skin ?? `${SCALES} rough = .32; gloss = 1.;`,
    feather: `h += .0; a *= .7 + .5 * smoothstep(.2, .8, fract(vX.x * 7. + .5)); thin = .8;`,
    poses: { stand: { wave: 0.4 }, swim: { wave: 1 } },
    ...S.also,
  };
}
const SCALES = `{ vec2 u = vec2(vX.x * SIZE, vX.y * SIZE * .42); u.y += .5 * mod(floor(u.x), 2.); vec2 c = fract(u) - .5; float w = max(fwidth(u.x), fwidth(u.y)), k = smoothstep(.6, .15, w);
      a *= 1. + k * (.45 * smoothstep(.5, .0, c.x + .2 + c.y * c.y * 2.) - .2); }`;
const sc = (n) => SCALES.replaceAll('SIZE', n + '.');
const tailFork = (t0, h, t1, H, dip) => ({ line: [[t0, h, t1, H], [t0 + 0.01, h * 0.7, mix(t1, t0, dip * 0.4), H * 0.6], [t0 + 0.02, 0, mix(t1, t0, dip), 0], [t0 + 0.01, -h * 0.7, mix(t1, t0, dip * 0.4), -H * 0.6], [t0, -h, t1, -H]], limp: 1 }); // prettier-ignore
const pec = (t, y, z, l, w = 0.4) => ({ line: [[t, y + 0.02, z, t + l * 0.75, y + 0.0, z + l * 0.62], [t + 0.012, y, z, t + l * 0.95, y - l * 0.3, z + l * 0.5], [t + 0.02, y - 0.02, z, t + l * 0.8, y - l * 0.55, z + l * 0.3]] }); // prettier-ignore
// striped catfish of the temple piers: smooth, silver-grey, whiskered
export const catfish = {
  id: 'catfish',
  en: 'Striped catfish',
  th: 'ปลาสวาย',
  ...fish({
    long: 0.7,
    profile: [[0, 0.0, 0.012, 0.014, 0.03], [0.05, 0.005, 0.04, 0.035, 0.062], [0.14, 0.005, 0.068, 0.058, 0.074], [0.28, 0, 0.09, 0.085, 0.07], [0.45, 0, 0.082, 0.085, 0.056], [0.65, 0.005, 0.06, 0.055, 0.035], [0.82, 0.01, 0.036, 0.03, 0.017], [0.9, 0.012, 0.034, 0.03, 0.01]], // prettier-ignore
    fins: [
      tailFork(0.885, 0.03, 1.02, 0.12, 0.62),
      { line: [[0.27, 0.088, 0.33, 0.19], [0.31, 0.09, 0.37, 0.14], [0.36, 0.088, 0.38, 0.1]] },
      { line: [[0.72, 0.05, 0.76, 0.075], [0.74, 0.048, 0.785, 0.068]] },
      { line: [[0.5, -0.08, 0.55, -0.13], [0.6, -0.062, 0.65, -0.115], [0.7, -0.045, 0.74, -0.085], [0.8, -0.028, 0.82, -0.05]] },
    ], // prettier-ignore
    pec: { at: [0.17, -0.04, 0.06] },
    pairs: [
      pec(0.17, -0.035, 0.062, 0.12),
      {
        line: [
          [0.42, -0.08, 0.03, 0.5, -0.115, 0.05],
          [0.45, -0.08, 0.025, 0.5, -0.12, 0.035],
        ],
        bone: 's2',
      },
    ],
    eye: { at: [0.07, -0.004, 0.0625], r: 0.0105, colour: [0.2, 0.18, 0.12] },
    over: (t, a) => [ss(0.4, 0.05, a) * 0.9, ss(0.5, 0.8, a), 0],
    skin: `a = mix(a, c1, .55 * smoothstep(.035, .0, abs(vX.y - .42 + .02 * sin(vX.x * 9.)) - .012) * step(.1, vX.x)); a *= 1. + nz(b, .4).r * .3; rough = .22; gloss = 1.;`,
    extras(F, { L, X }) {
      if (F.fine > 1) return;
      F.pair(() => {
        F.tied('s0').ink([0.16, 0.13, 0.1], 0);
        F.tube([[X(0.02), -0.002 * L, 0.03 * L, 0.0035 * L], [X(-0.03), -0.02 * L, 0.075 * L, 0.0025 * L], [X(0.04), -0.05 * L, 0.12 * L, 0.0006 * L]], 4); // prettier-ignore
        F.tube([[X(0.03), -0.028 * L, 0.02 * L, 0.0028 * L], [X(0.0), -0.055 * L, 0.03 * L, 0.002 * L], [X(0.05), -0.08 * L, 0.04 * L, 0.0005 * L]], 4); // prettier-ignore
      });
      // an open pink mouth, held out of the water when bread falls
      F.tied('s0')
        .ink([0.32, 0.12, 0.1], 0)
        .ball([X(0.008), 0, 0], [0.012 * L, 0.012 * L, 0.03 * L], 8, 5);
    },
  }),
};
// carp-like fish of ponds and slow rivers: barb, tilapia
export const barb = {
  id: 'barb',
  en: 'Silver barb',
  th: 'ปลาตะเพียน',
  ...fish({
    long: 0.28,
    profile: [[0, 0, 0.012, 0.012, 0.014], [0.06, 0.004, 0.05, 0.04, 0.036], [0.18, 0.008, 0.11, 0.09, 0.052], [0.35, 0.01, 0.165, 0.125, 0.056], [0.52, 0.01, 0.135, 0.115, 0.044], [0.68, 0.01, 0.075, 0.065, 0.026], [0.8, 0.01, 0.045, 0.04, 0.014], [0.86, 0.01, 0.045, 0.04, 0.008]], // prettier-ignore
    fins: [tailFork(0.84, 0.04, 1.03, 0.15, 0.6), { line: [[0.36, 0.17, 0.44, 0.27], [0.43, 0.16, 0.51, 0.2], [0.52, 0.14, 0.55, 0.17]] }, { line: [[0.62, -0.085, 0.7, -0.17], [0.7, -0.055, 0.75, -0.09]] }], // prettier-ignore
    pec: { at: [0.23, -0.05, 0.05] },
    pairs: [
      pec(0.23, -0.05, 0.05, 0.13),
      {
        line: [
          [0.42, -0.115, 0.02, 0.51, -0.18, 0.03],
          [0.46, -0.115, 0.015, 0.52, -0.16, 0.02],
        ],
        bone: 's2',
      },
    ],
    eye: { at: [0.09, 0.012, 0.038], r: 0.02, colour: [0.6, 0.45, 0.12] },
    over: (t, a) => [ss(0.35, 0.05, a), ss(0.5, 0.9, a), 0],
    skin: `${sc(34)} rough = .25; gloss = 1.;`,
  }),
};
// reef fish: one deep-bodied shape and one slender, with the coats of several kinds painted by "marks"
const REEF = `{ float t = vX.x, v = vX.y;
    // 1: sergeant major, dark bars   2: Moorish-idol bands   3: butterflyfish, slanting lines and an eye band   4: parrotfish scales   5: fusilier
    float bar = marks < 1.5 ? smoothstep(.2, .5, sin(t * 33. - 1.2)) * step(.18, t) * step(t, .8) :
                marks < 2.5 ? max(smoothstep(.03, .0, abs(t - .24) - .06), smoothstep(.03, .0, abs(t - .72) - .07)) :
                marks < 3.5 ? max(smoothstep(.25, .55, sin((t * 1.2 + v * .6) * 60.)) * .55 * step(.22, t), smoothstep(.015, .0, abs(t - .11) - .025)) :
                marks < 4.5 ? smoothstep(.1, .6, nz(b, .3).r + .3) * .6 : smoothstep(.03, .0, abs(v - .38) - .05);
    a = mix(a, marks > 4.5 ? c1 : c3, bar * (1. - own)); }`;
export const reef = {
  id: 'reef',
  en: 'Reef fish',
  th: 'ปลาแนวปะการัง',
  ...fish({
    long: 0.16,
    stiff: 0.8,
    profile: [[0, -0.02, 0.012, 0.012, 0.012], [0.06, 0.0, 0.065, 0.045, 0.034], [0.18, 0.015, 0.17, 0.14, 0.055], [0.38, 0.02, 0.245, 0.215, 0.062], [0.58, 0.015, 0.2, 0.18, 0.045], [0.74, 0.01, 0.08, 0.075, 0.02], [0.8, 0.01, 0.055, 0.05, 0.01]], // prettier-ignore
    fins: [tailFork(0.78, 0.05, 1.0, 0.16, 0.35), { line: [[0.28, 0.225, 0.33, 0.31], [0.45, 0.25, 0.53, 0.36], [0.6, 0.195, 0.72, 0.33], [0.7, 0.11, 0.78, 0.18]], limp: 0.3 }, { line: [[0.48, -0.2, 0.55, -0.29], [0.6, -0.165, 0.71, -0.28], [0.7, -0.09, 0.78, -0.16]], limp: 0.3 }], // prettier-ignore
    pec: { at: [0.24, -0.03, 0.055], row: 0.5 },
    pairs: [
      pec(0.24, -0.02, 0.056, 0.16),
      {
        line: [
          [0.32, -0.205, 0.02, 0.42, -0.34, 0.02],
          [0.36, -0.21, 0.015, 0.42, -0.3, 0.015],
        ],
        bone: 's1',
      },
    ],
    eye: { at: [0.095, 0.045, 0.037], r: 0.024, colour: [0.3, 0.2, 0.08] },
    over: (t, a) => [0, ss(0.6, 0.95, a) * 0.6, 0],
    finOver: () => [0.5, 0, 0],
    skin: `${sc(30)} ${REEF} rough = .3; gloss = 1.;`,
  }),
};
export const fusilier = {
  id: 'fusilier',
  en: 'Fusilier',
  th: 'ปลากล้วย',
  ...fish({
    long: 0.22,
    profile: [[0, 0, 0.01, 0.01, 0.012], [0.06, 0.0, 0.045, 0.04, 0.034], [0.2, 0.0, 0.09, 0.085, 0.052], [0.4, 0, 0.115, 0.11, 0.055], [0.6, 0, 0.085, 0.085, 0.04], [0.78, 0, 0.035, 0.035, 0.018], [0.86, 0, 0.026, 0.026, 0.008]], // prettier-ignore
    fins: [tailFork(0.85, 0.026, 1.02, 0.13, 0.7), { line: [[0.3, 0.105, 0.36, 0.165], [0.5, 0.1, 0.58, 0.135], [0.68, 0.058, 0.74, 0.08]], limp: 0.3 }, { line: [[0.55, -0.095, 0.62, -0.14], [0.68, -0.06, 0.74, -0.08]], limp: 0.3 }], // prettier-ignore
    pec: { at: [0.23, -0.02, 0.05], row: 0.3 },
    pairs: [pec(0.23, -0.02, 0.052, 0.14)],
    eye: { at: [0.08, 0.012, 0.036], r: 0.02, colour: [0.35, 0.3, 0.16] },
    over: (t, a) => [0, ss(0.45, 0.8, a), 0],
    finOver: () => [0.6, 0, 0],
    skin: `${sc(40)} ${REEF} rough = .22; gloss = 1.;`,
  }),
};
// ---- whale shark: a head broader and flatter than the body with the mouth right at the front, three ridges along each side, dots in rows
// between pale bars, a clear line between back and belly, and a tail whose upper lobe stands up like a sail ----
const RIDGE = [3 / 16, 5 / 16, 7 / 16]; // from the back down, in shares of half the round: they lie on corners of the mesh
export const whaleshark = {
  id: 'whaleshark',
  en: 'Whale shark',
  th: 'ฉลามวาฬ',
  ...fish({
    long: 8.5,
    solid: true,
    rows: [44, 20, 9],
    round: [32, 16, 8],
    square: (t) => 1.12 + 0.5 * ss(0.2, 0.03, t), // the head is a box with round corners
    wag: [0.012, 0.012, 0.025, 0.07, 0.17, 0.26],
    swell: (t, a) => 0.055 * RIDGE.reduce((m, r) => max(m, 1 - abs(a - r) * 16), 0) * ss(0.13, 0.26, t) * ss(0.93, 0.8, t),
    profile: [[0, 0, 0.021, 0.025, 0.083], [0.012, 0.0, 0.027, 0.031, 0.093], [0.05, 0.002, 0.036, 0.04, 0.0985], [0.11, 0.004, 0.047, 0.048, 0.0965], [0.19, 0.007, 0.06, 0.056, 0.083], [0.32, 0.009, 0.071, 0.064, 0.073], [0.46, 0.009, 0.068, 0.058, 0.061], [0.6, 0.01, 0.053, 0.043, 0.046], [0.72, 0.012, 0.037, 0.029, 0.034], [0.81, 0.014, 0.025, 0.02, 0.026], [0.88, 0.018, 0.017, 0.014, 0.014]], // prettier-ignore
    fins: [
      { line: [[0.845, 0.036, 1.005, 0.215], [0.856, 0.033, 0.985, 0.15], [0.866, 0.024, 0.94, 0.07], [0.87, 0.014, 0.912, 0.014], [0.862, 0.006, 0.928, -0.035], [0.848, 0.002, 0.935, -0.085]], limp: 1 },
      { line: [[0.41, 0.075, 0.49, 0.165], [0.46, 0.075, 0.515, 0.135], [0.505, 0.071, 0.525, 0.085]], limp: 0.2 },
      { line: [[0.655, 0.052, 0.7, 0.088], [0.695, 0.046, 0.72, 0.062]], limp: 0.2 },
      { line: [[0.7, -0.018, 0.74, -0.05], [0.73, -0.014, 0.75, -0.03]], limp: 0.2 },
    ], // prettier-ignore
    pec: { at: [0.21, -0.03, 0.07], row: 0.09 },
    pairs: [
      { line: [[0.2, -0.026, 0.066, 0.345, -0.085, 0.215], [0.235, -0.032, 0.068, 0.355, -0.08, 0.175], [0.27, -0.034, 0.064, 0.32, -0.052, 0.1]] },
      { line: [[0.55, -0.034, 0.03, 0.595, -0.062, 0.065], [0.585, -0.032, 0.028, 0.61, -0.05, 0.044]], bone: 's3' },
      { line: [[0.875, 0.018, 0.008, 0.885, 0.018, 0.02], [0.78, 0.013, 0.022, 0.79, 0.013, 0.042]], bone: 's5' },
    ], // prettier-ignore
    finOver: () => [0, 0, 1],
    eye: { at: [0.03, -0.004, 0.095], r: 0.0042, colour: [0.03, 0.03, 0.035] },
    over: () => [0, 0, 0],
    skin: `
      { float v = vX.y, t = .5 - b.x / 8.5, body = 1. - vK2, wob = nz(b, 7.).r;
        float head = smoothstep(.20, .13, t), edge = .595 + .03 * wob - .05 * head;
        a = mix(a, vec3(.040, .068, .092), vK2); // the fins are as dark as the back
        a *= 1. + wob * .45 + nz(b, 1.6).r * .25;
        // columns of dots with a pale bar between each two; on the head they stand close and there are no bars
        float g = 27. * t + 46. * min(t, .165), row = mix(12., 20., head) * v;
        float col = floor(g), jit = fract(col * .5) * 1.;
        vec2 id = vec2(col, floor(row + jit)), c = vec2(g - col, fract(row + jit)) - .5 + (h22(id) - .5) * mix(.22, .5, head);
        vec2 q = c * vec2(mix(.315, .116, head), mix(.155, .085, head)); // metres
        float r = mix(mix(.050, .030, smoothstep(.1, .5, v)), .019, head) * (.8 + .4 * h22(id + 7.).x) * smoothstep(.93, .8, t), w = max(px * 1.4, .004);
        float dots = smoothstep(r + w, r - w, length(q)) * smoothstep(.02, .06, t + .03 * step(.12, v));
        float bw = .017 * (1. + 1.2 * nz(b, 2.5).g), bar = smoothstep(bw + w, bw - w, abs(fract(g + .5 + .10 * sin(v * 23. + col)) - .5) * .315) * (1. - head) * smoothstep(.52, .40, v) * smoothstep(.90, .8, t);
        float upper = smoothstep(edge + .012, edge - .012, v) * body;
        a = mix(a, vec3(.62, .68, .68), max(dots * .92, bar * .5) * upper);
        // the belly
        a = mix(a, vec3(.70, .72, .68) * (1. + .25 * wob), (1. - upper) * body);
        // gill slits
        a *= 1. - .8 * body * smoothstep(.0020, .0007, abs(fract((t - .15) / .0155) - .5) * .0155) * step(.15, t) * step(t, .2275) * smoothstep(.27, .33, v) * smoothstep(.60, .53, v);
        // the mouth, a slit from corner to corner a little open, with a pale lower lip
        float my = b.y / 8.5 + .0035 + .012 * smoothstep(.06, .09, abs(b.z) / 8.5), front = smoothstep(.012, .004, t) * body * smoothstep(.092, .086, abs(b.z) / 8.5);
        a = mix(a, vec3(.60, .60, .56), front * smoothstep(.0125, .009, abs(my)) * .8);
        a = mix(a, vec3(.006, .007, .009), front * smoothstep(.0062, .0050, abs(my))); }
      rough = .42; gloss = .5;`,
    extras(F, { L, X }) {
      if (F.fine > 1) return;
      // remoras, which ride along under the belly
      for (const [t, y, z, l, bone] of [
        [0.3, -0.066, 0.012, 0.6, 's1'],
        [0.37, -0.064, -0.022, 0.45, 's2'],
        [0.45, -0.058, 0.02, 0.52, 's2'],
      ]) {
        const x = X(t), Y = y * L, Z = z * L, r = l * 0.07; // prettier-ignore
        F.tied(bone).ink([0.12, 0.14, 0.16], 0);
        F.tube([[x + l * 0.5, Y, Z, r * 0.5], [x + l * 0.42, Y, Z, r * 0.9], [x + l * 0.2, Y - r * 0.3, Z, r], [x - l * 0.1, Y - r * 0.4, Z, r * 0.8], [x - l * 0.4, Y - r * 0.3, Z, r * 0.25]], 6); // prettier-ignore
        F.fin([[x - l * 0.37, Y, Z], [x - l * 0.37, Y - r * 0.6, Z]], [[x - l * 0.52, Y + r * 1.3, Z], [x - l * 0.52, Y - r * 1.9, Z]], { ties: bone, cols: 1, matter: 0, over: () => [0, 0, 1] }); // prettier-ignore
      }
    },
  }),
};
// ---- blacktip reef shark, half grown, as they patrol the shallows of a bay: sand coloured, a pale belly with a white band running up the flank, ink on
// the tips of the fins ----
export const blacktip = {
  id: 'blacktip',
  en: 'Blacktip reef shark',
  th: 'ฉลามหูดำ',
  ...fish({
    long: 1.25,
    solid: true,
    rows: [26, 14, 7],
    round: [16, 10, 6],
    wag: [0.03, 0.03, 0.06, 0.13, 0.24, 0.36],
    profile: [[0, 0.004, 0.008, 0.008, 0.016], [0.02, 0.004, 0.018, 0.016, 0.034], [0.07, 0.006, 0.034, 0.03, 0.046], [0.15, 0.01, 0.052, 0.046, 0.054], [0.27, 0.012, 0.068, 0.056, 0.058], [0.4, 0.012, 0.066, 0.054, 0.053], [0.54, 0.012, 0.05, 0.04, 0.039], [0.68, 0.014, 0.03, 0.026, 0.024], [0.78, 0.016, 0.018, 0.016, 0.015], [0.83, 0.02, 0.013, 0.012, 0.011]], // prettier-ignore
    fins: [
      { line: [[0.785, 0.03, 1.0, 0.185], [0.8, 0.028, 0.965, 0.115], [0.82, 0.02, 0.9, 0.045], [0.81, 0.008, 0.88, -0.02], [0.79, 0.004, 0.895, -0.075]], limp: 1 },
      { line: [[0.33, 0.07, 0.435, 0.19], [0.38, 0.07, 0.45, 0.165], [0.43, 0.062, 0.47, 0.075]], limp: 0.1 },
      { line: [[0.63, 0.044, 0.67, 0.078], [0.67, 0.036, 0.7, 0.05]], limp: 0.1 },
      { line: [[0.63, -0.02, 0.67, -0.055], [0.67, -0.014, 0.7, -0.03]], limp: 0.1 },
    ], // prettier-ignore
    pec: { at: [0.24, -0.03, 0.045], row: 0.08 },
    pairs: [
      { line: [[0.22, -0.026, 0.044, 0.345, -0.062, 0.175], [0.255, -0.03, 0.044, 0.35, -0.058, 0.13], [0.29, -0.03, 0.04, 0.325, -0.044, 0.07]] },
      { line: [[0.51, -0.03, 0.022, 0.55, -0.05, 0.055], [0.55, -0.026, 0.018, 0.57, -0.04, 0.03]], bone: 's3' },
    ], // prettier-ignore
    finOver: () => [0, 0, 1],
    eye: { at: [0.062, 0.012, 0.0445], r: 0.0066, colour: [0.05, 0.05, 0.045] },
    over: () => [0, 0, 0],
    skin: `
      { float v = vX.y, t = .5 - b.x / 1.25, y = b.y / 1.25, z = abs(b.z) / 1.25, wob = nz(b, 5.).r;
        a = mix(a, vec3(.25, .205, .14), vK2) * (1. + .25 * wob);
        // the pale belly runs up behind the ribs as a band towards the tail
        float edge = .56 - .16 * smoothstep(.36, .52, t) + .14 * smoothstep(.62, .8, t);
        a = mix(a, vec3(.66, .63, .54), smoothstep(edge - .05, edge + .05, v + .03 * wob) * (1. - vK2));
        // ink on the tips, a pale hem below that of the back fin
        float back = step(.3, t) * step(t, .5), tip = max(back * smoothstep(.142, .150, y), max(step(.6, t) * step(t, .75) * smoothstep(.062, .067, abs(y - .004)), step(.76, t) * max(smoothstep(-.050, -.056, y), smoothstep(.975, .985, t + .1 * (y - .185)))));
        tip = max(tip, step(t, .4) * smoothstep(.146, .154, z));
        a = mix(a, vec3(.50, .46, .38), back * vK2 * smoothstep(.118, .128, y) * .7);
        a = mix(a, vec3(.012, .012, .014), tip * vK2);
        a *= 1. - .6 * (1. - vK2) * smoothstep(.0022, .0008, abs(fract((t - .165) / .014) - .5) * .014) * step(.165, t) * step(t, .235) * smoothstep(.36, .42, v) * smoothstep(.62, .56, v); }
      rough = .45; gloss = .4;`,
  }),
};
// ---- dolphins: the pink ones off Khanom ----
export const dolphin = {
  id: 'dolphin',
  en: 'Pink dolphin',
  th: 'โลมาสีชมพู',
  ...fish({
    long: 2.4,
    whale: true,
    solid: true,
    stiff: 0.9,
    profile: [[0, -0.012, 0.007, 0.009, 0.011], [0.04, -0.012, 0.0105, 0.014, 0.0145], [0.085, -0.01, 0.018, 0.02, 0.022], [0.105, 0.0, 0.042, 0.032, 0.042], [0.14, 0.004, 0.06, 0.045, 0.056], [0.24, 0.005, 0.08, 0.068, 0.072], [0.38, 0.005, 0.092, 0.08, 0.078], [0.54, 0.005, 0.078, 0.068, 0.062], [0.7, 0.005, 0.052, 0.042, 0.034], [0.84, 0.004, 0.03, 0.022, 0.014], [0.93, 0.003, 0.014, 0.012, 0.009]], // prettier-ignore
    fins: [{ line: [[0.38, 0.09, 0.47, 0.132], [0.44, 0.094, 0.51, 0.15], [0.52, 0.086, 0.545, 0.115], [0.58, 0.076, 0.57, 0.085]], limp: 0.2 }], // prettier-ignore
    pec: { at: [0.25, -0.04, 0.06], row: 0.1 },
    pairs: [
      { line: [[0.235, -0.04, 0.056, 0.33, -0.11, 0.125], [0.265, -0.045, 0.058, 0.355, -0.115, 0.115], [0.3, -0.045, 0.056, 0.345, -0.085, 0.085]] },
      // the flukes lie level
      { line: [[0.895, 0.003, 0.004, 1.0, 0.003, 0.125], [0.92, 0.003, 0.003, 1.005, 0.003, 0.09], [0.965, 0.003, 0.0, 0.985, 0.003, 0.012]], bone: 's5' },
    ], // prettier-ignore
    finOver: () => [0.3, 0, 0],
    eye: { at: [0.135, -0.004, 0.0545], r: 0.0045, colour: [0.02, 0.016, 0.016] },
    over: (t, a) => [ss(0.35, 0.05, a) * 0.6, ss(0.6, 0.85, a), 0],
    skin: `a = mix(a, c3, smoothstep(.06, .2, nz(b, 1.4).r + (nz(b, .3).a) * .5 + smoothstep(.4, .1, vX.y) * .06) * .8 * (1. - vK * .8)); a *= 1. - .5 * smoothstep(.0035, .001, abs(vX.y - .53)) * step(vX.x, .115); rough = .18; gloss = 1.;`, // prettier-ignore
  }),
};
// ---- ray: the disc is two wings ----
const RZ = [0.07, 0.17, 0.28];
export const ray = {
  id: 'ray',
  en: 'Blue-spotted ray',
  th: 'กระเบนจุดฟ้า',
  size: 1.0,
  height: 0.1,
  afloat: true,
  thin: true,
  sheds: 0,
  lods: [0, 0, 0],
  trunk: [0.25, 0.25],
  bones: {
    body: [null, 0, 0, 0],
    ...Object.fromEntries(RZ.map((z, i) => [`w${i}R`, [i ? `w${i - 1}R` : 'body', 0, 0, z]])),
    ...Object.fromEntries([0, 1, 2, 3].map((i) => ['t' + i, [i ? 't' + (i - 1) : 'body', -0.26 - i * 0.14, 0, 0]])),
  },
  swing: {
    ...Object.fromEntries(
      RZ.map((_, i) => [`w${i}R`, { roll: [[0.14, 0.24, 0.32][i], i * 0.75, 0], pitch: [0.05 * i, i + 1, 0] }]),
    ),
    ...Object.fromEntries([0, 1, 2, 3].map((i) => ['t' + i, { yaw: [0.1, i * 0.8, 0, 0.3], pitch: [0.03, i, 0] }])),
  },
  build(F) {
    const n = [20, 12, 7][F.fine],
      m = [10, 6, 3][F.fine],
      tie = (z) => (z < RZ[0] ? [['body', 1 - z / RZ[0] / 2], ['w0R', z / RZ[0] / 2]] : z < RZ[1] ? [['w0R', 1 - (z - RZ[0]) / 0.1], ['w1R', (z - RZ[0]) / 0.1]] : z < RZ[2] ? [['w1R', 1 - (z - RZ[1]) / 0.11], ['w2R', (z - RZ[1]) / 0.11]] : [['w2R', 1]]); // prettier-ignore
    F.pair(() => {
      for (const s of [1, -1]) {
        const P = Array.from({ length: m + 1 }, (_, j) => {
          const z = (j / m) ** 0.9 * 0.36,
            q = z / 0.36,
            f = 0.29 * (1 - q ** 2.6) ** 0.62 * 1.0,
            b = -0.29 * (1 - q ** 2.2) ** 0.8;
          return Array.from({ length: n + 1 }, (_, i) => {
            const t = i / n,
              x = mix(f, b, t) * 1 + 0.0,
              e = sqrt(max(0, 1 - (t * 2 - 1) ** 4)) * sqrt(max(0, 1 - q ** 3));
            return [x, s > 0 ? e * (0.022 + 0.06 * (1 - q) ** 2.5) : -e * 0.018 * (1 - q * 0.5), z];
          });
        });
        F.coat([0, s > 0 ? 0 : 1, 0], 0).sheet(P, {
          out: [0, -s * 9, 0],
          flat: true,
          ties: (j) => tie((j / m) ** 0.9 * 0.36),
          uv: (j, i) => [i / n, s],
        });
      }
      F.tied('body').coat([0.2, 0, 0], 0).ball([0.14, 0.07, 0.055], [0.038, 0.028, 0.026], 8, 6);
      F.eye('body', [0.152, 0.074, 0.07], 0.011, [0.5, 0.3, 0.8], [0.3, 0.24, 0.1]);
    });
    F.loft(Array.from({ length: 15 }, (_, i) => { const t = i / 14, r = 0.022 * (1 - t * 0.9); return [-0.22 - t * 0.56, 0.008, r, r * 0.8, r]; }), [8, 5, 4][F.fine], [0, 1, 2, 3].map((i) => ['t' + i, -0.26 - i * 0.14]), { over: () => [0, 0, 0.3] }); // prettier-ignore
  },
  skin: `{ vec2 u = b.xz * 17.; vec2 id = floor(u), c = fract(u) - .5 + (h22(id) - .5) * .5; float w = fwidth(u.x) + fwidth(u.y); a = mix(a, c1, smoothstep(.27 + w * .5, .2 - w * .3, length(c)) * step(.35, h21(id + 3.)) * (1. - vK) * smoothstep(1.2, .4, w)); } rough = .35; gloss = .8;`, // prettier-ignore
  poses: { stand: { wave: 1 }, swim: { wave: 1 }, lie: { wave: 0.05 } },
};
// ---- jellyfish: a bell that beats, arms that follow ----
export const jelly = {
  id: 'jelly',
  en: 'Jellyfish',
  th: 'แมงกะพรุน',
  size: 0.42,
  height: 0.3,
  afloat: true,
  thin: true,
  sheds: 0,
  lods: [0, 0, 0],
  bones: {
    bell: [null, 0, 0, 0],
    a0: [null, 0, -0.03, 0],
    a1: ['a0', 0, -0.12, 0],
    a2: ['a1', 0, -0.21, 0],
    a3: ['a2', 0, -0.3, 0],
  },
  swing: {
    bell: { puff: [0.16, 0] },
    a1: { pitch: [0.14, 1, 0], yaw: [0.1, 0, 0] },
    a2: { pitch: [0.2, 1.9, 0] },
    a3: { pitch: [0.24, 2.8, 0] },
  },
  build(F) {
    const n = [12, 7, 4][F.fine],
      m = [28, 16, 9][F.fine];
    for (const s of [1, 0.9])
      F.tied('bell').coat([0, s < 1 ? 1 : 0, 0], 0).sheet(
        Array.from({ length: n + 1 }, (_, i) => {
          const a = (i / n) * 1.75,
            r = 0.12 * sin(Math.min(a, 1.57)) * (a > 1.57 ? 1 - (a - 1.57) * 0.25 : 1) * s;
          return Array.from({ length: m + 1 }, (_, j) => {
            const g = (j / m) * 2 * PI,
              k = r * (1 + (i === n ? 0.03 * cos(g * 8) : 0));
            return [cos(g) * k, cos(a) * 0.095 * s, sin(g) * k];
          });
        }),
        { out: s === 1 ? [0, -0.02, 0] : [0, 0.4, 0], uv: (i, j) => [j / m, i / n] },
      ); // prettier-ignore
    const chain = [0, 1, 2, 3].map((i) => ['a' + i, i ? -0.03 - i * 0.09 : -0.0]);
    for (let q = 0; q < [8, 6, 4][F.fine]; q++) {
      const g = (q / [8, 6, 4][F.fine]) * 2 * PI,
        R = 9,
        ties = (i) => { const y = (i / (R - 1)) * 0.36, k = Math.min(2, Math.floor(y / 0.1)), t = Math.min(1, y / 0.1 - k); return [['a' + k, 1 - t], ['a' + (k + 1), t]]; }; // prettier-ignore
      F.coat([0.5, 0, 0], 6).sheet(
        Array.from({ length: R }, (_, i) => {
          const t = i / (R - 1),
            r = 0.035 + 0.02 * sin(t * 5 + q);
          return [-1, 0, 1].map((k) => [cos(g + k * 0.35 * (1 - t * 0.6)) * r * (1 - 0.4 * t), -0.02 - t * (0.3 + 0.06 * sin(q * 2)), sin(g + k * 0.35 * (1 - t * 0.6)) * r * (1 - 0.4 * t)]);
        }),
        { flat: true, ties, uv: (i, j) => [j - 1, i / (R - 1)] },
      ); // prettier-ignore
    }
  },
  skin: `a *= .8 + .4 * smoothstep(.3, .7, fract(vX.x * 16.)) * vX.y; rough = .2; gloss = 1.; thin = 1.;`,
  poses: { stand: { wave: 1 }, swim: { wave: 1 } },
};

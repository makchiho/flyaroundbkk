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
      ...Object.fromEntries(B.map(([n], i) => [n, { [tall]: [[0.05, 0.05, 0.1, 0.18, 0.26, 0.34][i] * a * (S.whale ? 0.8 : 1), i * 0.85, 0, 0], ...(S.whale ? { yaw: [0, 0, 0, 0.16] } : { yaw: [[0.05, 0.05, 0.1, 0.18, 0.26, 0.34][i] * a, i * 0.85, 0, i ? 0.22 : 0] }) }])), // prettier-ignore
      finR: { roll: [S.pec?.row ?? 0.12, 0.6, 0], yaw: [(S.pec?.row ?? 0.12) * 1.2, 2, 0] },
      ...S.swing,
    },
    build(F) {
      const n = [26, 14, 7][F.fine],
        seg = [16, 10, 6][F.fine],
        P = line(S.profile, n);
      const [nose] = P,
        cap = [
          [nose[0] - 0.004, nose[1], 0.0002, 0.0002, 0.0002],
          [nose[0] - 0.003, nose[1], nose[2] * 0.7, nose[3] * 0.7, nose[4] * 0.7],
        ]; // the snout is closed
      F.loft([...cap, ...P].map(([t, y, u, d, w]) => [X(t), y * L, u * L, d * L, w * L, S.square ?? 1]), seg, B, { over: S.over, skin: S.skinAt }); // prettier-ignore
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
// ---- whale shark: a wide flat head, ridges along the flanks, a chequerboard of pale spots ----
export const whaleshark = {
  id: 'whaleshark',
  en: 'Whale shark',
  th: 'ฉลามวาฬ',
  ...fish({
    long: 7,
    stiff: 0.8,
    solid: true,
    square: 1.12,
    profile: [[0, 0, 0.03, 0.029, 0.07], [0.018, 0.0, 0.041, 0.039, 0.08], [0.1, 0.002, 0.056, 0.05, 0.085], [0.22, 0.006, 0.07, 0.06, 0.078], [0.36, 0.008, 0.078, 0.066, 0.07], [0.52, 0.008, 0.066, 0.054, 0.054], [0.68, 0.01, 0.045, 0.036, 0.036], [0.8, 0.012, 0.026, 0.02, 0.024], [0.87, 0.016, 0.017, 0.014, 0.012]], // prettier-ignore
    fins: [
      { line: [[0.845, 0.034, 0.985, 0.17], [0.858, 0.03, 0.965, 0.1], [0.868, 0.012, 0.91, 0.01], [0.862, 0.004, 0.935, -0.045], [0.85, 0.0, 0.93, -0.075]], limp: 1 },
      { line: [[0.42, 0.078, 0.49, 0.155], [0.47, 0.075, 0.51, 0.12], [0.51, 0.07, 0.52, 0.085]], limp: 0.2 },
      { line: [[0.66, 0.055, 0.7, 0.085], [0.7, 0.05, 0.72, 0.062]], limp: 0.2 },
    ], // prettier-ignore
    pec: { at: [0.23, -0.035, 0.07], row: 0.14 },
    pairs: [
      { line: [[0.215, -0.03, 0.062, 0.34, -0.075, 0.2], [0.25, -0.035, 0.064, 0.35, -0.072, 0.165], [0.285, -0.036, 0.062, 0.325, -0.05, 0.095]] },
      { line: [[0.56, -0.04, 0.03, 0.6, -0.065, 0.06], [0.59, -0.036, 0.028, 0.61, -0.055, 0.042]], bone: 's3' },
      { line: [[0.852, 0.02, 0.008, 0.87, 0.02, 0.02], [0.8, 0.012, 0.022, 0.8, 0.012, 0.036]], bone: 's5' },
    ], // prettier-ignore
    finOver: () => [0, 0, 1],
    eye: { at: [0.034, -0.002, 0.079], r: 0.0042, colour: [0.03, 0.03, 0.035] },
    over: (t, a) => [0, ss(0.58, 0.72, a), 0],
    skin: `
      { float v = vX.y, t = vX.x, open = (1. - vK) * (1. - vK2);
        // spots in rows between pale bars, small and dense on the head
        float n1 = mix(80., 46., smoothstep(.05, .25, t)); vec2 u = vec2(t * n1, v * 11. + .5 * step(.5, fract(floor(t * n1) * .25 + .25)));
        vec2 id = floor(u), c = fract(u) - .5 + (h22(id) - .5) * .3; float w = fwidth(u.x) + fwidth(u.y), k = smoothstep(1.2, .3, w);
        float bar = step(.5, fract(id.x * .5 + .25)), spot = smoothstep(.27 + w * .5, .19 - w * .3, length(c)) * bar;
        float line = smoothstep(.12, .05, abs(fract(t * n1 * .5) - .5) * 1.) * smoothstep(.52, .3, v) * .2;
        a = mix(a, vec3(.55, .60, .60), clamp(spot + line, 0., 1.) * open * k);
        a *= 1. + nz(b, 5.).r * .4;
        // ridges
        h = .05 * smoothstep(.03, .0, abs(v - .22)) + .05 * smoothstep(.03, .0, abs(v - .36)) * smoothstep(.1, .3, t);
        // gill slits, the wide mouth
        a *= 1. - .75 * (1. - vK2) * smoothstep(.0022, .0008, abs(fract(t * 55. - .5) - .5) / 55.) * step(.165, t) * step(t, .235) * smoothstep(.3, .36, v) * smoothstep(.62, .56, v);
        a = mix(a, vec3(.01), (1. - vK2) * smoothstep(.006, .002, abs(t - .002)) * smoothstep(.40, .46, v) * smoothstep(.62, .56, v)); }
      rough = .4; gloss = .5;`,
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

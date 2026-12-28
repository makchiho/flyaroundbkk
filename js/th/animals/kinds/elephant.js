// Asian elephant: rounded back, two domes on the forehead, ears no higher than the crown, one finger at the end of the trunk.
import { ss } from '../field.js';
import { smooth } from './buffalo.js';
const T = [[1.52, 2.0, 0, 0.215], [1.66, 1.72, 0, 0.17], [1.735, 1.42, 0, 0.135], [1.76, 1.12, 0, 0.112], [1.765, 0.82, 0, 0.094], [1.775, 0.56, 0, 0.08], [1.815, 0.33, 0, 0.066]]; // prettier-ignore
export const elephant = {
  id: 'elephant',
  en: 'Asian elephant',
  th: 'ช้าง',
  size: 3.6,
  height: 2.45,
  cell: 0.06,
  close: [
    [1.2, 1.5, 1.9, 2.15, 0.2, 0.34, 0.034],
    [1.72, 1.86, 0.24, 0.42, 0, 0.08, 0.026],
    [0.4, 0.62, 0, 0.12, 0.2, 0.5, 0.036],
  ],
  melt: 0.16,
  lods: [6600, 1700, 420],
  trunk: [1.25, 0.5],
  gait: { top: [99, 99], walk: { duty: 0.7, lift: 0.045, roll: 0.02, bend: 0.03, nod: 0.05, bob: 0.008 }, long: 1.0, fold: 0.7 },
  toes: [0.14, 0.12],
  level: 0.4,
  fold: 0.0,
  fan: -1,
  bones: {
    hips: [null, -1.0, 1.85, 0],
    loin: ['hips', -0.32, 1.95, 0],
    chest: ['loin', 0.32, 1.92, 0],
    neck1: ['chest', 0.78, 1.92, 0],
    head: ['neck1', 1.02, 2.02, 0],
    jaw: ['head', 1.2, 1.72, 0],
    earR: ['head', 1.06, 2.12, 0.34],
    ear2R: ['earR', 0.86, 1.95, 0.52],
    trunk1: ['head', T[0][0], T[0][1], 0],
    trunk2: ['trunk1', T[1][0], T[1][1], 0],
    trunk3: ['trunk2', T[2][0], T[2][1], 0],
    trunk4: ['trunk3', T[3][0], T[3][1], 0],
    trunk5: ['trunk4', T[4][0], T[4][1], 0],
    trunk6: ['trunk5', T[5][0], T[5][1], 0],
    tail1: ['hips', -1.47, 1.86, 0],
    tail2: ['tail1', -1.6, 1.55, 0],
    tail3: ['tail2', -1.63, 1.2, 0],
    tail4: ['tail3', -1.62, 0.86, 0],
    armR: ['chest', 0.62, 1.45, 0.34],
    elbowR: ['armR', 0.45, 1.12, 0.36],
    wristR: ['elbowR', 0.52, 0.56, 0.35],
    handR: ['wristR', 0.51, 0.13, 0.35],
    thighR: ['hips', -1.05, 1.55, 0.3],
    kneeR: ['thighR', -0.9, 0.96, 0.36],
    hockR: ['kneeR', -1.03, 0.42, 0.35],
    footR: ['hockR', -1.0, 0.12, 0.35],
  },
  knees: [[-1, 0, 0], [1, 0, 0]], // prettier-ignore
  shape(b) {
    b.egg('chest', [0.28, 1.52, 0], [0.8, 0.64, 0.53], [0, 0.06], { k: 0.2, tag: 1 });
    b.egg('loin', [-0.35, 1.55, 0], [0.85, 0.68, 0.64], [0, 0], { k: 0.25, tag: 1 });
    b.egg('hips', [-1.03, 1.58, 0], [0.55, 0.52, 0.46], [0, 0.35], { k: 0.22, tag: 1 });
    b.rod('loin', [0.5, 2.06, 0], [-0.4, 2.13, 0], 0.2, 0.2, { k: 0.35, tag: 1 }); // the spine shows
    b.rod('hips', [-0.4, 2.13, 0], [-1.2, 1.92, 0], 0.2, 0.14, { k: 0.3, tag: 1 });
    b.egg('chest', [0.72, 1.42, 0], [0.3, 0.42, 0.33], [0, 0.1], { k: 0.2, tag: 1 });
    // neck, short and deep
    b.rod('neck1', [0.6, 1.85, 0], [1.08, 1.95, 0], 0.46, 0.4, { k: 0.2, flat: [[0, 0, 1], 0.85], tag: 2 });
    // skull: high, two domes with a dip between them and a hollow above the trunk
    b.egg('head', [1.14, 2.08, 0], [0.33, 0.4, 0.3], [0, 0.1], { k: 0.12, tag: 3 });
    b.egg('head', [1.12, 2.36, 0.14], [0.2, 0.17, 0.145], [0, 0], { k: 0.07, tag: 3 });
    b.egg('head', [1.34, 2.16, 0.0], [0.16, 0.26, 0.2], [0, -0.35], { k: 0.12, tag: 3 });
    b.egg('head', [1.2, 1.88, 0.2], [0.21, 0.22, 0.12], [0, 0.2], { k: 0.12, tag: 3 }); // cheek
    b.egg('head', [1.33, 2.07, 0.2], [0.1, 0.055, 0.06], [0.2, -0.2], { k: 0.06, tag: 3 }); // brow
    b.egg('head', [1.2, 2.16, 0.325], [0.12, 0.09, 0.03], [0, 0], { cut: true, k: 0.12 }); // hollow of the temple
    b.rod('head', [1.42, 1.9, 0.13], [1.54, 1.72, 0.15], 0.075, 0.062, { k: 0.08, tag: 3 }); // seat of the tusk
    b.egg('head', [1.37, 2.02, 0.268], [0.034, 0.02, 0.016], [0.4, -0.2], { cut: true, k: 0.03 });
    // lower jaw with its pointed lip
    b.rod('jaw', [1.14, 1.72, 0], [1.44, 1.56, 0], 0.17, 0.075, { k: 0.07, flat: [[0, 0, 1], 0.95], tag: 4 });
    b.rod('jaw', [1.42, 1.57, 0], [1.56, 1.47, 0], 0.07, 0.022, { k: 0.05, tag: 4 });
    // trunk
    b.chain(['trunk1', 'trunk2', 'trunk3', 'trunk4', 'trunk5', 'trunk6'], T, { k: 0.12, join: 0.03, tag: 5 });
    b.egg('trunk6', [1.862, 0.325, 0], [0.034, 0.016, 0.018], [0, 0.5], { k: 0.025, tag: 5 }); // the finger
    b.egg('trunk6', [1.832, 0.262, 0.024], [0.03, 0.05, 0.02], [0, 0.35], { cut: true, k: 0.012 });
    b.egg('head', [1.07, 2.08, 0.3], [0.09, 0.17, 0.07], [0, 0], { k: 0.08, tag: 6 });
    b.chain(['tail1', 'tail2', 'tail3', 'tail4'], [[-1.42, 1.88, 0, 0.08], [-1.6, 1.55, 0, 0.05], [-1.63, 1.2, 0, 0.036], [-1.62, 0.86, 0, 0.028], [-1.6, 0.7, 0, 0.022]], { k: 0.12, join: 0.03, tag: 7 }); // prettier-ignore
    // columns
    b.egg('armR', [0.52, 1.52, 0.33], [0.26, 0.45, 0.17], [0, -0.3], { k: 0.2, tag: 8 });
    b.rod('armR', [0.6, 1.4, 0.34], [0.46, 1.12, 0.36], 0.235, 0.2, { k: 0.16, flat: [[0, 0, 1], 0.8], tag: 8 });
    b.rod('elbowR', [0.46, 1.14, 0.36], [0.52, 0.6, 0.35], 0.19, 0.145, { k: 0.1, tag: 8 });
    b.rod('wristR', [0.525, 0.58, 0.35], [0.515, 0.2, 0.35], 0.145, 0.14, { k: 0.07, tag: 8 });
    b.rod('handR', [0.515, 0.16, 0.35], [0.525, 0.07, 0.35], 0.155, 0.168, { k: 0.05, tag: 10 });
    b.egg('handR', [0.52, -0.177, 0.35], [0.4, 0.16, 0.4], [0, 0], { cut: true, k: 0.05 }); // flat sole
    b.egg('thighR', [-1.06, 1.38, 0.27], [0.36, 0.52, 0.21], [0, 0.12], { k: 0.2, tag: 9 });
    b.rod('thighR', [-1.04, 1.35, 0.3], [-0.92, 0.98, 0.36], 0.28, 0.19, { k: 0.16, flat: [[0, 0, 1], 0.78], tag: 9 });
    b.rod('kneeR', [-0.92, 0.99, 0.36], [-1.03, 0.5, 0.35], 0.18, 0.13, { k: 0.1, tag: 9 });
    b.rod('hockR', [-1.035, 0.46, 0.35], [-1.01, 0.18, 0.35], 0.13, 0.13, { k: 0.07, tag: 9 });
    b.rod('footR', [-1.0, 0.15, 0.35], [-0.985, 0.07, 0.35], 0.14, 0.152, { k: 0.05, tag: 10 });
    b.egg('footR', [-0.99, -0.179, 0.35], [0.4, 0.16, 0.4], [0, 0], { cut: true, k: 0.05 });
  },
  detail: (x, y) => (x > 1.15 && y > 1.8 ? 5 : x > 1.45 ? 5 : y < 0.2 ? 3 : 1),
  shag: 0.1,
  fur: { n: 1500, len: 0.075, wide: 0.02, lift: 0.7 },
  paint(x, y, z, { n, tag }) {
    const over = [0, 0, 0]; // saddle: dust on the back; belly: pink flecks (see the marks); points: dark creases
    let hair = 0.12;
    over[0] = ss(1.7, 2.2, y) * ss(0.1, 0.8, n[1]) * 0.7;
    if (tag === 3) {
      hair = y > 2.3 ? 1.1 : 0.15;
      over[1] = ss(1.3, 1.5, x) * 0.5;
      if (Math.hypot(x - 1.375, (y - 2.02) * 1.3) < 0.045 && z > 0.18)
        return { over: [0, 0, 0.8], hair: 0, wet: 0.3, skin: [0.06, 0.045, 0.038], own: 0.8 };
    }
    if (tag === 5) {
      hair = 0.25;
      over[1] = ss(2.0, 1.5, y) * 0.75 * ss(-0.6, 0.6, n[0]) + ss(0.6, 0.35, y) * 0.3;
    }
    if (tag === 4) ((hair = 0.6), (over[1] = 0.6));
    if (tag === 6) over[1] = 0.3;
    if (tag === 7) hair = y < 0.98 ? 3.6 : 0.1;
    if (tag === 10) over[2] = 0.35;
    return { over, hair, flow: tag === 7 ? [0, -1, 0] : [-0.3, -1, 0], own: 0 };
  },
  skin: `
    // rings round the trunk, folds at the joints, and everywhere the net of fine cracks of dry hide
    vec4 q = nz(b, 2.6), w = nz(b, .55), e = nz(b, .21);
    float trunk = smoothstep(1.4, 1.56, b.x) * smoothstep(2.1, 1.9, b.y), leg = smoothstep(1.25, .8, b.y) * (1. - trunk) * step(b.x, 1.3);
    // creases are narrow with broad skin between them: a wave drawn to its tip
#define crease(t) pow(.5 + .5 * sin(t), 9.)
    float ring = crease((b.y - b.x * .35 * step(1.5, b.y) + q.r * .03) * 118. + w.r * 1.6) * trunk;
    float fold = crease((b.y + q.r * .07) * 74. + w.r * 2.2) * leg * smoothstep(-.12, .1, q.g + w.r * .3);
    float hang = crease((b.x * 1.1 + b.y * .35 + q.r * .22) * 46. + w.r * 2.) * (1. - leg) * (1. - trunk) * smoothstep(-.05, .16, q.r);
    // two nets of cracks, one inside the other: where the noise passes through nothing
    float wn = w.r + w.g * .25, en = e.r + e.g * .25, fn = fwidth(wn), fe = fwidth(en);
    float net = (1. - smoothstep(0., .045 + fn, abs(wn))) * .045 / (.045 + fn), fine = (1. - smoothstep(0., .07 + fe, abs(en))) * .07 / (.07 + fe);
    h = -.0024 * ring - .0020 * fold - .0018 * hang - .0011 * net - .0005 * fine + .0012 * w.r;
    float dark = clamp(ring * .5 + fold * .4 + hang * .35 + net * .30 + fine * .16, 0., .75);
    a *= (1. + q.r * .6 + w.r * .22) * (1. - dark * .6);
    ao *= 1. - dark * .35;
    // freckles where the pigment is lost: ears, trunk, face; small, and in clouds
    float freck = smoothstep(.10, .20, e.a * .8 + e.g * .35 + q.g * .35 + (marks - .5) * .12) * smoothstep(.2, .7, vK);
    a = mix(a, vec3(.36, .235, .20), freck * .6);
    rough = .84;
    gloss = .05;`,
  extras(F) {
    F.pair(() => {
      F.eye('head', [1.366, 2.018, 0.259], 0.029, [0.45, -0.05, 0.9], [0.045, 0.024, 0.01]);
      // ear: a sail with a folded upper edge, hanging to a point
      const N = [12, 7, 4][F.fine],
        C = [10, 6, 3][F.fine],
        rim = smooth([[1.07, 2.31, 0.33], [0.97, 2.36, 0.42], [0.82, 2.33, 0.54], [0.66, 2.2, 0.63], [0.57, 2.0, 0.66], [0.57, 1.78, 0.63], [0.67, 1.56, 0.56], [0.82, 1.4, 0.48], [0.95, 1.4, 0.42], [1.03, 1.58, 0.36], [1.07, 1.82, 0.32]], 4), // prettier-ignore
        root = [[1.07, 2.32, 0.315], [1.08, 2.27, 0.32], [1.08, 2.22, 0.32], [1.08, 2.17, 0.32], [1.08, 2.12, 0.32], [1.08, 2.07, 0.32], [1.08, 2.02, 0.32], [1.08, 1.97, 0.315], [1.08, 1.92, 0.31], [1.075, 1.87, 0.305]], // prettier-ignore
        on = (P, t) => {
          const s = t * (P.length - 1),
            i = Math.min(Math.floor(s), P.length - 2);
          return [0, 1, 2].map((k) => P[i][k] + (P[i + 1][k] - P[i][k]) * (s - i));
        };
      for (const side of [1, -1]) {
        F.coat([0, 0.62, 0], 0);
        F.sheet(
          Array.from({ length: N + 1 }, (_, i) =>
            Array.from({ length: C + 1 }, (_, j) => {
              const u = j / C,
                a = on(root, i / N),
                e = on(rim, i / N),
                top = Math.max(0, 1 - i / N / 0.3), // the upper edge rolls forward and out
                w = Math.sin(u * 7 + i * 0.9) * 0.018 * u + 0.05 * Math.sin(u * Math.PI) + 0.07 * top * u ** 4;
              return [
                a[0] + (e[0] - a[0]) * u,
                a[1] + (e[1] - a[1]) * u,
                a[2] + (e[2] - a[2]) * u + w + side * (0.014 - 0.01 * u),
              ];
            }),
          ),
          { out: side > 0 ? [0.5, 2, -9] : [0.5, 2, 9], flat: true, ties: (i, j) => [['earR', 1 - Math.min(1, (j / C) * 1.1)], ['ear2R', Math.min(1, (j / C) * 1.1)]] }, // prettier-ignore
        );
      }
      if (F.fine < 2) {
        F.ink([0.24, 0.2, 0.16], 2);
        for (const [bone, x, r, A] of [
          ['handR', 0.525, 0.166, [-1.15, -0.6, 0, 0.6, 1.15]],
          ['footR', -0.985, 0.15, [-0.9, -0.3, 0.3, 0.9]],
        ])
          for (const a of A)
            F.tied(bone).ball(
              [x + Math.cos(a) * (r - 0.012), 0.05, 0.35 + Math.sin(a) * (r - 0.012)],
              [0.026, 0.036, 0.034],
              7,
              5,
            );
      }
    });
  },
  poses: {
    stand: { trunk: 0, coil: 0.03, tail: 0 },
    eat: { trunk: 0.25, coil: 0.75, neck: 0.05, jaw: 0.12 },
    pick: { trunk: -0.12, coil: 0.1, neck: -0.3, nod: -0.1 },
    raise: { trunk: 1.1, coil: 0.35, neck: 0.25, jaw: 0.25, ear: 0.5 },
    spray: { trunk: 0.5, coil: 1.0, neck: 0.3, jaw: 0.1 },
    // over its own back
    fling: { trunk: 1.25, coil: 1.15, neck: 0.3, nod: 0.12, jaw: 0.12, ear: 0.4 },
    alarm: { trunk: 0.05, coil: 0.15, neck: 0.3, ear: 1.0, tail: 0.5 },
    sleep: { trunk: -0.08, coil: 0.05, neck: -0.18, nod: -0.05, ear: 0.0 },
    // half sunk, sitting in the river
    soak: { y: -0.36, pitch: 0.1, trunk: 0.7, coil: 0.5, neck: 0.2, hind: { x: 0.3, can: -0.9, y: 0.02 } },
  },
};

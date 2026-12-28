// Swamp buffalo: a barrel on short legs, head carried low with the nose forward, horns swept back in one flat crescent.
import { ss } from '../field.js';
export const buffalo = {
  id: 'buffalo',
  en: 'Water buffalo',
  th: 'ควาย',
  size: 2.6,
  height: 1.32,
  cell: 0.036,
  close: [
    [1.2, 1.52, 0.84, 1.08, 0, 0.13, 0.02],
    [0.34, 0.54, 0, 0.12, 0.12, 0.27, 0.022],
    [-0.9, -0.7, 0, 0.12, 0.13, 0.28, 0.022],
  ],
  melt: 0.08,
  lods: [5600, 1400, 360],
  trunk: [0.95, 0.36],
  back: [-0.12, 1.225], // where a bird sits
  gait: { top: [1.5, 3.4], walk: { duty: 0.68, lift: 0.07, roll: 0.02, bend: 0.05 }, long: 0.95 },
  toes: [0.07, 0.07],
  level: 0.6,
  fold: 0.3,
  fan: 0.8,
  bones: {
    hips: [null, -0.75, 1.08, 0],
    loin: ['hips', -0.32, 1.08, 0],
    chest: ['loin', 0.18, 1.06, 0],
    neck1: ['chest', 0.52, 1.04, 0],
    neck2: ['neck1', 0.76, 1.08, 0],
    head: ['neck2', 0.97, 1.13, 0],
    jaw: ['head', 1.05, 1.01, 0],
    earR: ['head', 0.99, 1.13, 0.125],
    tail1: ['hips', -1.09, 1.1, 0],
    tail2: ['tail1', -1.17, 0.94, 0],
    tail3: ['tail2', -1.19, 0.74, 0],
    tail4: ['tail3', -1.19, 0.54, 0],
    armR: ['chest', 0.5, 0.84, 0.19],
    elbowR: ['armR', 0.34, 0.66, 0.21],
    wristR: ['elbowR', 0.42, 0.35, 0.19],
    handR: ['wristR', 0.415, 0.085, 0.19],
    thighR: ['hips', -0.74, 0.94, 0.17],
    kneeR: ['thighR', -0.56, 0.66, 0.24],
    hockR: ['kneeR', -0.86, 0.42, 0.2],
    footR: ['hockR', -0.8, 0.085, 0.2],
  },
  shape(b) {
    // the barrel, widest behind the ribs; a ridge of spine, hip bones that stand out
    b.egg('chest', [0.16, 0.845, 0], [0.56, 0.36, 0.31], [0, 0.03], { k: 0.1, tag: 1 });
    b.egg('loin', [-0.3, 0.81, 0], [0.62, 0.36, 0.395], [0, -0.02], { k: 0.12, tag: 1 });
    b.egg('loin', [-0.22, 0.68, 0], [0.5, 0.235, 0.35], [0, -0.04], { k: 0.14, tag: 1 }); // the belly hangs, full of grass
    b.egg('hips', [-0.78, 0.94, 0], [0.34, 0.25, 0.25], [0, 0.12], { k: 0.12, tag: 1 });
    b.rod('chest', [0.36, 1.17, 0], [-0.1, 1.16, 0], 0.085, 0.075, { k: 0.12, tag: 1 });
    b.rod('hips', [-0.3, 1.15, 0], [-1.0, 1.1, 0], 0.07, 0.06, { k: 0.1, tag: 1 });
    b.egg('hips', [-0.6, 1.1, 0.2], [0.1, 0.05, 0.055], [0.3, 0], { k: 0.09, tag: 1 });
    b.egg('hips', [-1.02, 1.0, 0.13], [0.07, 0.05, 0.05], [0, 0], { k: 0.09, tag: 1 });
    b.egg('chest', [0.52, 0.83, 0], [0.19, 0.26, 0.19], [0, 0.2], { k: 0.12, tag: 1 });
    // neck: deep, narrow, level with the back
    b.rod('neck1', [0.36, 0.98, 0], [0.72, 1.02, 0], 0.265, 0.215, { k: 0.14, flat: [[0, 0, 1], 0.78], tag: 2 });
    b.rod('neck2', [0.66, 1.03, 0], [0.96, 1.09, 0], 0.21, 0.155, { k: 0.08, flat: [[0, 0, 1], 0.78], tag: 2 });
    b.rod('neck1', [0.5, 0.74, 0], [0.86, 0.94, 0], 0.13, 0.09, { k: 0.1, flat: [[0, 0, 1], 0.5], tag: 2 }); // loose skin under the throat
    // head: long and straight, broad wet muzzle
    b.egg('head', [1.04, 1.12, 0], [0.15, 0.105, 0.112], [0, -0.35], { k: 0.06, tag: 3 });
    b.rod('head', [1.05, 1.09, 0], [1.36, 0.965, 0], 0.107, 0.072, { k: 0.06, flat: [[0, 0, 1], 0.86], tag: 3 });
    b.rod('head', [1.06, 1.16, 0], [1.38, 1.02, 0], 0.05, 0.038, { k: 0.06, tag: 3 }); // bridge
    b.egg('head', [1.085, 1.065, 0.075], [0.1, 0.075, 0.04], [0, -0.4], { k: 0.04, tag: 3 }); // cheek
    b.egg('head', [1.115, 1.145, 0.082], [0.055, 0.03, 0.034], [0.1, -0.4], { k: 0.035, tag: 3 }); // brow
    b.egg('head', [1.415, 0.955, 0], [0.062, 0.062, 0.084], [0, -0.35], { k: 0.035, tag: 4 }); // muzzle
    b.rod('jaw', [1.06, 0.985, 0], [1.36, 0.89, 0], 0.062, 0.042, { k: 0.03, flat: [[0, 0, 1], 1.15], tag: 5 });
    b.egg('jaw', [1.385, 0.888, 0], [0.045, 0.03, 0.05], [0, -0.2], { k: 0.025, tag: 5 }); // lower lip
    b.rod('head', [1.27, 0.915, 0.075], [1.44, 0.897, 0.05], 0.006, 0.006, { cut: true, k: 0.012 });
    b.egg('head', [1.452, 0.972, 0.044], [0.024, 0.012, 0.014], [0.5, -0.5], { cut: true, k: 0.012 });
    b.egg('head', [1.15, 1.118, 0.112], [0.028, 0.018, 0.016], [0.25, -0.3], { cut: true, k: 0.02 });
    b.egg('head', [0.985, 1.21, 0.075], [0.05, 0.045, 0.05], [0, 0], { k: 0.05, tag: 3 }); // seat of the horn
    b.egg('head', [0.99, 1.13, 0.115], [0.035, 0.03, 0.03], [0, 0], { k: 0.04, tag: 6 }); // root of the ear
    b.chain(['tail1', 'tail2', 'tail3', 'tail4'], [[-1.05, 1.1, 0, 0.05], [-1.17, 0.94, 0, 0.032], [-1.19, 0.74, 0, 0.022], [-1.19, 0.54, 0, 0.019], [-1.185, 0.4, 0, 0.028]], { k: 0.07, join: 0.02, tag: 7 }); // prettier-ignore
    // foreleg: pillar-like, knees slightly knocked
    b.egg('armR', [0.42, 0.93, 0.185], [0.15, 0.26, 0.08], [0, -0.4], { k: 0.12, tag: 8 });
    b.rod('armR', [0.5, 0.82, 0.18], [0.36, 0.66, 0.2], 0.125, 0.1, { k: 0.1, flat: [[0, 0, 1], 0.75], tag: 8 });
    b.rod('elbowR', [0.345, 0.68, 0.205], [0.405, 0.4, 0.192], 0.092, 0.057, { k: 0.06, flat: [[0, 0, 1], 0.85], tag: 8 });
    b.egg('elbowR', [0.415, 0.355, 0.19], [0.056, 0.068, 0.054], [0, 0], { k: 0.04, tag: 8 });
    b.rod('wristR', [0.412, 0.34, 0.19], [0.412, 0.14, 0.19], 0.048, 0.043, { k: 0.03, tag: 8 });
    hoof(b, 'handR', 0.415, 0.19, 1);
    // hind leg
    b.egg('thighR', [-0.78, 0.82, 0.17], [0.2, 0.28, 0.12], [0, 0.4], { k: 0.12, tag: 9 });
    b.rod('thighR', [-0.76, 0.84, 0.17], [-0.6, 0.68, 0.22], 0.17, 0.105, { k: 0.1, flat: [[0, 0, 1], 0.7], tag: 9 });
    b.rod('kneeR', [-0.6, 0.67, 0.22], [-0.8, 0.48, 0.21], 0.105, 0.06, { k: 0.06, flat: [[0, 0, 1], 0.72], tag: 9 });
    b.egg('kneeR', [-0.835, 0.43, 0.2], [0.06, 0.075, 0.048], [0, -0.3], { k: 0.04, tag: 9 });
    b.egg('hockR', [-0.885, 0.455, 0.2], [0.03, 0.04, 0.026], [0, 0], { k: 0.04, tag: 9 }); // point of the hock
    b.rod('hockR', [-0.848, 0.4, 0.2], [-0.81, 0.14, 0.2], 0.05, 0.043, { k: 0.03, tag: 9 });
    hoof(b, 'footR', -0.8, 0.2, 0.96);
  },
  detail: (x, y, z) => (x > 1.0 && y > 0.8 ? (x > 1.33 ? 9 : 5) : y < 0.13 ? 4 : y < 0.5 ? 2 : 1),
  shag: 0.3,
  fur: { n: 3000, len: 0.05, wide: 0.03, lift: 0.35 },
  paint(x, y, z, { n, tag }) {
    const over = [0, 0, 0]; // saddle: darker back; belly: pale chevrons and stockings; points: black
    let hair = 0.25,
      flow = [-0.8, -0.6, 0.1];
    over[0] = ss(0.75, 1.1, y) * ss(-0.2, 0.7, n[1]) * 0.8;
    // two pale bands across the throat and the brisket
    if (x > 0.35 && tag < 3) {
      const f = n[0] * 0.8 - n[1] * 0.75,
        band = (y0, w) => ss(w, w * 0.4, Math.abs(y - y0 - Math.abs(z) * 0.5));
      over[1] = ss(0.15, 0.7, f) * Math.max(band(0.72, 0.06), x > 0.6 ? band(0.84, 0.055) : 0) * 0.85;
    }
    if (tag === 8 || tag === 9) {
      over[1] = Math.max(over[1], ss(0.52, 0.32, y) * 0.7);
      over[2] = ss(0.2, 0.13, y) * 0.6;
      flow = [-0.1, -1, 0];
    }
    if (tag === 10)
      return y < 0.075 ? { skin: [0.03, 0.026, 0.022], hair: 0, over } : { over: [0, 0, 0.7], hair: 0.3, flow: [0, -1, 0] };
    if (tag === 3) {
      flow = [1, -0.4, 0];
      over[2] = ss(1.2, 1.38, x) * 0.7;
      over[1] = ss(0.05, 0.0, Math.abs(Math.hypot((x - 1.15) * 0.8, y - 1.12) - 0.055)) * 0.35 * (z > 0.05 ? 1 : 0);
      hair = 0.5;
      if (x < 1.05 && n[1] > 0.4) hair = 0.7;
      if (Math.hypot(x - 1.15, (y - 1.118) * 1.3) < 0.032 && z > 0.08)
        return { skin: [0.02, 0.016, 0.014], hair: 0, over: [0, 0, 1] };
    }
    if (tag === 4 || (tag === 5 && x > 1.36)) {
      const lip = ss(0.93, 0.905, y) * (n[1] < 0.2 ? 1 : 0);
      return {
        skin: [0.035 + 0.12 * lip, 0.03 + 0.1 * lip, 0.03 + 0.095 * lip],
        wet: n[0] > 0.2 ? 0.9 : 0.4,
        hair: 0.05,
        over: [0, 0, 0.8],
      };
    }
    if (tag === 5) over[1] = 0.5 * ss(0.2, -0.5, n[1]);
    if (tag === 2) hair = n[1] > 0.6 ? 0.6 : 0.3;
    if (tag === 7) {
      flow = [0, -1, 0];
      hair = y < 0.52 ? 2.2 : 0.15;
      over[2] = ss(0.6, 0.48, y);
    }
    if (tag === 1 && n[1] > 0.75) hair = 0.4;
    return { over, hair, flow };
  },
  // folds of thick hide on neck, shoulder and flank, a fine crackle all over
  skin: `
    vec4 q = nz(b, .55);
    float fold = sin((b.x * 1.3 - abs(b.z) * .4 + q.r * .22) * 78.) * smoothstep(.95, .6, b.x) * smoothstep(.3, .62, b.x) * smoothstep(.75, .95, b.y);
    float rib = sin((b.x + b.y * .25) * 46.) * smoothstep(-.45, -.2, b.x) * smoothstep(.35, .1, b.x) * smoothstep(.62, .8, b.y) * smoothstep(1.08, .95, b.y);
    float leg = sin((b.y + q.r * .03) * 150.) * smoothstep(.5, .3, b.y);
    h = .0024 * fold + .0014 * rib + .0009 * leg + .0016 * q.g + .0004 * q.a;
    a *= 1. + q.r * .5 + q.g * .35 + .08 * fold;
    rough = .66;
    gloss = .35;`,
  horn: `{ float u = vX.y * 26. + .15 * sin(vX.x * 12.), k = smoothstep(.7, .2, fwidth(u)); a *= .95 + .22 * k * sin(u * 6.283) + .25 * smoothstep(.75, 1., vX.y); rough = .5; }`,
  calf: [0.985, 1.2, 0.07, 1], // where the horns sit, and above which height nothing else is of horn
  extras(F) {
    F.pair(() => {
      F.eye('head', [1.148, 1.118, 0.0925], 0.0225, [0.35, 0.02, 0.93], [0.03, 0.014, 0.006]);
      F.tied('head').ink([0.045, 0.04, 0.036], 2);
      F.tube(
        smooth([[0.985, 1.2, 0.07, 0.056], [0.965, 1.235, 0.17, 0.055], [0.9, 1.265, 0.31, 0.05], [0.77, 1.3, 0.43, 0.043], [0.6, 1.345, 0.475, 0.034], [0.45, 1.395, 0.44, 0.022], [0.36, 1.43, 0.38, 0.003]], [4, 2, 1][F.fine]),
        [10, 7, 5][F.fine],
        { sq: 0.6, up: [0, 1, 0.01] },
      ); // prettier-ignore
      F.ear('earR', [[0.99, 1.13, 0.11, 0.035], [0.975, 1.125, 0.18, 0.062], [0.945, 1.1, 0.275, 0.062], [0.92, 1.065, 0.35, 0.012]], [0.75, -0.35, 0.1], { over: [0, 0, 0.2], inside: [0.13, 0.09, 0.075], cup: 0.55 }); // prettier-ignore
    });
  },
  poses: {
    stand: { tail: 0.05 },
    graze: { neck: -1.35, nod: 0.6, pitch: -0.1, y: -0.02, tail: 0.02 },
    look: { neck: 0.18, nod: 0.05 },
    // lies with the legs folded under and to one side
    lie: {
      y: -0.33,
      roll: 0.1,
      neck: -0.05,
      own: 0,
      tail: -0.1,
      side: 0.4,
      fore: { y: -0.005, x: -0.12, can: -1.45, toe: -0.1 },
      rh: { x: 0.34, y: 0.005, z: 0.1, can: -1.25, out: 0.4 },
      lh: { x: 0.42, y: -0.01, z: 0.16, can: -1.3, out: 0.7 },
    },
    // up to the nostrils in a wallow
    soak: { y: -0.5, neck: 0.22, nod: 0.1, fore: { x: -0.15, can: -1.3, y: 0.05 }, hind: { x: 0.35, can: -1.2, y: 0.05 } },
  },
};
export function hoof(b, bone, x, z, s, tag = 10) {
  b.egg(bone, [x + 0.004 * s, 0.115 * s, z], [0.05 * s, 0.05 * s, 0.052 * s], [0, 0], { k: 0.03 * s, tag });
  for (const q of [-1, 1]) {
    b.egg(bone, [x + 0.03 * s, 0.045 * s, z + q * 0.033 * s], [0.068 * s, 0.046 * s, 0.031 * s], [-q * 0.12, -0.18], {
      k: 0.012 * s,
      tag,
    });
    b.egg(bone, [x - 0.052 * s, 0.09 * s, z + q * 0.024 * s], [0.02 * s, 0.026 * s, 0.015 * s], [0, 0], { k: 0.012 * s, tag }); // dew claws
  }
}
// more points along a line, as a smooth curve
export function smooth(P, n) {
  const out = [];
  for (let i = 0; i < P.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const f = j / n,
        q = (k) => P[Math.max(0, Math.min(P.length - 1, k))];
      out.push(
        P[0].map((_, k) => {
          const [a, b, c, d] = [q(i - 1)[k], q(i)[k], q(i + 1)[k], q(i + 2)[k]];
          return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
        }),
      );
    }
  out.push(P.at(-1));
  return out;
}

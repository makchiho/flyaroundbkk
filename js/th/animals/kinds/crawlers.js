// Water monitor, gecko, snake, frog, crab, turtle
import { ss, mix } from '../field.js';
const { sin, cos, PI } = Math;
// ---- lizards: low bodies between legs held out sideways ----
function lizard(S) {
  const { L, r, y0, toe } = S, // length from snout to vent, thickness, height of the belly line
    n = S.tail.length,
    bones = {
      hips: [null, -0.42 * L, y0, 0],
      loin: ['hips', -0.18 * L, y0, 0],
      chest: ['loin', 0.08 * L, y0, 0],
      neck1: ['chest', 0.25 * L, y0 * 1.05, 0],
      head: ['neck1', 0.4 * L, y0 * 1.12, 0],
      jaw: ['head', 0.42 * L, y0 * 1.02, 0],
      ...Object.fromEntries(S.tail.slice(0, -1).map((p, i) => ['tail' + (i + 1), [i ? 'tail' + i : 'hips', p[0] * L, p[1], 0]])),
      armR: ['chest', 0.17 * L, y0 * 0.95, r * 0.75],
      elbowR: ['armR', 0.12 * L, y0 * 0.95, r * 0.75 + 0.1 * L * S.reach],
      wristR: ['elbowR', 0.2 * L, y0 * 0.16, r * 0.75 + 0.13 * L * S.reach],
      handR: ['wristR', 0.215 * L, y0 * 0.09, r * 0.75 + 0.135 * L * S.reach],
      thighR: ['hips', -0.4 * L, y0 * 0.95, r * 0.6],
      kneeR: ['thighR', -0.32 * L, y0 * 1.0, r * 0.6 + 0.12 * L * S.reach],
      hockR: ['kneeR', -0.42 * L, y0 * 0.2, r * 0.6 + 0.15 * L * S.reach],
      footR: ['hockR', -0.39 * L, y0 * 0.09, r * 0.6 + 0.16 * L * S.reach],
    };
  const hx = 0.4 * L,
    hl = S.head[0] * L; // length of the head
  return {
    size: S.size,
    height: y0 * 1.25,
    cell: r * 0.2,
    close: [[hx - 0.02 * L, hx + hl * 1.05, y0 * 0.7, y0 * 1.6, 0, S.head[1] * L * 1.2, hl * 0.055]],
    melt: r * 0.3,
    lods: S.lods ?? [3800, 1000, 240],
    trunk: [L * 0.5, r],
    knees: [[-0.5, 0.75, 0.6], [0.6, 0.85, 0.5]], // prettier-ignore
    toes: [toe * 0.5, toe * 0.6],
    level: 0.5,
    sway: 1,
    gait: { top: [2.2, 99], walk: { down: [0.5, 0, 0, 0.5], duty: 0.62, lift: 0.45, bob: 0, roll: 0.02, bend: 0.42, nod: 0 }, trot: { duty: 0.5, lift: 0.5, bend: 0.5, bob: 0.03 }, long: S.stride ?? 1.7, fold: 0.6 }, // prettier-ignore
    bones,
    detail: (x) => (x > hx - 0.03 * L ? 7 : 1),
    shape(b) {
      const f = [0, 1, 0],
        P = [[-0.42, 0.62], [-0.28, 0.95], [-0.1, 1.08], [0.05, 0.95], [0.18, 0.78], [0.29, 0.6], [0.4, 0.58]]; // prettier-ignore
      P.slice(1).forEach(([x, k], i) => b.rod(['hips', 'loin', 'loin', 'chest', 'neck1', 'neck1'][i], [P[i][0] * L, y0, 0], [x * L, y0 * (x > 0.2 ? 1.08 : 1), 0], P[i][1] * r, k * r, { k: r * 0.4, flat: [f, S.flat ?? 0.8], tag: 1 })); // prettier-ignore
      const [, w, tall] = S.head,
        y = y0 * 1.12;
      b.egg('head', [hx + hl * 0.2, y, 0], [hl * 0.36, tall * L, w * L], [0, -0.05], { k: r * 0.4, tag: 2 });
      b.rod(
        'head',
        [hx + hl * 0.25, y, 0],
        [hx + hl * (S.snout ?? 0.88), y - tall * L * 0.3, 0],
        w * L * 0.8,
        w * L * (S.nose ?? 0.4),
        { k: r * 0.3, flat: [f, (tall / w) * 0.95], tag: 2 },
      );
      b.rod('jaw', [hx + hl * 0.1, y - tall * L * 0.55, 0], [hx + hl * (S.snout ?? 0.88) * 0.97, y - tall * L * 0.75, 0], w * L * 0.72, w * L * (S.nose ?? 0.4) * 0.8, { k: r * 0.08, flat: [f, 0.42], tag: 3 }); // prettier-ignore
      b.egg('head', [hx + hl * 0.42, y + tall * L * 0.5, w * L * 0.62], [hl * 0.1, tall * L * 0.32, w * L * 0.3], [0, 0], {
        k: r * 0.15,
        tag: 2,
      }); // brow
      S.shape?.(b, { hx, hl, y, w: w * L, tall: tall * L });
      b.chain(S.tail.slice(0, -1).map((_, i) => 'tail' + (i + 1)), S.tail.map(([x, yy, q]) => [x * L, yy, 0, q * r]), { k: r * 0.4, join: r * 0.1, flat: S.tailFlat ? [[0, 0, 1], S.tailFlat] : undefined, tag: 4 }); // prettier-ignore
      const B = bones,
        p = (q) => B[q].slice(1),
        t = S.leg * r;
      b.rod('armR', [0.17 * L, y0 * 0.95, r * 0.45], p('elbowR'), t * 1.25, t, { k: r * 0.3, tag: 5 });
      b.rod('elbowR', p('elbowR'), p('wristR'), t, t * 0.7, { k: t * 0.6, tag: 5 });
      b.rod('thighR', [-0.4 * L, y0 * 0.95, r * 0.3], p('kneeR'), t * 1.6, t * 1.15, { k: r * 0.3, tag: 5 });
      b.rod('kneeR', p('kneeR'), p('hockR'), t * 1.15, t * 0.75, { k: t * 0.6, tag: 5 });
      for (const [a, c, back] of [
        ['wristR', 'handR', 0],
        ['hockR', 'footR', -0.15],
      ]) {
        const h = p(c);
        b.rod(a, p(a), h, t * 0.72, t * 0.62, { k: t * 0.4, tag: 5 });
        for (const q of [-1, -0.5, 0, 0.5, 1]) {
          const g = q * 0.75 + 0.35 + back,
            l = toe * (1 - 0.22 * Math.abs(q));
          b.rod(
            c,
            h,
            [h[0] + cos(g) * l, S.pad ? h[1] * 0.4 : h[1] * 0.55, h[2] + sin(g) * l],
            t * 0.42,
            t * (S.pad ? 0.5 : 0.24),
            { k: t * 0.25, tag: 6 },
          );
        }
      }
    },
    paint(x, y, z, { n, tag }) {
      const over = [ss(-0.2, 0.6, n[1]) * 0.6, ss(-0.15, -0.7, n[1]), 0];
      return {
        over,
        hair: 0,
        own: 0,
        flow: [-1, 0, 0],
        ...S.paint?.(['', 'body', 'head', 'jaw', 'tail', 'leg', 'toe'][tag], {
          x: x / L,
          u: (x - hx) / hl,
          y: (y - y0) / r,
          z: z / r,
          n,
        }),
      };
    },
    extras(F) {
      F.pair(() => {
        const [ex, ey, er] = S.eye.at,
          X = hx + ex * hl,
          Y = y0 * 1.12 + ey * S.head[2] * L;
        let q = S.head[1] * L * 1.5;
        while (q > 0 && F.B.f(X, Y, q) > 0) q -= S.head[1] * L * 0.02;
        F.eye('head', [X, Y, q - er * L * 0.4], er * L, [0.3, 0.1, 1], S.eye.colour);
        if (S.claw && !F.fine)
          for (const [c, back] of [
            ['handR', 0],
            ['footR', -0.15],
          ]) {
            const h = bones[c].slice(1);
            F.tied(c).ink([0.03, 0.028, 0.025], 2);
            for (const k of [-1, -0.5, 0, 0.5, 1]) {
              const g = k * 0.75 + 0.35 + back,
                l = toe * (1 - 0.22 * Math.abs(k));
              F.tube([[h[0] + cos(g) * l * 0.95, h[1] * 0.6, h[2] + sin(g) * l * 0.95, S.leg * r * 0.17], [h[0] + cos(g) * l * 1.22, h[1] * 0.45, h[2] + sin(g) * l * 1.22, S.leg * r * 0.1], [h[0] + cos(g) * l * 1.38, 0, h[2] + sin(g) * l * 1.38, 0.0002]], 4); // prettier-ignore
            }
          }
      });
      S.extras?.(F, { hx, hl });
    },
    poses: S.poses,
    ...S.also,
  };
}
const scales = (s, bump) => `
    // rows of small scales, larger on the belly
    { vec3 e = abs(n); vec2 u = e.y > e.z ? b.xz : b.xy; u /= ${s}; float row = floor(u.x); u.y += .5 * mod(row, 2.); vec2 c = fract(u) - .5;
      float k = smoothstep(1.2, .4, px / ${s}); h = ${bump} * (.5 - dot(c, c) * 2.) * k; a *= 1. - .28 * smoothstep(.10, .24, dot(c, c)) * k; }`;
export const monitor = {
  id: 'monitor',
  en: 'Water monitor',
  th: 'ตัวเงินตัวทอง',
  ...lizard({
    L: 0.78,
    r: 0.075,
    y0: 0.135,
    size: 1.7,
    reach: 1,
    leg: 0.4,
    toe: 0.06,
    flat: 0.82,
    head: [0.2, 0.046, 0.036],
    snout: 0.92,
    nose: 0.42,
    claw: true,
    tail: [[-0.45, 0.135, 0.72], [-0.65, 0.11, 0.58], [-0.86, 0.075, 0.46], [-1.08, 0.045, 0.35], [-1.3, 0.028, 0.24], [-1.5, 0.018, 0.12]], // prettier-ignore
    tailFlat: 0.62,
    eye: { at: [0.4, 0.42, 0.0085], colour: [0.2, 0.12, 0.03] },
    paint: (part, { u, n, z }) => {
      const over = [0.2, ss(0.0, -0.6, n[1]), 0];
      if (part === 'head') over[1] = Math.max(over[1], ss(0.35, 0.8, u) * 0.4);
      return { over };
    },
    extras(F) {
      // the forked tongue, drawn in while the mouth is shut
      F.tied('jaw').ink([0.12, 0.05, 0.09], 0);
      if (F.fine < 2) for (const s of [1, -1]) F.tube([[0.44, 0.138, 0, 0.003], [0.485, 0.136, s * 0.002, 0.0025], [0.515, 0.133, s * 0.011, 0.0004]], 4); // prettier-ignore
    },
    poses: {
      stand: {},
      bask: { y: -0.35, neck: 0.15, fore: { z: 0.12 }, hind: { x: -0.35, z: 0.18 } },
      look: { neck: 0.35, pitch: 0.06 },
      // legs laid back, the tail does the work
      swim: {
        own: 1,
        neck: 0.12,
        fore: { x: -0.9, y: 0.5, z: -0.35, can: 0.8, toe: 0.8 },
        hind: { x: -0.9, y: 0.5, z: -0.35, can: 0.8, toe: 0.8 },
      },
    },
    also: {
      gait: { top: [1.6, 99], walk: { down: [0.5, 0, 0, 0.5], duty: 0.64, lift: 0.4, bob: 0, roll: 0.03, bend: 0.5, nod: 0 }, trot: { duty: 0.5, lift: 0.5, bend: 0.5, bob: 0.03 }, long: 1.75, fold: 0.6 }, // prettier-ignore
      // rows of yellow rings across the back, bands on the tail
      skin: `
        ${scales('.0075', '.0009')}
        { float back = smoothstep(-.1, .4, n.y);
          vec2 u = vec2(b.x * 15.5, atan(b.z, b.y - .10) * 3.6); u.y += .5 * mod(floor(u.x), 2.);
          vec2 c = fract(u) - .5; float d = length(c * vec2(1., .8)) + nz(b, .2).g * .25, fine = smoothstep(.05, .01, px);
          float ring = smoothstep(.30, .24, d) * smoothstep(.10, .17, d) * step(-.36, b.x) * smoothstep(.36, .30, b.x);
          float band = smoothstep(.62, .74, .5 + .5 * sin(b.x * 62.)) * smoothstep(-.34, -.44, b.x) * (.4 + .6 * back);
          float speck = smoothstep(.12, .2, nz(b, .09).r) * .5;
          a = mix(a, c1, clamp(max(ring * back, max(band, speck)) * fine * (1. - vK), 0., 1.)); }
        rough = .5; gloss = .5;`,
      sheds: 0.8,
    },
  }),
};
export const gecko = {
  id: 'gecko',
  en: 'House gecko',
  th: 'จิ้งจก',
  ...lizard({
    L: 0.062,
    r: 0.0062,
    y0: 0.0068,
    size: 0.115,
    reach: 1.05,
    leg: 0.28,
    toe: 0.0052,
    flat: 0.72,
    pad: true,
    head: [0.28, 0.088, 0.055],
    snout: 0.85,
    nose: 0.45,
    tail: [[-0.45, 0.0066, 0.62], [-0.68, 0.006, 0.6], [-0.95, 0.005, 0.42], [-1.2, 0.004, 0.25], [-1.42, 0.0032, 0.08]], // prettier-ignore
    eye: { at: [0.42, 0.55, 0.0215], colour: [0.16, 0.12, 0.07] },
    lods: [2600, 700, 180],
    paint: (part, { n }) => ({ over: [0.3, ss(0, -0.6, n[1]), 0] }),
    poses: { stand: {}, flat: { y: -0.12 }, bark: { neck: 0.3, jaw: 0.4 } },
    also: {
      pupil: 'length(vec2(vX.x * mix(3.6, 1.2, uNight), vX.y)) / .7',
      skin: `a = mix(a, c1, smoothstep(.02, .14, nz(b, .03).r) * .7 * (1. - vK)); a = mix(a, vec3(.42, .24, .16), (1. - smoothstep(0., .003, abs(b.z))) * .15); h = .00012 * nz(b, .006).a; rough = .5; gloss = .3; thin = .3;`, // prettier-ignore
    },
  }),
};
// ---- snakes ----
// The body follows one winding line: P.beat moves it along, P.wave is how wide it winds (1), P.open lifts the fore part, with P.sweep a hood
const SN = 16;
export const snake = {
  id: 'snake',
  en: 'Rat snake',
  th: 'งูสิง',
  size: 1.5,
  height: 0.04,
  trunk: [0.55, 0.12],
  bones: Object.fromEntries(
    Array.from({ length: SN }, (_, i) => ['s' + i, [i ? 's' + (i - 1) : null, 0.72 - i * 0.1, 0.018, 0]]),
  ),
  swing: Object.fromEntries(Array.from({ length: SN }, (_, i) => ['s' + i, { yaw: [i ? 0.62 : 0.55, i * 0.88 + (i ? 0 : 2.6), 0, i ? 0.12 : 0], pitch: [0, 0, 0, 0, i === 0 ? 0.0 : i < 5 ? [0, -0.05, -0.2, -0.3, -0.2][i] : 0] }])), // prettier-ignore
  build(F) {
    const B = Array.from({ length: SN }, (_, i) => ['s' + i, 0.72 - i * 0.1]),
      n = [56, 30, 16][F.fine],
      S = Array.from({ length: n + 1 }, (_, i) => {
        const t = i / n,
          x = 0.78 - t * 1.62,
          u = 0.78 - x,
          head = u < 0.075,
          r = head ? 0.0135 * Math.sqrt(Math.max(0.02, 1 - (1 - u / 0.04) ** 2 * (u < 0.04 ? 1 : 0))) * (u > 0.045 ? 1 - (u - 0.045) * 7 : 1) : 0.0105 + 0.0085 * sin(PI * ss(0.04, 0.95, t) ** 0.8) * (1 - ss(0.75, 1, t) * 0.9) - 0.0098 * ss(0.55, 1, t);
        return [x, Math.max(0.004, r * 0.95), r * (head ? 0.72 : 1), r * (head ? 0.6 : 0.9), r * (head ? 1.05 : 1), 1];
      }); // prettier-ignore
    F.loft(S, [12, 8, 5][F.fine], B, { over: (t, a) => [0, ss(0.62, 0.85, a), ss(0.45, 1, t) * 0.7] });
    F.pair(() => F.eye('s0', [0.7585, 0.0165, 0.0098], 0.0031, [0.4, 0.1, 1], [0.2, 0.13, 0.04]));
    if (F.fine) return;
    F.tied('s0').ink([0.08, 0.02, 0.03], 0);
    for (const s of [1, -1]) F.tube([[0.775, 0.009, 0, 0.0009], [0.797, 0.009, 0, 0.0008], [0.81, 0.0085, s * 0.004, 0.0001]], 3); // prettier-ignore
  },
  skin: `${scales('.0075', '.0007')} a = mix(a, c3, smoothstep(.2, .7, sin(b.x * 95. + nz(b, .2).r * 4.)) * smoothstep(.35, -.4, b.x) * .75 * (1. - vK)); rough = .35; gloss = .8;`,
  poses: { stand: { wave: 1 }, still: { wave: 1.35 }, alarm: { wave: 1.2, open: 1 } },
};
// ---- frog: crouched, legs folded into a Z; P.open stretches them for the leap ----
export const frog = {
  id: 'frog',
  en: 'Rice field frog',
  th: 'กบนา',
  size: 0.15,
  height: 0.055,
  cell: 0.0038,
  melt: 0.01,
  lods: [2600, 700, 180],
  trunk: [0.05, 0.03],
  bones: {
    body: [null, 0, 0.026, 0],
    head: ['body', 0.03, 0.038, 0],
    throat: ['body', 0.036, 0.027, 0],
    armR: ['body', 0.026, 0.025, 0.021],
    handR: ['armR', 0.02, 0.013, 0.034],
    thighR: ['body', -0.032, 0.022, 0.013],
    shankR: ['thighR', 0.003, 0.02, 0.035],
    footR: ['shankR', -0.036, 0.007, 0.03],
  },
  swing: {
    throat: { puff: [0.12, 0] },
    armR: { yaw: [0, 0, 0, 0, -1.2], pitch: [0, 0, 0, 0, -0.5] },
    handR: { yaw: [0, 0, 0, 0, -0.4] },
    thighR: { yaw: [0, 0, 0, 0, -2.2] },
    shankR: { yaw: [0, 0, 0, 0, 2.5] },
    footR: { yaw: [0, 0, 0, 0, -2.4], pitch: [0, 0, 0, 0, -0.5] },
  },
  shape(b) {
    b.egg('body', [-0.004, 0.0275, 0], [0.044, 0.0205, 0.029], [0, 0.32], { k: 0.012, tag: 1 });
    b.egg('head', [0.036, 0.0385, 0], [0.026, 0.0145, 0.0255], [0, 0.05], { k: 0.012, tag: 2 });
    b.egg('throat', [0.036, 0.029, 0], [0.021, 0.011, 0.02], [0, 0.1], { k: 0.008, tag: 3 });
    b.egg('head', [0.041, 0.0515, 0.0145], [0.0085, 0.0075, 0.0068], [0, 0], { k: 0.006, tag: 2 }); // eye bulge
    b.rod('head', [0.022, 0.0355, 0.0275], [0.0615, 0.0365, 0.007], 0.0006, 0.0006, { cut: true, k: 0.0015 });
    b.rod('armR', [0.025, 0.026, 0.018], [0.02, 0.0135, 0.034], 0.0068, 0.0052, { k: 0.006, tag: 4 });
    b.rod('handR', [0.02, 0.0135, 0.034], [0.031, 0.004, 0.031], 0.0052, 0.0034, { k: 0.003, tag: 4 });
    for (const q of [-0.7, -0.1, 0.5, 1.1])
      b.rod('handR', [0.031, 0.0036, 0.031], [0.031 + cos(q) * 0.0135, 0.0016, 0.031 + sin(q) * 0.0135], 0.0021, 0.0013, {
        k: 0.002,
        tag: 4,
      });
    b.rod('thighR', [-0.034, 0.022, 0.012], [0.0, 0.0205, 0.0345], 0.0125, 0.0085, { k: 0.008, tag: 5 });
    b.rod('shankR', [0.002, 0.0185, 0.0355], [-0.036, 0.0085, 0.031], 0.0088, 0.0048, { k: 0.004, tag: 5 });
    b.rod('footR', [-0.037, 0.0068, 0.03], [-0.013, 0.0038, 0.0375], 0.0045, 0.0032, { k: 0.003, tag: 5 });
    for (const q of [0.0, 0.35, 0.7, 1.05])
      b.rod('footR', [-0.013, 0.0034, 0.0375], [-0.013 + cos(q) * 0.026, 0.0014, 0.0375 + sin(q) * 0.024], 0.0022, 0.0012, {
        k: 0.0025,
        tag: 5,
      });
  },
  detail: (x, y) => (x > 0.02 ? 4 : y < 0.008 ? 3 : 1),
  paint: (x, y, z, { n, tag }) => ({
    over: [ss(-0.1, 0.6, n[1]) * 0.5, tag === 3 ? 1 : ss(0.0, -0.6, n[1]) * (tag < 4 ? 1 : 0.6), 0],
    hair: 0,
    wet: 1,
  }),
  extras(F) {
    F.pair(() => F.eye('head', [0.0425, 0.0535, 0.0165], 0.0062, [0.35, 0.35, 0.85], [0.42, 0.28, 0.04]));
  },
  pupil: 'length(vec2(vX.x * .8, vX.y * 1.9)) / .6',
  skin: `a = mix(a, c3, smoothstep(.03, .12, nz(b, .05).r + .3 * nz(b, .02).g) * (1. - vK)); a = mix(a, c1 * 1.4, (1. - smoothstep(.0008, .0016, abs(b.z))) * .6 * step(.01, b.y)); h = .0008 * smoothstep(.1, .2, nz(b, .035).g); rough = .3; gloss = .9;`, // prettier-ignore
  poses: { stand: {}, leap: { open: 1, pitch: 0.35 } },
};
// ---- ghost crab and its kin: eight legs that ripple, two unequal claws, eyes on stalks ----
const LEG = [0.55, 0.2, -0.15, -0.55]; // directions of the walking legs, from the side forward
export const crab = {
  id: 'crab',
  en: 'Ghost crab',
  th: 'ปูลม',
  size: 0.13,
  height: 0.035,
  trunk: [0.018, 0.022],
  bones: {
    body: [null, 0, 0.022, 0],
    eyeR: ['body', 0.017, 0.028, 0.009],
    claw1R: ['body', 0.017, 0.02, 0.013],
    claw2R: ['claw1R', 0.034, 0.021, 0.021],
    ...Object.fromEntries(LEG.flatMap((g, i) => [
      [`l${i}aR`, ['body', sin(g) * 0.016, 0.02, 0.018]],
      [`l${i}bR`, [`l${i}aR`, sin(g) * 0.034, 0.031, 0.018 + cos(g) * 0.022]],
    ])), // prettier-ignore
  },
  swing: {
    eyeR: { roll: [0, 0, 0, 0, 1.2] },
    claw1R: { yaw: [0.0, 0, 0, 0, 0.3], pitch: [0, 0, 0, 0, 0, 0, 0.6] },
    claw2R: { yaw: [0, 0, 0, 0, 0.4], pitch: [0, 0, 0, 0, 0, 0, 0.7] },
    ...Object.fromEntries(LEG.flatMap((g, i) => [
      [`l${i}aR`, { yaw: [0.3, i * PI, 0], roll: [0.16, i * PI + 1.6, 0], lagL: PI }],
      [`l${i}bR`, { roll: [0.25, i * PI + 1.6, 0], lagL: PI }],
    ])), // prettier-ignore
  },
  build(F) {
    const n = [12, 7, 5][F.fine],
      seg = [16, 10, 6][F.fine];
    // the box-shaped shell, broader in front
    F.loft(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, e = Math.sqrt(Math.max(0.001, 1 - Math.abs(t * 2 - 1) ** 5)); return [0.018 - 0.034 * t, 0.0215, 0.0085 * e, 0.0065 * e, (0.0215 - 0.005 * t) * e, 1.5]; }), seg, [['body', 0]], { over: (t, a) => [ss(0.5, 0.2, a) * 0.6, ss(0.55, 0.75, a), 0] }); // prettier-ignore
    F.pair(() => {
      const tube = (P, k = 1) => F.coat([0.1, 0, 0], 0).tube(P, [6, 4, 3][F.fine]);
      LEG.forEach((g, i) => {
        const a = [sin(g) * 0.016, 0.02, 0.016],
          k = [sin(g) * 0.034, 0.031, 0.018 + cos(g) * 0.022],
          e = [sin(g) * 0.052, 0.0, 0.018 + cos(g) * 0.043];
        F.tied(`l${i}aR`);
        tube([[...a, 0.0028], [mix(a[0], k[0], 0.6), 0.0285, mix(a[2], k[2], 0.6), 0.0036], [...k, 0.0024]]); // prettier-ignore
        F.tied(`l${i}bR`);
        tube([[...k, 0.0026], [mix(k[0], e[0], 0.45), 0.0195, mix(k[2], e[2], 0.45), 0.0021], [...e, 0.0003]]); // prettier-ignore
      });
      F.tied('claw1R');
      tube([[0.015, 0.019, 0.013, 0.003], [0.026, 0.021, 0.022, 0.0042], [0.034, 0.021, 0.021, 0.0032]]); // prettier-ignore
      F.tied('claw2R');
      F.coat([0, 0.7, 0], 0).tube([[0.033, 0.021, 0.021, 0.003], [0.04, 0.0215, 0.0185, 0.0062], [0.046, 0.0225, 0.0155, 0.0052], [0.056, 0.0245, 0.0105, 0.0006]], [8, 5, 4][F.fine], { sq: 1.35 }); // prettier-ignore
      F.tube([[0.046, 0.0185, 0.0155, 0.0026], [0.055, 0.0195, 0.01, 0.0005]], [6, 4, 3][F.fine]); // prettier-ignore
      if (F.fine < 2) F.tied('eyeR').coat([0, 0.4, 0], 0).tube([[0.017, 0.026, 0.009, 0.0014], [0.0175, 0.036, 0.0095, 0.0013]], 5); // prettier-ignore
      F.tied('eyeR')
        .ink([0.012, 0.01, 0.01], 2)
        .ball([0.0175, 0.0372, 0.0095], [0.0021, 0.0034, 0.0021], F.fine ? 5 : 8, F.fine ? 3 : 6);
    });
  },
  skin: `h = .0006 * nz(b, .02).g; a *= 1. + nz(b, .03).r * .7 + nz(b, .008).a * .5; rough = .45; gloss = .6;`,
  poses: { stand: { wave: 0 }, threat: { flap: 1 } },
};
// ---- green turtle ----
export const turtle = {
  id: 'turtle',
  en: 'Green turtle',
  th: 'เต่าตนุ',
  size: 1.25,
  height: 0.36,
  afloat: true,
  cell: 0.024,
  close: [[0.44, 0.68, 0.1, 0.25, 0, 0.09, 0.012]],
  melt: 0.04,
  lods: [4200, 1000, 240],
  bones: {
    body: [null, 0, 0.17, 0],
    neck: ['body', 0.4, 0.16, 0],
    head: ['neck', 0.49, 0.175, 0],
    flap1R: ['body', 0.3, 0.14, 0.2],
    flap2R: ['flap1R', 0.36, 0.14, 0.42],
    flap3R: ['flap2R', 0.24, 0.14, 0.62],
    rearR: ['body', -0.36, 0.13, 0.17],
  },
  swing: {
    head: { pitch: [0.08, 1, 0], yaw: [0, 0, 0, 0.5] },
    flap1R: { roll: [0.62, 0, -0.1], yaw: [0.42, 1.4, -0.1, 0.1] },
    flap2R: { roll: [0.36, 0.7, 0], pitch: [0.3, 1.5, 0] },
    flap3R: { roll: [0.25, 1.2, 0], pitch: [0.25, 1.9, 0] },
    rearR: { yaw: [0.12, 2, 0, 0.6], pitch: [0.12, 1, 0] },
  },
  shape(b) {
    b.egg('body', [0.0, 0.175, 0], [0.47, 0.125, 0.355], [0, 0], { tag: 1 });
    b.egg('body', [0.08, 0.18, 0], [0.38, 0.135, 0.34], [0, 0.05], { k: 0.05, tag: 1 });
    b.egg('body', [0, 0.12, 0], [0.42, 0.06, 0.29], [0, 0], { k: 0.04, tag: 2 });
    b.rod('neck', [0.36, 0.155, 0], [0.52, 0.175, 0], 0.085, 0.066, { k: 0.04, tag: 3 });
    b.egg('head', [0.56, 0.182, 0], [0.095, 0.062, 0.06], [0, 0.0], { k: 0.03, tag: 4 });
    b.egg('head', [0.63, 0.172, 0], [0.04, 0.042, 0.038], [0, -0.3], { k: 0.03, tag: 4 });
    const f = { flat: [[0, 1, 0], 0.32], k: 0.03, tag: 5 };
    b.rod('flap1R', [0.29, 0.14, 0.16], [0.37, 0.14, 0.42], 0.08, 0.085, { ...f, k: 0.05 });
    b.rod('flap2R', [0.37, 0.14, 0.42], [0.25, 0.14, 0.62], 0.085, 0.066, f);
    b.rod('flap3R', [0.25, 0.14, 0.62], [0.04, 0.14, 0.78], 0.066, 0.02, { ...f, flat: [[0, 1, 0], 0.25] });
    b.rod('rearR', [-0.34, 0.13, 0.15], [-0.52, 0.12, 0.27], 0.07, 0.075, f);
    b.rod('rearR', [-0.5, 0.12, 0.26], [-0.62, 0.115, 0.27], 0.07, 0.04, f);
    b.rod('body', [-0.44, 0.13, 0], [-0.54, 0.12, 0], 0.03, 0.01, { k: 0.02, tag: 3 });
  },
  detail: (x) => (x > 0.46 ? 5 : 1),
  paint: (x, y, z, { n, tag }) => ({ over: [tag === 1 && n[1] > -0.1 ? 1 : 0, ss(-0.05, -0.6, n[1]), 0], hair: 0 }),
  extras(F) {
    F.pair(() => F.eye('head', [0.602, 0.197, 0.047], 0.0135, [0.45, 0.1, 0.9], [0.05, 0.035, 0.02]));
  },
  // horn plates on the shell, each with its rays; pale-edged scales on head and flippers
  skin: `
    if (vK2 < .5) {
      float up = step(.5, clamp(dot(a, vec3(1.)) * 0. + (n.y > -.05 && b.y > .13 && abs(b.x) < .5 && abs(b.z) < .36 ? 1. : 0.), 0., 1.));
      vec2 g = up > .5 ? vec2(b.x * 5.2, b.z * 4.4) : vec2(b.x, b.z) * 26.;
      g.x += .5 * mod(floor(g.y + .5), 2.);
      vec2 c = fract(g + vec2(0., .5)) - .5, id = floor(g + vec2(0., .5));
      float edge = max(abs(c.x) + abs(c.y) * .35, abs(c.y)), k = smoothstep(up > .5 ? .1 : .02, .0, px);
      float line = smoothstep(.43, .48, edge);
      a = mix(a, up > .5 ? c3 * .7 : c3 * 2.4 + .1, line * k * (1. - vK * .8));
      if (up > .5) a *= .75 + .55 * smoothstep(.3, .7, fract(atan(c.y, c.x) * 2.6 + h21(id) * 3. + nz(b, .2).r)) * (1. - line);
      h = -.004 * line * k * up; }
    rough = .45; gloss = .7;`,
  poses: { stand: { wave: 0 }, swim: { wave: 1 } },
};

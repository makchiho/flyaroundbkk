// Soi dog: the lean, short-haired, long-legged dog of every Thai lane, half a metre at the shoulder.
import { ss } from '../field.js';
// The head was drawn on its own; this sets it on the neck, a little larger
const J = [0.27, 0.578],
  S = 1.17,
  SHORT = 0.8, // of the muzzle
  h = (x, y, z = 0) => [J[0] + (x > 0.39 ? 0.08 + (x - 0.39) * SHORT : x - 0.31) * S, J[1] + (y - 0.635) * S, z * S],
  r = (...a) => a.map((q) => q * S);
export const dog = {
  id: 'dog',
  en: 'Street dog',
  th: 'หมาซอย',
  size: 0.95,
  height: 0.55,
  cell: 0.0115,
  close: [
    [0.308, 0.503, 0.528, 0.668, 0, 0.055, 0.0055],
    [-0.255, -0.205, 0, 0.035, 0.045, 0.08, 0.006],
    [0.135, 0.185, 0, 0.035, 0.045, 0.085, 0.006],
  ],
  melt: 0.03,
  lods: [5200, 1300, 330],
  bones: {
    hips: [null, -0.225, 0.455, 0],
    loin: ['hips', -0.1, 0.47, 0],
    chest: ['loin', 0.04, 0.465, 0],
    neck1: ['chest', 0.18, 0.485, 0],
    neck2: ['neck1', 0.232, 0.535, 0],
    head: ['neck2', ...h(0.31, 0.635)],
    jaw: ['head', ...h(0.352, 0.6)],
    earR: ['head', ...h(0.33, 0.682, 0.038)],
    tipR: ['earR', ...h(0.333, 0.716, 0.051)],
    tail1: ['hips', -0.3, 0.478, 0],
    tail2: ['tail1', -0.358, 0.49, 0],
    tail3: ['tail2', -0.425, 0.53, 0],
    tail4: ['tail3', -0.468, 0.59, 0],
    armR: ['chest', 0.175, 0.385, 0.062],
    elbowR: ['armR', 0.105, 0.285, 0.068],
    wristR: ['elbowR', 0.125, 0.098, 0.066],
    handR: ['wristR', 0.142, 0.03, 0.066],
    thighR: ['hips', -0.225, 0.43, 0.05],
    kneeR: ['thighR', -0.14, 0.288, 0.066],
    hockR: ['kneeR', -0.27, 0.138, 0.062],
    footR: ['hockR', -0.248, 0.03, 0.062],
  },
  shape(b) {
    // trunk: deep chest, tucked belly, a slight arch over the loin
    b.egg('chest', [0.085, 0.418, 0], [0.155, 0.112, 0.078], [0, 0.1], { k: 0.04, tag: 1 });
    b.egg('chest', [0.03, 0.4, 0], [0.13, 0.095, 0.082], [0, 0.12], { k: 0.05, tag: 1 });
    b.rod('chest', [0.13, 0.49, 0], [0.0, 0.487, 0], 0.04, 0.043, { k: 0.05, tag: 1 }); // withers and back
    b.rod('loin', [-0.02, 0.445, 0], [-0.15, 0.452, 0], 0.075, 0.062, { k: 0.06, flat: [[0, 0, 1], 0.86], tag: 1 });
    b.rod('hips', [-0.16, 0.462, 0], [-0.27, 0.452, 0], 0.058, 0.05, { k: 0.05, tag: 1 });
    b.egg('chest', [0.165, 0.395, 0], [0.055, 0.075, 0.055], [0, 0.3], { k: 0.06, tag: 1 }); // breastbone
    // neck
    b.rod('neck1', [0.12, 0.448, 0], [0.228, 0.522, 0], 0.086, 0.069, { k: 0.07, flat: [[0, 0, 1], 0.84], tag: 2 });
    b.rod('neck2', [0.212, 0.514, 0], [0.275, 0.58, 0], 0.069, 0.06, { k: 0.04, flat: [[0, 0, 1], 0.88], tag: 2 });
    // skull, cheeks, brow, muzzle
    b.egg('head', h(0.338, 0.652), r(0.055, 0.045, 0.051), [0, -0.1], { k: 0.03, tag: 3 });
    b.egg('head', h(0.354, 0.628, 0.031), r(0.042, 0.033, 0.025), [0, -0.2], { k: 0.022, tag: 3 }); // jaw muscle
    b.egg('head', h(0.383, 0.653, 0.024), r(0.024, 0.0155, 0.018), [0.2, -0.3], { k: 0.02, tag: 3 }); // brow
    b.rod('head', h(0.385, 0.629), h(0.474, 0.612), ...r(0.0345, 0.0245), { k: 0.028, flat: [[0, 0, 1], 0.95], tag: 4 }); // upper jaw
    b.rod('head', h(0.39, 0.642), h(0.477, 0.624), ...r(0.017, 0.013), { k: 0.02, tag: 4 }); // bridge of the nose
    b.egg('head', h(0.457, 0.609, 0.0125), r(0.027, 0.0185, 0.0145), [0, -0.15], { k: 0.012, tag: 4 }); // lips
    b.egg('head', h(0.495, 0.623), r(0.0105, 0.0112, 0.0145), [0, -0.2], { k: 0.005, tag: 5 }); // nose
    b.rod('jaw', h(0.36, 0.602), h(0.46, 0.592), ...r(0.025, 0.0155), { k: 0.01, flat: [[0, 1, 0], 0.8], tag: 6 });
    // the slit of the mouth, eye sockets, nostrils
    b.rod('head', h(0.408, 0.598, 0.036), h(0.485, 0.602, 0.017), 0.0018, 0.0018, { cut: true, k: 0.004 });
    b.egg('head', h(0.4015, 0.6435, 0.0385), r(0.0115, 0.008, 0.008), [0.5, -0.1], { cut: true, k: 0.008 });
    b.egg('head', h(0.5045, 0.6225, 0.0068), r(0.004, 0.0032, 0.0026), [0.6], { cut: true, k: 0.003 });
    b.egg('head', h(0.33, 0.681, 0.0385), r(0.02, 0.014, 0.014), [0, 0], { k: 0.02, tag: 7 }); // root of the ear
    // tail
    b.chain(['tail1', 'tail2', 'tail3', 'tail4'], [[-0.285, 0.472, 0, 0.026], [-0.358, 0.49, 0, 0.0205], [-0.425, 0.53, 0, 0.0195], [-0.468, 0.59, 0, 0.016], [-0.468, 0.655, 0, 0.007]], { k: 0.03, join: 0.008, tag: 8 }); // prettier-ignore
    // foreleg: shoulder blade, upper arm, forearm, pastern, paw
    b.egg('armR', [0.135, 0.435, 0.052], [0.045, 0.085, 0.024], [0, -0.42], { k: 0.035, tag: 9 });
    b.rod('armR', [0.172, 0.385, 0.056], [0.108, 0.292, 0.066], 0.041, 0.031, { k: 0.04, flat: [[0, 0, 1], 0.72], tag: 9 });
    b.rod('elbowR', [0.097, 0.3, 0.068], [0.117, 0.2, 0.068], 0.0275, 0.0195, { k: 0.02, flat: [[0, 0, 1], 0.82], tag: 9 });
    b.rod('elbowR', [0.117, 0.2, 0.068], [0.126, 0.1, 0.066], 0.0195, 0.0158, { k: 0.02, tag: 9 });
    b.rod('wristR', [0.126, 0.104, 0.066], [0.14, 0.038, 0.066], 0.0168, 0.0155, { k: 0.012, flat: [[1, 0, 0], 0.86], tag: 9 });
    paw(b, 'handR', 0.142, 0.066, 1);
    // hind leg: thigh, shank, hock, paw
    b.egg('thighR', [-0.2, 0.4, 0.05], [0.082, 0.095, 0.037], [0, 0.55], { k: 0.045, tag: 10 });
    b.rod('thighR', [-0.212, 0.4, 0.052], [-0.148, 0.298, 0.064], 0.056, 0.034, { k: 0.04, flat: [[0, 0, 1], 0.66], tag: 10 });
    b.egg('thighR', [-0.178, 0.352, 0.06], [0.055, 0.07, 0.03], [0, 0.42], { k: 0.035, tag: 10 });
    b.egg('hips', [-0.115, 0.365, 0.042], [0.06, 0.045, 0.02], [0, -0.5], { k: 0.05, tag: 1 }); // the fold of skin before the thigh
    b.rod('kneeR', [-0.146, 0.3, 0.066], [-0.22, 0.197, 0.064], 0.032, 0.0195, { k: 0.02, flat: [[0, 0, 1], 0.8], tag: 10 });
    b.rod('kneeR', [-0.22, 0.197, 0.064], [-0.266, 0.142, 0.062], 0.0185, 0.0145, { k: 0.012, tag: 10 });
    b.rod('kneeR', [-0.222, 0.24, 0.064], [-0.284, 0.152, 0.062], 0.012, 0.0078, { k: 0.016, tag: 10 }); // the tendon of the heel
    b.rod('hockR', [-0.276, 0.145, 0.062], [-0.253, 0.04, 0.062], 0.0165, 0.0142, { k: 0.012, tag: 10 });
    paw(b, 'footR', -0.248, 0.062, 0.93);
  },
  detail: (x, y) => (x > 0.268 && y > 0.518 ? (x > 0.338 ? 16 : 8) : y < 0.045 ? 5 : x < -0.33 ? 5 : 1),
  fur: { n: 6500, len: 0.017, wide: 0.075, lift: 0.12 },
  paint(x, y, z, { n, tag }) {
    const over = [0, 0, 0]; // saddle, belly, points
    if (tag > 2 && tag < 8) {
      const q = (x - J[0]) / S;
      [x, y, z] = [q > 0.08 ? 0.39 + (q - 0.08) / SHORT : 0.31 + q, 0.635 + (y - J[1]) / S, z / S];
    }
    let hair = 0.55,
      flow = [-1, -0.35, 0.1],
      skin,
      own = 0;
    over[0] = ss(0.4, 0.5, y) * (x < 0.3 ? 1 : 0.4) * ss(-0.1, 0.5, n[1]);
    over[1] = Math.max(
      ss(0.4, 0.33, y) * ss(0.02, -0.75, n[1]) * (y > 0.25 ? 1 : 0),
      x > 0.12 && y > 0.3 && tag < 4 ? ss(0.3, 0.9, n[0] - n[1] * 0.4) * 0.8 : 0,
    );
    if (tag === 9 || tag === 10) {
      flow = [-0.1, -1, 0];
      hair = y < 0.2 ? 0.35 : 0.55;
      if (tag === 10 && y > 0.2 && n[0] < -0.4) hair = 1.4; // the backs of the thighs
      // elbows and hocks are worn bare by years of lying on concrete
      const worn = Math.max(
        1 - Math.hypot(x - 0.088, y - 0.292, z - 0.08) / 0.03,
        1 - Math.hypot(x + 0.285, y - 0.145, z - 0.066) / 0.026,
      );
      if (worn > 0) ((skin = [0.16, 0.13, 0.115]), (own = ss(0, 0.6, worn) * 0.75), (hair *= 1 - own));
      over[1] = Math.max(over[1], ss(0.02, 0.05, 0.075 - z) * 0.6);
    }
    if (tag === 11) {
      flow = [1, -0.4, 0];
      hair = 0.3;
      over[2] = 0.25;
      if (n[1] < -0.72 && y < 0.012) return { skin: [0.03, 0.025, 0.024], hair: 0 };
    }
    if (tag === 2) {
      flow = [-0.72, -0.72, 0.1];
      hair = 1.2;
    }
    if (tag === 8) {
      flow = y < 0.52 ? [-1, 0.35, 0] : y < 0.62 ? [-0.2, 1, 0] : [0.5, 1, 0];
      hair = 1.9;
      over[2] = ss(0.57, 0.66, y) * 0.5;
      over[1] = ss(0, -1, n[1] - n[0]) * 0.5;
    }
    if (tag === 3) {
      flow = [-1, 0.1, 0.2];
      hair = 0.45;
    }
    if (tag === 4 || tag === 6) {
      flow = [-1, -0.1, 0.3];
      hair = 0.22;
      over[2] = tag === 6 ? ss(0.4, 0.45, x) : ss(0.385, 0.455, x);
    }
    if (tag === 5 || (x > 0.4885 && y > 0.6095)) return { skin: [0.014, 0.012, 0.012], wet: 1, hair: 0, over: [0, 0, 1] };
    // the dark line of the lips and the rims of the eyes
    const lip = Math.abs(y - (0.597 + (x - 0.408) * 0.06));
    if (x > 0.402 && x < 0.488 && lip < 0.0042 && tag !== 3) return { skin: [0.02, 0.014, 0.013], hair: 0, over: [0, 0, 0.9] };
    if (Math.hypot(x - 0.4015, (y - 0.6435) * 1.25) < 0.0135 && z > 0.02) return { skin: [0.022, 0.016, 0.013], hair: 0 };
    if (tag === 7) {
      flow = [0, 1, 0.2];
      hair = 0.5;
      over[2] = 0.2;
    }
    return { over, hair, flow, skin, own };
  },
  // the shadow of the ribs under thin skin, and creases where neck meets shoulder: how far the skin is raised, metres
  skin: `
    float rib = smoothstep(.0, .06, b.x + .06) * smoothstep(.16, .08, b.x) * smoothstep(.33, .37, b.y) * smoothstep(.47, .43, b.y);
    h = .00035 * rib * sin((b.x + (b.y - .4) * .35) * 251.) + .0002 * smoothstep(.05, .0, abs(b.x - .15 - (.5 - b.y) * .3)) * sin((b.x - b.y * .5) * 330.);
    // marks 1: white with patches, 2: brindle; and on everyone the bald lines of old bites
    if (marks > .5) {
      vec4 q = nz(b + seed * .37, .9), w = nz(b, .12);
      if (marks < 1.5) a = mix(a, c1, smoothstep(.015, .045, q.r + w.r * .12 + .05 * smoothstep(.36, .44, b.x) * step(.6, b.y)) * (1. - own));
      else a = mix(a, c3, smoothstep(.1, .6, sin((b.x + abs(b.z) * .3 + b.y * .25 + w.r * .05) * 210.) + q.r * 2.) * .62 * (1. - own) * (1. - vK));
    }
    for (float i = 0.; i < 3.; i++) {
      vec4 q = vec4(h11(seed * 71. + i), h11(seed * 37. + i * 3.1), h11(seed * 91. + i * 1.7), h11(seed * 13. + i * 2.3));
      vec2 d = b.xy - vec2(mix(-.25, .38, q.x), mix(.3, .52, q.y)), e = vec2(cos(q.z * 3.), sin(q.z * 3.));
      float l = abs(dot(d, vec2(-e.y, e.x))) + .0012 * nz(b, .05).a, t = abs(dot(d, e)), side = step(0., (b.z) * (q.w - .5)) * step(q.w, .35 + step(.65, q.w));
      float k = smoothstep(.0032, .0012, l) * smoothstep(.022, .014, t) * side;
      a = mix(a, vec3(.24, .15, .125), k * .8);
    }`,
  extras(F) {
    F.pair(() => {
      F.eye('head', h(0.401, 0.6432, 0.0325), 0.0088, [0.72, 0.04, 0.62], [0.075, 0.03, 0.009]);
      F.ear(null, [[...h(0.329, 0.67, 0.036), 0.021], [...h(0.329, 0.698, 0.047), 0.0235], [...h(0.334, 0.72, 0.055), 0.017], [...h(0.346, 0.737, 0.06), 0.003]], [0.82, -0.1, 0.5], { over: [0.35, 0, 0.35], inside: [0.3, 0.17, 0.13], ties: (i) => [[i / [9, 5, 3][F.fine] > 0.52 ? 'tipR' : 'earR', 1]] }); // prettier-ignore
      if (F.fine > 1) return;
      F.ink([0.035, 0.03, 0.027], 2);
      for (const [bone, x, z, s] of [
        ['handR', 0.142, 0.066, 1],
        ['footR', -0.248, 0.062, 0.93],
      ])
        [-1.5, -0.5, 0.5, 1.5].forEach((q, i) => {
          const f = x + ((i === 1 || i === 2 ? 0.0305 : 0.021) + 0.011) * s,
            w = z + q * 0.0104 * s;
          F.tied(bone).tube([[f - 0.002, 0.0145 * s, w, 0.0028], [f + 0.0065, 0.0115 * s, w, 0.0022], [f + 0.0115, 0.0055 * s, w, 0.0002]], F.fine ? 3 : 5); // prettier-ignore
        });
    });
  },
  poses: {
    stand: {},
    sit: {
      pitch: 1.0,
      y: -0.27,
      x: -0.12,
      arch: 0.15,
      neck: 0.0,
      nod: -0.32,
      tail: -0.9,
      side: 0.3,
      fore: { x: -0.16, can: 0.05 },
      hind: { x: 0.5, can: -1.35, out: 0.12 },
    },
    // on the chest like a lion
    lie: {
      y: -0.548,
      neck: 0.15,
      nod: -0.05,
      tail: -0.9,
      side: 0.5,
      fore: { x: 0.2, can: -1.3, y: 0.02 },
      hind: { x: 0.42, can: -1.35, out: 1.4, y: 0.02, z: 0.18 },
    },
    // flat on its side in the shade
    sleep: {
      y: -0.64,
      roll: 1.42,
      neck: -0.45,
      nod: 0.05,
      tail: -0.5,
      own: 1,
      fore: { x: 0.12, y: 0.22, can: 0.1, toe: 0.7 },
      rf: { y: 0.34 },
      lf: { y: 0.16 },
      hind: { x: 0.12, y: 0.2, can: -0.2, toe: 0.7 },
      rh: { y: 0.32 },
      lh: { y: 0.14 },
    },
    sniff: { neck: -1.15, nod: -0.35, tail: 0.25 },
    scratch: {
      pitch: 0.55,
      y: -0.2,
      x: -0.05,
      bend: 0.55,
      look: 0.5,
      neck: -0.1,
      nod: -0.4,
      tilt: 0.5,
      tail: -0.8,
      fore: { can: 0.1 },
      rh: { x: 0.28, can: -1.05, out: 0.2 },
      lh: { x: 0.55, y: 0.42, z: -0.05, can: -0.5, out: 0.5 },
    },
    bark: { neck: 0.25, nod: 0.2, jaw: 0.35, ear: 0.3, tail: 0.5 },
    beg: { neck: 0.35, nod: 0.05, tail: 0.3, pitch: 0.03 },
  },
};
function paw(b, bone, x, z, s) {
  b.egg(bone, [x + 0.006 * s, 0.022 * s, z], [0.026 * s, 0.019 * s, 0.0215 * s], [0, 0.12], { k: 0.012, tag: 11 });
  [-1.5, -0.5, 0.5, 1.5].forEach((q, i) => {
    const f = (i === 1 || i === 2 ? 0.0305 : 0.021) * s;
    b.egg(bone, [x + f, 0.0135 * s, z + q * 0.0098 * s], [0.0145 * s, 0.0125 * s, 0.0074 * s], [-q * 0.1, -0.12], {
      k: 0.0045,
      tag: 11,
    });
  });
}

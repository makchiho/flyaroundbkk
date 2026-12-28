// Things done with the hands or the whole body on top of standing and walking. Each is a function of the seconds since it began.
import { PI, TAU, clamp, cos, max, min, mix, qmul, sin, spin, ss, turn, unit } from './maths.js';
import { BONE, SIDES } from './rig.js';
import { get, set } from './pose.js';
import { add_, clasp, clasped, grip, tuck } from './limbs.js';

const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1],
  euler = (x, y, z) => qmul(spin(Y, y), qmul(spin(X, x), spin(Z, z)));
/** in over a, out over b seconds */
const span = (t, T, a = 0.3, b = 0.35) => ss(0, a, t) * ss(T, T - b, t);
/** a point given for the resting body, carried along by a bone; and a direction */
const on = (m, p, bone) => {
  const B = m.c.of(p, bone),
    r = m.rest[BONE[bone]];
  return {
    at: (x, y, z) => { const o = turn(B.r, [x - r[0], y - r[1], z - r[2]]); return [B.p[0] + o[0], B.p[1] + o[1], B.p[2] + o[2]]; },
    way: (x, y, z) => turn(B.r, [x, y, z]),
  }; // prettier-ignore
};
const chest = (m, p) => on(m, p, 'chest');
const bow = (p, x, y = 0, z = 0) => {
  add_(p, 'spine1', X, x * 0.3);
  add_(p, 'spine2', X, x * 0.35);
  add_(p, 'chest', X, x * 0.35);
  if (y) for (const n of ['spine1', 'spine2', 'chest']) add_(p, n, Y, y / 3);
  if (z) for (const n of ['spine1', 'spine2', 'chest']) add_(p, n, Z, z / 3);
};

// name: { time in seconds, whole: takes the legs too, loops: goes on while it is held, prop: what is in the hand, do(m, p, t, T) }
export const ACTS = {
  wai: { time: 1.9, do(m, p, t, T) {
    const w = span(t, T, 0.42, 0.45),
      b = ss(0.35, 0.75, t) * ss(1.5, 1.05, t);
    bow(p, 0.16 * b);
    m.nod = 0.42 * b;
    m.smile = 0.6;
    const c = chest(m, p);
    for (const s of SIDES) {
      const q = s === 'L' ? 1 : -1;
      // palms together, fingertips up at the height of the chin
      m.c.reach(p, s, c.at(0.017 * q, 1.325 + 0.02 * b, 0.158), { pole: c.way(1 * q, -0.75, 0.05), palm: c.way(-q, 0, 0), along: c.way(-0.0 * q, 1, 0.16), w });
      grip(p, s, 0.015, { oppose: -0.1, w });
    }
  } }, // prettier-ignore
  // the wai for monks: the thumbs between the brows, the head bowed over them, and held a moment longer
  respect: { time: 2.4, do(m, p, t, T) {
    const w = span(t, T, 0.5, 0.5),
      b = ss(0.4, 0.95, t) * ss(1.95, 1.4, t);
    bow(p, 0.34 * b);
    m.nod = 0.5 * b;
    m.smile = 0.3;
    const c = chest(m, p);
    for (const s of SIDES) {
      const q = s === 'L' ? 1 : -1;
      m.c.reach(p, s, c.at(0.017 * q, 1.325 + 0.1 * b, 0.165 + 0.02 * b), { pole: c.way(1 * q, -0.75, 0.05), palm: c.way(-q, 0, 0), along: c.way(0, 1, 0.16 - 0.1 * b), w });
      grip(p, s, 0.015, { oppose: -0.1, w });
    }
  } }, // prettier-ignore
  // the hands one over the other in front of the body: how one stands before a monk or an elder
  fold: {
    time: 6,
    loops: true,
    do(m, p, t, T) {
      const w = span(t, T, 0.6, 0.5),
        h = on(m, p, 'hips');
      for (const s of SIDES) {
        const q = s === 'L' ? 1 : -1,
          over = q < 0 ? 1 : 0;
        m.c.reach(p, s, h.at(0.075 * q, 0.93 + 0.012 * over, 0.155 + 0.022 * over), {
          pole: h.way(1 * q, -0.1, -0.6),
          palm: h.way(0, 0.05, -1),
          along: h.way(-q, -0.5, 0.05),
          w,
        });
        grip(p, s, [0.16, 0.2, 0.24, 0.28, 0.3], { oppose: 0.1, w });
      }
      bow(p, 0.03 * w);
    },
  },
  wave: {
    time: 2.2,
    do(m, p, t, T) {
      const w = span(t, T, 0.35, 0.4),
        k = sin((t - 0.3) * 9.5) * ss(0.25, 0.45, t) * ss(T, T - 0.5, t),
        c = chest(m, p);
      bow(p, -0.03 * w, 0.05 * w, 0.07 * w);
      m.smile = 0.8;
      m.c.reach(p, 'R', c.at(-0.36 - 0.035 * k, 1.555 - 0.01 * k * k, 0.15), {
        pole: c.way(-0.8, -1, -0.1),
        palm: c.way(0.1, 0.05, 1),
        along: c.way(-0.42 * k - 0.05, 1, 0.05),
        w,
      });
      grip(p, 'R', 0.07, { spread: 0.7, oppose: 0, w });
    },
  },
  phone: {
    time: 6,
    prop: 'phone',
    do(m, p, t, T) {
      const w = span(t, T, 0.55, 0.6),
        c = chest(m, p),
        tap = max(0, sin(t * 7)) * ss(0.2, 0.6, sin(t * 1.3));
      m.face = [-0.02, 0.62 * w];
      bow(p, 0.09 * w);
      hold(m, p, w, c, tap);
    },
  },
  photo: {
    time: 3,
    prop: 'phone',
    do(m, p, t, T) {
      const w = span(t, T, 0.5, 0.5),
        c = chest(m, p),
        press = ss(1.5, 1.6, t) * ss(1.85, 1.7, t);
      m.face = [0, 0];
      m.squint = 0.6 * w;
      for (const s of SIDES) {
        const q = s === 'L' ? 1 : -1;
        m.c.reach(p, s, c.at(0.088 * q, 1.475, 0.335), {
          pole: c.way(1 * q, -1, -0.15),
          palm: c.way(-0.55 * q, 0.15, -0.75),
          along: c.way(-0.62 * q, 0.62, 0.35),
          w,
        });
        grip(p, s, [0.42 + 0.1 * press, 0.42, 0.62, 0.7, 0.75], { oppose: 0.5, w });
      }
      m.held = { phone: w > 0.35 ? 'photo' : 0 };
    },
  },
  eat: {
    time: 4.2,
    loops: true,
    prop: 'bowl',
    do(m, p, t) {
      // noodles on foot: the bowl in the left hand near the chin, chopsticks going to and fro
      const w = ss(0, 0.5, t),
        u = (t / 2.1) % 1,
        up = ss(0.18, 0.42, u) * ss(0.92, 0.7, u),
        c = chest(m, p),
        h = on(m, p, 'head');
      bow(p, 0.13 * w + 0.05 * up);
      m.face = [-0.04, mix(0.52, 0.34, up) * w];
      m.jaw = 0.16 * ss(0.36, 0.44, u) * ss(0.62, 0.5, u) + 0.05 * max(0, sin(t * 11)) * ss(0.6, 0.7, u);
      m.c.reach(p, 'L', c.at(0.085, 1.275, 0.255), {
        pole: c.way(0.9, -1, -0.3),
        palm: c.way(-0.15, 1, 0.1),
        along: c.way(-0.8, 0.12, 0.62),
        w,
      });
      grip(p, 'L', [0.25, 0.3, 0.34, 0.38, 0.42], { spread: 0.4, oppose: 0, w });
      const low = c.at(-0.075, 1.41, 0.245),
        mouth = h.at(-0.125, 1.455, 0.225);
      m.c.reach(
        p,
        'R',
        low.map((q, i) => mix(q, mouth[i], up)),
        {
          pole: c.way(-1, -0.8, -0.1),
          palm: c.way(0.55, -0.55, -0.6),
          along: c.way(0.75, mix(-0.32, 0.05, up), mix(0.3, -0.15, up)),
          w,
        },
      );
      grip(p, 'R', [0.55, 0.55, 0.55, 0.72, 0.8], { oppose: 0.75, w });
      // the sticks go from the bowl to the lips, with something on them until it is eaten
      m.held = {
        bowl: w > 0.5 ? 1 : 0,
        sticks: w > 0.5 ? { up, lips: h.at(0, 1.537, 0.112) } : 0,
        noodles: w > 0.5 && u > 0.16 && u < 0.5 ? 1 : 0,
      };
    },
  },
  drink: {
    time: 3.2,
    prop: 'bottle',
    do(m, p, t, T) {
      const w = span(t, T, 0.5, 0.5),
        up = ss(0.55, 1.0, t) * ss(2.55, 2.1, t),
        c = chest(m, p);
      m.nod = -0.42 * up;
      bow(p, -0.08 * up);
      const h = on(m, p, 'head'),
        low = c.at(-0.12, 1.3, 0.24),
        mouth = h.at(-0.045, 1.5, 0.262),
        between = (a, b) => a.map((q, i) => mix(q, b[i], up));
      // the hand turns over as it comes up, so that the neck of the bottle meets the lips and its bottom points at the sky
      m.c.reach(p, 'R', between(low, mouth), {
        pole: c.way(-1, -0.5, 0.1),
        palm: between(c.way(0.85, 0, -0.45), h.way(0.92, 0.28, 0.1)),
        along: between(c.way(0.42, 0.3, 0.7), h.way(-0.2, 0.9, -0.3)),
        w,
      });
      grip(p, 'R', [0.5, 0.55, 0.55, 0.55, 0.55], { oppose: 0.8, w });
      m.held = { bottle: w > 0.4 ? 1 + up : 0 };
    },
  },
  scratch: {
    time: 2.6,
    do(m, p, t, T) {
      const w = span(t, T, 0.5, 0.5),
        k = sin(t * 17) * ss(0.45, 0.6, t) * ss(T - 0.45, T - 0.6, t),
        h = on(m, p, 'head'),
        c = chest(m, p);
      m.nod = 0.12 * w;
      m.c.reach(p, 'R', h.at(-0.105, 1.575 + 0.012 * k, -0.125), {
        pole: c.way(-1, 0.15, 0.4),
        palm: c.way(0.75, 0.05, 0.7),
        along: c.way(0.55, 0.55, -0.35),
        w,
      });
      grip(p, 'R', 0.3 + 0.07 * k, { w });
    },
  },
  neck: {
    time: 3.4,
    do(m, p, t, T) {
      // rolls the head and the shoulders
      const w = span(t, T, 0.6, 0.7);
      m.face = [0.5 * sin(t * 1.9) * w, 0.18 * cos(t * 1.9) * w];
      add_(p, 'clavL', Z, 0.22 * w * max(0, sin(t * 3)));
      add_(p, 'clavR', Z, -0.22 * w * max(0, sin(t * 3)));
    },
  },
  // two fingers beside the cheek, for the camera
  peace: {
    time: 5,
    loops: true,
    do(m, p, t, T) {
      const w = ss(0, 0.45, t),
        c = chest(m, p),
        h = on(m, p, 'head');
      bow(p, 0, 0.05 * w, 0.05 * w);
      m.nod = 0;
      m.c.reach(p, 'R', h.at(-0.205, 1.5 + 0.006 * sin(t * 1.7), 0.13), {
        pole: c.way(-0.7, -1, -0.1),
        palm: c.way(0.12, 0, 1),
        along: c.way(0.2, 1, 0.05),
        w,
      });
      grip(p, 'R', [0, 0.02, 0.02, 0.86, 0.9], { spread: 1.5, w });
      tuck(p, 'R', w);
    },
  },
  // an open hand that helps the words along
  tell: {
    time: 2.1,
    do(m, p, t, T) {
      const w = span(t, T, 0.4, 0.55),
        beat = sin(t * 6.2) * ss(0.3, 0.6, t) * ss(T - 0.3, T - 0.8, t),
        c = chest(m, p);
      m.c.reach(p, 'R', c.at(-0.2 - 0.03 * beat, 1.13 + 0.035 * beat, 0.27), {
        pole: c.way(-0.6, -1, -0.5),
        palm: c.way(0.35, 0.9, 0.15),
        along: c.way(0.1 - 0.15 * beat, 0.22, 1),
        w,
      });
      grip(p, 'R', [0.1, 0.12, 0.2, 0.27, 0.33], { spread: 0.5, oppose: 0.05, w });
    },
  },
  hip: {
    time: 7,
    loops: true,
    do(m, p, t, T) {
      // a hand on the hip, fingers ahead
      const w = span(t, T, 0.6, 0.6),
        h = on(m, p, 'hips');
      m.c.reach(p, 'L', h.at(0.196, 1.0, -0.045), {
        pole: h.way(1, 0.15, -0.55),
        palm: h.way(-1, -0.1, 0.1),
        along: h.way(-0.3, -0.5, 0.8),
        w,
      });
      grip(p, 'L', [0.3, 0.42, 0.46, 0.5, 0.54], { oppose: 0.1, spread: -0.6, w });
    },
  },
  clasp: {
    time: 8,
    loops: true,
    do(m, p, t, T) {
      // one hand holds the other behind the back
      const w = span(t, T, 0.7, 0.6),
        h = on(m, p, 'hips');
      for (const s of SIDES) {
        const q = s === 'L' ? 1 : -1;
        m.c.reach(p, s, h.at(0.062 * q, 0.925 + (q > 0 ? 0 : 0.018), -0.165 - (q > 0 ? 0.022 : 0)), {
          pole: h.way(1 * q, 0.1, -0.75),
          palm: h.way(0, 0.1, q > 0 ? 1 : -1),
          along: h.way(-q, -0.42, 0),
          w,
        });
        grip(p, s, [0.3, 0.42, 0.46, 0.5, 0.55], { oppose: 0.4, w });
      }
      bow(p, -0.03 * w);
    },
  },
  wipe: {
    time: 2.4,
    do(m, p, t, T) {
      // the back of the hand across the forehead
      const w = span(t, T, 0.5, 0.45),
        k = ss(0.55, 1.45, t),
        h = on(m, p, 'head'),
        c = chest(m, p);
      m.nod = 0.1 * w;
      m.shut = 0.75 * ss(0.5, 0.7, t) * ss(1.6, 1.35, t);
      m.c.reach(p, 'R', h.at(mix(-0.01, -0.15, k), 1.66, mix(0.132, 0.095, k)), {
        pole: c.way(-1, 0.1, 0.5),
        palm: c.way(0.0, 0.05, 1),
        along: c.way(1, 0.12, -0.18),
        w,
      });
      grip(p, 'R', 0.22, { w });
    },
  },
  point: {
    time: 1.8,
    do(m, p, t, T) {
      const w = span(t, T, 0.32, 0.4),
        c = chest(m, p);
      bow(p, 0.03 * w, 0.18 * w);
      m.c.reach(p, 'R', c.at(-0.15, 1.42, 0.6), {
        pole: c.way(-0.8, -1, 0),
        palm: c.way(0.8, -0.6, 0),
        along: c.way(0.05, 0.05, 1),
        w,
      });
      grip(p, 'R', [0.55, 0.02, 0.8, 0.9, 0.92], { oppose: 0.8, w });
    },
  },
  pick: {
    time: 1.5,
    do(m, p, t, T) {
      const k = ss(0, 0.6, t) * ss(T, T - 0.6, t);
      p.at[1] -= 0.36 * k;
      p.at[2] -= 0.13 * k;
      add_(p, 'hips', X, 0.42 * k);
      bow(p, 0.62 * k, 0.25 * k);
      m.face = [-0.1, 0.55 * k];
      const c = chest(m, p),
        shut = ss(0.55, 0.75, t);
      m.c.reach(p, 'R', [-0.13, 0.17 + 0.0 * k, 0.36], {
        pole: [-0.7, 0.2, -1],
        palm: [0.5, -0.6, -0.5],
        along: [0.15, -1, 0.35],
        w: k,
      });
      m.c.reach(p, 'L', [0.13, 0.44, 0.2], {
        pole: c.way(1, -0.1, -0.8),
        palm: [0, -1, -0.1],
        along: [-0.3, -0.1, 1],
        w: k * 0.9,
      });
      grip(p, 'R', mix(0.15, 0.62, shut), { oppose: 0.7, w: k });
    },
  },
  // a signal lamp held up in the right hand, for somebody far away
  lamp: {
    time: 4,
    loops: true,
    do(m, p, t) {
      const w = ss(0, 0.7, t),
        c = chest(m, p),
        sway = 0.012 * sin(t * PI);
      m.c.reach(p, 'R', c.at(-0.34, 1.74 + sway, 0.3), {
        pole: c.way(-0.8, -0.8, 0.1),
        palm: c.way(0.75, 0, 0.5),
        along: c.way(0.1, 1, 0.2),
        w,
      });
      grip(p, 'R', 0.62, { oppose: 0.7, w });
    },
  },
  // a heavy box in both arms, against the belly
  lug: {
    time: 1.2,
    loops: true,
    do(m, p, t) {
      const w = ss(0, 0.35, t),
        c = chest(m, p);
      bow(p, -0.07 * w);
      for (const s of SIDES) {
        const q = s === 'L' ? 1 : -1;
        m.c.reach(p, s, c.at(0.315 * q, 1.03, 0.33), {
          pole: c.way(0.7 * q, -0.7, -0.8),
          palm: c.way(-0.85 * q, 0.45, 0),
          along: c.way(-0.15 * q, -0.1, 1),
          w,
        });
        grip(p, s, 0.22, { spread: 0.1, oppose: 0.3, w });
      }
    },
  },
  push: {
    time: 1.2,
    loops: true,
    do(m, p, t) {
      const w = ss(0, 0.3, t),
        k = 0.5 + 0.5 * sin(t * 5.2);
      p.at[1] -= 0.07 * w;
      p.at[2] -= 0.1 * w;
      add_(p, 'hips', X, 0.22 * w);
      bow(p, 0.12 * w);
      const c = chest(m, p);
      for (const s of SIDES) {
        const q = s === 'L' ? 1 : -1;
        m.c.reach(p, s, [0.19 * q, 1.22, 0.56 + 0.02 * k], {
          pole: c.way(0.9 * q, -1, -0.2),
          palm: [0, 0.15, 1],
          along: [0.12 * q, 1, 0.0],
          w,
        });
        grip(p, s, 0.08, { spread: 0.4, oppose: 0, w });
      }
    },
  },
  open: {
    time: 1.1,
    do(m, p, t, T) {
      const w = span(t, T, 0.3, 0.35),
        k = ss(0.35, 0.75, t),
        c = chest(m, p);
      bow(p, 0.06 * w, 0.16 * w - 0.2 * k * w);
      m.c.reach(p, 'R', c.at(-0.2, 1.06, mix(0.5, 0.36, k)), {
        pole: c.way(-0.7, -1, -0.5),
        palm: c.way(0.4, -0.85, 0.2),
        along: c.way(0.15, -0.1, 1),
        w,
      });
      grip(p, 'R', mix(0.25, 0.7, ss(0.2, 0.35, t)), { oppose: 0.8, w });
    },
  },
  stretch: {
    time: 3.6,
    do(m, p, t, T) {
      const w = span(t, T, 0.9, 0.8),
        top = ss(0.8, 1.6, t) * ss(3, 2.3, t);
      bow(p, -0.17 * top, 0, 0.1 * sin(t * 1.7) * top);
      m.nod = -0.2 * top;
      m.shut = 0.9 * top;
      const c = chest(m, p),
        a = mix(-1.1, 1.5, top); // of the arm, from low beside the body to straight up
      p.at[1] += 0.004 * top;
      // up and down in a wide bow past the sides: straight up, the fists would pass before the face
      for (const s of SIDES) {
        const q = s === 'L' ? 1 : -1;
        add_(p, 'clav' + s, Z, 0.3 * q * w);
        m.c.reach(p, s, c.at((0.17 + 0.5 * Math.cos(a) - 0.1 * top * top) * q, 1.42 + 0.5 * sin(a), mix(0.12, 0.03, top)), {
          pole: c.way(mix(0.3, 1, top) * q, 0.1 - 1.1 * (1 - top), 0.2 - 0.7 * (1 - top)),
          palm: c.way(0.5 * q * (1 - top), top, 0.1 + 0.6 * (1 - top)),
          along: c.way(mix(0.8, -1, top) * q, mix(0.4, 0.1, top) + 2 * top * (1 - top), 0.1),
          w,
        });
        grip(p, s, 0.55, { w });
      }
    },
  },
  cheer: {
    time: 1.6,
    loops: true,
    do(m, p, t) {
      const w = ss(0, 0.28, t),
        k = 0.5 + 0.5 * sin(t * 8.2 - 0.6);
      p.at[1] += (0.012 * k - 0.03) * w;
      bow(p, -0.1 * w);
      m.nod = -0.12 * w;
      m.smile = 1;
      m.jaw = 0.17 * w;
      const c = chest(m, p);
      for (const s of SIDES) {
        const q = s === 'L' ? 1 : -1;
        add_(p, 'clav' + s, Z, 0.28 * q * w);
        m.c.reach(p, s, c.at(0.3 * q, 1.72 + 0.1 * k, 0.08), {
          pole: c.way(1 * q, -0.3, 0.45),
          palm: c.way(-0.7 * q, 0, 0.6),
          along: c.way(0.1 * q, 1, 0),
          w,
        });
        grip(p, s, 0.95, { oppose: 0.7, w });
      }
    },
  },
  dance: { time: 4.8, loops: true, do(m, p, t) {
    // a simple ramwong: knees give on every beat, one hand up with the fingers bent back, the other low, and they change over
    const w = ss(0, 0.5, t),
      b = t * TAU / 1.2, // two beats
      half = cos(b / 2),
      k = clamp(half * 1.8, -1, 1) * 0.5 + 0.5,
      dip = 0.5 - 0.5 * cos(b * 2);
    p.at[1] -= (0.028 + 0.03 * dip) * w;
    p.at[0] += 0.03 * half * w;
    add_(p, 'hips', Z, 0.05 * half * w);
    bow(p, 0.0, -0.1 * half * w, -0.09 * half * w);
    m.smile = 0.8;
    m.face = [0.35 * half * w, 0.05];
    const c = chest(m, p);
    for (const s of SIDES) {
      const q = s === 'L' ? 1 : -1,
        up = s === 'L' ? k : 1 - k,
        r = sin(b + q) * 0.02;
      const hi = [0.34 * q, 1.5 + r, 0.24],
        lo = [0.27 * q, 1.12 + r, 0.3],
        cross = Math.sin(up * PI) * 0.12;
      m.c.reach(p, s, c.at(...hi.map((a, i) => mix(lo[i], a, up) - (i ? 0 : q * cross) + (i === 2 ? cross * 0.6 : 0))), { pole: c.way(1 * q, -0.35, -0.2), palm: c.way(0.25 * q, mix(-0.55, 0.15, up), 1), along: c.way(mix(0.75, 0.1, up) * q, mix(-0.12, 1, up), 0.25), w });
      // thumb and first finger meet, the others fan out and bend back
      grip(p, s, [0.45, 0.42, -0.06, -0.1, -0.13], { spread: 1.2, oppose: 0.75, w });
    }
  } }, // prettier-ignore
  land: { time: 0.5, do(m, p, t, T) {
    const k = ss(0, 0.1, t) * ss(T, 0.1, t);
    if (t < 0.02) m.squashV = max(m.squashV, 2.6);
    bow(p, 0.15 * k);
  } }, // prettier-ignore
  // has run into somebody: thrown forward over the front foot, and caught again
  stumble: { time: 0.65, do(m, p, t, T) {
    const k = ss(0, 0.12, t) * ss(T, 0.2, t);
    if (t < 0.02) m.squashV = max(m.squashV, 1.6);
    bow(p, 0.42 * k);
  } }, // prettier-ignore
  roll: { time: 0.75, whole: true, do: tumble },
  knock: { time: 1.35, whole: true, do: knocked },
  up: { time: 1.6, whole: true, do: rise },
  sitfloor: { time: 1.2, loops: true, whole: true, do: floor },
  kneel: { time: 1.2, loops: true, whole: true, do: kneeling },
  in: { time: 1.1, do() {} },
  out: { time: 1.1, do() {} },
};
/** An umbrella in the right hand. m.brolly.want: 0 or 1; first the arm comes up, then it opens, and the other way round */
export function umbrella(m, p, dt) {
  const b = m.brolly;
  b.open = clamp(b.open + (b.want && b.up > 0.92 ? dt / 0.32 : b.want ? 0 : -dt / 0.22));
  b.up = clamp(b.up + (b.want ? dt / 0.65 : b.open > 0.15 ? 0 : -dt / 0.45));
  if (b.up <= 0) return;
  const w = ss(0, 1, b.up),
    c = chest(m, p),
    t = m.time;
  // it nods with the steps and gives way to the wind
  for (let i = 0; i < 2; i++) {
    const gust = b.wind[i] * (0.8 + 0.5 * sin(t * 1.7 + i) * sin(t * 0.61 + 2 * i));
    b.lean[i] += (clamp(gust * 0.03, -0.2, 0.2) - b.lean[i]) * (1 - Math.exp(-4 * dt));
  }
  const at = c.at(-0.195, 1.215 + 0.012 * sin(2 * TAU * m.feet.phase) * (m.swing ?? 0), 0.31),
    h = clasped('R', at, unit([b.lean[0] - 0.11, 1, b.lean[1] - 0.16]), c.way(0.5, 0, 0.8));
  m.c.reach(p, 'R', h.wrist, { pole: c.way(-0.55, -1, -0.45), palm: h.palm, along: h.along, w });
  clasp(p, 'R', w, 1.16); // thinner than a handlebar
}
export const act = (m, p, name, t) => ACTS[name].do(m, p, t, ACTS[name].time);

function hold(m, p, w, c, tap) {
  m.c.reach(p, 'L', c.at(0.035, 1.255, 0.285), {
    pole: c.way(0.8, -1, -0.35),
    palm: c.way(-0.45, 0.68, -0.62),
    along: c.way(-0.62, 0.62, 0.5),
    w,
  });
  grip(p, 'L', [0.3, 0.12, 0.13, 0.15, 0.18], { oppose: 0.1, tips: 2.6, w }); // flat behind the phone, the tips round its edge
  m.c.reach(p, 'R', c.at(-0.065, 1.265 - 0.008 * tap, 0.262), {
    pole: c.way(-0.8, -1, -0.35),
    palm: c.way(0.5, -0.3, 0.75),
    along: c.way(0.68, 0.62, 0.3),
    w: w * 0.98,
  });
  grip(p, 'R', [0.4 + 0.2 * tap, 0.4 - 0.15 * tap, 0.7, 0.8, 0.85], { oppose: 0.4, w });
  m.held = { phone: w > 0.4 ? 1 : 0 };
}

// ---- with the whole body ----
/** a pose from a few angles: hips [x, y, z] and their turn, back, arms and legs; what falling, lying and getting up are made of */
export function figure(m, p, F, w = 1) {
  const at = p.at.slice(),
    mixQ = (n, q) => set(p, n, w >= 1 ? q : slerp_(get(p, n), q, w)),
    H = m.rest[0];
  p.at = at.map((q, i) => mix(q, F.at[i] - H[i], w));
  mixQ('hips', F.hips);
  ['spine1', 'spine2', 'chest'].forEach((n) => mixQ(n, euler(F.back[0] / 3, F.back[1] / 3, F.back[2] / 3)));
  mixQ('neck', euler(F.neck[0] * 0.45, F.neck[1] * 0.45, F.neck[2] * 0.45));
  mixQ('head', euler(F.neck[0] * 0.55, F.neck[1] * 0.55, F.neck[2] * 0.55));
  const was = w < 1 ? p.q.slice() : null;
  for (const s of SIDES) {
    const q = s === 'L' ? 1 : -1,
      a = F['arm' + s],
      l = F['leg' + s];
    m.c.arm(p, s, { flex: a[0], out: a[1], roll: a[2], elbow: a[3], twist: a[4] ?? 0, hand: [a[5] ?? 0, 0] });
    set(p, 'clav' + s, spin(Z, 0));
    grip(p, s, F.grip ?? 0.3);
    // thigh: forward, outwards, about its length; knee; foot
    set(p, 'thigh' + s, qmul(spin(X, -l[0]), qmul(spin(Z, q * l[1]), spin(Y, q * (l[2] ?? 0)))));
    set(p, 'shin' + s, spin(X, l[3]));
    set(p, 'foot' + s, spin(X, l[4] ?? 0));
    set(p, 'toe' + s, spin(X, l[5] ?? 0));
    if (was) for (const n of ['arm', 'fore', 'hand', 'clav', 'thigh', 'shin', 'foot', 'toe']) {
        const i = BONE[n + s] * 4;
        p.q.set(slerp_([was[i], was[i + 1], was[i + 2], was[i + 3]], [p.q[i], p.q[i + 1], p.q[i + 2], p.q[i + 3]], w), i);
      } // prettier-ignore
  }
  settle(m, p, (F.touch ?? 0) * w);
  m.free = true;
  m.stiff = true;
}
const PARTS = [['head', 0.1, [0, 0.07, -0.02]], ['hips', 0.105, [0, -0.02, -0.02]], ['chest', 0.115], ['shinL', 0.05], ['shinR', 0.05], ['footL', 0.045, [0, -0.035, -0.02]], ['footR', 0.045, [0, -0.035, -0.02]], ['toeL', 0.018], ['toeR', 0.018], ['foreL', 0.04], ['foreR', 0.04], ['handL', 0.03], ['handR', 0.03]]; // prettier-ignore
/** nothing goes through the ground; touch 1: and the lowest part lies on it */
function settle(m, p, touch) {
  let low = 9;
  for (const [n, r, off] of PARTS) {
    const B = m.c.of(p, n);
    low = min(low, B.p[1] + (off ? turn(B.r, off)[1] : 0) - r);
  }
  p.at[1] -= low < 0 ? low : low * touch;
}
const slerp_ = (a, b, t) => {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const s = d < 0 ? -1 : 1,
    q = a.map((x, i) => x * (1 - t) + b[i] * t * s),
    l = 1 / Math.hypot(...q);
  return q.map((x) => x * l);
};
const between_ = (A, B, k) => {
  const o = {};
  for (const n in A)
    o[n] =
      n === 'hips'
        ? slerp_(A[n], B[n], k)
        : Array.isArray(A[n])
          ? A[n].map((q, i) => mix(q, B[n][i] ?? q, k))
          : mix(A[n], B[n], k);
  return o;
};
/** through several figures in time: [[seconds, figure], ...] */
const through = (K, t) => {
  let i = 0;
  while (i < K.length - 2 && t > K[i + 1][0]) i++;
  return between_(K[i][1], K[i + 1][1], ss(0, 1, clamp((t - K[i][0]) / (K[i + 1][0] - K[i][0]))));
};
const STAND = { touch: 0, at: [0, 0.945, 0], hips: [0, 0, 0, 1], back: [0, 0, 0], neck: [0, 0, 0], armL: [0.1, 0.12, 0.1, 0.3, 0, 0], armR: [0.1, 0.12, 0.1, 0.3, 0, 0], legL: [0.02, 0.0, 0, 0.04, 0, 0], legR: [0.02, 0.0, 0, 0.04, 0, 0], grip: 0.25 }; // prettier-ignore
export const FIG = {
  stand: STAND,
  // on the back, one knee drawn up, an arm thrown out
  back: { touch: 1, at: [0, 0.115, 0], hips: euler(-1.5, 0, 0.04), back: [0.06, 0.05, 0.05], neck: [0.12, 0.35, 0], armL: [0.12, 0.95, 0.3, 0.75, 0.4, 0], armR: [0.25, 0.5, 0.1, 1.1, -0.2, 0], legL: [0.62, 0.12, 0.25, 1.15, 0.45, 0], legR: [0.06, 0.12, 0.35, 0.12, 0.55, 0], grip: 0.35 }, // prettier-ignore
  front: { touch: 1, at: [0, 0.125, 0], hips: euler(1.5, 0, 0.03), back: [-0.08, 0.05, 0.05], neck: [-0.12, 0.85, 0], armL: [2.35, 0.55, 0.4, 1.25, 0, 0], armR: [0.35, 0.75, 0.9, 0.9, 0, 0], legL: [0.35, 0.28, 0.3, 0.55, 0.75, 0], legR: [-0.05, 0.07, 0.25, 0.1, 0.95, 0], grip: 0.3 }, // prettier-ignore
  thrownBack: { touch: 0, at: [0, 0.62, -0.12], hips: euler(-0.72, 0, 0.1), back: [0.35, 0.1, 0], neck: [0.5, 0, 0], armL: [1.25, 0.65, 0, 0.55, 0, 0], armR: [1.05, 0.85, 0, 0.75, 0, 0], legL: [0.95, 0.12, 0, 0.75, 0.1, 0], legR: [0.55, 0.12, 0, 0.35, 0.1, 0], grip: 0.12 }, // prettier-ignore
  thrownFront: { touch: 0, at: [0, 0.6, 0.14], hips: euler(0.85, 0, -0.08), back: [-0.2, 0, 0], neck: [-0.45, 0.2, 0], armL: [1.9, 0.3, 0.1, 0.55, 0, 0.5], armR: [1.75, 0.35, 0.1, 0.7, 0, 0.5], legL: [-0.2, 0.08, 0, 0.6, 0.6, 0], legR: [0.25, 0.1, 0, 0.95, 0.4, 0], grip: 0.05 }, // prettier-ignore
  // propped on an arm, then one knee and one foot
  prop: { touch: 1, at: [0, 0.14, 0.02], hips: euler(-0.3, 0.3, -0.1), back: [0.12, -0.2, 0.08], neck: [0.15, -0.1, 0], armL: [0.95, 0.2, 0.2, 0.75, 0, 0], armR: [-0.6, 0.42, -0.5, 0.18, 0.2, -1.0], legL: [2.12, 0.05, 0.1, 2.0, 0.12, 0], legR: [1.78, 0.28, 0.3, 0.8, 0.3, 0], grip: 0.1 }, // prettier-ignore
  fours: { touch: 1, at: [0, 0.46, -0.1], hips: euler(1.05, 0, 0), back: [0.1, 0, 0], neck: [-0.35, 0, 0], armL: [1.5, 0.12, 0.2, 0.2, 0, -1.1], armR: [1.5, 0.12, 0.2, 0.2, 0, -1.1], legL: [1.0, 0.1, 0, 1.55, 0.55, 0], legR: [1.05, 0.1, 0, 1.6, 0.55, 0], grip: 0.05 }, // prettier-ignore
  knee: { touch: 1, at: [0, 0.5, 0.02], hips: euler(0.35, 0, 0), back: [0.35, 0, 0], neck: [-0.25, 0, 0], armL: [0.75, 0.15, 0.25, 0.85, 0, 0], armR: [0.35, 0.18, 0.2, 0.75, 0, 0], legL: [1.72, 0.08, 0, 1.72, -0.28, 0], legR: [0.28, 0.06, 0, 1.72, 0.45, -0.7], grip: 0.3 }, // prettier-ignore
  ball: { touch: 0, at: [0, 0.36, 0], hips: euler(0.4, 0, 0), back: [1.35, 0, 0], neck: [0.85, 0, 0], armL: [1.35, 0.3, 0.5, 1.35, 0, 0], armR: [1.35, 0.3, 0.5, 1.35, 0, 0], legL: [2.0, 0.12, 0, 2.2, 0.2, 0], legR: [2.0, 0.12, 0, 2.2, 0.2, 0], grip: 0.4 }, // prettier-ignore
  // legs crossed on the floor
  crossed: { touch: 1, at: [0, 0.105, -0.05], hips: euler(-0.1, 0, 0), back: [0.3, 0, 0], neck: [0, 0, 0], armL: [0.55, 0.3, 0.55, 0.95, -0.3, 0], armR: [0.55, 0.3, 0.55, 0.95, -0.3, 0], legL: [1.42, 0.82, 0.72, 2.15, 0.35, 0], legR: [1.32, 0.86, 0.8, 2.3, 0.35, 0], grip: 0.3 }, // prettier-ignore
};
const backwards = (m) => {
  // which way the push goes against the way the person faces; remembered for the getting up
  const k = m.S.knock;
  if (k) m.fell = k[0] * Math.sin(m.W.yaw) - k[1] * Math.cos(m.W.yaw) > 0 ? 'front' : 'back';
  return m.fell ?? 'back';
};
function knocked(m, p, t) {
  const way = backwards(m),
    F = FIG[way],
    A = way === 'front' ? FIG.thrownFront : FIG.thrownBack,
    K = [
      [0, STAND],
      [0.24, A],
      [0.62, F],
      [1.4, F],
    ],
    f = through(K, t),
    hit = t - 0.55;
  // it bounces once, and arms and legs come down after the rest
  if (hit > 0) f.at = [f.at[0], f.at[1] + 0.05 * Math.exp(-hit * 7) * Math.abs(sin(hit * 13)), f.at[2]];
  const late = 0.32 * Math.exp(-max(hit, 0) * 6) * ss(0.1, 0.5, t);
  for (const n of ['armL', 'armR']) f[n] = [f[n][0] + (way === 'front' ? 0.3 : 0.9) * late, f[n][1] + late, ...f[n].slice(2)];
  f.neck = [f.neck[0] + (way === 'front' ? -0.6 : 0.7) * late, f.neck[1], f.neck[2]];
  figure(m, p, f, ss(0, 0.1, t));
  m.shut = ss(0.5, 0.6, t);
  m.jaw = 0.1;
}
function rise(m, p, t) {
  const way = m.fell ?? 'back',
    K =
      way === 'front'
        ? [
            [0, FIG.front],
            [0.5, FIG.fours],
            [1.0, FIG.knee],
            [1.6, STAND],
          ]
        : [
            [0, FIG.back],
            [0.5, FIG.prop],
            [1.02, FIG.knee],
            [1.6, STAND],
          ],
    w = ss(1.6, 1.3, t);
  if (w <= 0) return;
  figure(m, p, through(K, t), w);
  if (t > 1.3) ((m.free = false), (m.stiff = false));
}
/** lying still, as the last push has left it */
export function lie(m, p) {
  const f = { ...FIG[m.fell ?? 'back'] },
    b = 0.012 * sin(m.time * 1.9);
  f.back = [f.back[0] + b, f.back[1], f.back[2]];
  figure(m, p, f);
  m.shut = 1;
}
function tumble(m, p, t, T) {
  const u = clamp(t / T),
    k = ss(0, 0.22, u) * ss(1, 0.74, u),
    a = TAU * ss(0.06, 0.92, u);
  figure(m, p, between_(STAND, FIG.ball, k));
  // the ball turns over about its own middle and rests on the ground
  const mid = [0, mix(0.945, 0.34, k), 0.02],
    q = spin(X, a);
  const c = [0, 0.13 * k, 0.14 * k], // from the hips to the middle of the ball
    o = turn(q, [-c[0], -c[1], -c[2]]);
  p.at = [mid[0] + o[0] - m.rest[0][0], mid[1] + o[1] + (1 - k) * 0.0 - m.rest[0][1], mid[2] + o[2] + c[2] - m.rest[0][2]];
  set(p, 'hips', qmul(q, get(p, 'hips')));
  settle(m, p, ss(0.15, 0.3, u) * ss(0.9, 0.7, u));
}
// on one knee, for a candle, a brick, a small thing on the ground
function kneeling(m, p, t) {
  const b = sin(m.time * 1.4),
    f = { ...FIG.knee, back: [0.24 + 0.014 * b, 0.04 * sin(m.time * 0.3), 0] };
  figure(m, p, f, ss(0, 0.9, t));
  m.stiff = false;
}
function floor(m, p, t) {
  const w = ss(0, 1.0, t),
    f = between_(FIG.knee, FIG.crossed, ss(0.35, 1.05, t)),
    b = sin(m.time * 1.5);
  f.back = [f.back[0] + 0.012 * b, 0.05 * sin(m.time * 0.3), 0];
  figure(m, p, f, ss(0, 0.45, t));
  // hands rest on the knees
  for (const s of SIDES) {
    const k = m.c.of(p, 'shin' + s).p,
      q = s === 'L' ? 1 : -1;
    m.c.reach(p, s, [k[0] - 0.05 * q, k[1] + 0.085, k[2] - 0.075], { pole: [0.9 * q, -0.6, -0.5], palm: [0, -1, 0.1], along: [0.15 * q, -0.2, 1], w: ss(0.6, 1.0, w) }); // prettier-ignore
    grip(p, s, 0.28, { w: ss(0.6, 1.0, w) });
  }
  m.stiff = false;
}
void min;

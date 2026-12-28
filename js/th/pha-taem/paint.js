// The pictures on the wall of Pha Taem, drawn anew in their manner: nobody's photograph and no tracing. Red earth on pale stone, three thousand years
// old, some fainter than others and one over the other: the giant catfish of the Mekong, fish traps as tall as people, hands, elephants, turtles,
// people with wide shoulders, rows of strokes nobody can read. Guessed: which of them stands where.
// Drawn into one canvas when somebody comes near, 128 points a metre (64 on phones); the shader lays them on the stone and lets the weather at them.
import { hash } from '../../land/noise.js';
import { PAINTED } from './rock.js';
const { sin, cos, PI, max, min, hypot, floor } = Math;
const LINE = 32,
  HIGH = 4,
  LINES = 4; // metres in one line of the canvas, how high a line is, how many
const LEN = PAINTED.map(([a, b]) => b - a);
// where each painted stretch begins in the canvas, metres: the short ones have a line of their own
const FROM = [0, 24, 48];
// ---- a hand that is not quite steady ----
let c, n = 0; // prettier-ignore
const r = () => hash(++n, 77);
const ink = (a = 1) => (c.fillStyle = c.strokeStyle = `rgba(255,255,255,${a})`);
/** a line of a finger dipped in colour: points, how wide, thinner towards the end */
function stroke(P, w, taper = 0.25) {
  const L = [];
  for (let i = 1; i < P.length; i++) {
    const [a, b] = [P[i - 1], P[i]], k = max(1, floor(hypot(b[0] - a[0], b[1] - a[1]) / (w * 0.3))); // prettier-ignore
    for (let j = 0; j < k; j++) L.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]);
  }
  L.push(P.at(-1));
  const o = r() * 9;
  c.beginPath();
  L.forEach(([x, y], i) => {
    const t = i / L.length, q = (w / 2) * (1 - taper * t) * (0.8 + 0.4 * r()), X = x + 0.1 * w * sin(i * 0.23 + o), Y = y + 0.1 * w * cos(i * 0.19 + o); // prettier-ignore
    c.moveTo(X + q, Y);
    c.arc(X, Y, q, 0, 7);
  });
  c.fill();
}
/** a filled shape with a worn edge, smooth through its points */
function shape(P) {
  const m = P.length, p = (i) => P[(i + m) % m]; // prettier-ignore
  c.beginPath();
  for (let i = 0; i < m; i++) {
    const [a, b, d, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    if (!i) c.moveTo(...b);
    c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, ...d);
  }
  c.fill();
}
const cut = (f) => { c.globalCompositeOperation = 'destination-out'; f(); c.globalCompositeOperation = 'source-over'; }; // prettier-ignore
const at = (x, y, k, f, turn = 0, flip = 1) => { c.save(); c.translate(x, y); c.rotate(turn); c.scale(k * flip, k); f(); c.restore(); }; // prettier-ignore
// ---- what they drew; each about one metre, its middle or foot at 0, 0 ----
/** the giant catfish: a flat head, a long body, no scales; ribs and a spine left open. bars: the older manner, filled with strokes */
const catfish = (bars) => () => {
  shape([[-0.5, 0.0], [-0.485, 0.05], [-0.4, 0.092], [-0.26, 0.118], [-0.1, 0.112], [0.08, 0.08], [0.26, 0.042], [0.37, 0.024], [0.495, 0.115], [0.445, 0.005], [0.485, -0.105], [0.36, -0.024], [0.2, -0.05], [-0.05, -0.088], [-0.26, -0.102], [-0.4, -0.082], [-0.48, -0.045]]); // prettier-ignore
  shape([[-0.2, 0.1], [-0.13, 0.185], [-0.115, 0.18], [-0.1, 0.1]]); // prettier-ignore
  shape([[-0.27, -0.09], [-0.21, -0.165], [-0.185, -0.155], [-0.19, -0.085]]); // prettier-ignore
  shape([[0.0, -0.07], [0.05, -0.122], [0.075, -0.115], [0.07, -0.06]]); // prettier-ignore
  shape([[0.2, 0.05], [0.26, 0.075], [0.275, 0.07], [0.27, 0.035]]); // prettier-ignore
  cut(() => {
    stroke(
      [
        [-0.33, 0.09],
        [-0.305, 0],
        [-0.33, -0.085],
      ],
      0.012,
      0,
    ); // the gill // prettier-ignore
    c.beginPath();
    c.arc(-0.41, 0.045, 0.012, 0, 7);
    c.fill(); // prettier-ignore
    if (!bars) return;
    stroke([[-0.27, 0.01], [0.3, 0.004]], 0.013, 0); // prettier-ignore
    for (let i = 0; i < 9; i++) { const x = -0.24 + i * 0.056, h = 0.085 - i * 0.006; stroke([[x, h], [x + 0.018, 0.01], [x, -h * 0.85]], 0.011, 0); } // prettier-ignore
  });
  for (const s of [-1, 1]) stroke([[-0.47, s * 0.03], [-0.55, s * 0.08], [-0.64, s * 0.05]], 0.012, 0.5); // prettier-ignore
};
/** a tum: a trap of split bamboo as tall as a man, narrow at its neck, a tuft on top */
const trap = (rings) => () => {
  const w = (t) => (t < 0.68 ? 0.17 + 0.05 * sin((t / 0.68) * PI) : 0.17 * (1 - (t - 0.68) / 0.3) ** 1.3 + 0.022); // prettier-ignore
  const T = Array.from({ length: 15 }, (_, i) => i / 14);
  for (const s of [-1, 1]) stroke(T.map((t) => [s * w(t), t]), 0.024, 0.1); // prettier-ignore
  for (const k of [-0.5, 0, 0.5]) stroke(T.map((t) => [k * w(t), t]), 0.013, 0); // prettier-ignore
  for (let i = 0; i < rings; i++) { const t = 0.02 + (0.74 * i) / (rings - 1); stroke([[-w(t), t], [0, t - 0.018], [w(t), t]], 0.019, 0); } // prettier-ignore
  for (const a of [-0.5, -0.15, 0.2, 0.55]) stroke([[0, 0.97], [0.12 * sin(a), 0.97 + 0.11 * cos(a)]], 0.014, 0.4); // prettier-ignore
};
/** a hand, 18 cm; how: 0 laid on, 1 drawn round, 2 with stripes, 3 with its arm */
const hand = (how) => () => {
  const F = [[-0.047, 0.055, -0.3, 0.075], [-0.017, 0.07, -0.08, 0.092], [0.014, 0.07, 0.1, 0.086], [0.043, 0.055, 0.28, 0.066], [0.05, -0.005, 0.95, 0.07]]; // prettier-ignore
  const all = (w, grow) => {
    shape([[-0.052, 0.05], [0, 0.068], [0.048, 0.052], [0.055, 0], [0.034, -0.058], [-0.036, -0.058], [-0.055, 0]].map((p) => p.map((v) => v * grow))); // prettier-ignore
    for (const [x, y, a, l] of F) stroke([[x, y], [x + l * sin(a), y + l * cos(a)]], w, 0.2); // prettier-ignore
  };
  if (how === 3) shape([[-0.034, -0.04], [0.032, -0.04], [0.042, -0.3], [-0.044, -0.3]]); // prettier-ignore
  if (how === 1) return void (all(0.045, 1.28), cut(() => all(0.02, 0.9)));
  all(0.026, 1);
  if (how === 2) cut(() => { for (let i = -2; i < 3; i++) stroke([[-0.05, i * 0.022], [0, i * 0.022 + 0.008], [0.05, i * 0.022]], 0.007, 0); }); // prettier-ignore
};
/** somebody with wide shoulders, one metre high. arms: 'up', 'out', 'bow'; skirt: a broad hem of leaves */
const person = (arms, skirt) => () => {
  shape([[-0.17, 0.77], [0, 0.8], [0.17, 0.77], [0.07, 0.5], [0.075, 0.42], [-0.075, 0.42], [-0.07, 0.5]]); // prettier-ignore
  c.beginPath();
  c.ellipse(0, 0.89, 0.058, 0.075, 0, 0, 7);
  c.fill(); // prettier-ignore
  stroke(
    [
      [0, 0.76],
      [0, 0.86],
    ],
    0.05,
    0,
  );
  if (skirt) shape([[-0.08, 0.46], [0.08, 0.46], [0.19, 0.2], [0.06, 0.23], [0, 0.19], [-0.06, 0.23], [-0.19, 0.2]]); // prettier-ignore
  for (const s of [-1, 1]) {
    stroke([[s * 0.05, 0.45], [s * 0.1, 0.22], [s * 0.085, 0.02], [s * 0.14, 0]], 0.055, 0.35); // prettier-ignore
    stroke(arms === 'up' ? [[s * 0.15, 0.76], [s * 0.27, 0.86], [s * 0.25, 1.06]] : arms === 'out' ? [[s * 0.15, 0.76], [s * 0.3, 0.7], [s * 0.36, 0.55]] : [[s * 0.15, 0.76], [s * 0.26, 0.62], [s * 0.1, 0.5]], 0.042, 0.3); // prettier-ignore
  }
};
/** an elephant, walking to the left, one metre long */
const elephant = () => {
  shape([[-0.2, 0.5], [-0.05, 0.6], [0.2, 0.6], [0.38, 0.5], [0.42, 0.3], [0.3, 0.22], [0, 0.2], [-0.18, 0.26]]); // prettier-ignore
  shape([
    [-0.18, 0.55],
    [-0.32, 0.62],
    [-0.44, 0.52],
    [-0.42, 0.38],
    [-0.28, 0.32],
    [-0.16, 0.36],
  ]);
  stroke([[-0.41, 0.46], [-0.49, 0.3], [-0.5, 0.12], [-0.56, 0.04]], 0.07, 0.5); // prettier-ignore
  stroke([[-0.38, 0.38], [-0.46, 0.35], [-0.53, 0.39]], 0.022, 0.4); // prettier-ignore
  for (const [x, l] of [[-0.13, 0], [-0.02, 0.03], [0.24, 0.03], [0.35, 0]]) stroke([[x, 0.3], [x - 0.01, l]], 0.09, 0.15); // prettier-ignore
  stroke([[0.41, 0.46], [0.48, 0.34], [0.47, 0.24]], 0.02, 0); // prettier-ignore
  cut(() =>
    stroke(
      [
        [-0.24, 0.55],
        [-0.17, 0.44],
        [-0.24, 0.35],
      ],
      0.014,
      0,
    ),
  );
};
const turtle = () => {
  shape([[-0.3, 0], [-0.2, 0.2], [0.05, 0.26], [0.27, 0.16], [0.32, 0], [0.27, -0.16], [0.05, -0.26], [-0.2, -0.2]]); // prettier-ignore
  shape([
    [-0.28, 0.05],
    [-0.42, 0.075],
    [-0.48, 0],
    [-0.42, -0.075],
    [-0.28, -0.05],
  ]);
  for (const s of [-1, 1]) { stroke([[-0.17, s * 0.18], [-0.27, s * 0.34]], 0.07, 0.3); stroke([[0.2, s * 0.17], [0.32, s * 0.31]], 0.06, 0.3); } // prettier-ignore
  stroke(
    [
      [0.3, 0],
      [0.42, 0.01],
    ],
    0.03,
    0.5,
  );
  cut(() => { stroke([[-0.24, 0], [0.26, 0]], 0.014, 0); for (const x of [-0.12, 0.02, 0.16]) stroke([[x, 0.2], [x + 0.02, 0], [x, -0.2]], 0.012, 0); }); // prettier-ignore
};
/** strokes side by side, as if somebody had counted */
const comb = (k, h, step) => { for (let i = 0; i < k; i++) stroke([[i * step, 0], [i * step + 0.03 * (r() - 0.5), h * (0.8 + 0.4 * r())]], 0.032, 0.35); }; // prettier-ignore
const zigzag = (k, w, h) =>
  stroke(
    Array.from({ length: k + 1 }, (_, i) => [i * w, i % 2 ? h : 0]),
    0.03,
    0.1,
  );
const dots = (k, w, h) => { for (let i = 0; i < k; i++) { c.beginPath(); c.arc(w * r(), h * r(), 0.018 + 0.014 * r(), 0, 7); c.fill(); } }; // prettier-ignore

// ---- the three walls; x in metres from where the stretch begins, y over the foot ----
const OLD = 0.55, MID = 0.86; // prettier-ignore
const WALLS = [
  () => {
    // the first group: traps, a catfish over them, a few hands
    ink(OLD);
    at(5.4, 2.7, 3.2, catfish(false), 0.05);
    at(17.5, 1.7, 1.5, elephant, 0, -1);
    ink(MID);
    for (const [x, h] of [[13, 1.7], [14.1, 1.95], [15.1, 1.6]]) at(x, 1, h, trap(7)); // prettier-ignore
    at(20.2, 2.6, 2.3, catfish(true), -0.06, -1);
    ink();
    at(9.6, 2.1, 2.7, catfish(true), 0.03);
    at(8.2, 0.95, 1.1, person('out'));
    at(12, 1.2, 1, () => dots(26, 0.6, 0.5));
    for (const [x, y, t, h] of [[3.1, 1.5, 0.1, 0], [3.5, 1.62, -0.2, 0], [3.95, 1.42, 0.15, 2], [18.9, 1.45, 0.1, 0], [19.4, 1.6, -0.1, 1], [21.6, 1.3, 0.2, 0], [22, 1.55, 0, 0]]) at(x, y, 1.4, hand(h), t); // prettier-ignore
    at(1.3, 1.3, 1, () => comb(9, 0.5, 0.1));
  },
  () => {
    // a wall of hands, grown ones and children's
    ink(OLD);
    at(12, 2.5, 2.9, catfish(false), 0.08, -1);
    at(16.5, 1.2, 1, () => zigzag(12, 0.16, 0.22));
    ink();
    for (let i = 0; i < 34; i++) { const x = 3.2 + 15.5 * hash(i, 1) ** 0.9, y = 1 + 1.15 * hash(i, 2) + 0.25 * sin(x); ink([1, 0.8, 0.55][i % 3]); at(x, y, [1.45, 1.3, 0.85][(i * 7) % 3], hand([0, 0, 2, 0, 1, 3][i % 6]), 0.7 * (hash(i, 3) - 0.5), i % 2 ? 1 : -1); } // prettier-ignore
    ink(MID);
    at(20.8, 1.5, 1.1, turtle, 0.5);
    at(5.6, 2.55, 1, () => dots(40, 1.6, 0.4));
  },
  () => {
    // the great wall: fish larger than those who caught them, a row of traps, elephants, dancers, a line of hands
    ink(OLD);
    at(9, 2.9, 3.4, catfish(false), 0.04);
    at(41, 1.25, 2.3, elephant);
    at(60, 2.7, 4.2, catfish(false), -0.05, -1);
    at(72.5, 1.3, 1.9, elephant, 0, -1);
    for (let i = 0; i < 5; i++) at(26 + i * 0.9, 2.25 + 0.1 * sin(i * 2), 0.9, person(i % 2 ? 'up' : 'out', i % 3 === 1));
    at(47.4, 2.6, 1.4, turtle, -0.4);
    ink(MID);
    for (const [i, h] of [1.9, 2.25, 2.05, 2.4, 1.8].entries()) at(17.6 + i * 1.16, 0.85, h, trap(8 + (i % 3)));
    at(51.6, 0.8, 2.2, trap(9));
    at(53, 0.85, 1.9, trap(8));
    at(33, 2.45, 2.6, catfish(true), 0.05);
    at(66.6, 1.1, 1, () => zigzag(18, 0.17, 0.26));
    at(66.6, 1.45, 1, () => zigzag(18, 0.17, 0.26));
    at(3, 1.2, 1, () => comb(16, 0.55, 0.11));
    ink();
    at(12.4, 1.75, 4.4, catfish(true), 0.02); // as long as they really grew, three metres and more // prettier-ignore
    at(28.8, 1.45, 2.1, catfish(true), -0.05);
    at(37, 1.6, 3.5, catfish(true), 0.03, -1);
    at(57.8, 1.5, 2.8, catfish(true), -0.03);
    at(24.6, 0.85, 1.25, person('up'));
    at(25.6, 0.85, 1.15, person('bow', true));
    at(44.4, 0.9, 1.2, person('out'));
    at(45.5, 0.9, 1.1, person('up', true));
    at(46.6, 0.9, 1.2, person('up'));
    at(63.2, 0.95, 1.2, person('bow'));
    at(48.7, 1.15, 0.8, turtle, 0.2);
    for (let i = 0; i < 26; i++) { const x = 1.4 + i * 0.34 + (i > 11 ? 66 - 5.4 : 0) + 0.16 * hash(i, 5), y = 2.05 + 0.5 * hash(i, 6) - (i > 11 ? 0.55 : 0); ink([1, 0.8, 0.6][i % 3]); at(x, y, 1.1 + 0.4 * hash(i, 7), hand([0, 0, 1, 0, 2, 3][i % 6]), 0.5 * (hash(i, 8) - 0.5), i % 2 ? 1 : -1); } // prettier-ignore
    at(34.6, 0.95, 1, () => dots(34, 1.4, 0.35));
    at(75.8, 0.9, 1, () => comb(20, 0.6, 0.12));
  },
];
/** paints wall i into a canvas of w points a line */
export function paint(canvas, i) {
  c = canvas.getContext('2d', { willReadFrequently: true });
  const k = canvas.width / LINE;
  n = i * 5000;
  // a wall may run over the end of a line: it is drawn once for every line it touches
  const from = n;
  for (let l = 0; l < LINES; l++) {
    if (FROM[i] >= (l + 1) * LINE || FROM[i] + LEN[i] <= l * LINE) continue;
    n = from;
    c.save();
    c.beginPath();
    c.rect(
      max(0, FROM[i] - l * LINE) * k,
      l * HIGH * k,
      (min(LINE, FROM[i] + LEN[i] - l * LINE) - max(0, FROM[i] - l * LINE)) * k,
      HIGH * k,
    );
    c.clip();
    c.setTransform(k, 0, 0, -k, (FROM[i] - l * LINE) * k, (l + 1) * HIGH * k);
    WALLS[i]();
    c.restore();
  }
}
const own = { uPaint: { value: null }, uFaint: { value: 0 } };
export const PAINT = {
  glsl: 'uniform sampler2D uPaint;\nuniform float uFaint;',
  main: `
  if (vW.x > 1000. && uFaint > .5) {
    float s = vW.x - 1024., m = ${PAINTED.map(([a, b], i) => `s > ${a}. && s < ${b}. ? s - ${a - FROM[i]}. : `).join('')}-1.;
    if (m >= 0. && vW.y < ${HIGH - 0.02}) {
      vec4 g = textureLod(tNoise, vW * .83, max(log2(px * 420.), 0.)), h = textureLod(tNoise, vW * 5.1, max(log2(px * 2600.), 0.)), l = textureLod(tNoise, vW * .17, 0.);
      vec2 p = vec2(m, vW.y) + (g.rg - .5) * .035 + (h.rg - .5) * .008;
      float row = floor(m / ${LINE}.);
      vec2 uv = vec2(clamp(p.x - row * ${LINE}., .02, ${LINE - 0.02}) / ${LINE}., (row + 1. - clamp(p.y, .02, ${HIGH - 0.02}) / ${HIGH}.) / ${LINES}.);
      float v = textureLod(uPaint, uv, max(0., log2(px * float(textureSize(uPaint, 0).x) / ${LINE}.) - .3)).r;
      // the colour sits in the grain of the stone; it has gone where the face has flaked and where the damp comes through
      float worn = g.b * .5 + h.b * .22 + l.g * .28;
      float k = min(1., v * 1.5) * smoothstep(.0, .16, v - smoothstep(.54, .80, worn) * .45) * (1. - .42 * smoothstep(.44, .62, worn)) * (1. - .7 * smoothstep(.62, .72, l.r * .6 + g.a * .4));
      vec3 red = mix(vec3(.205, .050, .026), vec3(.135, .034, .022), g.r);
      alb = mix(alb, mix(alb * vec3(.72, .30, .21), red, .62), k * .95);
    }
  }`,
  uniforms: own,
};
/** paints when somebody comes within `far` metres of the middle, a wall at a time, and forgets it all when they have left */
export function painted(P, [x, z], far) {
  let step = 0, canvas = null, busy = false; // prettier-ignore
  P.tick((dt, eye) => {
    const d = hypot(eye.x - x, eye.z - z);
    if (d > far * 1.6 && step === 9) {
      own.uPaint.value?.dispose();
      own.uPaint.value = null;
      own.uFaint.value = step = 0;
    }
    if (d > far || step === 9 || busy) return;
    if (step < WALLS.length) {
      const w = matchMedia('(pointer:coarse)').matches ? 2048 : 4096;
      canvas ??= Object.assign(document.createElement('canvas'), { width: w, height: (w * HIGH * LINES) / LINE });
      return paint(canvas, step++);
    }
    busy = true;
    import('three').then((T) => {
      // one byte a point is enough
      const { width: w, height: h } = canvas, a = new Uint8Array(w * h), q = canvas.getContext('2d'); // prettier-ignore
      for (let y = 0; y < h; y += 256) { const p = q.getImageData(0, y, w, min(256, h - y))?.data ?? []; for (let i = 0, o = y * w; i < p.length; i += 4) a[o + i / 4] = p[i + 3]; } // prettier-ignore
      canvas.width = canvas.height = 0;
      canvas = null;
      const t = new T.DataTexture(a, w, h, T.RedFormat);
      t.minFilter = T.LinearMipmapLinearFilter;
      t.magFilter = T.LinearFilter;
      t.generateMipmaps = true;
      t.unpackAlignment = 1;
      t.needsUpdate = true;
      own.uPaint.value = t;
      own.uFaint.value = 1;
      step = 9;
      busy = false;
    });
  });
}

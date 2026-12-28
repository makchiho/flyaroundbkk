// The paintings of the hall: drawn here stroke by stroke in the manner of Nan in the 1890s, large quiet people in indigo and red on a pale ground, not
// copied from any photograph. Two strips of 17.4 m: an end wall (its door in the middle), the side of a long arm and that of a short one, each with
// its window. Opposite walls show the same strip. painted() puts them on the walls; paint() needs a canvas, so it runs in the page only.
import { M } from '../kit/mats.js';
export const LONG = 17.4, HIGH = 4.05; // prettier-ignore
const { sin, cos, PI, min, max, hypot, abs } = Math;
const INK = '#38241a', PALE = '#e7d3aa', BLUE = '#2f4b78', SKY = '#7d9cb2', RED = '#a53a26', ROSE = '#c9755a', GOLD = '#cf9a43', GREEN = '#5b7048', DARK = '#1f2a3c', SKIN = '#e3bd8c', TAN = '#cc9763', WHITE = '#efe4c8'; // prettier-ignore
let seed = 1;
const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const pick = (a) => a[(r() * a.length) | 0];

/** a pen that works in metres, y upwards */
function pen(c) {
  const P = {
    c,
    // a closed shape through points, soft: corners rounded; fill, then a brush line of uneven strength round it
    shape(pts, fill, { soft = true, line = INK, w = 0.012 } = {}) {
      c.beginPath();
      if (soft) {
        const n = pts.length, m = (i) => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2]; // prettier-ignore
        c.moveTo(...m(n - 1));
        for (let i = 0; i < n; i++) c.quadraticCurveTo(...pts[i], ...m(i));
      } else pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
      c.closePath();
      if (fill) ((c.fillStyle = fill), c.fill());
      if (line) ((c.strokeStyle = line), (c.lineWidth = w), c.stroke());
    },
    // a brush stroke through points, w wide in its middle, thin at its ends
    stroke(pts, colour = INK, w = 0.014, even = false) {
      c.strokeStyle = colour;
      c.lineCap = c.lineJoin = 'round';
      if (even) {
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(...pts[0]);
        for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); // prettier-ignore
        c.lineTo(...pts[pts.length - 1]);
        return c.stroke();
      }
      const at = (t) => {
        const k = t * (pts.length - 1), i = min(pts.length - 2, k | 0), f = k - i, q = (j) => pts[max(0, min(pts.length - 1, j))]; // prettier-ignore
        return [0, 1].map((a) => { const [p0, p1, p2, p3] = [q(i - 1)[a], q(i)[a], q(i + 1)[a], q(i + 2)[a]]; return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f); }); // prettier-ignore
      };
      const n = 6 * pts.length;
      for (let i = 0; i < n; i++) {
        c.lineWidth = w * (0.35 + 0.65 * sin((PI * (i + 0.5)) / n));
        c.beginPath();
        c.moveTo(...at(i / n));
        c.lineTo(...at((i + 1) / n));
        c.stroke();
      }
    },
    dot(x, y, a, b = a, fill = INK, line = null, w = 0.01, turn = 0) {
      c.beginPath();
      c.ellipse(x, y, a, b, turn, 0, 2 * PI);
      if (fill) ((c.fillStyle = fill), c.fill());
      if (line) ((c.strokeStyle = line), (c.lineWidth = w), c.stroke());
    },
    at(x, y, s, f, flip = 1, turn = 0) {
      c.save();
      c.translate(x, y);
      c.rotate(turn);
      c.scale(s * flip, s);
      f(P);
      c.restore();
    },
  };
  return P;
}
// a head seen three quarters from the front, looking to +x; the chin at 0, 0, 0.27 high. The people of the north as they were painted: a round face,
// brows like bows, long narrow eyes, a small smile
function head(P, { man = false, skin = SKIN, flower = null, cloth = null, down = 0 } = {}) {
  const hair = DARK;
  if (!man) {
    // hair drawn up into a knot at the back
    P.shape(
      [
        [-0.17, 0.17],
        [-0.24, 0.2],
        [-0.27, 0.28],
        [-0.2, 0.35],
        [-0.1, 0.32],
        [-0.08, 0.24],
      ],
      hair,
      { line: null },
    );
    P.stroke(
      [
        [-0.24, 0.22],
        [-0.2, 0.28],
        [-0.13, 0.3],
      ],
      '#4c6078',
      0.008,
    );
  }
  P.shape([[-0.13, 0.05], [-0.155, 0.17], [-0.12, 0.3], [0, 0.35], [0.11, 0.31], [0.14, 0.2], [0.1, 0.24], [-0.02, 0.28], [-0.09, 0.2], [-0.1, 0.08]], hair, { line: null }); // prettier-ignore
  P.shape([[-0.095, 0.07], [-0.11, 0.17], [-0.06, 0.26], [0.03, 0.285], [0.105, 0.25], [0.125, 0.17], [0.12, 0.1], [0.085, 0.02], [0.03, -0.012], [-0.03, 0.005]], skin, { w: 0.008 }); // prettier-ignore
  P.shape(
    [
      [-0.1, 0.17],
      [-0.08, 0.29],
      [0.02, 0.33],
      [0.1, 0.3],
      [0.115, 0.255],
      [0.04, 0.282],
      [-0.05, 0.25],
    ],
    hair,
    { line: null },
  );
  // ear with a roll of gold leaf in its lobe
  P.shape(
    [
      [-0.115, 0.1],
      [-0.135, 0.15],
      [-0.115, 0.185],
      [-0.085, 0.16],
      [-0.09, 0.105],
    ],
    skin,
    { w: 0.007 },
  );
  if (!man) P.dot(-0.108, 0.095, 0.02, 0.02, GOLD, INK, 0.006);
  const y = -0.012 * down;
  for (const [x, s] of [
    [0.005, 1],
    [0.088, 0.72],
  ]) {
    P.stroke(
      [
        [x - 0.036 * s, 0.186 + y],
        [x, 0.204 + y],
        [x + 0.034 * s, 0.19 + y],
      ],
      INK,
      0.009,
    );
    P.shape(
      [
        [x - 0.034 * s, 0.152 + y],
        [x - 0.004, 0.168 + y],
        [x + 0.032 * s, 0.154 + y],
        [x, 0.143 + y],
      ],
      WHITE,
      { line: null },
    );
    P.stroke(
      [
        [x - 0.038 * s, 0.15 + y],
        [x - 0.004, 0.1665 + y],
        [x + 0.036 * s, 0.152 + y],
      ],
      INK,
      0.0085,
    );
    P.dot(x + 0.009 * s, 0.1545 + y, 0.0085, 0.009, INK);
  }
  P.stroke(
    [
      [0.058, 0.17],
      [0.071, 0.115],
      [0.05, 0.106],
    ],
    INK,
    0.006,
  );
  P.shape(
    [
      [0.018, 0.068],
      [0.045, 0.078],
      [0.056, 0.074],
      [0.066, 0.078],
      [0.084, 0.07],
      [0.055, 0.054],
    ],
    RED,
    { line: null },
  );
  P.stroke(
    [
      [0.012, 0.072],
      [0.05, 0.0665],
      [0.088, 0.073],
    ],
    INK,
    0.005,
  );
  if (man) {
    // moustache, and a cloth wound round the head or a tuft of hair
    P.stroke(
      [
        [0.012, 0.086],
        [0.05, 0.095],
        [0.088, 0.087],
      ],
      INK,
      0.006,
    );
    if (cloth) {
      P.shape([[-0.15, 0.2], [-0.16, 0.29], [-0.06, 0.37], [0.07, 0.36], [0.14, 0.28], [0.12, 0.235], [0, 0.275], [-0.09, 0.23]], cloth, { w: 0.009 }); // prettier-ignore
      for (let i = 0; i < 4; i++)
        P.stroke(
          [
            [-0.13 + i * 0.06, 0.24 + i * 0.012],
            [-0.09 + i * 0.05, 0.3],
            [-0.02 + i * 0.04, 0.345],
          ],
          WHITE,
          0.006,
        );
      P.shape(
        [
          [-0.15, 0.24],
          [-0.24, 0.22],
          [-0.27, 0.13],
          [-0.21, 0.17],
          [-0.15, 0.2],
        ],
        cloth,
        { w: 0.008 },
      );
    } else
      P.shape(
        [
          [-0.04, 0.32],
          [-0.03, 0.4],
          [0.03, 0.41],
          [0.05, 0.33],
        ],
        hair,
        { line: null },
      );
  }
  if (flower)
    for (let i = 0; i < 5; i++)
      P.dot(-0.19 + 0.022 * cos(i * 1.26), 0.3 + 0.022 * sin(i * 1.26), 0.016, 0.016, i ? flower : GOLD);
}
// a bare arm: shoulder, elbow, hand, and the way the fingers point
function arm(P, S, E, H, dir, skin = SKIN, w = 0.075, ring = true) {
  const side = (a, b, k) => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(-(b[1] - a[1]) / l) * k, ((b[0] - a[0]) / l) * k]; }; // prettier-ignore
  const u = side(S, E, w / 2), v = side(E, H, w * 0.4), t = side(E, H, w * 0.27); // prettier-ignore
  P.shape([[S[0] + u[0], S[1] + u[1]], [E[0] + (u[0] + v[0]) / 2, E[1] + (u[1] + v[1]) / 2], [H[0] + t[0], H[1] + t[1]], [H[0] - t[0], H[1] - t[1]], [E[0] - (u[0] + v[0]) / 2, E[1] - (u[1] + v[1]) / 2], [S[0] - u[0], S[1] - u[1]]], skin, { w: 0.009 }); // prettier-ignore
  const c = cos(dir), s = sin(dir); // prettier-ignore
  for (let i = 0; i < 4; i++) {
    const a = (i - 1.5) * 0.17, x = cos(dir + a), y = sin(dir + a), l = 0.1 - abs(i - 1.4) * 0.012; // prettier-ignore
    P.stroke([[H[0] - s * (i - 1.5) * 0.01, H[1] + c * (i - 1.5) * 0.01], [H[0] + x * l * 0.6, H[1] + y * l * 0.6], [H[0] + x * l - y * 0.012, H[1] + y * l + x * 0.012]], INK, 0.026, true); // prettier-ignore
    P.stroke([[H[0] - s * (i - 1.5) * 0.01, H[1] + c * (i - 1.5) * 0.01], [H[0] + x * l * 0.6, H[1] + y * l * 0.6], [H[0] + x * l - y * 0.012, H[1] + y * l + x * 0.012]], skin, 0.018, true); // prettier-ignore
  }
  if (ring) P.stroke([[H[0] - c * 0.05 + t[0] * 1.2, H[1] - s * 0.05 + t[1] * 1.2], [H[0] - c * 0.04, H[1] - s * 0.04], [H[0] - c * 0.05 - t[0] * 1.2, H[1] - s * 0.05 - t[1] * 1.2]], GOLD, 0.014, true); // prettier-ignore
}
// bands of a woven skirt between two outlines: left and right edge as functions of the height
const BANDS = [
  [RED, DARK, GOLD, BLUE, WHITE], [BLUE, WHITE, RED, DARK, GOLD], [DARK, ROSE, GOLD, RED, SKY], [GREEN, GOLD, RED, DARK, WHITE],
]; // prettier-ignore
/** a woman, 1.62 high, her feet at 0, 0, turned to +x. arms: 'fold' | 'carry' | 'reach' | 'shawl' */
function woman(P, { k = 0, arms = 'fold', flower = '#e9e2cc', skin = SKIN, shawl = null, bend = 0 } = {}) {
  const C = BANDS[k % 4], L = (t) => -0.16 - 0.05 * sin(t * PI * 0.8) + 0.02 * t, R = (t) => 0.17 + 0.045 * sin(t * PI * 0.8) - 0.03 * t; // prettier-ignore
  for (const s of [-0.06, 0.1]) P.shape([[s - 0.05, 0.07], [s - 0.05, 0.0], [s + 0.09, -0.005], [s + 0.13, 0.02], [s + 0.04, 0.07]], skin, { w: 0.008 }); // prettier-ignore
  // the tube skirt, its bands run round
  const c = P.c, out = [...[0, 0.25, 0.5, 0.75, 1].map((t) => [L(t), 0.06 + t * 0.84]), ...[1, 0.75, 0.5, 0.25, 0].map((t) => [R(t), 0.06 + t * 0.84])]; // prettier-ignore
  P.shape(out, C[0], { soft: false, line: null });
  c.save();
  c.beginPath();
  out.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
  c.clip();
  for (let y = 0.1, i = 0; y < 0.9; i++) {
    const h = [0.07, 0.018, 0.035, 0.018, 0.012, 0.05, 0.018][i % 7]; // prettier-ignore
    P.stroke(
      [
        [-0.3, y + 0.02],
        [0, y - 0.015],
        [0.3, y + 0.02],
      ],
      C[[1, 4, 2, 3, 4, 0, 4][i % 7]],
      h,
      true,
    );
    y += h + 0.022;
  }
  P.stroke(
    [
      [-0.3, 0.085],
      [0, 0.05],
      [0.3, 0.085],
    ],
    C[1],
    0.09,
    true,
  );
  c.restore();
  P.shape(out, null, { soft: false, w: 0.011 });
  for (const x of [-0.05, 0.05])
    P.stroke(
      [
        [x + 0.02, 0.86],
        [x * 1.3, 0.5],
        [x * 1.1, 0.1],
      ],
      INK,
      0.007,
    );
  // body, wound in a breast cloth
  P.shape([[-0.13, 0.88], [-0.12, 1.02], [-0.17, 1.2], [-0.15, 1.31], [-0.03, 1.35], [0.06, 1.35], [0.16, 1.3], [0.16, 1.18], [0.12, 1.02], [0.13, 0.88]], skin, { w: 0.01 }); // prettier-ignore
  const breast = shawl || C[2];
  P.shape([[-0.135, 0.89], [-0.125, 1.02], [-0.16, 1.17], [0, 1.2], [0.155, 1.17], [0.125, 1.02], [0.135, 0.89]], breast, { soft: false, w: 0.01 }); // prettier-ignore
  for (let i = 0; i < 4; i++)
    P.stroke(
      [
        [-0.13, 0.95 + i * 0.06],
        [0, 0.925 + i * 0.065],
        [0.13, 0.95 + i * 0.06],
      ],
      i % 2 ? WHITE : INK,
      0.006,
    );
  P.shape(
    [
      [-0.045, 1.31],
      [-0.035, 1.42],
      [0.045, 1.42],
      [0.05, 1.31],
    ],
    skin,
    { soft: false, line: null },
  );
  for (const y of [1.335, 1.36])
    P.stroke(
      [
        [-0.045, y + 0.012],
        [0, y - 0.006],
        [0.052, y + 0.012],
      ],
      GOLD,
      0.01,
      true,
    );
  if (arms === 'carry') {
    P.at(0.02, 1.39 + 0.02, 1, (P) => head(P, { flower, skin, down: 0 }), 1, bend);
    // a bowl of silver with flowers on the shoulder
    P.shape(
      [
        [-0.42, 1.52],
        [-0.4, 1.4],
        [-0.3, 1.36],
        [-0.2, 1.4],
        [-0.17, 1.52],
      ],
      SKY,
      { w: 0.01 },
    );
    for (let i = 0; i < 9; i++) P.dot(-0.4 + i * 0.027, 1.53 + 0.03 * sin(i * 2), 0.028, 0.028, pick([RED, GOLD, WHITE, ROSE]), INK, 0.004); // prettier-ignore
    arm(P, [-0.14, 1.27], [-0.31, 1.13], [-0.29, 1.35], 1.6, skin);
    arm(P, [0.14, 1.26], [0.2, 1.03], [0.18, 0.84], -1.3, skin);
    return;
  }
  P.at(0.01, 1.4, 1, (P) => head(P, { flower, skin, down: 1 }), 1, bend);
  if (arms === 'reach') { arm(P, [-0.13, 1.26], [-0.2, 1.03], [-0.05, 0.93], 0.1, skin); arm(P, [0.14, 1.26], [0.3, 1.12], [0.46, 1.27], 0.7, skin); } // prettier-ignore
  else if (arms === 'shawl') { P.shape([[-0.17, 1.31], [-0.08, 1.35], [0.17, 1.05], [0.2, 0.7], [0.12, 0.68], [0.06, 1], [-0.16, 1.2]], C[4] === WHITE ? RED : C[4], { w: 0.01 }); arm(P, [-0.14, 1.26], [-0.22, 1.02], [-0.02, 1.0], 0.2, skin); arm(P, [0.15, 1.26], [0.23, 1.04], [0.2, 0.84], -1.4, skin); } // prettier-ignore
  else { arm(P, [0.15, 1.26], [0.22, 1.03], [0.05, 0.98], 2.8, skin); arm(P, [-0.14, 1.26], [-0.21, 1.02], [0.0, 1.02], 0.25, skin); } // prettier-ignore
}
/** a man, 1.7 high: tattooed from the waist to the knees, a cloth round the hips, another over the shoulder */
function man(P, { cloth = RED, band = RED, skin = TAN, arms = 'fold', bend = 0 } = {}) {
  for (const [x, f] of [
    [-0.09, 0],
    [0.1, 1],
  ]) {
    P.shape([[x - 0.075, 0.85], [x - 0.085, 0.6], [x - 0.055, 0.42], [x - 0.065, 0.28], [x - 0.04, 0.06], [x - 0.045, -0.003], [x + 0.1 + f * 0.02, -0.005], [x + 0.13, 0.02], [x + 0.03, 0.07], [x + 0.045, 0.28], [x + 0.045, 0.42], [x + 0.08, 0.62], [x + 0.08, 0.85]], skin, { w: 0.01 }); // prettier-ignore
    // the tattoo: rows of small beasts in frames, from afar like blue breeches
    P.shape([[x - 0.074, 0.85], [x - 0.082, 0.62], [x - 0.055, 0.45], [x + 0.045, 0.45], [x + 0.077, 0.62], [x + 0.078, 0.85]], '#40546f', { soft: false, line: null }); // prettier-ignore
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { P.dot(x - 0.045 + j * 0.045, 0.49 + i * 0.075, 0.015, 0.024, null, SKIN, 0.004); P.dot(x - 0.045 + j * 0.045, 0.49 + i * 0.075, 0.005, 0.009, SKIN); } // prettier-ignore
  }
  P.shape([[-0.13, 0.86], [-0.13, 1.03], [-0.2, 1.26], [-0.18, 1.37], [-0.04, 1.42], [0.06, 1.42], [0.19, 1.37], [0.2, 1.26], [0.13, 1.03], [0.14, 0.86]], skin, { w: 0.01 }); // prettier-ignore
  P.stroke(
    [
      [-0.1, 1.2],
      [-0.04, 1.16],
      [0.02, 1.19],
      [0.08, 1.16],
      [0.14, 1.2],
    ],
    INK,
    0.006,
  );
  // cloth between the legs and round the hips, its end hangs down in front
  P.shape(
    [
      [-0.17, 0.9],
      [-0.18, 0.74],
      [-0.02, 0.66],
      [0.16, 0.72],
      [0.17, 0.9],
      [0, 0.95],
    ],
    cloth,
    { w: 0.01 },
  );
  P.shape(
    [
      [-0.02, 0.9],
      [-0.05, 0.6],
      [0.0, 0.42],
      [0.08, 0.45],
      [0.07, 0.9],
    ],
    cloth,
    { soft: false, w: 0.01 },
  );
  for (let i = 0; i < 4; i++)
    P.stroke(
      [
        [-0.15 + i * 0.09, 0.9],
        [-0.1 + i * 0.06, 0.8],
        [0, 0.72],
      ],
      i % 2 ? GOLD : INK,
      0.007,
    );
  for (const y of [0.46, 0.5, 0.56])
    P.stroke(
      [
        [-0.02, y],
        [0.07, y + 0.01],
      ],
      WHITE,
      0.01,
      true,
    );
  P.shape(
    [
      [-0.045, 1.38],
      [-0.035, 1.5],
      [0.05, 1.5],
      [0.055, 1.38],
    ],
    skin,
    { soft: false, line: null },
  );
  P.at(0.01, 1.47, 1, (P) => head(P, { man: true, cloth: band, skin }), 1, bend);
  P.shape(
    [
      [-0.2, 1.36],
      [-0.1, 1.41],
      [-0.06, 1.2],
      [-0.08, 0.98],
      [-0.17, 0.98],
      [-0.19, 1.2],
    ],
    band === RED ? BLUE : RED,
    { w: 0.01 },
  );
  if (arms === 'none') return;
  if (arms === 'play') { arm(P, [-0.17, 1.3], [-0.27, 1.05], [-0.05, 1.0], 0.2, skin, 0.085, false); arm(P, [0.18, 1.3], [0.3, 1.12], [0.24, 1.3], 2.2, skin, 0.085, false); } // prettier-ignore
  else { arm(P, [-0.17, 1.3], [-0.25, 1.04], [-0.2, 0.83], -1.2, skin, 0.085, false); arm(P, [0.18, 1.3], [0.27, 1.06], [0.4, 1.18], 0.6, skin, 0.085, false); } // prettier-ignore
}
/** the two who whisper: he bends to her ear, a hand on her shoulder, the other held up as if to hide the word */
function whisper(P) {
  P.at(-0.31, 0, 1, (P) => man(P, { cloth: RED, band: '#b4452e', arms: 'none', bend: -0.16 }), 1, -0.055);
  arm(P, [-0.44, 1.32], [-0.52, 1.03], [-0.36, 0.86], -0.4, TAN, 0.09, false);
  P.at(0.24, 0, 1, (P) => woman(P, { k: 1, arms: 'shawl', flower: '#e9e2cc', bend: 0.05, shawl: '#93a9b4' }));
  // his hand lies on her far shoulder, the fingers over the cloth; the other shields his mouth
  arm(P, [-0.14, 1.29], [-0.02, 1.15], [0.13, 1.29], 0.12, TAN, 0.085, false);
}
// a tree: a stem that forks, and clouds of leaves, each leaf a touch of the brush
function tree(P, h, { leaf = GREEN, light = '#8d9c62', fruit = null } = {}) {
  P.shape([[-0.07, 0], [-0.045, h * 0.4], [-0.1, h * 0.62], [-0.04, h * 0.62], [0.01, h * 0.5], [0.08, h * 0.66], [0.13, h * 0.64], [0.05, h * 0.42], [0.08, 0]], '#6d4c34', { w: 0.01 }); // prettier-ignore
  for (const [x, y, s] of [
    [-0.2, 0.62, 0.24],
    [0.2, 0.66, 0.25],
    [0, 0.74, 0.29],
    [-0.1, 0.88, 0.21],
    [0.12, 0.89, 0.2],
  ]) {
    const X = x * h * 0.9, Y = y * h, R = s * h * 0.75; // prettier-ignore
    P.shape(Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * 2 * PI, k = R * (0.9 + 0.2 * r()); return [X + cos(a) * k, Y + sin(a) * k * 0.72]; }), leaf, { w: 0.008 }); // prettier-ignore
    for (let i = 0; i < R * 190; i++) {
      const a = r() * 2 * PI, d = Math.sqrt(r()) * R * 0.92, u = X + cos(a) * d, v = Y + sin(a) * d * 0.7, l = 0.028 + 0.02 * r(); // prettier-ignore
      P.dot(u, v, l, l * 0.42, i % 3 ? light : '#3f5238', null, 0, -0.7 + r() * 1.3);
    }
    if (fruit) for (let i = 0; i < 7; i++) P.dot(X + (r() - 0.5) * R * 1.3, Y + (r() - 0.5) * R, 0.024, 0.028, fruit, INK, 0.005);
  }
}
/** a house or a temple hall on its base: roofs in steps, flames at the gables, people at the windows */
function hall(P, w, h, { roof = RED, wall = WHITE, tiers = 2, windows = 2 } = {}) {
  const b = h * 0.42;
  P.shape(
    [
      [-w / 2 - 0.08, 0],
      [w / 2 + 0.08, 0],
      [w / 2 + 0.04, 0.12],
      [-w / 2 - 0.04, 0.12],
    ],
    SKY,
    { soft: false },
  );
  P.shape(
    [
      [-w / 2, 0.12],
      [w / 2, 0.12],
      [w / 2, b],
      [-w / 2, b],
    ],
    wall,
    { soft: false },
  );
  for (let i = 0; i < windows; i++) {
    const x = -w / 2 + ((i + 0.5) * w) / windows, k = min(0.34, (w / windows) * 0.6); // prettier-ignore
    P.shape(
      [
        [x - k / 2, 0.24],
        [x + k / 2, 0.24],
        [x + k / 2, b * 0.86],
        [x - k / 2, b * 0.86],
      ],
      '#54301f',
      { soft: false },
    );
    P.c.save();
    P.c.beginPath();
    P.c.rect(x - k / 2, 0.24, k, b * 0.86 - 0.24);
    P.c.clip();
    P.shape(
      [
        [x - 0.13, 0.2],
        [x - 0.12, 0.36],
        [x, 0.42],
        [x + 0.12, 0.36],
        [x + 0.13, 0.2],
      ],
      pick([BLUE, ROSE, GOLD]),
    );
    P.at(x, 0.4, 0.62, (P) => head(P, { flower: WHITE }), i % 2 ? -1 : 1);
    P.c.restore();
  }
  for (const s of [-1, 1]) P.shape([[(s * w) / 2 - 0.035, 0.12], [(s * w) / 2 + 0.035, 0.12], [(s * w) / 2 + 0.035, b], [(s * w) / 2 - 0.035, b]], RED, { soft: false }); // prettier-ignore
  for (let i = 0; i < tiers; i++) {
    const y = b + i * h * 0.2, W = (w / 2 + 0.28) * (1 - i * 0.27), T = h * 0.3, q = W * 0.55; // prettier-ignore
    const line = [
      [-W, y],
      [W, y],
      [q + 0.03, y + T],
      [-q - 0.03, y + T],
    ];
    P.shape(line, roof, { soft: false, w: 0.014 });
    for (let j = 1; j < 6; j++) { const t = j / 6, X = W + (q - W) * t; P.stroke([[-X, y + T * t], [X, y + T * t]], '#6d2418', 0.007, true); for (let m = -X + (j % 2) * 0.05; m < X; m += 0.1) P.stroke([[m, y + T * t], [m + 0.012, y + T * (t - 0.16)]], '#6d2418', 0.005, true); } // prettier-ignore
    for (const s of [-1, 1]) {
      P.stroke(
        [
          [s * W, y],
          [s * (W + q) * 0.5, y + T * 0.45],
          [s * (q + 0.03), y + T],
        ],
        GOLD,
        0.045,
        true,
      );
      P.stroke(
        [
          [s * W, y],
          [s * (W + 0.1), y + 0.05],
          [s * (W + 0.09), y + 0.17],
        ],
        GOLD,
        0.03,
      );
      P.stroke(
        [
          [s * (q + 0.02), y + T],
          [s * (q + 0.1), y + T + 0.09],
          [s * (q + 0.04), y + T + 0.25],
        ],
        GOLD,
        0.034,
      );
    }
  }
}
function boat(P, l, { rowers = 5, sail = false } = {}) {
  for (let i = 0; i < rowers; i++) {
    const x = -l * 0.32 + (i * l * 0.64) / max(1, rowers - 1);
    P.shape(
      [
        [x - 0.12, 0.02],
        [x - 0.11, 0.26],
        [x, 0.34],
        [x + 0.11, 0.26],
        [x + 0.12, 0.02],
      ],
      [TAN, BLUE, RED, GOLD, ROSE][i % 5],
    );
    P.at(x + 0.01, 0.31, 0.66, (P) => head(P, { man: i % 2 === 0, cloth: i % 2 ? null : [RED, WHITE, BLUE][i % 3], skin: i % 2 ? SKIN : TAN })); // prettier-ignore
    P.stroke(
      [
        [x + 0.02, 0.24],
        [x + 0.17, 0.13],
        [x + 0.28, -0.2],
      ],
      '#5a3a22',
      0.02,
      true,
    );
    P.dot(x + 0.31, -0.27, 0.035, 0.09, '#7a5232', INK, 0.006, 0.28);
  }
  P.shape([[-l / 2 - 0.16, 0.34], [-l / 2, 0.02], [-l * 0.3, -0.13], [l * 0.3, -0.13], [l / 2, 0.02], [l / 2 + 0.2, 0.42], [l / 2 + 0.1, 0.16], [l * 0.3, 0.05], [-l * 0.3, 0.05]], '#7b2f1f', { w: 0.014 }); // prettier-ignore
  P.stroke(
    [
      [-l * 0.42, 0.0],
      [0, -0.045],
      [l * 0.42, 0.0],
    ],
    GOLD,
    0.02,
  );
  if (sail)
    P.shape(
      [
        [-0.5, 0.36],
        [-0.44, 0.72],
        [0, 0.84],
        [0.44, 0.72],
        [0.5, 0.36],
      ],
      '#b98f52',
    );
}
// the river: indigo with rows of small combed waves, and fish
function river(P, x0, x1, y0, y1) {
  P.c.fillStyle = '#5b7c98';
  P.c.beginPath();
  P.c.moveTo(x0, y0);
  P.c.lineTo(x1, y0);
  for (let x = x1; x >= x0; x -= 0.12) P.c.lineTo(x, y1 + 0.03 * sin(x * 5));
  P.c.fill();
  for (let y = y0 + 0.05, j = 0; y < y1 - 0.02; y += 0.085, j++) for (let x = x0 + (j % 2) * 0.11; x < x1; x += 0.22) P.stroke([[x, y], [x + 0.05, y + 0.035], [x + 0.11, y + 0.01], [x + 0.16, y + 0.035], [x + 0.21, y]], j % 3 ? '#a9bfc6' : '#34506f', 0.007, true); // prettier-ignore
  for (let i = 0; i < (x1 - x0) * 0.9; i++) {
    const x = x0 + 0.2 + r() * (x1 - x0 - 0.4), y = y0 + 0.1 + r() * (y1 - y0) * 0.5; // prettier-ignore
    P.at(x, y, 1, (P) => { P.shape([[-0.1, 0], [-0.03, 0.04], [0.09, 0], [-0.03, -0.04]], pick([GOLD, ROSE, WHITE]), { w: 0.006 }); P.shape([[-0.08, 0], [-0.15, 0.04], [-0.15, -0.04]], RED, { soft: false, w: 0.005 }); P.dot(0.045, 0.008, 0.007); }, r() < 0.5 ? 1 : -1); // prettier-ignore
  }
}
function rocks(P, x0, x1, y) {
  for (let x = x0; x < x1; x += 0.3 + 0.24 * r()) {
    const w = 0.24 + 0.2 * r(), h = 0.13 + 0.18 * r(); // prettier-ignore
    P.shape([[x - w, y - 0.05], [x - w * 0.7, y + h * 0.7], [x - w * 0.1, y + h], [x + w * 0.6, y + h * 0.72], [x + w, y - 0.05]], pick(['#8a9298', '#a58c74', '#74858f']), { w: 0.01 }); // prettier-ignore
    P.stroke(
      [
        [x - w * 0.4, y + h * 0.2],
        [x - w * 0.1, y + h * 0.65],
        [x + w * 0.3, y + h * 0.5],
      ],
      WHITE,
      0.012,
    );
  }
}
function tufts(P, x0, x1, y0, y1, n) {
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), k = r(); // prettier-ignore
    for (let j = -2; j < 3; j++)
      P.stroke(
        [
          [x, y],
          [x + j * 0.014, y + 0.05],
          [x + j * 0.035, y + 0.075 + 0.02 * (j & 1)],
        ],
        GREEN,
        0.008,
      );
    if (k > 0.6)
      for (let j = 0; j < 4; j++)
        P.dot(x + 0.018 * cos(j * 1.6), y + 0.1 + 0.018 * sin(j * 1.6), 0.013, 0.013, k > 0.8 ? RED : WHITE);
  }
}
function cloud(P, x, y, s) {
  for (let i = 0; i < 4; i++) P.stroke([[x - s * (0.6 - i * 0.1), y + i * 0.07 * s], [x - s * 0.2, y + (0.12 + i * 0.07) * s], [x + s * 0.2, y + (0.03 + i * 0.07) * s], [x + s * (0.6 - i * 0.14), y + (0.08 + i * 0.07) * s]], i % 2 ? WHITE : SKY, 0.032 * s, false); // prettier-ignore
}
function bird(P, x, y, flip) {
  P.at(x, y, 1, (P) => { P.shape([[-0.12, 0], [0, 0.045], [0.08, 0.03], [0.11, 0.05], [0.09, 0], [0, -0.03]], WHITE, { w: 0.006 }); P.shape([[-0.03, 0.02], [-0.07, 0.15], [0.03, 0.1], [0.04, 0.02]], SKY, { w: 0.006 }); P.stroke([[0.1, 0.04], [0.15, 0.035]], RED, 0.012, true); }, flip); // prettier-ignore
}
function buffalo(P) {
  P.shape(
    [
      [-0.62, 0.72],
      [-0.5, 0.95],
      [0, 1.0],
      [0.4, 0.98],
      [0.5, 0.75],
      [0.42, 0.46],
      [-0.1, 0.38],
      [-0.55, 0.45],
    ],
    '#5d6670',
    { w: 0.013 },
  );
  for (const x of [-0.5, -0.3, 0.22, 0.4]) P.shape([[x - 0.07, 0.5], [x - 0.05, 0.05], [x - 0.07, 0], [x + 0.07, 0], [x + 0.05, 0.05], [x + 0.08, 0.5]], '#5d6670', { soft: false, w: 0.011 }); // prettier-ignore
  P.shape(
    [
      [0.4, 0.95],
      [0.6, 1.02],
      [0.78, 0.86],
      [0.88, 0.64],
      [0.78, 0.58],
      [0.6, 0.7],
      [0.44, 0.74],
    ],
    '#5d6670',
    { w: 0.012 },
  );
  P.shape(
    [
      [0.55, 0.98],
      [0.42, 1.12],
      [0.44, 1.32],
      [0.6, 1.38],
      [0.5, 1.24],
      [0.56, 1.1],
      [0.66, 0.98],
    ],
    '#c9bb9a',
    { w: 0.01 },
  );
  P.dot(0.66, 0.86, 0.016, 0.012, WHITE, INK, 0.007);
  P.stroke(
    [
      [-0.6, 0.85],
      [-0.75, 0.65],
      [-0.72, 0.42],
    ],
    '#3a4048',
    0.03,
  );
}
// the ground of a wall: uneven wash, a frieze of petals above, a dark band below
function ground(P, x0, w) {
  const { c } = P, G = c.createLinearGradient(0, 0, 0, HIGH); // prettier-ignore
  G.addColorStop(0, '#d9bf8c');
  G.addColorStop(0.45, PALE);
  G.addColorStop(1, '#cdd0bb');
  c.fillStyle = G;
  c.fillRect(x0, 0, w, HIGH);
  for (let i = 0; i < w * 26; i++) {
    c.globalAlpha = 0.05 + 0.05 * r();
    P.dot(x0 + r() * w, r() * HIGH, 0.1 + 0.4 * r(), 0.06 + 0.25 * r(), pick(['#b98f58', '#f2e6c8', '#a9b2a0', '#d4a878']));
  }
  c.globalAlpha = 1;
  P.shape(
    [
      [x0, 0],
      [x0 + w, 0],
      [x0 + w, 0.36],
      [x0, 0.36],
    ],
    '#7c2b1e',
    { soft: false, line: null },
  );
  for (let x = x0 + 0.12; x < x0 + w; x += 0.24) { P.shape([[x - 0.09, 0.18], [x, 0.29], [x + 0.09, 0.18], [x, 0.07]], GOLD, { soft: false, w: 0.007 }); P.dot(x, 0.18, 0.03, 0.03, DARK); } // prettier-ignore
  P.stroke(
    [
      [x0, 0.37],
      [x0 + w, 0.37],
    ],
    GOLD,
    0.03,
    true,
  );
  P.shape(
    [
      [x0, HIGH - 0.26],
      [x0 + w, HIGH - 0.26],
      [x0 + w, HIGH],
      [x0, HIGH],
    ],
    BLUE,
    { soft: false, line: null },
  );
  for (let x = x0; x < x0 + w; x += 0.2) P.shape([[x, HIGH - 0.26], [x + 0.2, HIGH - 0.26], [x + 0.1, HIGH - 0.44]], x * 5 - Math.floor((x * 5) / 2) * 2 < 1 ? RED : GOLD, { soft: false, w: 0.007 }); // prettier-ignore
  for (let x = x0 + 0.1; x < x0 + w; x += 0.2) for (let j = 0; j < 6; j++) P.dot(x + 0.035 * cos(j * 1.05), HIGH - 0.13 + 0.035 * sin(j * 1.05), 0.02, 0.02, j ? WHITE : GOLD); // prettier-ignore
}
/** a border of flowers round a door or a window: x its middle, y its foot, w by h */
function around(P, x, y, w, h) {
  const a = w / 2 + 0.09;
  for (const s of [-1, 1])
    P.stroke(
      [
        [x + s * a, max(0.36, y - 0.1)],
        [x + s * a, y + h + 0.09],
      ],
      RED,
      0.16,
      true,
    );
  P.stroke(
    [
      [x - a - 0.08, y + h + 0.09],
      [x + a + 0.08, y + h + 0.09],
    ],
    RED,
    0.16,
    true,
  );
  if (y > 0.4)
    P.stroke(
      [
        [x - a - 0.08, y - 0.09],
        [x + a + 0.08, y - 0.09],
      ],
      RED,
      0.16,
      true,
    );
  const dots = [];
  for (let v = max(0.5, y); v < y + h; v += 0.17) dots.push([x - a, v], [x + a, v]);
  for (let u = x - a; u <= x + a + 0.01; u += (2 * a) / Math.round((2 * a) / 0.17))
    dots.push([u, y + h + 0.09], ...(y > 0.4 ? [[u, y - 0.09]] : []));
  for (const [u, v] of dots)
    for (let j = 0; j < 5; j++) P.dot(u + 0.036 * cos(j * 1.57), v + 0.036 * sin(j * 1.57), 0.024, 0.024, j < 4 ? GOLD : DARK);
}
const DOOR = [1.7, 2.9], WINDOW = [1, 1.35, 1.15]; // prettier-ignore
/** paints both strips on a canvas, a scene at a time: the page has other things to do between them */
export function* paint(canvas) {
  const c = canvas.getContext('2d');
  if (!c.createLinearGradient?.(0, 0, 0, 1)) return; // no canvas here, only a test
  const S = canvas.width / LONG, row = canvas.height / 2; // prettier-ignore
  const strip = function* (k, f) {
    c.save();
    c.beginPath();
    c.rect(0, k * row, canvas.width, row);
    c.clip();
    c.translate(0, (k + 1) * row);
    c.scale(S, -row / HIGH);
    yield* f(pen(c));
    c.restore();
  };
  // ---- the ends of the long arms, and their sides ----
  yield* strip(0, function* (P) {
    seed = 41;
    // 0 .. 7.8: whispering, and across the door those who wait
    ground(P, 0, 7.8);
    cloud(P, 1.2, 3.2, 1);
    cloud(P, 6.6, 3.25, 0.9);
    P.at(0.42, 0.42, 1, (P) => tree(P, 2.5, { fruit: RED }));
    tufts(P, 0.1, 2.9, 0.42, 0.75, 16);
    yield;
    P.at(1.75, 0.44, 1.42, whisper);
    yield;
    P.at(3.9, 3.12, 0.9, (P) => { for (const s of [-1, 1]) P.at(s * 0.45, 0, 1, (P) => bird(P, 0, 0, s)); }); // prettier-ignore
    P.at(5.45, 0.44, 1.18, (P) => woman(P, { k: 0, arms: 'carry', flower: RED }));
    P.at(6.25, 0.44, 1.18, (P) => woman(P, { k: 2, arms: 'reach', flower: WHITE }), -1);
    yield;
    P.at(7.2, 0.42, 1, (P) => tree(P, 2.6, { leaf: '#4d6a5a', light: '#86a58c' }));
    tufts(P, 5, 7.7, 0.42, 0.7, 14);
    around(P, 3.9, 0, ...DOOR);
    yield;
    // 7.8 .. 13.5: a town by the river
    ground(P, 7.8, 5.7);
    river(P, 7.8, 13.5, 0.38, 1.02);
    P.at(9.25, 0.86, 0.92, (P) => boat(P, 2.3, { rowers: 5 }));
    P.at(12.3, 0.84, 0.9, (P) => boat(P, 1.7, { rowers: 3, sail: true }), -1);
    yield;
    rocks(P, 7.9, 13.4, 1.42);
    P.at(8.8, 1.52, 1, (P) => hall(P, 1.35, 1.75, { tiers: 2, windows: 2 }));
    P.at(12.55, 1.52, 1, (P) => hall(P, 1.25, 1.65, { roof: '#506a86', tiers: 2, windows: 2 }));
    P.at(9.75, 1.48, 0.8, (P) => tree(P, 2, {}));
    P.at(11.62, 1.48, 0.8, (P) => tree(P, 2.1, { fruit: GOLD }));
    cloud(P, 10.6, 3.1, 0.9);
    around(P, 10.65, WINDOW[2], WINDOW[0], WINDOW[1]);
    yield;
    // 13.5 .. 17.4: music
    ground(P, 13.5, 3.9);
    tufts(P, 13.6, 17.3, 0.42, 0.7, 18);
    P.at(14.25, 0.44, 1.2, (P) => { man(P, { cloth: BLUE, band: WHITE, arms: 'play' }); P.dot(0.02, 0.98, 0.13, 0.16, '#8a5a30', INK, 0.012); P.dot(0.02, 0.98, 0.05, 0.06, DARK); P.stroke([[0.08, 1.08], [0.26, 1.4], [0.31, 1.52]], '#5a3a20', 0.036, true); arm(P, [0.18, 1.3], [0.33, 1.13], [0.25, 1.36], 2.1, TAN, 0.085, false); arm(P, [-0.17, 1.3], [-0.27, 1.02], [-0.03, 0.98], 0.1, TAN, 0.085, false); }); // prettier-ignore
    P.at(16.72, 0.44, 1.2, (P) => woman(P, { k: 3, arms: 'fold', flower: ROSE }), -1);
    P.at(15.45, 2.72, 0.5, (P) => { hall(P, 1.7, 1.6, { tiers: 1, windows: 3 }); }); // prettier-ignore
    cloud(P, 14.2, 3.25, 0.7);
    around(P, 15.45, WINDOW[2], WINDOW[0], WINDOW[1]);
  });
  yield;
  // ---- the ends of the short arms, and their sides ----
  yield* strip(1, function* (P) {
    seed = 97;
    // 0 .. 7.8: weaving and coming home
    ground(P, 0, 7.8);
    tufts(P, 0.1, 2.9, 0.42, 0.7, 12);
    cloud(P, 1.5, 3.25, 0.9);
    cloud(P, 6.2, 3.2, 1.1);
    P.at(0.72, 0.44, 1.22, (P) => woman(P, { k: 1, arms: 'reach', flower: RED }));
    // the loom, its warp and what is woven
    P.at(1.95, 0.44, 1.2, (P) => { for (const x of [-0.45, 0.55]) P.shape([[x - 0.04, 0], [x + 0.04, 0], [x + 0.04, 1.5], [x - 0.04, 1.5]], '#6d4a30', { soft: false }); P.stroke([[-0.6, 1.46], [0.7, 1.46]], '#6d4a30', 0.07, true); P.shape([[-0.41, 0.66], [0.51, 0.72], [0.51, 0.92], [-0.41, 0.86]], RED, { soft: false }); for (let i = 0; i < 9; i++) P.stroke([[-0.36 + i * 0.1, 0.68], [-0.36 + i * 0.1, 0.88]], [GOLD, WHITE, DARK][i % 3], 0.026, true); for (let i = 0; i < 16; i++) P.stroke([[-0.4 + i * 0.06, 0.9], [-0.36 + i * 0.055, 1.44]], WHITE, 0.007, true); }); // prettier-ignore
    P.at(5.55, 0.44, 1.05, buffalo);
    P.at(6.95, 0.44, 1.18, (P) => man(P, { cloth: GOLD, band: BLUE }), -1);
    tufts(P, 5, 7.7, 0.42, 0.62, 12);
    P.at(5.35, 1.98, 0.62, (P) => tree(P, 1.9, {}));
    P.at(5.95, 2.02, 0.5, (P) => tree(P, 1.8, { leaf: '#4d6a5a', light: '#86a58c' }));
    P.at(3.9, 3.1, 0.8, (P) => { for (const s of [-1, 1]) P.at(s * 0.5, 0, 1, (P) => bird(P, 0, 0, -s)); }); // prettier-ignore
    around(P, 3.9, 0, ...DOOR);
    yield;
    // 7.8 .. 13.5: a procession with offerings
    ground(P, 7.8, 5.7);
    tufts(P, 7.9, 13.4, 0.42, 0.62, 20);
    P.at(8.35, 0.44, 1.12, (P) => woman(P, { k: 0, arms: 'carry', flower: WHITE }));
    P.at(9.25, 0.44, 1.16, (P) => woman(P, { k: 3, arms: 'carry', flower: RED }));
    P.at(12.1, 0.44, 1.14, (P) => woman(P, { k: 2, arms: 'carry', flower: GOLD }));
    P.at(12.98, 0.44, 1.1, (P) => man(P, { cloth: RED, band: WHITE }));
    P.at(10.65, 2.68, 0.55, (P) => hall(P, 2, 1.7, { tiers: 1, windows: 3 }));
    cloud(P, 8.7, 3.3, 0.8);
    cloud(P, 12.4, 3.25, 0.9);
    around(P, 10.65, WINDOW[2], WINDOW[0], WINDOW[1]);
    yield;
    // 13.5 .. 17.4: the river again, a wood beyond it
    ground(P, 13.5, 3.9);
    river(P, 13.5, 17.4, 0.38, 0.98);
    P.at(15.45, 0.84, 0.86, (P) => boat(P, 2.6, { rowers: 6 }));
    rocks(P, 13.6, 17.3, 1.36);
    P.at(14.1, 1.44, 0.9, (P) => tree(P, 2.1, { fruit: ROSE }));
    P.at(16.8, 1.44, 0.95, (P) => tree(P, 2.1, { leaf: '#4d6a5a', light: '#86a58c' }));
    for (const [x, y, s] of [[15, 3.2, 1], [15.6, 3.35, 1], [16.1, 3.15, 1]]) bird(P, x, y, s); // prettier-ignore
    around(P, 15.45, WINDOW[2], WINDOW[0], WINDOW[1]);
  });
}

const own = { uMural: { value: null }, uShown: { value: 0 } };
/** The look of the inner walls: which strip lies on which wall follows from where the wall stands and where it faces. a: half the width of an arm
 *  inside, A: the same outside, n and e: the reach of the arms, f: the floor. The lime under the colours is uneven, has fine cracks and has lost flakes */
export const skin = ({ a, A, n, e, f }) => ({
  glsl: `#define MURAL ${M.mural}\nuniform sampler2D uMural;\nuniform float uShown;`,
  main: `
  if (id == MURAL && uShown > .5) {
    vec3 L = N;
    vec2 q = vL.xz, away = -vec2(abs(L.x) > .5 ? sign(L.x) : 0., abs(L.z) > .5 ? sign(L.z) : 0.), right = vec2(-away.y, away.x);
    bool long_ = abs(q.y) > ${(A - 0.35).toFixed(2)}; // in an arm that runs along z
    float s, row;
    if (abs(dot(q, away)) > ${(a + 0.7).toFixed(2)}) { s = 3.9 + dot(q, right); row = long_ ? 0. : 1.; }
    else {
      vec2 mid = long_ ? vec2(0., sign(q.y) * ${((A + n) / 2).toFixed(3)}) : vec2(sign(q.x) * ${((A + e) / 2).toFixed(3)}, 0.);
      s = (long_ ? 10.65 : 15.45) + dot(q - mid, right);
      row = step(0., q.x * q.y);
    }
    vec2 st = vec2(s / ${LONG.toFixed(1)}, (clamp((vL.y - ${f.toFixed(2)}) / ${HIGH.toFixed(2)}, .001, .999) + 1. - row) * .5);
    vec3 t = texture2D(uMural, st + (n4.rg - .5) * .0002).rgb;
    t = t * t * (t * .3 + .7);
    // the pigment has worn unevenly, dust lies on it, and where the lime has come off a paler patch shows
    float dust = n2.g * .6 + n1.r * .4, off = smoothstep(.745, .757, n4.g * .62 + n2.r * .38 + .02 * grit), crack = 1. - smoothstep(.0, .012 + px * 2., abs(n4.b - .5 + (n2.b - .5) * .4));
    t = mix(t, vec3(dot(t, vec3(.3, .5, .2))) * vec3(1.12, 1., .8), .12 + .3 * smoothstep(.45, .7, dust));
    alb = t * (.86 + .24 * n4.r + .22 * grit) * vC.rgb;
    alb = mix(alb, vec3(.62, .54, .42) * (.9 + .3 * grit), off * .9);
    alb *= 1. - .22 * crack * smoothstep(.5, .62, n1.g);
    slope = (n4.gb - .5) * .05;
    ro = .9;
    ao = mix(ao, 1., .7); // light from four doors and as many windows as walls comes back from pale lime
    alb *= 1.25;
  }`,
  uniforms: own,
});
/** paints them when somebody comes near, a strip at a time, and gives the picture back when they have left */
export function painted(P) {
  let step = 0, canvas = null, busy = false, work = null; // prettier-ignore
  P.tick((dt, eye) => {
    const d = hypot(eye.x, eye.z);
    if (d > 110 && step === 3) {
      own.uMural.value?.dispose();
      own.uMural.value = null;
      own.uShown.value = step = 0;
    }
    if (d > 60 || step === 3 || busy) return;
    if (step < 2) {
      canvas ??= Object.assign(
        document.createElement('canvas'),
        matchMedia('(pointer:coarse)').matches ? { width: 2048, height: 954 } : { width: 4096, height: 1908 },
      );
      work ??= paint(canvas);
      if (work.next().done) (work = null), (step = 2); // prettier-ignore
      return;
    }
    busy = true;
    import('three').then((T) => {
      const t = new T.CanvasTexture(canvas);
      t.minFilter = T.LinearMipmapLinearFilter;
      t.anisotropy = 8;
      own.uMural.value = t;
      own.uShown.value = 1;
      t.onUpdate = () => canvas && ((canvas.width = canvas.height = 0), (canvas = null));
      step = 3;
      busy = false;
    });
  });
}

// The bodhi tree that holds a stone head in its roots: a trunk that is nothing but roots grown together, which part round the head, close over its
// edges and run out over the ground. Every root is drawn by itself; they lie half sunk in a core that shows between them.
import { head } from '../kit/figures.js';
import { bump, dice, lerp, noise } from './worn.js';
const { hypot, sin, cos, exp, PI, abs, sqrt, sign, max, min } = Math;
/** where the head lies: x, y of its chin, z, height, lean */
export const HEAD = { x: -0.42, y: 0.17, z: 0.42, h: 0.88, lean: -9, roll: 5 };
const C = [0.05, -0.62], // middle of the trunk
  FACE = [HEAD.x + 0.01, HEAD.y + 0.37, 0.3, 0.42], // the gap the face looks out of: x, y, half width, half height
  TOP = 4.3;
const girth = (a, y) => 0.5 + 0.1 * exp(-y / 2.4) + 0.62 * exp(-max(y, 0) / 0.42) * (1 + 0.3 * sin(a * 5 + 1)) + 0.05 * sin(a * 3 + y * 1.3) + 0.03 * sin(a * 7 - y * 2.1); // prettier-ignore
const near = (x, y) => hypot((x - FACE[0]) / FACE[2], (y - FACE[1]) / FACE[3]);
/** a root down the trunk from the angle a (0: the front) and the height y0, then l metres over the ground */
function strand(r, a, y0, w, l) {
  const P = [], n = 15, wave = r() * 6, drift = (r() - 0.5) * 1.1, f = 1.1 + r(); // prettier-ignore
  let side = 0;
  const out = 0.3 + 0.1 * r();
  const at = (s) => {
    const y = y0 * (1 - s) ** 1.12, b = a + drift * s + 0.1 * sin(wave + s * 8 * f), R = girth(b, y) + w * 0.15 - 0.06 * (1 - bump(0, 0.2, s)); // prettier-ignore
    return [C[0] + sin(b) * R, y, C[1] + cos(b) * R, w * lerp(0.7, 1.12, s) * (1 + 0.16 * sin(wave * 3 + s * 17)) * bump(-0.1, 0.16, s)]; // it grows out of the trunk
  };
  if (cos(a) > 0) {
    // which way round the face
    let best = 9;
    for (let i = 0; i <= n; i++) { const p = at(i / n), d = near(p[0], p[1]); if (d < best) ((best = d), (side = p[0] < FACE[0] ? -1 : 1)); } // prettier-ignore
  }
  for (let i = 0; i <= n; i++) {
    const p = at(i / n), d = near(p[0], p[1]); // prettier-ignore
    if (side && p[2] > -0.3 && d < 1.7) {
      const e = 1.04 + (d / 1.7) * 0.66 + (w / FACE[2]) * 1.15, x = max(0.12, (side * (p[0] - FACE[0])) / FACE[2]), y = (p[1] - FACE[1]) / FACE[3], k = e / hypot(x, y); // prettier-ignore
      p[0] = FACE[0] + side * x * k * FACE[2];
      p[1] = max(0.02, FACE[1] + y * k * FACE[3]);
      p[2] = lerp(max(p[2], out), p[2], bump(1.25, 1.7, d));
    }
    P.push(p);
  }
  // and on over the ground until it dives into it
  let [x, , z] = P[n], b = Math.atan2(z - C[1], x - C[0]) + (r() - 0.5) * 0.5; // prettier-ignore
  const m = 6;
  for (let i = 1; i <= m; i++) {
    b += (r() - 0.5) * 0.7;
    x += (cos(b) * l) / m;
    z += (sin(b) * l) / m;
    P.push([x, 0.035 * (1 - i / m) - 0.1 * (i / m) ** 3 + 0.02 * sin(wave + i * 2), z, w * lerp(1.05, 0.3, i / m)]);
  }
  // no corners: wood grows round things
  for (let k = 0; k < 2; k++) for (let i = 1, b = P[0]; i < P.length - 1; i++) { const a = b; b = P[i]; P[i] = b.map((v, j) => v * 0.5 + (a[j] + P[i + 1][j]) * 0.25); } // prettier-ignore
  return P;
}
/** the trunk with its roots; the limbs at its top reach into the crown of the tree of the world planted on the same spot */
export function* bodhiRoots(g, seed = 4) {
  const r = dice(seed), [X, Y] = FACE; // prettier-ignore
  g.ink('bark', 0x8f8070, { age: 0.35, glow: 0.12 });
  // the core, drawn back behind the head
  g.sheet((u, v) => { const a = (u * 2 - 1) * PI, y = -0.1 + (TOP + 0.1) * v ** 1.35, R = (girth(a, y) - 0.05) * (1 - 0.8 * bump(3.3, TOP, y)), x = C[0] + sin(a) * R; let z = C[1] + cos(a) * R; if (z > -0.2 && near(x, y) < 1.5) z = min(z, lerp(HEAD.z - 0.24, z, bump(0.9, 1.5, near(x, y)))); return [x, y, z]; }, 30, 20, { U: (u, v) => [u * 4.4, v * 4.4], ao: () => 0.5 }); // prettier-ignore
  yield;
  // thick ones first, then thin ones laid over them; all round, more of them in front
  const fine = g.level > 1 && !g.thrift, n = [12, 40, fine ? 62 : 40][g.level]; // prettier-ignore
  for (let i = 0; i < n; i++) {
    const thick = i % 5 === 0, t = (i * 0.618034 + r() * 0.03) % 1, q = t * 2 - 1, a = q * PI * (0.55 + 0.45 * abs(q)); // prettier-ignore
    const w = thick ? 0.09 + 0.06 * r() : 0.022 + 0.045 * r() ** 1.5, y0 = thick ? 2.6 + 1.7 * r() : 0.9 + 3 * r();
    g.tube(strand(r, a, y0, w, thick ? 0.9 + 1.5 * r() : 0.35 + 1.1 * r()), thick ? (fine ? 9 : 7) : 4, { smooth: g.level > 1 && thick ? 3 : 0, caps: false }); // prettier-ignore
    if (i % 8 === 7) yield;
  }
  // those that hold the face itself: a thick one down one side, thin ones down the other, some crossing under the chin
  const hold = [
    [[0.55, 1.5, -0.12, 0.1], [0.24, 0.98, 0.16, 0.1], [-0.05, 0.62, 0.31, 0.095], [-0.25, 0.4, 0.4, 0.09], [-0.345, 0.08, 0.45, 0.088], [-0.31, -0.22, 0.5, 0.085], [-0.14, -0.41, 0.58, 0.075], [0.14, -0.5, 0.7, 0.06], [0.5, -0.56, 0.95, 0.04], [0.9, -0.66, 1.2, 0.02]],
    [[0.66, 1.25, -0.1, 0.07], [0.42, 0.75, 0.16, 0.062], [0.29, 0.42, 0.34, 0.055], [0.31, 0.12, 0.42, 0.058], [0.33, -0.16, 0.46, 0.06], [0.2, -0.37, 0.55, 0.055], [-0.08, -0.47, 0.66, 0.045], [-0.5, -0.53, 0.86, 0.035], [-1, -0.66, 1.05, 0.02]],
    [[-0.1, 1.5, -0.2, 0.08], [-0.3, 0.95, 0.06, 0.075], [-0.42, 0.45, 0.28, 0.07], [-0.47, 0.05, 0.36, 0.072], [-0.5, -0.3, 0.44, 0.07], [-0.66, -0.5, 0.7, 0.05], [-0.9, -0.64, 1, 0.03]],
    [[0.3, 1.0, 0.05, 0.03], [0.12, 0.62, 0.32, 0.028], [-0.12, 0.47, 0.42, 0.026], [-0.27, 0.22, 0.46, 0.024], [-0.26, -0.08, 0.52, 0.022], [-0.22, -0.3, 0.56, 0.02]],
    [[0.5, 0.6, 0.1, 0.04], [0.4, 0.3, 0.34, 0.04], [0.27, 0.0, 0.46, 0.034], [0.28, -0.28, 0.5, 0.036], [0.5, -0.5, 0.7, 0.03], [0.8, -0.62, 0.95, 0.015]],
  ]; // prettier-ignore
  for (const L of hold) g.tube(L.map(([x, y, z, w]) => [X + x * 1.12, max(-0.08, Y + y * 1.06), z + 0.03, w * 0.8]), 7, { smooth: g.level ? 3 : 1, caps: false }); // prettier-ignore
  yield;
  // the limbs that carry the crown
  // (the stem of the world's tree goes up between them and is darker: the same bark round it, until the leaves hide it)
  g.ink('bark', 0x5e5042, { age: 0.35, glow: 0.08 });
  g.tube([[C[0], 2.4, C[1], 0.44], [C[0], TOP - 0.6, C[1] + 0.1, 0.46], [C[0], TOP + 0.8, C[1] + 0.2, 0.45], [C[0], TOP + 2.6, C[1] + 0.36, 0.4], [C[0], TOP + 4.6, C[1] + 0.5, 0.32], [C[0], TOP + 6, C[1] + 0.55, 0.18]], g.level ? 10 : 6, { smooth: g.level ? 2 : 0, caps: false }); // prettier-ignore
  g.ink('bark', 0x7c6e60, { age: 0.35, glow: 0.1 });
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.4, l = 2.4 + 1.6 * r(), h = 2.6 + 1.6 * r(); // prettier-ignore
    g.tube([[C[0], 2.4, C[1], 0.4], [C[0] + cos(a) * 0.26, 3.7, C[1] + sin(a) * 0.26, 0.38], [C[0] + cos(a) * l * 0.4, TOP + h * 0.42, C[1] + sin(a) * l * 0.4, 0.21], [C[0] + cos(a + 0.2) * l, TOP + h, C[1] + sin(a + 0.2) * l, 0.09], [C[0] + cos(a + 0.1) * l * 1.5, TOP + h * 1.3, C[1] + sin(a + 0.1) * l * 1.5, 0.03]], 8, { smooth: 2, caps: false }); // prettier-ignore
    // roots of the air that have not reached the ground
    if (g.level) for (let k = 0; k < 3; k++) { const q = 0.4 + 0.25 * k, x = C[0] + cos(a) * l * q, z = C[1] + sin(a) * l * q, y = TOP + h * q; g.tube([[x, y, z, 0.018], [x + 0.05, y - 0.8, z, 0.014], [x, y - 1.5 - r(), z + 0.04, 0.003]], 4, { caps: false }); } // prettier-ignore
  }
}
/** the head of a stone Buddha that lies in them */
export function headInRoots(g) {
  const { x, y, z, h, lean, roll } = HEAD;
  g.push().move(x, y, z).turn(3).tilt(lean).roll(roll);
  // near by it has its whole face at once: the finest models are made after all others, and until then a smooth egg would lie here
  const { level, small } = g;
  if (level === 1) ((g.level = 2), (g.small = 0));
  head(g, h, { ink: stone(0xa39a8a, 0x8f8778), manner: 'ayutthaya', flame: 0 });
  g.level = level;
  g.small = small;
  g.pop();
}
/** one piece of weathered stone, for heads and images: skin.js knows how it looks. For head() and buddha() */
export const stone = (skin = 0x9a8d7b, hair = 0x857a6a, age = 0.6) => (g, what) =>
  g.ink('concrete', what === 'hair' ? hair : what === 'eye' ? 0x8b8172 : what === 'pupil' ? 0x7a7062 : skin, { age, glow: 0.08 });

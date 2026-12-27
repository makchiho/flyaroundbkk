// What both halls wear: the gilt fan with its row of parasols in the middle of the ridge, the small birds along it, and the white and gold
// figures on their pedestals.
import { square } from '../kit/outline.js';
const { sin, cos, PI, abs, atan2, hypot } = Math;
export const gilt = (g, o) => g.ink('gold', undefined, { age: 0.12, glow: 0.8, ...o }),
  white = (g, o) => g.ink('wash', 0xfbf8f0, { age: 0.05, glow: 0.9, ...o });
// a small spire: a bulb, rings that grow smaller, a needle
export const spirelet = (g, h, r = h * 0.075) =>
  g.round([[r * 0.8, 0], [r * 1.25, h * 0.06], [r * 0.6, h * 0.16], [r, h * 0.22], [r * 0.5, h * 0.32], [r * 0.8, h * 0.38], [r * 0.34, h * 0.5], [r * 0.55, h * 0.55], [r * 0.16, h * 0.7], [0, h]], g.sides(10, 5)); // prettier-ignore
/** In the middle of a ridge at height y: a scalloped cloth of gold over both slopes, l long and d down them, and seven to nine spires, the tallest h high.
 *  slope: [out, down] of the roof just under the ridge */
export function crest(g, y, z, { l = 3.4, d = 1.5, h = 2.2, n = 9, slope = [1, 1] } = {}) {
  const s = hypot(...slope), [c, e] = [slope[0] / s, slope[1] / s]; // prettier-ignore
  g.both((g) => {
    const at = (t, k) => [k * c + e * 0.12, y + 0.1 - k * e + c * 0.12, z + t];
    // five lobes that hang lower towards the middle
    const m = 10, low = (t) => d * (1 - abs(t) * 0.86) + 0.1 * abs(sin(t * PI * 2.5)); // prettier-ignore
    g.ink('kanok', undefined, { age: 0.1, glow: 0.9 });
    for (let i = 0; i < m; i++) {
      const a = (i / m) * 2 - 1, b = ((i + 1) / m) * 2 - 1; // prettier-ignore
      g.quad(at((b * l) / 2, low(b)), at((a * l) / 2, low(a)), at((a * l) / 2, -0.06), at((b * l) / 2, -0.06), { E: false });
    }
    if (g.fine) gilt(g).tube(Array.from({ length: 13 }, (_, i) => [...at((((i / 6) - 1) * l) / 2, low(i / 6 - 1)), 0.045]), 5); // prettier-ignore
  });
  gilt(g).box(0, y + 0.08, z, 0.26, 0.24, l + 0.2, { top: [0.6, 1] });
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * 2 - 1, k = h * (1 - 0.52 * abs(t)); // prettier-ignore
    g.at(0, y + 0.28, z + t * l * 0.42, 0, 1, (g) => {
      spirelet(g, k);
      if (g.fine) for (const q of [0.38, 0.55]) g.round([[k * 0.09 * (1.2 - q), k * q], [k * 0.05, k * (q + 0.05)], [0.01, k * (q + 0.06)]], 10); // prettier-ignore
    });
  }
  // a bird that rides up to it from either side
  if (g.fine) for (const s of [1, -1]) g.at(0, y + 0.1, z + s * (l / 2 + 0.35), s > 0 ? 180 : 0, 1, (g) => bird(g, 0.7)); // prettier-ignore
}
/** a small bird of gilt clay on the ridge, looking to +z */
export function bird(g, h) {
  gilt(g).tube([[0, 0.2, -0.5, 0.02], [0, 0.42, -0.28, 0.1], [0, 0.36, 0, 0.18], [0, 0.55, 0.2, 0.1], [0, 0.85, 0.2, 0.085], [0, 0.84, 0.36, 0.01]].map((p) => p.map((q) => q * h)), g.sides(7, 4), { smooth: g.close ? 2 : 1 }); // prettier-ignore
  if (g.fine) g.tube([[0, 0.3, -0.4, 0.05], [0, 0.66, -0.62, 0.07], [0, 0.95, -0.5, 0]].map((p) => p.map((q) => q * h)), 5, { flat: 0.4 }).tube([[0, -0.02, 0, 0.1 ], [0, 0.25, 0, 0.06]].map((p) => p.map((q) => q * h)), 6); // prettier-ignore
}
/** a white pedestal with a gilt band, h high and w wide */
export function pedestal(g, h, w) {
  const s = w * 0.12;
  white(g).courses(square(w), [[s, 0], [s, h * 0.14], [s * 0.3, h * 0.24], [-s * 0.4, h * 0.32], [-s * 0.4, h * 0.72], [s * 0.3, h * 0.8], [s, h * 0.88], [s, h]]); // prettier-ignore
  if (g.fine) gilt(g).box(0, h * 0.8, 0, w * 1.12, h * 0.035, w * 1.12, { under: true });
}
/** A deva that stands with folded hands, h high: white, in a tall crown, jewels and flying sashes of gold */
export function deva(g, h) {
  g.figure(() => {
    g.push().size(h);
    const n = g.sides(12, 6), at = (a) => [sin(a), cos(a)]; // prettier-ignore
    void at;
    gilt(g).round(
      [
        [0.13, 0],
        [0.13, 0.025],
        [0.09, 0.04],
      ],
      n,
    );
    white(g);
    g.both((g) => g.ball(0.04, 0.055, 0.035, 0.032, 0.022, 0.06, 6).tube([[0.04, 0.05, 0, 0.028], [0.045, 0.2, 0, 0.042]], 6)); // prettier-ignore
    // the skirt, drawn in below and again at the waist; breast, neck, head
    g.round([[0.09, 0.13], [0.1, 0.16], [0.095, 0.3], [0.108, 0.42], [0.078, 0.5], [0.088, 0.58], [0.108, 0.655], [0.085, 0.695], [0.034, 0.715], [0.032, 0.745]], n, { sz: 0.66 }); // prettier-ignore
    g.ball(0, 0.79, 0.008, 0.047, 0.056, 0.05, g.sides(10, 6));
    g.both((g) => g.tube([[0.105, 0.655, 0, 0.032], [0.142, 0.545, 0.015, 0.026], [0.09, 0.53, 0.08, 0.021], [0.012, 0.605, 0.1, 0.016]], 6, { smooth: g.close ? 2 : 1 })); // prettier-ignore
    if (g.shows(0.12)) {
      gilt(g);
      // hem, belt and its tail, collar, bracelets
      g.round([[0.094, 0.128], [0.112, 0.15], [0.1, 0.172]], n, { sz: 0.7 }).round([[0.084, 0.485], [0.094, 0.5], [0.084, 0.518]], n, { sz: 0.7 }).round([[0.106, 0.64], [0.112, 0.655], [0.05, 0.715]], n, { sz: 0.72 }); // prettier-ignore
      g.tube(
        [
          [0, 0.5, 0.062, 0.024],
          [0, 0.3, 0.074, 0.028],
          [0, 0.14, 0.078, 0.018],
        ],
        4,
        { flat: 0.4 },
      );
      g.both((g) => {
        // three sashes to a side that fly out and curl
        for (const [y, r] of [[0.46, 0.1], [0.34, 0.12], [0.22, 0.1]]) g.tube([[0.085, y, 0.01, 0.016], [0.1 + r * 0.6, y - 0.06, 0.01, 0.02], [0.1 + r, y - 0.05, 0.01, 0.012], [0.1 + r * 1.15, y + 0.01, 0.01, 0]], 5, { flat: 0.45, smooth: g.close ? 2 : 1 }); // prettier-ignore
        g.tube(
          [
            [0.12, 0.665, -0.005, 0.02],
            [0.155, 0.69, -0.005, 0.014],
            [0.16, 0.735, -0.005, 0],
          ],
          5,
          { flat: 0.6 },
        );
        g.ball(0.05, 0.785, 0, 0.012, 0.03, 0.014, 5);
      });
    }
    gilt(g).round([[0.05, 0.815], [0.06, 0.828], [0.052, 0.85], [0.044, 0.852], [0.048, 0.868], [0.032, 0.89], [0.034, 0.9], [0.018, 0.93], [0.012, 0.96], [0, 1]], n); // prettier-ignore
    g.pop();
  });
}
void atan2;
/** a clean white plinth round a hall w by l, h high: foot, waist with a carved band, lip; it hides the plain one within */
export function plinth(g, w, l, h, band = 'stucco') {
  const P = square(w, l);
  white(g).courses(P, [[0.3, 0], [0.3, 0.22], [0.2, 0.34], [0.12, 0.42], [0.08, 0.46], [0.08, h - 0.4], [0.16, h - 0.32], [0.26, h - 0.2], [0.28, h - 0.18], [0.28, h - 0.01]]); // prettier-ignore
  if (!g.fine) return;
  g.ink(band, band === 'stucco' ? 0xe4e2da : undefined, { age: 0.1 });
  for (const [a, x, z] of [[0, w, l], [90, l, w], [180, w, l], [270, l, w]]) g.push().turn(a).move(0, 0, z / 2 + 0.085).box(0, h * 0.42, 0, x, 0.3, 0.04, { no: 'xXZ' }).pop(); // prettier-ignore
}
/** an elephant cut out of gilt board, h high, walking to +x, on a wall at z = 0 */
export const beast = (g, h) =>
  g.push().size(h).ink('gold', undefined, { age: 0.1, glow: 0.8 }).plate([[-0.62, 0], [-0.42, 0], [-0.38, 0.36], [0.12, 0.36], [0.16, 0], [0.36, 0], [0.38, 0.5], [0.52, 0.42], [0.55, 0.12], [0.72, 0.1], [0.72, 0.26], [0.66, 0.6], [0.6, 0.86], [0.38, 0.98], [0.2, 0.86], [-0.2, 0.92], [-0.52, 0.8], [-0.66, 0.5]], 0, 0.05).pop(); // prettier-ignore

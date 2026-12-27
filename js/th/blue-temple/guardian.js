// A guardian of the Blue Temple: a deva the colour of turquoise who greets with folded hands, in a tall crown, with flames of gold at the shoulders
// and sashes that fly. An own model after the common type of temple guardians, not after the sculptures that stand there.
import { head } from '../kit/figures.js';
import { lotus, polygon, square } from '../kit/outline.js';
import { flame } from '../white-temple/flame.js';
const { sin, cos, PI } = Math;
const NEW = { age: 0.05, glow: 1 };
const skin = (g) => g.ink('glaze', 0x35b4b8, NEW),
  silk = (g) => g.ink('glaze', 0x0b6a86, NEW),
  gilt = (g) => g.ink('gold', undefined, { age: 0.08, glow: 1 }),
  ruby = (g) => g.ink('glaze', 0xc01838, NEW),
  violet = (g) => g.ink('glaze', 0x6a2fb0, NEW);
const tongue = (g, x, y, z, turn, roll, high, wide) => {
  g.push()
    .move(x, y, z)
    .turn(turn)
    .roll(roll)
    .size(wide, high, high * 0.22);
  flame(g);
  g.pop();
};
/** h: from its soles to the point of the crown; it looks to +z */
export function deva(g, h) {
  const f = g.fine, n = g.sides(20, 8); // prettier-ignore
  g.push().size(h);
  // feet with anklets, the skirt: narrow at the ankles, folded in front, its hem flying out to the sides
  skin(g).both((g) => g.tube([[0.036, 0.02, -0.03, 0.02], [0.038, 0.02, 0.02, 0.022], [0.042, 0.014, 0.07, 0.016], [0.042, 0.012, 0.085, 0]], 7).tube([[0.036, 0.02, -0.01, 0.02], [0.038, 0.11, 0, 0.026]], 8)); // prettier-ignore
  const SKIRT = [[0.07, 0.07], [0.088, 0.075], [0.082, 0.16], [0.09, 0.28], [0.1, 0.38], [0.094, 0.43], [0.074, 0.475]]; // prettier-ignore
  silk(g);
  if (!f) g.round(SKIRT, n, { sz: 0.74 });
  else {
    // folds that run down the cloth, deep at the hem and gone under the belt, and drawn towards the middle in front
    const at = (v) => { const p = v * (SKIRT.length - 1), i = Math.min(SKIRT.length - 2, p | 0), q = p - i; return SKIRT[i].map((a, k) => a + (SKIRT[i + 1][k] - a) * q); }; // prettier-ignore
    const fold = (a, y) => 0.075 * (1 - y / 0.52) * (Math.abs(sin(a * 9 + 1.2 * sin(a) * (0.5 - y))) * 2 - 1);
    g.sheet((u, v) => { const a = (u * 2 - 1) * PI, [q, y] = at(v), k = q * (1 + fold(a, y)); return [sin(a) * k, y, cos(a) * k * 0.74]; }, g.close ? 72 : 36, g.close ? 12 : 6); // prettier-ignore
    // a border of gold along the hem, in the folds
    gilt(g).sheet((u, v) => { const a = (u * 2 - 1) * PI, y = 0.074 + 0.026 * v, k = 0.0895 * (1 + fold(a, y)); return [sin(a) * k, y, cos(a) * k * 0.74]; }, g.close ? 72 : 36, 1); // prettier-ignore
  }
  // waist, breast, shoulders, neck
  skin(g).round([[0.07, 0.465], [0.064, 0.5], [0.074, 0.56], [0.094, 0.62], [0.096, 0.65], [0.072, 0.683], [0.034, 0.7], [0.029, 0.715], [0.03, 0.74]], n, { sz: 0.68 }); // prettier-ignore
  g.both((g) => {
    skin(g).tube([[0.088, 0.655, 0, 0.026], [0.118, 0.635, 0, 0.033], [0.138, 0.56, 0.002, 0.025], [0.142, 0.505, 0.014, 0.022], [0.108, 0.528, 0.07, 0.019], [0.052, 0.572, 0.108, 0.014], [0.03, 0.588, 0.116, 0.012]], g.sides(10, 6), { smooth: f ? 3 : 1 }); // prettier-ignore
    // the hands, palm to palm
    g.tube([[0.03, 0.588, 0.115, 0.013], [0.012, 0.612, 0.122, 0.02], [0.009, 0.645, 0.124, 0.018], [0.006, 0.685, 0.122, 0.004]], 8, { smooth: f ? 2 : 1, flat: 0.45, up: [1, 0, 0] }); // prettier-ignore
  });
  g.push().move(0, 0.722, 0.006);
  head(g, 0.118, { manner: 'ayutthaya', flame: 0, ink: (g, what) => (what === 'hair' ? gilt(g) : what === 'eye' ? g.ink('plain', 0x0a2030, NEW) : what === 'lip' ? g.ink('plain', 0x9c3a4a, NEW) : skin(g)) }); // prettier-ignore
  if (f) {
    // painted eyes: a dark rim above and below, the white between with its pupil, a brow of gold
    const k = 0.118 / 4.86, face = (x) => 1.47 + 0.19 * x - 0.53 * x * x + (x < 0.4 ? 0.02 : 0), E = Array.from({ length: 11 }, (_, i) => i / 10); // prettier-ignore
    g.push().size(k * 1.02, k, k);
    for (const s of [1, -1]) {
      const p = (q, t, o) => { const x = 0.25 + 0.86 * q; return [s * x, t, face(x) + o]; }; // prettier-ignore
      const up = (q) => 1.96 + 0.15 * sin(PI * q) + 0.05 * q, low = (q) => 1.95 - 0.12 * sin(PI * q) + 0.06 * q; // prettier-ignore
      g.ink('plain', 0xf2efe6, NEW).sheet((u, v) => { const q = s > 0 ? u : 1 - u; return p(q, low(q) + (up(q) - low(q)) * v, 0.05); }, 10, 2, { E: false }); // prettier-ignore
      g.ink('plain', 0x0c1c30, NEW);
      for (const [edge, w] of [[up, 0.034], [low, 0.02]]) g.tube(E.map((q) => [...p(q, edge(q), 0.055), 0.008 + w * sin(PI * q)]), 5); // prettier-ignore
      g.push().move(...p(0.5, 2, 0.075)).ball(0, 0, 0, 0.085, 0.1, 0.035, 12).pop(); // prettier-ignore
      gilt(g).tube(E.map((q) => [...p(q * 1.05, 2.42 + 0.2 * sin(PI * (0.15 + 0.75 * q)), 0.03), 0.012 + 0.04 * sin(PI * q)]), 5); // prettier-ignore
    }
    g.pop();
  }
  g.pop();
  gilt(g);
  // the crown: a band with leaves over the brow, tiers that grow narrower, a spire
  g.at(0, 0, -0.004, 0, 1, (g) => g.round([[0.05, 0.806], [0.056, 0.81], [0.054, 0.822], [0.05, 0.826], [0.053, 0.838], [0.04, 0.85], [0.043, 0.862], [0.03, 0.874], [0.032, 0.886], [0.02, 0.9], [0.021, 0.912], [0.011, 0.93], [0.007, 0.965], [0, 1]], n)); // prettier-ignore
  if (f) {
    for (let i = 0; i < 9; i++) { const a = (i - 4) * 32; g.push().turn(a); tongue(g, 0, 0.818, 0.05, 0, 0, i === 4 ? 0.055 : 0.036, 0.026); g.pop(); } // prettier-ignore
    const ring = (y, r, t, sz) => g.round([[r - t * 0.4, y - t], [r + t * 0.5, y - t * 0.6], [r + t * 0.8, y], [r + t * 0.5, y + t * 0.6], [r - t * 0.4, y + t]], n, { sz }); // prettier-ignore
    ring(0.47, 0.078, 0.014, 0.76);
    ring(0.085, 0.086, 0.012, 0.75);
    ring(0.6, 0.09, 0.006, 0.7);
    // the collar, and the panel that hangs from the belt
    g.round([[0.096, 0.636], [0.104, 0.645], [0.08, 0.684], [0.04, 0.703], [0.036, 0.7]], n, { sz: 0.74 }); // prettier-ignore
    g.tube(
      [
        [0, 0.655, 0.066, 0.02],
        [0, 0.625, 0.07, 0.016],
        [0, 0.6, 0.068, 0],
      ],
      6,
      { flat: 0.4 },
    );
    g.tube(
      [
        [0, 0.475, 0.058, 0.03],
        [0, 0.34, 0.076, 0.026],
        [0, 0.2, 0.068, 0.034],
        [0, 0.12, 0.074, 0],
      ],
      6,
      { flat: 0.3 },
    );
  }
  g.both((g) => {
    if (f) {
      gilt(g);
      for (const [x, y, z, r] of [[0.132, 0.588, 0, 0.032], [0.075, 0.554, 0.093, 0.021], [0.038, 0.07, 0, 0.03]]) g.ball(x, y, z, r, 0.008, r, 12); // prettier-ignore
      g.tube(
        [
          [0.053, 0.8, 0, 0.007],
          [0.062, 0.765, 0.004, 0.012],
          [0.058, 0.735, 0.01, 0],
        ],
        6,
      );
    }
    // flames at the shoulder, wing over wing, and the sashes from the hip
    for (const [y, r, l, i] of [[0.66, -38, 0.2, 0], [0.64, -66, 0.17, 1], [0.625, -98, 0.13, 0]]) (i ? violet : gilt)(g), tongue(g, 0.112, y, -0.03, 0, r, l, l * 0.6); // prettier-ignore
    for (const [y, r, l, i] of [[0.44, -112, 0.2, 0], [0.33, -106, 0.2, 1], [0.2, -100, 0.19, 0], [0.1, -88, 0.15, 1]]) (i ? violet : gilt)(g), tongue(g, 0.075, y, -0.01, 0, r, l, l * 0.5); // prettier-ignore
  });
  if (f) {
    // red stones in gold: on the brow, the collar, the belt and along the panel of cloth
    ruby(g)
      .ball(0, 0.834, 0.056, 0.008, 0.012, 0.006, 8)
      .ball(0, 0.474, 0.07, 0.016, 0.013, 0.008, 10)
      .ball(0, 0.64, 0.083, 0.01, 0.014, 0.007, 8);
    for (const y of [0.4, 0.32, 0.24]) g.ball(0, y, 0.088, 0.008, 0.013, 0.006, 8);
    g.both((g) => { for (const a of [22, 44, 68]) g.ball(sin((a * PI) / 180) * 0.1, 0.65, cos((a * PI) / 180) * 0.074, 0.007, 0.007, 0.006, 7).ball(sin((a * PI) / 180) * 0.088, 0.471, cos((a * PI) / 180) * 0.067, 0.007, 0.007, 0.006, 7); }); // prettier-ignore
    // bracelets, and a string of gold across the breast
    gilt(g).both((g) => g.ball(0.066, 0.563, 0.1, 0.019, 0.021, 0.017, 10).tube([[0.082, 0.645, 0.05, 0.004], [0.06, 0.59, 0.066, 0.005], [0, 0.545, 0.062, 0.005]], 5, { smooth: 2 })); // prettier-ignore
  }
  return g.pop();
}
/** on its pedestal, 5.6 m in all */
export function guardian(g) {
  g.ink('wash', 0x0e2a86, NEW).courses(square(1.7), [[0.22, 0], [0.22, 0.18], [0.08, 0.28], [0, 0.34], [0, 0.78], [0.08, 0.84], [0.2, 0.94], [0.2, 1.02]]); // prettier-ignore
  if (g.fine)
    gilt(g)
      .box(0, 0.18, 0, 2.18, 0.05, 2.18, { under: true })
      .ring(4, (g) => g.at(0, 0.56, 0.86, 0, 1, (g) => g.ball(0, 0, 0, 0.13, 0.13, 0.05, 14)));
  gilt(g).box(0, 1.02, 0, 1.8, 0.06, 1.8, { under: true }).push().move(0, 1.08, 0).courses(polygon(0.62, 20), lotus(0.3, 0.09)).pop(); // prettier-ignore
  g.at(0, 1.38, 0, 0, 1, (g) => deva(g, 4.2));
}

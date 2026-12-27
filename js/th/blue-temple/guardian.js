// A guardian of the Blue Temple: a deva the colour of turquoise who greets with folded hands, in a tall crown, with flames of gold at the shoulders
// and sashes that fly. An own model after the common type of temple guardians, not after the sculptures that stand there.
import { head } from '../kit/figures.js';
import { lotus, polygon, square } from '../kit/outline.js';
import { flame } from '../white-temple/flame.js';
const NEW = { age: 0.05, glow: 1 };
const skin = (g) => g.ink('glaze', 0x35b4b8, NEW),
  silk = (g) => g.ink('enamel', 0x0d7f8c, NEW),
  gilt = (g) => g.ink('gold', undefined, { age: 0.08, glow: 1 }),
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
  silk(g).round([[0.07, 0.07], [0.088, 0.075], [0.082, 0.16], [0.09, 0.28], [0.1, 0.38], [0.094, 0.43], [0.074, 0.475]], n, { sz: 0.74 }); // prettier-ignore
  // waist, breast, shoulders, neck
  skin(g).round([[0.07, 0.465], [0.064, 0.5], [0.074, 0.56], [0.094, 0.62], [0.096, 0.65], [0.072, 0.683], [0.034, 0.7], [0.029, 0.715], [0.03, 0.74]], n, { sz: 0.68 }); // prettier-ignore
  g.both((g) => {
    skin(g).tube([[0.088, 0.655, 0, 0.026], [0.118, 0.635, 0, 0.033], [0.138, 0.56, 0.002, 0.025], [0.142, 0.505, 0.014, 0.022], [0.108, 0.528, 0.07, 0.019], [0.052, 0.572, 0.108, 0.014], [0.03, 0.588, 0.116, 0.012]], g.sides(10, 6), { smooth: f ? 3 : 1 }); // prettier-ignore
    // the hands, palm to palm
    g.tube([[0.03, 0.588, 0.115, 0.013], [0.012, 0.612, 0.122, 0.02], [0.009, 0.645, 0.124, 0.018], [0.006, 0.685, 0.122, 0.004]], 8, { smooth: f ? 2 : 1, flat: 0.45, up: [1, 0, 0] }); // prettier-ignore
  });
  g.push().move(0, 0.722, 0.006);
  head(g, 0.118, { manner: 'ayutthaya', flame: 0, ink: (g, what) => (what === 'hair' ? gilt(g) : what === 'eye' ? g.ink('plain', 0x0a2030, NEW) : what === 'lip' ? g.ink('plain', 0x9c3a4a, NEW) : skin(g)) }); // prettier-ignore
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
  return g.pop();
}
/** on its pedestal, 5.6 m in all */
export function guardian(g) {
  g.ink('enamel', 0x1238a8, NEW).courses(square(1.7), [[0.22, 0], [0.22, 0.18], [0.08, 0.28], [0, 0.34], [0, 0.78], [0.08, 0.84], [0.2, 0.94], [0.2, 1.02]]); // prettier-ignore
  gilt(g).box(0, 1.02, 0, 1.8, 0.06, 1.8, { under: true }).push().move(0, 1.08, 0).courses(polygon(0.62, 20), lotus(0.3, 0.09)).pop(); // prettier-ignore
  g.at(0, 1.38, 0, 0, 1, (g) => deva(g, 4.2));
}

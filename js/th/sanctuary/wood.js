// The woodwork the temple is put together from: roofs, storeys of a spire, figures. All shapes here are my own.
import { roof, pyramid, chofa, pediment } from '../kit/roof.js';
import { indented } from '../kit/outline.js';
import { rings } from '../kit/chedi.js';
export const TEAK = 0x7c5234, DARK = 0x5c3c28, PALE = 0x94683f; // prettier-ignore
export const carved = (g, c = TEAK, o = {}) => g.ink('carving', c, { age: 0.42, glow: 0.7, ...o });
export const plain = (g, c = DARK, o = {}) => g.ink('teak', c, { age: 0.4, glow: 0.5, ...o });
const LOOK = { style: 'central', mat: 'shingle', field: 0x6e5038, border: 'none', bw: 0, board: 'carving', boardColour: PALE, comb: 1, chofa: 'naga', gable: 'carving', ground: TEAK, frame: 'carving', soffitColour: 0x4a3222, eave: 'carving', eaveColour: PALE, cap: 'teak', capColour: DARK, age: 0.45 }; // prettier-ignore
/** a steep roof of shingles with carved gables: see kit/roof.js */
export const gabled = (g, o) => roof(g, { ...LOOK, ...o });
/** The roof of a wing: at its inner end (towards -z) the gable is closed only above `open`, so that one looks through under it */
export function wing(g, o, open) {
  const R = gabled(g, { ...o, gable: null }), last = Math.max(...R.steps.map((s) => s[2])), bh = o.boardHeight * 1.2; // prettier-ignore
  const face = (k, z, foot, turn) => g.at(0, 0, z, turn, 1, (g) => pediment(g, R.shape(k), foot, { mat: 'carving', colour: TEAK, age: 0.3, frame: null })); // prettier-ignore
  for (const [a, b, k] of R.steps) {
    const T = R.shape(k), low = T[T.length - 1][3]; // prettier-ignore
    face(k, b - bh, k === last ? low - 0.1 : low + R.drop * 0.2, 0);
    if (!k) face(0, a + 0.1, open, 180);
  }
  return R;
}
/** One storey of a spire, w wide at its body and h high, standing on 0: carved walls with a door on every side, a skirt of roof with a gable over each door, a finial at each corner. The next one stands on top at 0.78 of its width */
export function storey(g, w, h, { gable = 0.52, doors = true } = {}) {
  const b = h * 0.56, W = w * 1.24; // prettier-ignore
  carved(g).courses(indented(w, 2, 0.07), [[w * 0.05, 0], [w * 0.05, h * 0.05], [0, h * 0.1], [0, b * 0.8], [w * 0.05, b * 0.88], [w * 0.1, b]], { lid: false }); // prettier-ignore
  pyramid(g, W, W, b, h * 0.46, w * 0.8, w * 0.8, { ...LOOK, style: 'plain', mat: 'shingle', field: 0x6e5038, eave: 'carving', rib: 'carving', comb: 0, sag: 0.16 }); // prettier-ignore
  for (let i = 0; i < 4; i++)
    g.push().turn(i * 90).move(0, 0, w / 2), front(g, w * gable, h, b, w, doors), g.pop(); // prettier-ignore
  // finials that rise from the corners of the eaves
  if (g.fine || h > 5) for (let i = 0; i < 4; i++) g.push().turn(45 + i * 90).move(0, b + h * 0.02, W * 0.69), chofa(g, h * 0.5, 'naga', 'carving', { colour: PALE, age: 0.4 }), g.pop(); // prettier-ignore
  if (g.fine) for (let i = 0; i < 4; i++) g.push().turn(i * 90), leaves(g, W, b, h * 0.16), g.pop(); // prettier-ignore
}
// the little house before each side of a storey
function front(g, q, h, b, w, doors) {
  const out = w * 0.12;
  if (!g.fine) {
    // from afar three faces will do
    const a = q * 0.56, y = b * 0.86, r = y + h * 0.62, z = out * 1.6; // prettier-ignore
    carved(g).tri([-a, y, z], [a, y, z], [0, r, z], { E: false }).quad([-a * 0.7, 0, z * 0.8], [a * 0.7, 0, z * 0.8], [a * 0.7, y, z * 0.8], [-a * 0.7, y, z * 0.8]); // prettier-ignore
    g.ink('shingle', 0x6e5038).quad([a, y, z], [a, y, -out], [0, r, -out], [0, r, z], { E: false }).quad([-a, y, -out], [-a, y, z], [0, r, z], [0, r, -out], { E: false }); // prettier-ignore
    return;
  }
  {
    plain(g).both((g) => g.box(q * 0.36, 0, out * 0.7, q * 0.1, b * 0.9, q * 0.1));
    if (doors) g.ink('room', 0x3a2618).quad([-q * 0.27, h * 0.06, 0.03], [q * 0.27, h * 0.06, 0.03], [q * 0.27, b * 0.82, 0.03], [-q * 0.27, b * 0.82, 0.03]); // prettier-ignore
  }
  g.push().move(0, 0, out * 0.4);
  gabled(g, { w: q * 1.12, l: out * 2.4, y: b * 0.86, h: h * 0.62, laps: g.close ? 2 : 1, front: g.close ? 1 : 0, back: 0, run: 0.2, comb: g.close ? 1 : 0, chofaHeight: h * 0.3, boardHeight: q * 0.06 }); // prettier-ignore
  g.pop();
}
// a row of leaves along the eaves at the front of a skirt W wide
function leaves(g, W, y, h) {
  if (!g.shows(h * 0.5)) return;
  carved(g, PALE);
  const n = Math.round(W / (h * 0.8));
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * W, a = h * 0.34; // prettier-ignore
    g.quad(
      [x - a, y, W / 2 - 0.05],
      [x + a, y, W / 2 - 0.05],
      [x + a * 0.1, y + h, W / 2 - 0.12],
      [x - a * 0.1, y + h, W / 2 - 0.12],
      { E: false },
    );
  }
}
/** the tip of a spire: a lotus bud on rings, h high, r its radius at the foot */
export function tip(g, r, h) {
  carved(g).courses(indented(r * 2, 3, 0.09), [[r * 0.12, 0], [r * 0.12, h * 0.03], [0, h * 0.05], [-r * 0.1, h * 0.14], [r * 0.1, h * 0.17], [r * 0.1, h * 0.19], [-r * 0.12, h * 0.21], [-r * 0.24, h * 0.3], [-r * 0.06, h * 0.33], [-r * 0.06, h * 0.35], [-r * 0.36, h * 0.37]]); // prettier-ignore
  plain(g, PALE).round(rings(r * 0.6, r * 0.2, h * 0.36, g.sides(9, 3), h * 0.37), 14);
  carved(g, PALE).round([[r * 0.2, h * 0.73], [r * 0.34, h * 0.76], [r * 0.3, h * 0.81], [r * 0.1, h * 0.88], [r * 0.05, h * 0.94], [0, h]], 12); // prettier-ignore
}
/** A figure of a heavenly being, 1 high, that stands on 0 and looks to +z. pose 0: hands together, 1: a lotus held up, 2: dancing, 3: kneeling with an offering */
export function being(g, pose) {
  g.push();
  if (pose === 3) g.move(0, -0.2, 0);
  const W = () => carved(g, [PALE, TEAK, 0x86583a, PALE][pose]);
  if (!g.fine) { W().box(0, pose === 3 ? 0.2 : 0, 0, 0.24, 0.6, 0.16, { top: 0.7 }).box(0, 0.6, 0, 0.12, 0.4, 0.12, { top: 0.2 }); return g.pop(); } // prettier-ignore
  // a long skirt that flares, or folded legs
  if (pose === 3)
    W()
      .ball(0, 0.28, 0.05, 0.17, 0.09, 0.17, 9)
      .round(
        [
          [0.12, 0.3],
          [0.085, 0.46],
        ],
        10,
        { sz: 0.75 },
      );
  else
    W().round(
      [
        [0.14, 0],
        [0.115, 0.03],
        [0.1, 0.18],
        [0.115, 0.4],
        [0.075, 0.49],
      ],
      11,
      { sz: 0.75 },
    );
  W().round(
    [
      [0.07, 0.46],
      [0.062, 0.52],
      [0.092, 0.62],
      [0.098, 0.67],
      [0.03, 0.7],
      [0.028, 0.72],
    ],
    11,
    { sz: 0.68 },
  );
  plain(g, 0xa07648).ball(0, 0.765, 0.008, 0.045, 0.056, 0.05, 9);
  // the crown of many rings
  W().round(
    [
      [0.056, 0.785],
      [0.06, 0.8],
      [0.045, 0.82],
      [0.05, 0.835],
      [0.034, 0.86],
      [0.037, 0.872],
      [0.018, 0.91],
      [0.007, 0.96],
      [0, 1],
    ],
    9,
  );
  if (!g.shows(0.03)) return g.pop();
  g.both((g) => g.tri([0.045, 0.77, 0], [0.1, 0.83, -0.02], [0.05, 0.82, 0], { E: false }).tri([0.1, 0.83, -0.02], [0.045, 0.77, 0], [0.05, 0.82, 0], { E: false })); // prettier-ignore
  plain(g, 0xa07648);
  const arm = (s, P) => g.tube(P.map(([x, y, z, r]) => [x * s, y, z, r]), 6, { smooth: 2 }); // prettier-ignore
  const down = [[0.092, 0.655, 0, 0.026], [0.13, 0.53, 0.0, 0.021], [0.125, 0.41, 0.04, 0.016], [0.13, 0.37, 0.05, 0.008]]; // prettier-ignore
  const joined = [[0.092, 0.655, 0, 0.026], [0.12, 0.55, 0.05, 0.021], [0.012, 0.61, 0.11, 0.016], [0.006, 0.69, 0.115, 0.006]]; // prettier-ignore
  const raised = [[0.092, 0.655, 0, 0.026], [0.17, 0.62, 0.05, 0.021], [0.17, 0.76, 0.08, 0.016], [0.2, 0.82, 0.08, 0.007]]; // prettier-ignore
  const side = [[0.092, 0.655, 0, 0.026], [0.19, 0.6, 0.03, 0.021], [0.27, 0.68, 0.06, 0.016], [0.29, 0.75, 0.04, 0.006]]; // prettier-ignore
  if (pose === 0 || pose === 3) (arm(1, joined), arm(-1, joined));
  if (pose === 1) (arm(1, raised), arm(-1, down), carved(g, PALE).ball(0.2, 0.86, 0.08, 0.03, 0.045, 0.03, 7));
  if (pose === 2) (arm(1, side), arm(-1, raised));
  if (pose !== 3) carved(g).both((g) => g.tube([[0.09, 0.42, 0, 0.02], [0.16, 0.3, -0.03, 0.022], [0.13, 0.14, -0.03, 0.016], [0.2, 0.05, -0.02, 0.003]], 5, { smooth: 2, flat: 0.4 })); // prettier-ignore
  return g.pop();
}
/** a tall column of one trunk, h high and r thick, carved below and above */
export function trunk(g, r, h) {
  if (!g.fine) return plain(g, TEAK).round([[r, 0], [r * 0.86, h]], 7); // prettier-ignore
  carved(g).round([[r * 1.5, 0], [r * 1.5, r * 0.5], [r * 1.25, r * 0.8], [r * 1.12, r * 2.8], [r * 1.25, r * 3.1], [r, r * 3.4]], 14); // prettier-ignore
  plain(g, TEAK, { age: 0.25 }).round(
    [
      [r, r * 3.4],
      [r * 0.9, h - r * 4.4],
    ],
    16,
  );
  carved(g, PALE).round([[r * 0.9, h - r * 4.4], [r * 1.08, h - r * 4.1], [r * 0.95, h - r * 3.6], [r * 1.0, h - r * 1.6], [r * 1.5, h - r * 0.3], [r * 1.5, h]], 14); // prettier-ignore
  // brackets to four sides, like open wings
  if (g.shows(r * 0.4)) for (let i = 0; i < 4; i++) g.push().turn(i * 90).at(0, h - r * 4, r * 0.8, 0, 1, (g) => g.tube([[0, 0, 0, r * 0.32], [0, r * 1.3, r * 0.5, r * 0.36], [0, r * 2.4, r * 1.6, r * 0.28], [0, r * 3.8, r * 2.2, r * 0.1]], 6, { smooth: 2, flat: 0.5 })).pop(); // prettier-ignore
}
/** a flat ceiling of coffers with a lotus in each: w by l, its face at y looking down */
export function coffers(g, w, l, y, size = 2.6) {
  carved(g, DARK, { glow: 0.5 }).quad([-w / 2, y, -l / 2], [w / 2, y, -l / 2], [w / 2, y, l / 2], [-w / 2, y, l / 2], {
    ao: 0.55,
  });
  if (!g.fine) return;
  const n = Math.round(w / size), m = Math.round(l / size); // prettier-ignore
  plain(g, PALE);
  for (let i = 0; i <= n; i++) g.box((i / n - 0.5) * w, y - 0.16, 0, 0.18, 0.16, l, { under: true });
  for (let i = 0; i <= m; i++) g.box(0, y - 0.15, (i / m - 0.5) * l, w, 0.15, 0.18, { under: true });
  if (g.close) for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) carved(g, PALE).at(((i + 0.5) / n - 0.5) * w, y - 0.12, ((k + 0.5) / m - 0.5) * l, 0, 1, (g) => g.push().tilt(180).round([[0.55, 0], [0.4, 0.05], [0.16, 0.04], [0.05, 0.16], [0, 0.17]], 10).pop()); // prettier-ignore
}

// The house: teak on a white base, two floors, a verandah along the front of both, a porch before it. All measures from the middle of the front, +z the road.
import { wall } from '../kit/halls.js';
import { pyramid, roof } from '../kit/roof.js';
import { stair } from '../kit/grounds.js';
import { CREAM, PITCH, cream, gable, open, verge } from './lace.js';
const { round, abs } = Math;
export const F1 = 1.05,
  F2 = 4.75,
  TOP = 8.05; // the two floors, the eaves
export const W = 6.6,
  PORCH = -3.7,
  EDGE = -6.3,
  FRONT = -9.1,
  BACK = -19.9; // half the breadth; edge of the porch, of the verandah; front and back wall
const T = 0.14,
  INNER = 2.35; // thickness of a wall of boards; where the two walls along the hall stand
const HOLE = [1.2, 2.24, -17.4, -12.9]; // the opening over the stair: x from, to, z from, to
export const FLIGHT = { x: 1.72, w: 1, n: 20, z: -11.9, tread: 0.275 };
const OLD = 0x7a5033,
  DARK = 0x5a3822,
  GREEN = 0x5f8474; // boards outside, posts and beams, shutters
export const POLISHED = 0x8e552e;
// inside the walls are painted: pale green over a dado of polished teak
export const LIMEWASH = 0xe6ead2;
const timber = (g) => g.ink('teak', DARK, { age: 0.25 });
const GLASS = [0xc8402a, 0xe0a030, 0x2f7f5a, 0x2f62a8, 0xe0a030, 0xc8402a];
/** a shutter w wide, h high, hinged at 0, its slats between two stiles */
function shutter(g, w, h) {
  g.ink('paint', GREEN, { age: 0.5 });
  if (!g.close) return g.box(w / 2, 0, 0, w, h, 0.035);
  for (const x of [0.035, w - 0.035]) g.box(x, 0, 0, 0.07, h, 0.04);
  for (const y of [0, h * 0.48, h - 0.09]) g.box(w / 2, y, 0, w - 0.14, 0.09, 0.036, { under: true });
  const n = round(h / 0.085);
  for (let i = 1; i < n; i++) { const y = (h * i) / n; g.quad([0.07, y - 0.03, 0.014], [w - 0.07, y - 0.03, 0.014], [w - 0.07, y + 0.035, -0.014], [0.07, y + 0.035, -0.014]).quad([w - 0.07, y - 0.03, 0.012], [0.07, y - 0.03, 0.012], [0.07, y + 0.035, -0.016], [w - 0.07, y + 0.035, -0.016]); } // prettier-ignore
  return g;
}
/** what goes round an opening w by h with a light of coloured glass over it, on a wall whose face is z = 0. ajar: how far its leaves stand open, degrees */
function dress(g, w, h, ajar, { sill = false, light = 0.42 } = {}) {
  if (!g.fine) return;
  cream(g).both((g) => g.box(w / 2 + 0.05, 0, 0.02, 0.1, h + light + 0.08, 0.06));
  g.box(0, h, 0, w + 0.02, 0.08, 0.1, { under: true }).box(0, h + light + 0.08, 0.03, w + 0.36, 0.09, 0.13, { under: true });
  if (sill) g.box(0, -0.07, 0.04, w + 0.24, 0.07, 0.14, { under: true });
  // seven panes, in lead
  const n = max3(w / 0.24), b = w / n; // prettier-ignore
  g.solid(false);
  for (let i = 0; i < n; i++)
    for (const s of [0, 180]) g.ink('lamp', GLASS[i % 6], { p: s ? 0.6 : 0.2 }).at(0, h + 0.08, -T / 2, s, 1, (g) => g.quad([-w / 2 + i * b, 0, 0.004], [-w / 2 + (i + 1) * b, 0, 0.004], [-w / 2 + (i + 1) * b, light, 0.004], [-w / 2 + i * b, light, 0.004])); // prettier-ignore
  cream(g);
  for (let i = 1; i < n; i++) g.box(-w / 2 + i * b, h + 0.08, -T / 2, 0.022, light, 0.03, { no: 'yY' });
  g.solid(true);
  if (ajar !== null) for (const s of [-1, 1]) g.push().move((s * w) / 2, 0.01, 0.045).turn(s < 0 ? -ajar : 180 + ajar), shutter(g, w / 2 - 0.01, h - 0.02), g.pop(); // prettier-ignore
}
const max3 = (n) => Math.max(3, round(n));
const light = 0.42;
/** a wall of boards l long at x, z, looking along turn: holes [x, y, w, h, ajar] */
function side(g, x, y, z, turn, l, h, holes, inside = true) {
  g.at(x, y, z, turn, 1, (g) => {
    wall(g, l, h, T, holes.flatMap(([x, y, w, k]) => [{ x, y, w, h: k }, ...(g.fine ? [{ x, y: y + k + 0.08, w, h: light }] : [])]), { mat: 'teak', colour: inside ? OLD : POLISHED, o: { q: 1, age: inside ? 0.32 : 0.05 }, inside: ['paint', LIMEWASH, { age: 0.12 }] }); // prettier-ignore
    for (const [x, y, w, k, a = 172] of holes) g.at(x, y, 0, 0, 1, (g) => dress(g, w, k, a, { sill: y > 0.1 }));
  });
}
const X = [-4.95, -3.35, 0, 3.35, 4.95];
const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; // prettier-ignore
/** the walls and floors of one storey: k 0 below, 1 above */
export function storey(g, k) {
  const y = k ? F2 : F1, h = (k ? TOP : F2 - 0.16) - y, L = FRONT - BACK, mid = (FRONT + BACK) / 2; // prettier-ignore
  // floors: the rooms, the verandah, the porch
  const plan = [[-W, BACK], [W, BACK], [W, EDGE], [2.15, EDGE], [2.15, PORCH], [-2.15, PORCH], [-2.15, EDGE], [-W, EDGE]]; // prettier-ignore
  const hole = k ? [rect(HOLE[0], HOLE[1], HOLE[2], HOLE[3])] : [];
  g.ink('teak', 0x9a5c30, { age: 0.03 }).flat(plan, y, { holes: hole });
  if (k) {
    g.ink('teak', 0xd8c8a4, { age: 0.05 }).flat(plan, y - 0.16, { holes: hole, down: true, ao: 0.85 });
    timber(g);
    if (g.fine) { const [a, b, c, d] = HOLE; g.box((a + b) / 2, y - 0.16, c, b - a, 0.158, 0.03).box((a + b) / 2, y - 0.16, d, b - a, 0.158, 0.03).box(a, y - 0.16, (c + d) / 2, 0.03, 0.158, d - c).box(b, y - 0.16, (c + d) / 2, 0.03, 0.158, d - c); } // prettier-ignore
  }
  // the edge of the floor, a beam all round
  timber(g);
  for (let i = 0; i < plan.length; i++) { const [a, b] = plan[i], [c, d] = plan[(i + 1) % plan.length]; g.beam([a, y - 0.12, b], [c, y - 0.12, d], 0.12, 0.22); } // prettier-ignore
  // outer walls
  side(g, 0, y, FRONT, 0, 2 * W, h, X.map((x) => (x ? [x, 0, 0.98, 2.3, 172] : [x, 0, 1.7, 2.42, 96]))); // prettier-ignore
  side(g, 0, y, BACK, 180, 2 * W, h, [[-4.4, 0.75, 1.1, 1.55, 165], k ? [0, 0.75, 1.5, 1.55, 165] : [0, 0, 1.4, 2.35, 100], [4.4, 0.75, 1.1, 1.55, 165]]); // prettier-ignore
  for (const s of [-1, 1]) side(g, s * W, y, mid, s * 90, L, h, [-3.6, 0, 3.6].map((x) => [x, 0.75, 1.1, 1.55, 168])); // prettier-ignore
  // the two walls along the hall, each with a doorway near the front
  if (g.fine)
    for (const s of [-1, 1]) for (const t of [0, 180]) g.at(s * INNER, y, mid, 90 + t, 1, (g) => { const x = t ? 4.1 : -4.1; // prettier-ignore
      const P = [[-L / 2, 0], [x - 0.65, 0], [x - 0.65, 2.3], [x + 0.65, 2.3], [x + 0.65, 0], [L / 2, 0], [L / 2, h], [-L / 2, h]]; // prettier-ignore
      g.ink('paint', LIMEWASH, { age: 0.12 }).plate(P, 0.04, 0, { back: false, w: 0, ao: 0.8 });
      g.ink('teak', DARK, { age: 0.05 }).box(x - 0.68, 0, 0.03, 0.12, 2.36, 0.07).box(x + 0.68, 0, 0.03, 0.12, 2.36, 0.07).box(x, 2.3, 0.03, 1.6, 0.12, 0.09, { under: true }); // prettier-ignore
      g.at(x, 2.5, 0.05, 0, 1, (g) => open(g, 1.5, 0.5));
    }); // prettier-ignore
  // the dado and the cornice of the rooms
  if (g.fine) {
    const strip = (x, z, turn, l, gaps) => g.at(x, y, z, turn, 1, (g) => { let a = -l / 2; for (const [m, w] of [...gaps.sort((p, q) => p[0] - q[0]), [l / 2 + 1, 2]]) { const b = m - w / 2; if (b - a > 0.05) g.ink('teak', POLISHED, { age: 0.04 }).box((a + b) / 2, 0, 0.02, b - a, 0.68, 0.03).ink('teak', DARK, { age: 0.04 }).box((a + b) / 2, 0.68, 0.03, b - a, 0.05, 0.055, { under: true }); a = m + w / 2; } g.ink('teak', DARK, { age: 0.04 }).box(0, h - 0.1, 0.03, l, 0.1, 0.06, { under: true }); }); // prettier-ignore
    const f = [[0, 1.95], ...X.filter((x) => x).map((x) => [x, 1.2])], back = k ? [] : [[0, 1.65]]; // prettier-ignore
    strip(0, FRONT - T, 180, 2 * W - 0.2, f);
    strip(0, BACK + T, 0, 2 * W - 0.2, back);
    for (const s of [-1, 1]) {
      strip(s * (W - T), mid, s * -90, L - 0.2, []);
      strip(s * INNER + 0.05, mid, 90, L - 0.2, [[-4.1, 1.5]]);
      strip(s * INNER - 0.05, mid, -90, L - 0.2, [[4.1, 1.5]]);
    }
  }
  // corner posts, and open carving under the ceiling along the front
  timber(g);
  for (const s of [-1, 1]) for (const z of [FRONT, BACK]) g.box(s * W, y, z, 0.24, h, 0.24, { no: 'yY' });
  if (g.fine) for (const [x, w] of [[-5.75, 0.55], [-4.15, 0.55], [-1.75, 1.5], [1.75, 1.5], [4.15, 0.55], [5.75, 0.55]]) g.at(x, y + 2.42, FRONT + 0.03, 0, 1, (g) => (g.ink('room').quad([-w / 2, 0, -0.01], [w / 2, 0, -0.01], [w / 2, 0.42, -0.01], [-w / 2, 0.42, -0.01]), open(g, w, 0.42))); // prettier-ignore
  if (k) g.ink('teak', 0xd8c8a4, { age: 0.05 }).flat(plan, TOP - 0.02, { down: true, ao: 0.85 });
  return g;
}
/** the white base with its vents, and the steps up to the porch and down behind the house */
export function base(P, g) {
  g.ink('wash', 0xe9e2d2, { age: 0.55 });
  const b = (x, z, l, w) => g.box(x, -0.6, z, l, F1 + 0.38, w, { no: 'Y' }); // prettier-ignore
  b(0, (BACK + EDGE) / 2, 2 * W + 0.1, EDGE - BACK + 0.1);
  b(0, (EDGE + PORCH) / 2, 4.4, PORCH - EDGE + 0.05);
  if (g.fine) {
    g.ink('wash', 0xe9e2d2, { age: 0.4 }).box(0, 0, (BACK + EDGE) / 2, 2 * W + 0.26, 0.16, EDGE - BACK + 0.26);
    for (const s of [-1, 1]) for (let z = -8; z > BACK + 1; z -= 2.9) g.ink('room', 0x1e1612).at(s * (W + 0.055), 0.32, z, s * 90, 1, (g) => (g.quad([-0.35, 0, 0], [0.35, 0, 0], [0.35, 0.34, 0], [-0.35, 0.34, 0]), cream(g).ink('lattice', 0xe9e2d2).quad([-0.35, 0, 0.012], [0.35, 0, 0.012], [0.35, 0.34, 0.012], [-0.35, 0.34, 0.012]))); // prettier-ignore
  }
  P.steps(g, { x: 0, z: PORCH + 0.02, y: F1, w: 2.5, rise: 0.175, tread: 0.32, mat: 'granite', colour: 0xb0a898, cheeks: 0.34 });
  P.steps(g, { x: 0, z: BACK - 0.02, turn: 180, y: F1, w: 1.8, rise: 0.175, tread: 0.3, mat: 'teak', colour: DARK, cheeks: 0 }); // prettier-ignore
}
/** the stair in the hall, with a rail on its open side */
export function flight(g) {
  const { x, w, n, z, tread } = FLIGHT, r = (F2 - F1) / n; // prettier-ignore
  g.ink('teak', 0x945a32, { age: 0.04, q: 1 });
  if (!g.fine)
    return g.quad([x - w / 2, F1, z], [x + w / 2, F1, z], [x + w / 2, F2, z - n * tread], [x - w / 2, F2, z - n * tread]);
  for (let i = 0; i < n; i++) g.at(x, 0, 0, 0, 1, (g) => stair(g, w, F1 + i * r, r, z - i * tread, tread, 1));
  // string boards, and what closes the triangle under them
  const P = [[z, F1], [z - n * tread, F2 - 0.05], [z - n * tread, F2 - 0.34], [z - 0.5, F1]]; // prettier-ignore
  g.ink('teak', DARK, { age: 0.05 });
  for (const s of [-1, 1]) g.push().move(x + s * (w / 2 + 0.02), 0, 0).turn(-90).plate(P, 0, 0.05).pop(); // prettier-ignore
  g.quad([x + w / 2, F1, z - 0.5], [x - w / 2, F1, z - 0.5], [x - w / 2, F2 - 0.34, z - n * tread], [x + w / 2, F2 - 0.34, z - n * tread]); // prettier-ignore
  const e = x - w / 2 - 0.02;
  g.beam([e, F1 + 0.98, z], [e, F2 + 0.9, z - (n - 0.4) * tread], 0.07, 0.07);
  for (let i = 0; i < n; i += 1) g.box(e, F1 + (i + 0.5) * r, z - (i + 0.5) * tread, 0.035, 0.95, 0.035, { no: 'yY' });
  g.ink('teak', DARK, { age: 0.03 }).at(e, F1, z + 0.08, 0, 1, (g) => g.round([[0.09, 0], [0.09, 0.2], [0.05, 0.28], [0.075, 0.6], [0.05, 0.95], [0.09, 1.02], [0.07, 1.16], [0, 1.2]], 12)); // prettier-ignore
  return g;
}
// the lines along which the two verandahs open: x from, z from, x to, z to, how many bays
export const LINES = [[-W, EDGE, -2.15, EDGE, 2], [2.15, EDGE, W, EDGE, 2], [-2.15, EDGE, -2.15, PORCH, 1], [2.15, PORCH, 2.15, EDGE, 1], [-2.15, PORCH, 2.15, PORCH, 1], [-W, FRONT, -W, EDGE, 1], [W, EDGE, W, FRONT, 1]]; // prettier-ignore
/** posts, rails and beams of the verandahs; what repeats is given back as rows for copies */
export function verandah() {
  const posts = [], balusters = [], corners = [], tongues = [], rails = []; // prettier-ignore
  const put = (x, z) => posts.some((p) => abs(p[0] - x) + abs(p[2] - z) < 0.1) || [0, 1].forEach((k) => posts.push([x, k ? F2 : F1, z, 0, [1, (k ? TOP - F2 : F2 - F1 - 0.16) / 3.4, 1]])); // prettier-ignore
  for (const [x0, z0, x1, z1, n] of LINES) {
    const l = Math.hypot(x1 - x0, z1 - z0), u = [(x1 - x0) / l, (z1 - z0) / l], turn = u[1] ? (u[1] > 0 ? -90 : 90) : 0, bay = l / n; // prettier-ignore
    for (let i = 0; i <= n; i++) if (abs(z0 + u[1] * bay * i - FRONT) > 0.2) put(x0 + u[0] * bay * i, z0 + u[1] * bay * i); // prettier-ignore
    for (let k = 0; k < 2; k++) {
      const y = k ? F2 : F1, top = (k ? TOP : F2 - 0.16) - 0.22, m = round(l / PITCH); // prettier-ignore
      for (let i = 0; i < m; i++) { const s = ((i + 0.5) * l) / m; tongues.push([x0 + u[0] * s, top, z0 + u[1] * s, turn, [l / m / PITCH, 0.8, 1]]); } // prettier-ignore
      for (let i = 0; i < n; i++) for (const e of [0, 1]) corners.push([x0 + u[0] * (bay * (i + e) + (e ? -0.08 : 0.08)), top - 0.02, z0 + u[1] * (bay * (i + e) + (e ? -0.08 : 0.08)), turn + (e ? 180 : 0)]); // prettier-ignore
      if (!k && z0 === PORCH && z1 === PORCH) continue; // here one goes in
      rails.push([x0, z0, x1, z1, y]);
      const q = round(l / 0.185);
      for (let i = 1; i < q; i++) balusters.push([x0 + (u[0] * l * i) / q, y + 0.08, z0 + (u[1] * l * i) / q, turn]);
    }
  }
  // round the opening of the stair
  const [a, , c, d] = HOLE;
  rails.push([a, c, a, d, F2], [a, d, HOLE[1], d, F2]);
  for (let i = 1; i < 24; i++) balusters.push([a, F2 + 0.08, c + ((d - c) * i) / 24, 90]);
  for (let i = 1; i < 6; i++) balusters.push([a + ((HOLE[1] - a) * i) / 6, F2 + 0.08, d, 0]);
  return { posts, balusters, corners, tongues, rails };
}
export function rail(g, rails) {
  for (const [x0, z0, x1, z1, y] of rails) cream(g).beam([x0, y + 0.95, z0], [x1, y + 0.95, z1], 0.11, 0.07).beam([x0, y + 0.075, z0], [x1, y + 0.075, z1], 0.07, 0.06); // prettier-ignore
  timber(g);
  for (const [x0, z0, x1, z1] of LINES) for (const y of [F2 - 0.27, TOP - 0.11]) g.beam([x0, y, z0], [x1, y, z1], 0.14, 0.22);
  return g;
}
export const post = (g) => {
  if (!g.fine) return cream(g).box(0, 0, 0, 0.16, 3.4, 0.16, { no: 'yY' });
  cream(g).box(0, 0, 0, 0.2, 1.08, 0.2).box(0, 1.08, 0, 0.24, 0.05, 0.24, { under: true });
  g.box(0, 1.13, 0, 0.14, 1.65, 0.14, { no: 'yY' }).box(0, 2.72, 0, 0.23, 0.07, 0.23, { under: true });
  return g.box(0, 2.79, 0, 0.17, 0.61, 0.17, { no: 'yY' });
};
const LOOK = { style: 'plain', mat: 'tile', field: 0x8d5540, border: 'none', bw: 0, age: 0.75, soffit: 'teak', soffitColour: 0x8a6040, eave: 'paint', eaveColour: CREAM, rib: 'wash', cap: 'wash', capColour: 0xb8a48c }; // prettier-ignore
const HIP = { w: 2 * W + 2, z0: BACK - 1, z1: EDGE + 0.9, h: 4.3 };
// the gables over the front: the middle of each, half its width, its height, how far out it stands
export const GABLES = [[0, 3, 3.15, PORCH + 0.75], [-4.75, 2.05, 2.2, EDGE + 1.05], [4.75, 2.05, 2.2, EDGE + 1.05]]; // prettier-ignore
export function roofs(g) {
  const l = HIP.z1 - HIP.z0;
  g.at(0, 0, (HIP.z0 + HIP.z1) / 2, 0, 1, (g) => pyramid(g, HIP.w, l, TOP, HIP.h, 4.6, 0, { ...LOOK, sag: 0.02 }));
  // the ridge of the hip and its two spikes
  g.ink('wash', 0xb8a48c, { age: 0.7 }).beam([-2.35, TOP + HIP.h, (HIP.z0 + HIP.z1) / 2], [2.35, TOP + HIP.h, (HIP.z0 + HIP.z1) / 2], 0.24, 0.2); // prettier-ignore
  for (const s of [-1, 1]) cream(g).at(s * 2.3, TOP + HIP.h, (HIP.z0 + HIP.z1) / 2, 0, 1, (g) => g.round([[0.1, 0], [0.12, 0.14], [0.05, 0.24], [0.1, 0.42], [0.03, 0.6], [0, 1.2]], g.sides(9, 4))); // prettier-ignore
  for (const [x, a, tall, z] of GABLES) {
    const back = x ? -11.2 : -12.4,
      len = z - back;
    g.at(x, 0, (z + back) / 2, 0, 1, (g) => roof(g, { ...LOOK, w: 2 * a, l: len, y: TOP, h: tall, gable: null, board: null, chofa: null })); // prettier-ignore
    g.at(x, TOP, z - 0.1, 0, 1, (g) => verge(g, a, tall));
    g.at(x, TOP + 0.08, z - 0.75, 0, 1, (g) => (gable(g, a * 0.93, tall * 0.93), g.ink('teak', DARK, { age: 0.2 }).tri([-a * 0.9, 0, -0.2], [a * 0.9, 0, -0.2], [0, tall * 0.9, -0.2]))); // prettier-ignore
  }
  return g;
}
/** the lace along the eaves of the big roof, as rows for copies */
export function eaves() {
  const out = [], run = (x0, z0, x1, z1, turn) => { const l = Math.hypot(x1 - x0, z1 - z0), n = round(l / PITCH); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; out.push([x0 + (x1 - x0) * u, TOP - 0.1, z0 + (z1 - z0) * u, turn, [l / n / PITCH, 0.95, 1]]); } }; // prettier-ignore
  const a = HIP.w / 2 - 0.02;
  for (const s of [-1, 1]) run(s * a, HIP.z0, s * a, HIP.z1, 90);
  run(-a, HIP.z0, a, HIP.z0, 0);
  for (const s of [-1, 1]) (run(s * a, HIP.z1, s * 6.8, HIP.z1, 0), run(s * 2.7, HIP.z1, s * 3, HIP.z1, 0));
  return out;
}

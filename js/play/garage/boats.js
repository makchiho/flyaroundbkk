// Boats to steer yourself. Same axes as on land, but 0 is the height of the water when they lie still. The long shaft of the long-tail boat,
// the outboard engines and the bars of the jet-ski are the part that turns (PART.fork). Wood and canvas are kinds of their own, see skin.js.
import { K } from '../../traffic/kinds.js';
import { mix, ss, curve } from '../../traffic/mesh.js';
import { Parts, PART } from './parts.js';
import { dials, helm, M } from './cars.js';
import { kolae as paint } from './kolae.js';
export const PLANK = 23,
  CANVAS = 24;
const s2 = [1, -1],
  BODY = [1, 1, 1],
  SECOND = [1, 1, 0.5],
  BLACK = [0.013, 0.013, 0.014],
  STEEL = [0.62, 0.62, 0.62],
  WHITE = [0.72, 0.72, 0.7];
// rope from one point to another, sagging
const rope = (b, p, q, sag, r = 0.012) => b.tube(Array.from({ length: 7 }, (_, i) => { const k = i / 6; return [mix(p[0], q[0], k), mix(p[1], q[1], k) - 4 * sag * k * (1 - k), mix(p[2], q[2], k)]; }), r, 5); // prettier-ignore
// a lorry's engine on its pivot at the stern, for whatever is ten metres long: the block, the shaft, the screw, and the arm to steer by
export function motor(b) {
  b.of(PART.fork, () => {
    // the block with its head, manifold, fan and belt, sitting before the pivot; behind it the shaft
    b.ink([0.12, 0.125, 0.13], K.dark).soft(-4.45, 0.86, 0, 0.62, 0.3, 0.32, 0.03);
    b.soft(-4.45, 0.68, 0, 0.55, 0.12, 0.26, 0.05);
    b.ink([0.26, 0.05, 0.02], K.flat).soft(-4.45, 1.05, 0, 0.56, 0.09, 0.2, 0.03);
    b.ink([0.45, 0.45, 0.46], K.chrome).lathe([-4.42, 1.1, 0], 1, [[0.05, 0], [0.06, 0.04], [0.15, 0.05], [0.155, 0.13], [0.14, 0.145], [0, 0.15]], 18); // prettier-ignore
    b.ink([0.25, 0.2, 0.17], K.dark);
    for (let i = 0; i < 4; i++) b.tube([[-4.24 - i * 0.14, 1.0, 0.13], [-4.24 - i * 0.14, 0.98, 0.23], [-4.3 - i * 0.1, 0.9, 0.27]], 0.021, 7); // prettier-ignore
    b.tube([[-4.2, 0.9, 0.27], [-4.65, 0.88, 0.28], [-4.95, 0.95, 0.31], [-5.35, 1.12, 0.36]], [0.03, 0.034, 0.045, 0.045], 9); // prettier-ignore
    b.ink([0.55, 0.42, 0.03], K.flat);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * Math.PI; b.quad([-4.1, 0.9, 0], [-4.1, 0.9 + Math.cos(a) * 0.17, Math.sin(a) * 0.17], [-4.08, 0.9 + Math.cos(a + 0.5) * 0.17, Math.sin(a + 0.5) * 0.17], [-4.08, 0.9, 0.01]); } // prettier-ignore
    b.ink(BLACK, K.dark).lathe([-4.12, 0.74, 0], 0, [[0.02, 0], [0.08, 0], [0.085, 0.02], [0.08, 0.04], [0.02, 0.04]], 16); // prettier-ignore
    for (const q of s2) b.tube([[-4.1, 0.74, q * 0.083], [-4.1, 0.9, q * 0.05]], 0.007, 4); // prettier-ignore
    b.ink([0.02, 0.1, 0.24], K.flat).soft(-4.2, 0.95, -0.2, 0.1, 0.16, 0.09, 0.02); // oil filter, coil
    b.ink([0.35, 0.02, 0.015], K.dark);
    rope(b, [-4.3, 1.06, -0.1], [-4.62, 0.78, -0.17], 0.05, 0.007);
    b.ink([0.3, 0.3, 0.31], K.chrome);
    b.tube([[-4.75, 0.78, 0], [-5.0, 0.72, 0]], [0.09, 0.05], 10); // prettier-ignore
    b.tube([[-4.9, 0.74, 0], [-6.9, 0.27, 0], [-8.9, -0.32, 0]], 0.027, 8); // prettier-ignore
    b.tube([[-4.85, 0.83, 0], [-6.9, 0.42, 0], [-8.7, -0.2, 0]], 0.011, 5); // prettier-ignore
    for (const x of [-5.6, -6.8, -8.0]) { const y = mix(0.74, -0.32, (-4.9 - x) / 4); b.tube([[x, y, 0], [x, y + 0.13, 0]], 0.008, 4); } // prettier-ignore
    // screw with two blades, a guard over it
    b.ink([0.45, 0.3, 0.07], K.chrome);
    for (const s of s2) b.sheet([[0, 0.02], [0.08, 0.055], [0.16, 0.05], [0.2, 0.01]].map(([r, w]) => [[-8.93 - w, -0.33 + s * r, s * w], [-8.93 + w, -0.33 + s * r, -s * w]]), {}); // prettier-ignore
    b.ink([0.1, 0.1, 0.105], K.dark).tube([[-8.6, -0.2, 0], [-8.95, -0.08, 0], [-9.05, -0.2, 0]], 0.012, 5); // prettier-ignore
    // the arm the helmsman pushes about, with throttle and a rag on the grip
    b.ink([0.35, 0.35, 0.36], K.chrome).tube([[-4.25, 1.0, 0.1], [-3.85, 1.16, 0.1], [-3.5, 1.2, 0.1]], 0.017, 7); // prettier-ignore
    b.ink([0.5, 0.05, 0.03], K.rough).tube([[-3.62, 1.19, 0.1], [-3.48, 1.2, 0.1]], 0.026, 8, { cap: true }); // prettier-ignore
  });
}
// ---- the long-tail boat of the canals: varnished planks, a striped awning, a lorry's engine on a pivot ----
function longtail() {
  const b = new Parts(26000),
    // along the boat: half width at the top, height of the top, depth of the keel
    wide = curve([[-5.0, 0.52], [-4.2, 0.66], [-2.4, 0.8], [0, 0.85], [2, 0.76], [3.6, 0.5], [4.7, 0.22], [5.6, 0.05]]), // prettier-ignore
    top = curve([[-5.0, 0.62], [-4, 0.52], [-1, 0.46], [1.6, 0.5], [3.4, 0.7], [4.6, 1.05], [5.6, 1.62]]), // prettier-ignore
    keel = curve([[-5.0, -0.12], [-3.5, -0.24], [0, -0.27], [2.6, -0.2], [3.9, 0.05], [4.8, 0.5], [5.6, 1.38]]), // prettier-ignore
    X = Array.from({ length: 25 }, (_, i) => mix(-5.0, 5.6, i / 24)),
    ring = (x, d = 0) => {
      const w = Math.max(wide(x) - d, 0.012),
        t = top(x) - (d ? 0.012 : 0),
        k = keel(x) + d,
        P = [[1, 1], [0.985, 0.7], [0.93, 0.42], [0.76, 0.16], [0.42, 0.03], [0, 0]]; // prettier-ignore
      return P.map(([u, v]) => [x, mix(k, t, v), w * u]);
    };
  b.ink([0.2, 0.075, 0.028], PLANK).sheet(X.map((x) => ring(x)), { mirror: true, out: [0, 0.3, 0], uv: (i, j) => [X[i], j / 5] }); // prettier-ignore
  b.ink([0.27, 0.13, 0.055], PLANK).sheet(X.slice(0, 24).map((x) => ring(x, 0.035)), { mirror: true, out: [0, 6, 0], uv: (i, j) => [X[i], j / 5] }); // prettier-ignore
  // rail, a painted band under it, stern board
  b.ink(BODY, K.flat).sheet(X.map((x) => { const w = wide(x), t = top(x); return [[x, t - 0.09, w + 0.004], [x, t - 0.075, w + 0.022], [x, t + 0.012, w + 0.022], [x, t + 0.02, w - 0.02], [x, t - 0.02, w - 0.045]]; }), { mirror: true, out: [0, 0.2, 0.55] }); // prettier-ignore
  b.ink(SECOND, K.flat).sheet(X.map((x) => { const w = wide(x) * 0.992, t = top(x); return [[x, t - 0.16, w + 0.012], [x, t - 0.115, w + 0.016]]; }), { mirror: true, out: [0, 0.2, 0] }); // prettier-ignore
  b.ink([0.2, 0.075, 0.028], PLANK).sheet([ring(-5.0).map((p) => [p[0], p[1], p[2]]), ring(-5.0).map((p) => [-5.0, p[1], 0])], { mirror: true, out: [-4, 0.3, 0] }); // prettier-ignore
  // floor of loose boards, ribs, thwarts with cushions
  b.ink([0.24, 0.12, 0.055], PLANK);
  for (const z of [-0.36, -0.12, 0.12, 0.36]) b.box(-0.7, -0.04, z, 6.6, 0.025, 0.225);
  b.ink([0.15, 0.06, 0.024], PLANK);
  for (let i = 0; i < 15; i++) {
    const x = -4.4 + i * 0.55,
      R = ring(x, 0.037);
    b.sheet([R.map((p) => [x - 0.02, p[1] + 0.012, p[2] * 0.97]), R.map((p) => [x + 0.02, p[1] + 0.012, p[2] * 0.97])], { mirror: true, out: [x, 6, 0] }); // prettier-ignore
  }
  for (const x of [2.2, 1.2, 0.2, -0.8, -1.8]) {
    b.ink([0.25, 0.12, 0.05], PLANK).box(x, 0.12, 0, 0.3, 0.03, 2 * wide(x) - 0.1);
    b.ink([0.3, 0.02, 0.02], K.vinyl);
    for (const s of s2) b.soft(x, 0.18, s * 0.34, 0.3, 0.07, 0.5, 0.025);
    b.ink([0.25, 0.12, 0.05], PLANK).put([x - 0.17, 0.2, 0], [0, 0.18, 0], null, (m) =>
      m.box(0, 0, 0, 0.02, 0.3, 2 * wide(x) - 0.2),
    );
  }
  // awning on thin posts, striped, with a scalloped edge
  const roof = (x, k = 1) => [[x, 1.56, 0.86 * k], [x, 1.68, 0.82 * k], [x, 1.8, 0.55 * k], [x, 1.85, 0.25 * k], [x, 1.86, 0]], // prettier-ignore
    RX = Array.from({ length: 22 }, (_, i) => mix(2.9, -2.6, i / 21));
  b.ink(BODY, CANVAS).sheet(RX.map((x) => roof(x)), { mirror: true, out: [0, 1, 0], uv: (i, j) => [RX[i], j] }); // prettier-ignore
  b.sheet(RX.map((x, i) => [[x, 1.56, 0.862], [x, i % 2 ? 1.5 : 1.45, 0.868]]), { mirror: true, out: [0, 1.5, 0], uv: (i, j) => [RX[i], j] }); // prettier-ignore
  b.ink([0.3, 0.16, 0.07], PLANK);
  for (const x of [2.85, 1.03, -0.78, -2.55]) {
    for (const s of s2) b.tube([[x, top(x) - 0.06, s * (wide(x) - 0.03)], [x, 1.62, s * 0.8]], 0.019, 7); // prettier-ignore
    b.tube(roof(x, 0.985).concat(roof(x, 0.985).slice(0, 4).reverse().map((p) => [p[0], p[1], -p[2]])).map((p) => [p[0], p[1] - 0.022, p[2]]), 0.013, 5); // prettier-ignore
  }
  for (const s of s2) b.tube([[2.9, 1.6, s * 0.8], [-2.6, 1.6, s * 0.8]], 0.011, 5); // prettier-ignore
  // life vests under the roof, a coil of rope, a tyre as fender on either side
  for (let i = 0; i < 5; i++) for (const s of s2) { b.ink([0.68, 0.16, 0.01], K.vinyl).soft(2.0 - i * 0.95, 1.55, s * 0.52, 0.3, 0.09, 0.26, 0.035); } // prettier-ignore
  b.ink([0.4, 0.33, 0.2], K.rough);
  for (let k = 0; k < 4; k++) b.lathe([3.5, 0.3 + k * 0.035, 0], 1, [[0.14, -0.018], [0.18, 0], [0.14, 0.018], [0.1, 0], [0.14, -0.018]], 16); // prettier-ignore
  for (const s of s2)
    for (const x of [1.7, -1.4]) {
      b.ink(BLACK, K.dark).lathe([x, 0.14, s * (wide(x) + 0.07)], 2, [[0.14, -0.05], [0.24, -0.06], [0.255, 0], [0.24, 0.06], [0.14, 0.05], [0.14, -0.05]], 18, { out: [x, 0.14, s * (wide(x) + 0.07)] }); // prettier-ignore
      b.ink([0.4, 0.33, 0.2], K.rough);
      rope(b, [x, 0.36, s * (wide(x) + 0.06)], [x, top(x), s * wide(x)], 0, 0.01);
    }
  // the prow: carved post with cloths of three colours and a garland, for the lady who looks after boats
  b.ink([0.2, 0.075, 0.028], PLANK).tube([[5.35, 1.35, 0], [5.62, 1.68, 0], [5.86, 2.08, 0], [5.98, 2.36, 0]], [0.075, 0.062, 0.045, 0.02], 9); // prettier-ignore
  [
    [0.62, 0.03, 0.16],
    [0.75, 0.42, 0.01],
    [0.02, 0.28, 0.1],
  ].forEach((c, k) => {
    // prettier-ignore
    const x = 5.56 + k * 0.055,
      y = 1.6 + k * 0.085;
    b.ink(c, CANVAS).lathe([x, y, 0], 1, [[0.085, -0.05], [0.1, 0], [0.085, 0.05]], 12); // prettier-ignore
    for (const s of s2) b.sheet([0, 1, 2, 3].map((i) => [[x - 0.05 - i * 0.03, y - i * 0.16, s * (0.09 + 0.012 * Math.sin(i * 2 + k))], [x + 0.05 - i * 0.02, y - i * 0.16, s * (0.09 + 0.02 * Math.cos(i * 2 + k))]]), { out: [x, y, 0] }); // prettier-ignore
  });
  b.ink([0.78, 0.4, 0.02], K.rough).tube(Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * 2 * Math.PI; return [5.75 + Math.sin(a) * 0.1, 1.78 - 0.17 * Math.cos(a), Math.sin(a) * 0.11]; }), 0.028, 7); // prettier-ignore
  b.ink([0.75, 0.74, 0.68], K.rough).tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * 2 * Math.PI; return [5.78 + Math.sin(a) * 0.08, 1.82 - 0.1 * Math.cos(a), Math.sin(a) * 0.09]; }), 0.02, 6); // prettier-ignore
  // place of the helmsman and the pivot of the engine
  b.ink([0.25, 0.12, 0.05], PLANK).box(-3.9, 0.06, 0, 1.1, 0.03, 1.25);
  b.box(-4.72, 0.3, 0, 0.12, 0.2, 1.2);
  b.ink([0.1, 0.1, 0.105], K.dark).tube([[-4.7, 0.3, 0], [-4.7, 0.62, 0]], 0.05, 9); // prettier-ignore
  motor(b);
  b.ink([1, 1, 1], K.head).quad([5.52, 1.2, 0.05], [5.52, 1.2, -0.05], [5.52, 1.29, -0.05], [5.52, 1.29, 0.05], [[-1, -1], [1, -1], [1, 1], [-1, 1]], [1, 0, 0]); // prettier-ignore
  return { body: b, fork: { at: [-4.7, 0.62, 0], axis: [0, 1, 0] }, roof: [2.9, -2.6, 0.86, 1.72] };
}
// ---- an open speedboat with two outboards ----
function speedboat() {
  const b = new Parts(24000),
    beam = curve([[-3.7, 1.08], [-1.5, 1.18], [0.6, 1.16], [2.0, 0.92], [3.0, 0.52], [3.6, 0.16], [3.8, 0.03]]), // prettier-ignore
    top = curve([[-3.7, 0.72], [-1, 0.76], [1.4, 0.88], [3.0, 1.02], [3.8, 1.08]]), // prettier-ignore
    chine = curve([[-3.7, 0.0], [0, 0.03], [1.8, 0.2], [3.0, 0.5], [3.8, 0.98]]), // prettier-ignore
    keel = curve([[-3.7, -0.34], [0.8, -0.36], [2.2, -0.2], [3.1, 0.18], [3.8, 0.92]]), // prettier-ignore
    X = Array.from({ length: 29 }, (_, i) => mix(-3.7, 3.8, (i / 28) ** 0.86)),
    ring = (x) => {
      const w = beam(x),
        c = w * mix(0.84, 0.6, ss(1, 3.8, x)),
        t = top(x),
        q = chine(x),
        k = keel(x);
      return [[x, t, w - 0.03], [x, t - 0.03, w], [x, t - 0.12, w], [x, mix(q, t, 0.45), mix(c, w, 0.62)], [x, q + 0.03, c + 0.03], [x, q, c], [x, mix(k, q, 0.5), c * 0.52], [x, k, 0]]; // prettier-ignore
    };
  b.ink(WHITE, K.flat).sheet(X.map(ring), { mirror: true, hardJ: [4, 5], out: [0, 0.4, 0], ink: (i, j) => (j === 2 ? BODY : j < 2 ? WHITE : j >= 5 ? [0.02, 0.03, 0.05] : WHITE) }); // prettier-ignore
  b.ink(BLACK, K.dark).sheet(X.map((x) => [[x, top(x) - 0.1, beam(x) + 0.001], [x, top(x) - 0.085, beam(x) + 0.028], [x, top(x) - 0.05, beam(x) + 0.028], [x, top(x) - 0.035, beam(x) + 0.001]]), { mirror: true, out: [0, 0.6, 0.6] }); // prettier-ignore
  b.ink(WHITE, K.flat).sheet([ring(-3.7), ring(-3.7).map((p) => [p[0], p[1], 0])], { mirror: true, out: [0, 0.3, 0] });
  // deck forward, side decks, cockpit
  const inner = (x) => Math.max(0.02, beam(x) - 0.24),
    fore = X.filter((x) => x > 1.45);
  b.ink(WHITE, K.flat).sheet(fore.map((x) => [[x, top(x), beam(x) - 0.03], [x, top(x) + 0.05 * Math.min(1, beam(x)), beam(x) * 0.5], [x, top(x) + 0.075 * Math.min(1, beam(x)), 0]]), { mirror: true, out: [2, -5, 0] }); // prettier-ignore
  const cock = X.filter((x) => x <= 1.5 && x >= -3.4);
  b.sheet(cock.map((x) => [[x, top(x), beam(x) - 0.03], [x, top(x) + 0.008, beam(x) - 0.1], [x, top(x), inner(x)], [x, 0.34, inner(x) - 0.03], [x, 0.3, inner(x) - 0.1]]), { mirror: true, hardJ: [2], out: [-1, 5, 0] }); // prettier-ignore
  b.ink([0.3, 0.17, 0.08], PLANK).sheet(cock.map((x) => [[x, 0.3, inner(x) - 0.08], [x, 0.3, 0]]), { mirror: true, out: [-1, -5, 0], uv: (i) => [cock[i], 9] }); // prettier-ignore
  b.ink(WHITE, K.flat).quad([1.48, 0.3, 0.9], [1.48, 0.3, -0.9], [1.48, 0.9, -0.82], [1.48, 0.9, 0.82], null, [-1, 0, 0]);
  b.quad([-3.4, 0.3, 1], [-3.4, 0.3, -1], [-3.4, 0.7, -1], [-3.4, 0.7, 1], null, [1, 0, 0]);
  b.box(-3.55, 0.68, 0, 0.32, 0.05, 2.1);
  // seats: bench across the stern, two loungers ahead, two chairs at the console
  b.ink([0.62, 0.58, 0.5], K.vinyl);
  b.soft(-2.55, 0.62, 0, 0.62, 0.14, 1.7, 0.04).put([-2.95, 0.88, 0], [0, 0.16, 0], null, (m) =>
    m.soft(0, 0, 0, 0.13, 0.5, 1.7, 0.04),
  );
  b.ink(WHITE, K.flat).box(-2.55, 0.3, 0, 0.56, 0.25, 1.62);
  for (const z of [0.45, -0.45]) {
    b.ink(STEEL, K.chrome).tube([[-0.6, 0.3, z], [-0.6, 0.84, z]], 0.045, 10); // prettier-ignore
    b.ink([0.62, 0.58, 0.5], K.vinyl).soft(-0.6, 0.91, z, 0.48, 0.13, 0.5, 0.045);
    b.put([-0.845, 1.13, z], [0, 0.14, 0], null, (m) => m.soft(0, 0, 0, 0.1, 0.36, 0.48, 0.045));
    b.ink(BODY, K.vinyl).put([-0.837, 1.13, z], [0, 0.14, 0], null, (m) => m.soft(0, 0, 0, 0.105, 0.26, 0.2, 0.03));
  }
  // console across the bows' end of the cockpit
  b.ink(WHITE, K.flat);
  for (const s of s2) {
    b.sheet([[0.95, 0.3, 0.86], [0.42, 0.3, 0.98], [0.3, 0.98, 0.96], [0.42, 1.2, 0.94], [0.95, 1.16, 0.86]].map(([x, y, z]) => [[x, y, s * 0.2], [x, y, s * z]]), { hardI: [1, 2, 3], out: [0.7, 0.7, s * 0.55] }); // prettier-ignore
    b.quad([0.95, 0.3, s * 0.2], [0.42, 0.3, s * 0.2], [0.42, 1.19, s * 0.2], [0.95, 1.16, s * 0.2], null, [0, 0, -s]);
  }
  // rails, cleats, bow roller, bimini on a steel frame
  b.ink(STEEL, K.chrome);
  for (const s of s2) {
    b.tube([1.5, 2.0, 2.6, 3.1, 3.5, 3.72].map((x) => [x, top(x) + 0.3 * ss(1.5, 1.9, x), s * Math.max(0, beam(x) - 0.08)]), 0.0135, 7); // prettier-ignore
    for (const x of [2.0, 2.6, 3.1, 3.5]) b.tube([[x, top(x), s * (beam(x) - 0.08)], [x, top(x) + 0.3, s * (beam(x) - 0.08)]], 0.011, 6); // prettier-ignore
    b.tube([[-0.1, 0.78, s * 1.06], [-0.45, 1.6, s * 1.04], [-0.55, 2.12, s * 0.98]], 0.016, 7); // prettier-ignore
    b.tube([[-2.3, 0.76, s * 1.06], [-2.0, 1.6, s * 1.04], [-1.85, 2.12, s * 0.98]], 0.016, 7); // prettier-ignore
    b.soft(-3.3, 0.76, s * 0.96, 0.16, 0.035, 0.03, 0.01);
  }
  b.tube([[3.72, 1.38, 0.0], [3.72, 1.38, 0]], 0.0135, 5); // prettier-ignore
  const canopy = (x, y) => [[x, y - 0.1, 1.02], [x, y - 0.015, 0.95], [x, y + 0.045, 0.6], [x, y + 0.06, 0]]; // prettier-ignore
  b.ink(BODY, CANVAS).sheet([[-0.25, 2.04], [-0.5, 2.14], [-1.2, 2.18], [-1.9, 2.14], [-2.35, 2.02]].map(([x, y]) => canopy(x, y)), { mirror: true, out: [-1.2, 1, 0], uv: () => [0, 9] }); // prettier-ignore
  // two outboards
  b.of(PART.fork, () => {
    for (const s of s2) {
      const z = s * 0.42,
        cowl = (y, x0, x1, w) => Array.from({ length: 17 }, (_, k) => { const a = (k / 16) * 2 * Math.PI, c = Math.cos(a), n = Math.sin(a), q = 1 / (Math.abs(c) ** 3 + Math.abs(n) ** 3) ** (1 / 3); return [mix(x1, x0, (c * q + 1) / 2), y, z + n * q * w]; }); // prettier-ignore
      b.ink([0.02, 0.022, 0.026], K.flat).sheet([cowl(0.78, -3.86, -4.36, 0.13), cowl(0.86, -3.8, -4.5, 0.19), cowl(1.12, -3.8, -4.52, 0.195), cowl(1.3, -3.86, -4.48, 0.17), cowl(1.37, -3.98, -4.34, 0.1), cowl(1.38, -4.15, -4.16, 0.005)], { loop: true, out: [-4.15, 1.05, z] }); // prettier-ignore
      b.ink(BODY, K.flat).sheet([cowl(0.9, -3.795, -4.507, 0.193), cowl(0.96, -3.795, -4.513, 0.197)], { loop: true, out: [-4.15, 0.9, z] }); // prettier-ignore
      b.ink([0.05, 0.053, 0.06], K.flat).sheet([cowl(0.8, -3.95, -4.3, 0.09), cowl(0.2, -3.95, -4.24, 0.065), cowl(-0.2, -3.97, -4.26, 0.045), cowl(-0.42, -4.0, -4.24, 0.05)], { loop: true, out: [-4.12, 0.2, z] }); // prettier-ignore
      b.ball(-4.14, -0.44, z, 0.26, 0.07, 0.07, 12, 7).box(-4.2, -0.16, z, 0.42, 0.014, 0.24).sheet([[[-4.0, -0.48, z], [-4.22, -0.48, z]], [[-4.1, -0.72, z], [-4.24, -0.72, z]]]); // prettier-ignore
      b.ink(STEEL, K.chrome);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * Math.PI, at = (r, t, x) => [x, -0.44 + Math.cos(a + t) * r, z + Math.sin(a + t) * r]; b.sheet([[at(0.05, -0.25, -4.38), at(0.05, 0.25, -4.44)], [at(0.13, -0.4, -4.37), at(0.13, 0.35, -4.45)], [at(0.18, -0.2, -4.39), at(0.18, 0.2, -4.43)]]); } // prettier-ignore
      b.ink([0.05, 0.053, 0.06], K.flat).box(-3.82, 0.36, z, 0.22, 0.4, 0.2);
    }
  });
  // windscreen, wheel, dials
  const g = new Parts(400),
    t = new Parts(3000),
    frame = [[0.98, 1.17, 0.0], [0.92, 1.16, 0.5], [0.72, 1.15, 0.85], [0.35, 1.13, 1.0]], // prettier-ignore
    head = [[0.68, 1.52, 0.0], [0.63, 1.51, 0.46], [0.48, 1.49, 0.76], [0.2, 1.44, 0.93]]; // prettier-ignore
  for (const s of s2)
    for (let i = 0; i < 3; i++) {
      const z = (p) => [p[0], p[1], p[2] * s],
        w = Math.hypot(frame[i][0] - frame[i + 1][0], frame[i][2] - frame[i + 1][2]);
      g.ink([w, 0.45, 1], K.glass).quad(z(frame[i]), z(frame[i + 1]), z(head[i + 1]), z(head[i]), [[0, 0], [1, 0], [1, 0.9], [0, 0.9]], [0.8, 0.5, s * i * 0.3]); // prettier-ignore
    }
  b.ink(STEEL, K.chrome).tube([...head].reverse().map((p) => [p[0], p[1] + 0.005, -p[2]]).concat(head.slice(1).map((p) => [p[0], p[1] + 0.005, p[2]])), 0.013, 7); // prettier-ignore
  const T = { dash: [0.03, 0.03, 0.032], tone: [0.03, 0.03, 0.03], seat: M.leather };
  helm(t, { at: [0.02, 1.13, 0.45], tilt: 0.5, r: 0.17 }, T);
  t.ink([0.02, 0.02, 0.021], M.plastic).put([0.36, 1.12, 0.45], [0, 0.45, 0], null, (m) =>
    m.soft(0.02, 0.0, 0, 0.04, 0.2, 0.42, 0.02),
  );
  const D = dials(t, 0.335, 1.125, 0.45, 0.45, 0.06, 0.09);
  return { body: b, glass: g, inside: t, dials: D, cab: [[0.95, 0.65, -2.3, -2.4], [1.0, 1.0, 1.0, 2.05]], fork: { at: [-3.78, 0.6, 0], axis: [0, 1, 0] }, roof: [-0.25, -2.35, 1.0, 2.08] }; // prettier-ignore
}
// ---- jet-ski ----
function jetski() {
  const b = new Parts(9000),
    X = [-1.55, -1.3, -0.9, -0.3, 0.3, 0.8, 1.15, 1.4, 1.58], // prettier-ignore
    beam = curve([[-1.55, 0.48], [-0.8, 0.56], [0.2, 0.55], [0.9, 0.42], [1.35, 0.22], [1.58, 0.05]]), // prettier-ignore
    rail = curve([[-1.55, 0.26], [-0.5, 0.27], [0.5, 0.33], [1.2, 0.45], [1.58, 0.52]]), // prettier-ignore
    keel = curve([[-1.55, -0.2], [0.5, -0.22], [1.1, -0.06], [1.45, 0.24], [1.58, 0.46]]); // prettier-ignore
  b.ink([0.02, 0.021, 0.024], K.flat).sheet(X.map((x) => { const w = beam(x), r = rail(x), k = keel(x); return [[x, r, w], [x, r - 0.05, w + 0.02], [x, r - 0.1, w * 0.98], [x, mix(k, r, 0.35), w * 0.86], [x, mix(k, r, 0.18), w * 0.45], [x, k, 0]]; }), { mirror: true, hardJ: [2, 3], out: [0, 0.1, 0] }); // prettier-ignore
  b.sheet([-1.55].concat(-1.55).map((x, i) => [[x, 0.26, i ? 0 : 0.48], [x, 0.0, i ? 0 : 0.42], [x, -0.2, 0]]), { mirror: true, out: [0, 0.1, 0] }); // prettier-ignore
  // foot wells with rubber, the deck rising to the bonnet
  b.ink(BLACK, K.vinyl).sheet(X.slice(0, 6).map((x) => [[x, rail(x), beam(x)], [x, 0.24, beam(x) - 0.06], [x, 0.24, 0.2]]), { mirror: true, out: [-0.3, -4, 0] }); // prettier-ignore
  const deck = (x, y, w, f) => [[x, rail(x) - 0.01, f], [x, mix(rail(x), y, 0.5), w * 1.02], [x, y - 0.03, w * 0.82], [x, y, w * 0.4], [x, y + 0.01, 0]]; // prettier-ignore
  b.ink(BODY, K.flat).sheet([deck(-1.5, 0.3, 0.3, 0.44), deck(-1.2, 0.52, 0.17, 0.2), deck(-0.4, 0.62, 0.15, 0.19), deck(0.1, 0.7, 0.18, 0.22), deck(0.42, 0.84, 0.22, 0.42), deck(0.75, 0.8, 0.26, 0.43), deck(1.1, 0.68, 0.22, 0.33), deck(1.4, 0.56, 0.12, 0.17), deck(1.57, 0.51, 0.03, 0.04)], { mirror: true, out: [0, 0.2, 0], ink: (i, j) => (j === 0 ? WHITE : j === 1 && i > 3 ? SECOND : BODY) }); // prettier-ignore
  b.ink([0.03, 0.03, 0.033], K.vinyl);
  const pad = (x, y0, y1, w) => [[x, y0, w], [x, mix(y0, y1, 0.7), w * 1.02], [x, y1 - 0.012, w * 0.8], [x, y1, w * 0.4], [x, y1 + 0.002, 0]]; // prettier-ignore
  b.sheet([pad(0.12, 0.66, 0.72, 0.1), pad(0.02, 0.6, 0.745, 0.155), pad(-0.35, 0.58, 0.735, 0.17), pad(-0.62, 0.57, 0.76, 0.175), pad(-0.7, 0.57, 0.8, 0.175), pad(-1.05, 0.55, 0.81, 0.17), pad(-1.22, 0.5, 0.74, 0.13), pad(-1.26, 0.48, 0.62, 0.1)], { mirror: true, out: [-0.5, 0.5, 0] }); // prettier-ignore
  b.ink(BLACK, K.pane).quad([0.62, 0.86, 0.17], [0.62, 0.86, -0.17], [0.42, 1.0, -0.15], [0.42, 1.0, 0.15], [[-1, 0], [1, 0], [1, 1], [-1, 1]], [0.6, 0.8, 0]); // prettier-ignore
  b.ink(BLACK, K.dark).box(-1.62, -0.06, 0, 0.16, 0.14, 0.2);
  b.of(PART.fork, () => {
    b.ink(BODY, K.flat).soft(0.33, 0.93, 0, 0.16, 0.07, 0.16, 0.03);
    b.ink(BLACK, K.dark).tube([[0.24, 0.99, -0.35], [0.29, 0.98, -0.18], [0.33, 0.95, 0], [0.29, 0.98, 0.18], [0.24, 0.99, 0.35]], 0.013, 7); // prettier-ignore
    for (const s of s2) b.tube([[0.265, 0.985, s * 0.24], [0.235, 0.992, s * 0.365]], 0.019, 9, { cap: true }); // prettier-ignore
    b.put([0.27, 0.975, 0], [0, 0.6, 0], null, (m) => m.ink(BLACK, K.dark).soft(0, 0, 0, 0.09, 0.03, 0.12, 0.012));
  });
  for (const s of s2) b.ink(BLACK, K.dark).tube([[0.72, 0.72, s * 0.25], [0.68, 0.84, s * 0.34]], 0.014, 5).ball(0.67, 0.87, s * 0.37, 0.035, 0.05, 0.08, 10, 6); // prettier-ignore
  return { body: b, fork: { at: [0.33, 0.9, 0], axis: [-0.38, 0.925, 0] } };
}
// ---- the painted fishing boat of the far south, with the engine of the long-tail boat ----
function kolae() {
  const b = paint(new Parts(60000));
  motor(b);
  return { body: b, fork: { at: [-4.7, 0.62, 0], axis: [0, 1, 0] } };
}
export const BOATS = { longtail, speedboat, jetski, kolae };
// the jet-ski from further off than its full model is drawn: the same outline, with a saddle at the height somebody sits at. A rival is seen like this
function ski(b) {
  const HULL = [[-1.55, 0.48, 0.26, -0.2], [-0.9, 0.555, 0.27, -0.2], [0.2, 0.55, 0.3, -0.2], [1.05, 0.36, 0.43, -0.07], [1.58, 0.05, 0.52, 0.46]], // prettier-ignore
    TOP = [[-1.4, 0.36, 0.3], [-1.15, 0.54, 0.19], [-0.4, 0.62, 0.19], [0.15, 0.72, 0.22], [0.5, 0.88, 0.38], [0.95, 0.8, 0.36], [1.5, 0.54, 0.08]], // prettier-ignore
    how = { mirror: true, out: [0, 0.2, 0] };
  b.ink([0.02, 0.021, 0.024], K.flat).sheet(HULL.filter((_, i) => i % 2 === 0).map(([x, w, r, k]) => [[x, r, 0], [x, r, w], [x, r - 0.12, w], [x, k, 0]]), how); // prettier-ignore
  b.ink(BODY, K.flat).sheet(TOP.filter((_, i) => i % 2 === 0).map(([x, y, w]) => [[x, 0.26, w * 1.05], [x, y - 0.05, w * 0.9], [x, y, 0]]), how); // prettier-ignore
  b.ink([0.03, 0.03, 0.033], K.vinyl).box(-0.48, 0.55, 0, 1.15, 0.22, 0.34, 0.85);
  b.ink(BLACK, K.dark).box(0.28, 0.94, 0, 0.05, 0.05, 0.7);
}
// for boats that others steer or that lie at a pier: the full thing close by, its hull and roof further off
export function afloat(b, id, lod) {
  const far = id === 'kolae' && lod < 2 && paint(new Parts(6000), { rough: true }),
    all = far || BOATS[id]().body;
  // (the jet-ski is a small thing: all of it at middle range as well)
  if (lod === 2 || far || (lod && id === 'jetski')) {
    const map = new Map(),
      copy = (i) => {
        const o = i * 12,
          v = all.v,
          j = b.vert(v[o], v[o + 1], v[o + 2], v[o + 3], v[o + 4], v[o + 5], v[o + 10], v[o + 11]);
        for (let k = 6; k < 10; k++) b.v[j * 12 + k] = v[o + k];
        return j;
      };
    for (let k = 0; k < all.ni; k += 3) b.face(...[0, 1, 2].map((e) => { const i = all.i[k + e]; return map.get(i) ?? (map.set(i, copy(i)), map.get(i)); })); // prettier-ignore
    return;
  }
  if (id === 'jetski') return ski(b);
  const [l, w, h] = { longtail: [5.3, 0.82, 0.5], speedboat: [3.75, 1.16, 0.8] }[id],
    n = lod ? 9 : 5,
    X = Array.from({ length: n }, (_, i) => mix(-l, l, i / (n - 1))),
    f = (x) => Math.sqrt(Math.max(0.0004, 1 - ss(0, l, x) ** 1.6)), // narrower towards the bow
    up = (x) => h + (id === 'longtail' ? 1.1 : 0.3) * ss(l * 0.45, l, x) ** 1.5;
  b.ink(id === 'longtail' ? [0.2, 0.075, 0.028] : WHITE, id === 'longtail' ? PLANK : K.flat);
  b.sheet(X.map((x) => [[x, up(x) - 0.05, 0], [x, up(x), w * f(x)], [x, 0.05, w * 0.85 * f(x)], [x, -0.2, 0]]), { mirror: true, out: [0, 0.2, 0], hardJ: [1], uv: (i) => [X[i], 0.5] }); // prettier-ignore
  const [a, c, y] = id === 'longtail' ? [2.9, -2.6, 1.8] : [-0.25, -2.35, 2.12];
  b.ink(BODY, CANVAS).sheet([a, (a + c) / 2, c].map((x) => [[x, y - 0.22, w], [x, y, w * 0.6], [x, y + 0.05, 0]]), { mirror: true, out: [(a + c) / 2, 0, 0], uv: () => [0, 0] }); // prettier-ignore
}

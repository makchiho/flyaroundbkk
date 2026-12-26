// City bus and lorry. From outside they are the street's own models with their wheels as parts; their windows are painted by the shader, so
// from the driver's seat another model takes over: the front of the inside with dashboard, posts, doors, seats and real panes.
import { K } from '../../traffic/kinds.js';
import { mix, ss } from '../../traffic/mesh.js';
import { bus, truck, STYLES } from '../../traffic/big.js';
import { Parts, PART } from './parts.js';
import { M, dials, helm, seat } from './cars.js';
const N = 12,
  s2 = [1, -1],
  flat4 = [[0, 0], [1, 0], [1, 1], [0, 1]], // prettier-ignore
  STEEL = [0.55, 0.55, 0.56],
  BLACK = [0.016, 0.016, 0.017];
const ROOMS = {
  // front of the glass at its foot and head, back wall, half width, floor, foot and head of the windscreen, sill of the side windows, ceiling
  bus: { foot: 5.86, head: 5.62, back: -5.4, w: 1.2, floor: 0.95, y0: 1.12, y1: 2.45, sill: 1.42, side: 2.42, roof: 2.86, dash: 5.52, posts: [5.05, 3.62, 2.2, 0.78, -0.64, -2.06, -3.48, -4.9], tone: [0.03, 0.12, 0.3], lining: [0.36, 0.36, 0.34], z: 0.72 }, // prettier-ignore
  lorry: { foot: 3.5, head: 3.24, back: 1.84, w: 1.0, floor: 0.98, y0: 1.42, y1: 2.14, sill: 1.46, side: 2.08, roof: 2.3, dash: 3.14, posts: [2.98, 1.95], tone: [0.1, 0.03, 0.02], lining: [0.24, 0.22, 0.19], z: 0.6 }, // prettier-ignore
};
function room(id, spec) {
  const R = ROOMS[id],
    t = new Parts(16000),
    g = new Parts(600),
    { w, floor, y0, y1, sill, side, roof, dash, z } = R,
    T = { seat: id === 'bus' ? M.cloth : M.leather, tone: R.tone, lining: R.lining, dash: [0.045, 0.045, 0.047] },
    at = (y) => mix(R.foot, R.head, (y - y0) / (y1 - y0)), // x of the front at a height
    tilt = 0.12;
  // windscreen and what frames it
  g.ink([2 * (w - 0.06), y1 - y0, 0], K.glass).quad([at(y0), y0, w - 0.06], [at(y0), y0, 0.06 - w], [at(y1), y1, 0.12 - w], [at(y1), y1, w - 0.12], [[1, 0], [-1, 0], [-1, 1], [1, 1]], [1, 0.1, 0]); // prettier-ignore
  t.ink(T.lining, M.liner);
  const post = (x, a, b, wide) => { for (const s of s2) t.box(x, a, s * (w - 0.025), wide, b - a, 0.05); }; // prettier-ignore
  for (const s of s2) t.tube([[at(y0) - 0.03, y0 - 0.1, s * (w - 0.05)], [at(y1) - 0.03, y1 + 0.05, s * (w - 0.1)]], 0.06, 8); // prettier-ignore
  t.quad(
    [at(y1) + 0.01, y1 - 0.03, w],
    [at(y1) + 0.01, y1 - 0.03, -w],
    [at(y1) - 0.35, roof, -w],
    [at(y1) - 0.35, roof, w],
    null,
    [-1, -0.4, 0],
  );
  // ceiling, coved at the sides; in the bus two rows of lamps and rails with loops
  const cove = (x) => [[x, side + 0.02, w - 0.01], [x, mix(side, roof, 0.7), w - 0.05], [x, roof - 0.02, w - 0.2], [x, roof, w - 0.45], [x, roof, 0]]; // prettier-ignore
  t.sheet([cove(at(y1) - 0.1), cove(mix(dash, R.back, 0.5)), cove(R.back)], { mirror: true, out: [0, 9, 0] });
  // walls under the windows, floor, back
  const wall = (x) => [[x, sill, w - 0.02], [x, sill - 0.03, w - 0.055], [x, floor, w - 0.055]]; // prettier-ignore
  t.ink(T.lining.map((q) => q * 0.8), M.plastic).sheet([wall(R.foot - 0.05), wall(mix(R.foot, R.back, 0.5)), wall(R.back)], { mirror: true, hardJ: [1], out: [0, 1.2, 9] }); // prettier-ignore
  t.ink([0.05, 0.052, 0.055], M.carpet).quad(
    [R.foot, floor, w],
    [R.back, floor, w],
    [R.back, floor, -w],
    [R.foot, floor, -w],
    null,
    [0, 1, 0],
  );
  t.ink(T.lining, M.liner).quad([R.back, floor, -w], [R.back, floor, w], [R.back, roof, w], [R.back, roof, -w], null, [1, 0, 0]);
  t.box(mix(R.foot, R.back, 0.5), side, w - 0.03, R.foot - R.back - 0.2, 0.06, 0.05).box(mix(R.foot, R.back, 0.5), side, 0.03 - w, R.foot - R.back - 0.2, 0.06, 0.05); // prettier-ignore
  const X = [R.foot - 0.08, ...R.posts];
  for (let i = 0; i < X.length; i++) {
    if (i) post(X[i], sill - 0.02, side + 0.05, 0.075);
    if (i < X.length - 1)
      for (const s of s2) g.ink([X[i] - X[i + 1], side - sill, 2], K.glass).quad([X[i], sill, s * (w - 0.01)], [X[i + 1], sill, s * (w - 0.01)], [X[i + 1], side, s * (w - 0.01)], [X[i], side, s * (w - 0.01)], flat4, [0, 0, s]); // prettier-ignore
  }
  // dashboard round the driver
  const zs = Array.from({ length: 23 }, (_, i) => mix(-1, 1, i / 22) * (w - 0.07)),
    sect = (q) => {
      const near = ss(0.62, 0.3, Math.abs(q - z)), // it comes closer in front of the driver
        x = dash + 0.12 - 0.14 * near + (q < -0.2 ? 0.08 : 0),
        y = sill - 0.02 + 0.1 * near - (id === 'bus' ? 0.12 : 0) * (1 - near),
        H = 0.07 * ss(0.32, 0.22, Math.abs(q - z));
      return [[at(y0) - 0.02, Math.min(y0 - 0.02, y), q], [x + 0.12, y + H * 0.5, q], [x + 0.02 - H, y + H, q], [x - H, y - 0.02 + H, q], [x + H * 0.6, y - 0.045 + H * 0.3, q], [x + H * 0.6, y - 0.19, q], [x - 0.02, y - 0.22, q], [x + 0.03, y - 0.42, q], [x + 0.2, floor, q]]; // prettier-ignore
    };
  t.ink(T.dash, M.plastic).sheet(zs.map(sect), { hardJ: [3, 4], out: [dash + 0.4, sill - 0.3, 0] });
  const D = dials(t, dash - 0.0, sill + 0.035, z, tilt + 0.12, 0.075, 0.1);
  t.ink([1, 1, 1], M.keys).quad([dash + 0.0, sill - 0.09, z - 0.3], [dash + 0.0, sill - 0.09, z - 0.19], [dash + 0.0, sill + 0.05, z - 0.19], [dash + 0.0, sill + 0.05, z - 0.3], flat4, [-1, 0, 0]); // prettier-ignore
  helm(t, spec.bars, T);
  const [hx, hy, hz] = spec.seats[0].hip;
  seat(t, hx - 0.16, hy - 0.09, hz, 0.52, T, { lean: 0.12, back: 0.66 });
  t.ink(T.dash, M.plastic).box(hx + 0.05, floor, hz, 0.42, hy - 0.2 - floor, 0.4);
  // lever, mirror, a garland and a fan as every bus has them
  t.ink(STEEL, M.metal).tube([[hx + 0.35, floor, hz - 0.42], [hx + 0.33, hy + 0.08, hz - 0.36]], 0.011, 7); // prettier-ignore
  t.ink(BLACK, M.leather).ball(hx + 0.33, hy + 0.11, hz - 0.36, 0.032, 0.04, 0.032, 12, 7);
  const [mx, my] = [at(y1) - 0.12, y1 - 0.06];
  t.ink(BLACK, M.plastic).soft(mx, my, id === 'bus' ? 0.2 : 0, 0.04, 0.1, 0.42, 0.015);
  t.ink([1, 1, 1], M.mirror).quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [mx - 0.021, my + v * 0.042, (id === 'bus' ? 0.2 : 0) + u * 0.195]), [[-1, -1], [1, -1], [1, 1], [-1, 1]], [-1, 0, 0]); // prettier-ignore
  t.ink([1, 1, 1], M.flowers).tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * 2 * Math.PI; return [mx + 0.02, my - 0.16 - 0.1 * Math.cos(a), -0.12 + 0.05 * Math.sin(a)]; }), 0.013, 7); // prettier-ignore
  if (id === 'bus') {
    // rows of seats, rails, loops, the box for the fares and the frame of the front door
    for (let i = 0; i < 9; i++) for (const s of s2) if (i < 5 || s > 0 || i > 6) for (const q of [0.42, 0.88]) seat(t, 3.6 - i * 0.98, floor + 0.44, s * q, 0.43, T, { lean: 0.12, back: 0.62, rest: false, near: false }); // prettier-ignore
    t.ink([0.62, 0.45, 0.04], M.metal);
    for (const s of s2) {
      t.tube([[4.5, 2.62, s * 0.36], [-5.2, 2.62, s * 0.36]], 0.017, 7); // prettier-ignore
      for (let i = 0; i < 5; i++) t.tube([[3.9 - i * 1.96, floor, s * 0.24], [3.9 - i * 1.96, roof, s * 0.24]], 0.017, 7); // prettier-ignore
      t.ink([0.8, 0.8, 0.76], M.plastic);
      for (let i = 0; i < 14; i++) t.tube([[4.2 - i * 0.64, 2.6, s * 0.36], [4.2 - i * 0.64, 2.44, s * 0.36], [4.16 - i * 0.64, 2.36, s * 0.36], [4.24 - i * 0.64, 2.36, s * 0.36], [4.2 - i * 0.64, 2.44, s * 0.36]], 0.007, 4); // prettier-ignore
      t.ink([0.62, 0.45, 0.04], M.metal);
    }
    t.tube([[5.35, floor, 0.12], [5.35, 1.75, 0.12], [4.6, 1.75, 0.12], [4.6, floor, 0.12]], 0.017, 7); // prettier-ignore
  } else {
    seat(t, hx - 0.16, hy - 0.09, -hz, 0.52, T, { lean: 0.12, back: 0.66 });
    t.ink(T.tone, T.seat).soft(R.back + 0.3, hy - 0.06, 0, 0.5, 0.16, 0.6, 0.04);
  }
  return {
    glass: g,
    inside: t,
    dials: D,
    cab: [[R.foot, R.head, R.back, R.back], [w, w - 0.02, sill, side]], // prettier-ignore
    solo: true, // the inside replaces the body, never both
  };
}
export function big(id, spec, variant) {
  const b = new Parts(26000);
  (id === 'bus' ? bus : truck)(b, 2);
  b.sift((t) => {
    const part = Math.floor(b.v[t[0] * N + 9] / 32 + 0.001);
    return !part || part === variant;
  });
  spec.wheels.forEach((w, i) =>
    b.assign(PART.w0 + i, (t, m) => {
      const p = b.mid(t);
      return (m === K.tyre || m === K.rim) && p[2] * w.z > 0 && Math.hypot(p[0] - w.x, p[1] - w.r) < w.r * 1.1;
    }),
  );
  return { body: b, styles: STYLES[id === 'bus' ? 'bus' : 'truck'], ...room(id, spec) };
}

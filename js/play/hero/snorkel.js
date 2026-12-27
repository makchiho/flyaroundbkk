// Fins, and a diving mask with a snorkel for whole figures, cut to the face it sits on: one oval pane before eyes and nose, a dark skirt that follows the
// cheeks and the brow, a strap over the hair, and the tube on the left, from the lips up past the crown. Metres from the joint of the head.
import { Shape } from '../../th/folk/shapes.js';
import { BONE } from './rig.js';
import { cross, mix, ss, unit, abs, sin, cos, TAU } from './maths.js';

const RUBBER = [9, 10, 12],
  FRAME = [6, 92, 112],
  TIP = [236, 74, 14],
  ROUND = 40;
/** A: a body from figures.js */
export function snorkel(A, joint) {
  const [apart, height, half, high] = A.whole.eyes,
    eye = height - joint[1],
    head = [];
  for (let i = 0; i < A.pos.length; i += 3) {
    const q = [0, 1, 2].map((e) => A.pos[i + e] - joint[e]);
    if (q[1] > eye - 0.13 && q[1] < eye + 0.3 && abs(q[0]) < 0.25) head.push(q);
  }
  /** how far forward the face goes there */
  const front = (x, y, r = 0.009) => {
    let z = -1;
    for (const q of head) if (abs(q[0] - x) < r && abs(q[1] - y) < r && q[2] > z) z = q[2];
    return z > -1 ? z : front(x, y, r * 1.5);
  };
  const line = Array.from({ length: 16 }, (_, i) => eye - 0.012 - i * 0.003),
    nose = line.reduce((a, y) => (front(0, y, 0.005) > front(0, a, 0.005) ? y : a)),
    // from the middle of the pane: half as wide, and up and down
    wide = apart + half + 0.012,
    top = eye + high + 0.02,
    low = nose - 0.017,
    mid = (top + low) / 2,
    tall = (top - low) / 2,
    pane = front(0, nose, 0.006) + 0.0045,
    s = new Shape(),
    /** a round of the outline, k times as large: more a rounded box than an ellipse */
    ring = (k, z) =>
      Array.from({ length: ROUND + 1 }, (_, i) => {
        const a = (i / ROUND) * TAU,
          [c, d] = [cos(a), sin(a)].map((q) => Math.sign(q) * abs(q) ** 0.72),
          x = c * wide * k,
          y = mid + d * tall * k;
        return [x, y, z(x, y)];
      });
  const wall = (from, to, colour) => {
    const g = [from, to].map((r) =>
      r.map((q, i) => {
        const a = r[(i + 1) % ROUND],
          b = r[(i + ROUND - 1) % ROUND],
          n = unit(
            cross(
              [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
              from[i].map((v, e) => to[i][e] - v),
            ),
          );
        return s.dot(q, n[0] * q[0] + n[1] * (q[1] - mid) < 0 ? n.map((v) => -v) : n, [...colour, 0]);
      }),
    );
    for (let i = 0; i < ROUND; i++) s.index.push(g[0][i], g[1][i], g[1][i + 1], g[0][i], g[1][i + 1], g[0][i + 1]);
  };
  // a little into the skin, so that no light comes through between
  const seat = ring(1.1, (x, y) => Math.min(front(x, y) - 0.006, pane - 0.014)),
    edge = ring(1, () => pane - 0.004);
  // rubber bends evenly, and does not follow every lock and lash
  for (let t = 0; t < 3; t++) {
    const z = seat.map((q) => q[2]);
    for (let i = 0; i <= ROUND; i++) seat[i][2] = (z[(i + ROUND - 1) % ROUND] + 2 * z[i % ROUND] + z[(i + 1) % ROUND]) / 4;
  }
  wall(seat, edge, RUBBER);
  s.tube(seat, 0.0035, 6, RUBBER).tube(edge, 0.0048, 8, FRAME);

  // the strap lies on the hair, wherever that is, from one side of the frame round to the other
  const middle = -0.01,
    reach = (a, y) => {
      let r = 0.06;
      for (const q of head) {
        if (abs(q[1] - y) > 0.012) continue;
        const d = Math.hypot(q[0], q[2] - middle);
        if (d > r && q[0] * sin(a) + (q[2] - middle) * cos(a) > d * 0.985) r = d;
      }
      return r;
    },
    side = Math.atan2(wide * 1.04, pane - 0.01 - middle),
    N = 36,
    away = [];
  for (let i = 0; i <= N; i++) {
    const a = mix(side, TAU - side, i / N);
    away.push(reach(a, mid + 0.006 + 0.012 * ss(0, 0.3, i / N) * ss(1, 0.7, i / N)));
  }
  const strap = away.map((_, i) => {
    const a = mix(side, TAU - side, i / N),
      // stretched over the hollows between two locks
      r =
        i && i < N
          ? Math.max(away[i], (Math.max(...away.slice(Math.max(0, i - 3), i + 1)) + Math.max(...away.slice(i, i + 4))) / 2)
          : 0,
      end = i === 0 || i === N;
    return end
      ? [Math.sign(sin(a)) * wide * 1.02, mid + 0.006, pane - 0.01]
      : [sin(a) * (r + 0.002), mid + 0.006 + 0.012 * ss(0, 0.3, i / N) * ss(1, 0.7, i / N), middle + cos(a) * (r + 0.002)];
  });
  for (const up of [-0.006, 0, 0.006]) s.tube(strap.map(([x, y, z]) => [x, y + up, z]), 0.0042, 5, RUBBER); // prettier-ignore

  // the tube
  const lips = low - 0.016,
    bite = front(0, lips) - 0.002,
    far = Math.max(...head.filter((q) => abs(q[2] - 0.03) < 0.03 && q[1] > lips - 0.02).map((q) => q[0])) + 0.014,
    crown = Math.max(...head.map((q) => q[1])),
    way = [
      [0, lips, bite - 0.004],
      [0.012, lips - 0.002, bite + 0.014],
      [far * 0.55, lips - 0.012, bite + 0.004],
      [far * 0.92, lips - 0.006, mix(bite, 0.03, 0.6)],
      [far + 0.002, lips + 0.03, 0.036],
      [far + 0.004, mid, 0.028],
      [far + 0.002, crown - 0.02, 0.004],
      [far - 0.012, crown + 0.1, -0.026],
    ];
  const curve = [];
  for (let i = 0; i < way.length - 1; i++)
    for (let j = 0; j < 5; j++) {
      const [a, b, c, d] = [way[Math.max(0, i - 1)], way[i], way[i + 1], way[Math.min(way.length - 1, i + 2)]],
        t = j / 5;
      curve.push(
        b.map(
          (q, e) => q + 0.5 * t * (c[e] - a[e] + t * (2 * a[e] - 5 * q + 4 * c[e] - d[e] + t * (3 * (q - c[e]) + d[e] - a[e]))),
        ),
      );
    }
  const last = way[way.length - 1],
    under = curve[curve.length - 1];
  s.tube([[-0.02, lips, bite - 0.012], [0, lips, bite - 0.002], [0.02, lips, bite - 0.012]], 0.0075, 8, RUBBER); // prettier-ignore
  s.tube([...curve, last], 0.0092, 10, RUBBER);
  return s.tube([under, last, last.map((q, e) => q + (q - under[e]) * 0.4)], 0.0112, 10, TIP);
}
/** a fin for one foot, metres from its ankle: a rubber shoe round the front of the foot, and the blade with a rail on either side */
export function fin(A, s) {
  const [ankle, toe] = ['foot', 'toe'].map((n) => A.bind[BONE[n + s]]),
    d = unit([toe[0] - ankle[0], 0, toe[2] - ankle[2]]),
    side = [d[2], 0, -d[0]],
    // the longest toe, along the foot
    long = Math.hypot(toe[0] - ankle[0], toe[2] - ankle[2]) + 0.105,
    sole = -ankle[1],
    out = new Shape(),
    // along the foot, half as wide, half as high, its middle over the sole
    rows = [[0.004, 0.052, 0.064, 0.054], [0.05, 0.06, 0.06, 0.05], [long - 0.05, 0.07, 0.045, 0.036], [long + 0.004, 0.066, 0.029, 0.024], [long + 0.03, 0.06, 0.008, 0.014], [long + 0.12, 0.076, 0.005, 0.012], [long + 0.3, 0.098, 0.003, 0.008]], // prettier-ignore
    M = 16,
    at = (x, y, z) => ankle.map((_, e) => d[e] * x + side[e] * z + (e === 1 ? sole + y : 0));
  let was = null;
  rows.forEach(([x, wide, high, up], j) => {
    const now = Array.from({ length: M + 1 }, (_, i) => {
      const a = (i / M) * TAU,
        n = unit(at(0, cos(a) / high, sin(a) / wide).map((v, e) => v - (e === 1 ? sole : 0)));
      return out.dot(at(x, up + cos(a) * high, sin(a) * wide), n, [...(j < 4 ? RUBBER : FRAME), 0]);
    });
    if (was) for (let i = 0; i < M; i++) out.index.push(was[i], now[i], now[i + 1], was[i], now[i + 1], was[i + 1]);
    was = now;
  });
  const end = out.dot(at(long + 0.302, 0.008, 0), d, [...FRAME, 0]);
  for (let i = 0; i < M; i++) out.index.push(was[i], end, was[i + 1]);
  for (const q of [-1, 1]) out.tube(rows.slice(3).map(([x, wide, , up]) => at(x, up, q * wide)), 0.006, 6, RUBBER); // prettier-ignore
  return out;
}

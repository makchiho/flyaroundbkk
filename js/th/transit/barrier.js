// When a level crossing is shut: a pure function of the line, the place and the shared clock, so that all players wait for the same train.
//   what(line, i)          the i-th crossing of a line: { s, turn, w, rank, guarded, hut, seed }
//   shut(lines, s, t)      { down: 0 open .. 1 the booms lie, red: the lamps flash and the bell rings, train: whether one stands or runs on it }
import { consist } from './consist.js';
import { dice } from '../../play/online/clock.js';
const EARLY = 34, // seconds before the train that the bell begins
  LOWER = 27, // that the booms begin to fall
  FALL = 6.5,
  AFTER = 2.5, // seconds after its end that they rise again
  LIFT = 5.5;
export function what(line, i) {
  const [s, deg, w, rank] = line.cross[i],
    seed = Math.floor(dice(line.id.length * 977 + line.id.charCodeAt(0), Math.round(s)) * 4096),
    turn = (Math.max(28, Math.min(152, deg)) * Math.PI) / 180,
    guarded = rank >= 3 || (rank === 2 && seed % 10 < 6);
  return { s, turn, w: Math.max(3, w), rank, guarded, hut: rank >= 4 || (guarded && seed % 3 === 0) ? 1 + (seed >> 4) : 0, seed };
}
// the moment on a timetable at which the middle of the train is at x, or null where it never comes
function when(T, x) {
  const { S } = T;
  let a = 0,
    b = S.length - 1;
  if (x < S[0] || x > S[b]) return null;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    S[m] <= x ? (a = m) : (b = m);
  }
  const d = S[b] - S[a];
  return T.T[a] + (d > 1e-6 ? ((x - S[a]) / d) * (T.T[b] - T.T[a]) : 0);
}
/** [when its nose comes to s, when its end has left it] of one train, or null */
export function passage(line, no, way, s) {
  const P = line.plan,
    m = P.order.length,
    T = P.tables[P.order[((no % m) + m) % m]],
    half = consist(line, line.kindOf(no), no, way).len / 2,
    a = when(T, s - half),
    b = when(T, s + half);
  if (a === null && b === null) return null;
  const base = P.phase + no * P.H;
  // one that ends or begins on the crossing itself is let through in its own time
  return way > 0 ? [base + (a ?? b - 20), base + (b ?? a + 20)] : [base - (b ?? a + 20), base - (a ?? b - 20)];
}
const ease = (x) => ((x = Math.max(0, Math.min(1, x))), x * x * (3 - 2 * x));
export function shut(lines, s, t) {
  const out = { down: 0, red: false, train: false, next: Infinity };
  // lines, or [line, metres on it]
  for (const q of lines) {
    const [l, x] = Array.isArray(q) ? q : [q, s];
    l.each(t, x - 1700, x + 1700, (no, way) => {
      const p = passage(l, no, way, x);
      if (!p) return;
      const [a, b] = p;
      if (t > a - EARLY && t < b + AFTER + LIFT * 0.6) out.red = true;
      if (t > a && t < b) out.train = true;
      if (a > t) out.next = Math.min(out.next, a - t);
      out.down = Math.max(out.down, Math.min(ease((t - a + LOWER) / FALL), ease((b + AFTER + LIFT - t) / LIFT)));
    });
  }
  return out;
}

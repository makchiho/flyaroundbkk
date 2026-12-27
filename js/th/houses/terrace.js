// Houses on a slope: where the ground before a front lies more than 0.6 m below the floor, a walk with a rail runs along it on a wall that
// holds the hill, one flight of steps leads down, water pipes stick out, and something grows at the foot.
import {
  M,
  FLOOR,
  h11,
  concrete,
  footing,
  flight,
  way,
  railing,
} from "./parts.js";
import * as T from "./things.js";

// In the frame of a wall (facing()). deep: how far out the walk should reach. True if one stands there now, false if ordinary steps will do
export function terrace(m, b, w, fine, deep = 1.5) {
  if (!m.land || b.drop < 0.6) return false;
  const l = w.l / 2,
    g = (x, z) => m.ground(x, z, -b.drop),
    N = Math.max(2, Math.ceil(w.l / 2.5));
  let most = 0;
  for (let i = 0; i <= N; i++) most = Math.max(most, -g(-l + (w.l * i) / N, 1));
  if (most < 0.6) return false;
  const r = (n) => h11(b.s * 61.7 + n * 7.31 + w.face * 3.3),
    room = Math.min(w.free - 0.3, w.front ? w.kerb - 0.1 : 9),
    go = room >= 1.15, // space for the way down; where it is narrow, the walk is no more than a ledge before the doors
    FLIGHT = Math.max(0.85, Math.min(1.15, room - 0.75)), // the width of the steps
    D = go ? Math.min(deep, room - FLIGHT) : Math.max(0.3, Math.min(room, 1.1)),
    top = FLOOR - 0.02;
  // foundations follow the ground: a piece every few metres
  for (let i = 0; i < N; i++) {
    const a = -l + (w.l * i) / N,
      e = a + w.l / N,
      low = Math.min(g(a, D), g(e, D), g(a, 0), g(e, 0)) - 0.4;
    if (low < top - 0.3)
      footing(m, b).box(
        a,
        e,
        low,
        top - 0.14,
        0,
        D,
        (i ? "l" : "") + (i < N - 1 ? "r" : "") + "dbu",
      );
  }
  m.ink([0.45, 0.43, 0.4], M.yard, 0).top(-l, l, 0, D + 0.06, top);
  concrete(m, [0.5, 0.48, 0.45]).box(
    -l - 0.05,
    l + 0.05,
    top - 0.14,
    top,
    0,
    D + 0.06,
    "bu",
  );
  m.solid(-l, l, 0, D, -b.drop - 0.4, top, 2);
  const c = [[0.5, 0.52, 0.52], [0.12, 0.24, 0.2], [0.42, 0.42, 0.4], [0.16, 0.22, 0.34]][Math.floor(r(1) * 3.99)]; // prettier-ignore
  let gap = null,
    busy = [0, 0];
  if (go) {
    // the way down that takes the fewest steps, from the end or from the middle of the walk
    let best = null;
    for (const dir of [1, -1])
      for (const t of [0, 0.25, 0.5, 0.75]) {
        const x = -dir * (l - 0.55) + dir * t * (w.l - 1.1),
          n = way(m, x + dir * 0.55, D + FLIGHT / 2, top, dir)[1],
          over = Math.max(0, n * 0.28 + 0.55 - (l - dir * x)); // beyond the house another one may stand
        if (!best || n + over * 9 < best[0]) best = [n + over * 9, x, dir, n];
      }
    const [, x, dir, n] = best;
    gap = [x - 0.55, x + 0.55];
    footing(m, b).box(
      x - 0.55,
      x + 0.55,
      Math.min(g(x - 0.55, D + FLIGHT), g(x + 0.55, D + FLIGHT)) - 0.3,
      top - 0.01,
      D,
      D + FLIGHT,
      "dbu",
    );
    concrete(m, [0.5, 0.48, 0.45]).top(
      x - 0.55,
      x + 0.55,
      D + 0.05,
      D + FLIGHT,
      top - 0.005,
    );
    m.solid(x - 0.55, x + 0.55, D, D + FLIGHT, -b.drop - 0.4, top, 2);
    if (n) flight(m, x + dir * 0.55, D, FLIGHT, top, dir, [0.45, 0.43, 0.4]);
    // the landing is open only towards the steps
    if (n > 2) {
      railing(
        m,
        x - 0.55,
        x + 0.55,
        top,
        D + FLIGHT - 0.05,
        c,
        0.95,
        false,
        fine,
      );
      m.put(x - dir * 0.52, 0, D, Math.PI / 2, (m) =>
        railing(m, -FLIGHT, 0, top, 0, c, 0.95, false, fine),
      );
    }
    const far = x + dir * (0.55 + n * 0.28);
    busy = [Math.min(x - 0.55, far) - 0.2, Math.max(x + 0.55, far) + 0.2];
  }
  for (const [p, q] of gap ? [[-l, gap[0]], [gap[1], l]] : [[-l, l]]) if (q - p > 0.3) railing(m, p, q, top, D - 0.04, c, 0.95, false, fine); // prettier-ignore
  if (D > 0.7) for (const s of [-1, 1]) if (-g(s * l, D / 2) > 0.5) m.put(s * (l - 0.04), 0, 0, Math.PI / 2, (m) => railing(m, -D + 0.05, -0.05, top, 0, c, 0.95, false, fine)); // prettier-ignore
  if (!fine) return true;
  // pipes that let the water out of the hill, and what it leaves on the wall
  for (let x = -l + 0.9 + r(2); x < l - 0.4; x += 2.6 + r(3)) {
    const y = top - 0.75 - 0.25 * r(x),
      low = g(x, D + 0.1);
    if (y - low < 0.35 || (x > busy[0] && x < busy[1])) continue;
    m.ink([0.13, 0.125, 0.105], M.plain, 9).face(
      [x - 0.035, y, D + 0.008],
      [x - 0.09, low - 0.1, D + 0.008],
      [x + 0.08, low - 0.1, D + 0.008],
    );
    m.face(
      [x - 0.035, y, D + 0.008],
      [x + 0.08, low - 0.1, D + 0.008],
      [x + 0.035, y, D + 0.008],
    );
    m.ink([0.5, 0.52, 0.52], M.plain, 9, 90).rod(
      [x, y, D - 0.05],
      [x, y - 0.02, D + 0.13],
      0.04,
      7,
    );
  }
  // beds and creepers at the foot, clear of the steps
  if (room > D + 0.9)
    for (
      let i = 0, n = Math.max(1, Math.round(w.l / 2.4)), s = w.l / n;
      i < n;
      i++
    ) {
      const a = -l + i * s,
        x = a + s / 2,
        y = g(x, D + 0.3),
        q = (k) => r(40 + i * 9 + k);
      if ((a < busy[1] && a + s > busy[0]) || top - y < 0.5) continue;
      if (q(1) < 0.45) m.put(x, 0, D, 0, (m) => T.bed(m, -s / 2, s / 2, -y, q));
      if (q(2) < 0.4 && top - y > 1.1)
        m.put(x, y, D, 0, (m) =>
          T.creeper(m, -s * 0.45, s * 0.45, Math.min(top - y - 0.1, 2.6), q),
        );
    }
  return true;
}

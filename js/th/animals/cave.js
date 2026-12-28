// Bats that a place hangs under the roof of its cave: a few small groups asleep, high in the domes; at dusk a handful lets go one after the other and
// flies out the way the place says, and comes home before dawn. By the common clock.
//   dorm(P, rock, line, way, n)   in build(): line: [x, height, z, radius] along the middle of the cave, rock.f(x, y, z) > 0: rock; way: [x, y, z] of
//                                 the way out from the end of the line. build() runs in a worker: what it finds comes to the page as a point of
//                                 the kind `dorm`
//   moved(id, row, at, y0), colony(eye, hour, T, scene, put, roof, close)   the page. No three.js.
import { hypot } from './sum.js';
import { dice } from '../../play/online/clock.js';
const { PI, sin, cos, atan2, min, max, floor } = Math;
export function dorm(P, rock, line, way, n = 26) {
  if (P.brief) return null;
  const roof = (x, z) => {
    let y = 1.5;
    if (rock.f(x, y, z) > 0) return 0;
    while (y < 14 && rock.f(x, y, z) < 0) y += 0.2;
    if (y >= 14) return 0; // open to the sky
    for (let k = 0, a = y - 0.2; k < 5; k++) rock.f(x, (a + y) / 2, z) < 0 ? (a = (a + y) / 2) : (y = (a + y) / 2);
    return y;
  };
  // the highest spots of the roof, well apart from each other, and not in the light at either end
  const L = [];
  for (let i = 1; i + 2 < line.length; i++) {
    const [a, , b, r] = line[i],
      [c, , d] = line[i + 1],
      l = hypot(c - a, d - b);
    for (let t = 0; t < l; t += 1.2)
      for (const o of [-0.4, 0, 0.4]) {
        const x = a + ((c - a) * t - (d - b) * o * r) / l,
          z = b + ((d - b) * t + (c - a) * o * r) / l;
        L.push([x, roof(x, z), z, i]);
      }
  }
  L.sort((a, b) => b[1] - a[1]);
  const homes = [];
  for (const q of L) if (q[1] > 2.6 && homes.length < 4 && homes.every((h) => hypot(h[0] - q[0], h[2] - q[2]) > 7)) homes.push(q);
  const spots = [];
  for (let m = 0; homes.length && m < n; m++) {
    const [x0, y0, z0, i] = homes[floor(homes.length * dice(m, 1) ** 1.5)],
      a = dice(m, 2) * 2 * PI,
      r = 0.08 + 0.55 * dice(m, 3) ** 0.7,
      x = x0 + r * cos(a),
      z = z0 + r * sin(a),
      y = roof(x, z);
    if (y > y0 - 0.9 && y > 2.4 && spots.every((q) => hypot(q[0] - x, q[2] - z) > 0.09)) spots.push([x, y, z, i]);
  }
  if (spots.length)
    P.point({ id: 'dorm', name: '', local: '', x: homes[0][0], y: homes[0][1], z: homes[0][2], r: 1, kind: 'dorm', spots, way: [...line.slice(1).map(([x, , z]) => [x, 2.5, z]), ...way] }); // prettier-ignore
  return spots;
}
const dorms = new Map(); // id of the place -> { E, N, all }
export function moved(id, { spots, way }, at, y0) {
  const put = ([x, y, z]) => [...at.toCountry(x, z), y + y0],
    W = way.map(put);
  const all = spots.map((q, m) => {
    const s = 80021 + m * 7919,
      p = put(q),
      b = { s, p, yaw: dice(s, 1) * 2 * PI, size: 0.85 + 0.3 * dice(s, 2), goes: m % 3 === 0 };
    if (!b.goes) return b;
    // its way out: from its seat to the next bend of the tunnel, and so on
    // first of all it lets itself fall
    const to = W[q[3]],
      l = hypot(to[0] - p[0], to[1] - p[1]) || 1;
    b.way = [p, [p[0] + (to[0] - p[0]) / l, p[1] + (to[1] - p[1]) / l, Math.max(p[2] - 1.3, to[2])], ...W.slice(q[3])];
    b.at = [0];
    for (let i = 1; i < b.way.length; i++) {
      const [e, n, h] = b.way[i],
        [E, N, H] = b.way[i - 1];
      b.at.push(b.at[i - 1] + hypot(e - E, n - N, h - H));
    }
    return b;
  });
  dorms.set(id, { E: W[0][0], N: W[0][1], all });
}
const NIGH = 3,
  nigh = [];
const PACE = 4.5, // metres a second
  A = [0, 0, 0],
  B = [0, 0, 0];
// d metres on its way, the corners rounded
function along(b, d, o) {
  o[0] = o[1] = o[2] = 0;
  for (const off of [-1.4, 0, 1.4]) {
    const q = max(0, min(b.at[b.at.length - 1], d + off)),
      i = max(
        1,
        min(
          b.at.length - 1,
          b.at.findIndex((a) => a >= q),
        ),
      ),
      k = (q - b.at[i - 1]) / (b.at[i] - b.at[i - 1] || 1);
    for (let a = 0; a < 3; a++) o[a] += (b.way[i - 1][a] + (b.way[i][a] - b.way[i - 1][a]) * k) / 3;
  }
  return o;
}
/** scene(E, N): to the scene; roof(x, y, z): how high the rock over that spot is as it is drawn, coarser than what dorm() asked, or null;
 * close(x, y, z, yaw, size, seed, T, near): those that sleep, y the rock they hang from; near for the first two within NIGH metres (sleeper.js).
 * Puts whoever is near and at home, or on the wing */
export function colony(eye, hour, T, scene, put, roof = () => null, close = null) {
  nigh.length = 0;
  for (const { E, N, all } of dorms.values()) {
    const [X, Z] = scene(E, N);
    if (hypot(X - eye.x, Z - eye.z) > 170) continue;
    for (const b of all) {
      const evening = hour > 12,
        // seconds since it let go, or until it is home again
        gone = !b.goes ? 0 : (evening ? hour - 18.25 - 0.065 * dice(b.s, 5) : 5.45 + 0.065 * dice(b.s, 6) - hour) * 3600;
      if (gone > 0) {
        const d = gone * PACE;
        if (d > b.at[b.at.length - 1]) continue;
        along(b, d, A);
        along(b, d + 0.5, B);
        const [x, z] = scene(A[0], A[1]),
          k = evening ? 1 : -1,
          near = min(1, d / 3),
          t = T;
        put('bat', x + near * 0.35 * sin(t * 2.3 + b.s), A[2] + near * 0.22 * sin(t * 3.1 + b.s * 2), z + near * 0.35 * cos(t * 1.9 + b.s), atan2((B[1] - A[1]) * k, (B[0] - A[0]) * k), max(-0.6, min(0.6, atan2((B[2] - A[2]) * k, hypot(B[0] - A[0], B[1] - A[1])))), 0.3 * sin(t * 2.3 + b.s), 0.95 * sin(t * 56 + b.s), 1, dice(b.s, 7), b.size); // prettier-ignore
        continue;
      }
      const [x, z] = scene(b.p[0], b.p[1]);
      if (hypot(x - eye.x, z - eye.z) > 45) continue; // smaller than a point
      // the finer rock comes as one comes near: asked again now and then
      if (!(T < b.asks && T > b.asks - 9)) ((b.asks = T + 2 + (b.s % 3)), (b.p[2] = roof(x, b.p[2] - 1.6, z) ?? b.p[2]));
      const d = hypot(x - eye.x, z - eye.z, b.p[2] - eye.y);
      if (close && d < NIGH) {
        nigh.push([d, x, z, b]);
        continue;
      }
      asleep(b, x, z, T, put, close);
    }
  }
  nigh.sort((a, b) => a[0] - b[0]);
  nigh.forEach(([, x, z, b], i) => close(x, b.p[2], z, b.yaw, b.size, dice(b.s, 7), T, i < 2));
}
function asleep(b, x, z, T, put, close) {
  // now and then one stretches a wing or shivers
  const q = dice(b.s, floor(T / 7 + dice(b.s, 8)), 9),
    open = q > 0.95 ? 0.25 + 0.2 * sin(T * 3) : 0;
  if (close && !open) close(x, b.p[2], z, b.yaw, b.size, dice(b.s, 7), T, false);
  else put('bat', x, b.p[2] - 0.05 * b.size, z, b.yaw + 0.1 * sin(T * 0.4 + b.s), -PI / 2 + 0.05 * sin(T * 0.7 + b.s), 0, open ? 0.2 : 0, open, dice(b.s, 7), b.size); // prettier-ignore
}

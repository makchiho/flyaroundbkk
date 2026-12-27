// The horse carriages that go round the village: from the forecourt along the road, through the lanes north of the temple, a halt half way, and home along
// the foot of its east wall. The line is that of the streets of the open map, driven on the left. Where each one is depends on the clock alone, so that all
// see it in the same place. One can ride in them (js/th/transit/hoist.js); a living pony goes before them, a driver sits on the box, and the traffic waits.
import { body, wheels } from '../lanna/carriage.js';
const { abs, atan2, cos, hypot, max, min, sin, sqrt, PI } = Math;
const STEP = 0.5, // metres between two points of the line
  PACE = 2.8, // an easy trot
  EASE = 0.45, // how quickly it starts and stops
  REST = [24, 15],
  CARS = 3;
// the middle of the streets [x, z], and how far left of it one keeps
// prettier-ignore
const EAST = [[18, 73.6], [32, 71.2], [45.8, 68.9], [65, 67.4], [82, 66.1]],
  LANES = [[85.5, 60.8], [85.9, 51], [87.2, 42.1], [89.2, 33.3], [91.4, 26.6], [94.2, 20.3], [99.6, 13.2], [105.5, 6.3], [116.7, -6], [123.9, -17.3], [128.8, -27.3], [132.8, -37.7], [140.2, -62.7], [141, -80], [141.8, -96.7], [142, -116], [142.2, -130],
    [136, -133], [116.4, -123.1], [94.4, -122.5], [65, -124.6], [36.9, -126.6], [32, -124.5], [27, -122]],
  WALL = [[24.3, -116], [26, -104.2], [28.5, -90.1], [31.7, -76.2], [37.8, -59.7], [40.9, -51.5], [44.4, -43.5], [51.5, -27.5], [55, -20.5]],
  NARROW = [[61, -14], [66, -7.5], [71, 1], [75, 13], [77.4, 22], [77, 30], [74, 39], [66, 45], [58, 47.4], [54, 53], [49, 62]],
  WEST = [[42, 69.5], [32, 71.2], [18, 73.6], [6, 75.6], [0, 76.6]];
export const HALT = [56, -119.4]; // beside the lane, half way
const START = [3, 70.4]; // on the forecourt, clear of the motorbikes at the edge of the road
const left = (line, off) =>
  line.map(([x, z], i) => {
    const a = line[max(0, i - 1)], b = line[min(line.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz); // prettier-ignore
    return [x + (dz / l) * off, z - (dx / l) * off];
  });
/** the line as { n, x, z, s0, s1 }: points STEP apart, closed, and the numbers of the two halts */
function track() {
  const turn = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * PI; return [-2.5 - 4 * sin(a), 74.3 + 3.9 * cos(a)]; }), // prettier-ignore
    p = [
      START,
      [9, 70.7],
      ...left(EAST, 1.6),
      ...left(LANES, 1.75),
      ...left(WALL, 1.7),
      ...left(NARROW, 0.8),
      ...left(WEST, 1.6),
      ...turn,
    ];
  let x = [], z = [], over = 0; // prettier-ignore
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length], l = hypot(b[0] - a[0], b[1] - a[1]); // prettier-ignore
    let d = over;
    for (; d < l; d += STEP) (x.push(a[0] + ((b[0] - a[0]) * d) / l), z.push(a[1] + ((b[1] - a[1]) * d) / l));
    over = d - l;
  });
  // corners as a pony takes them
  const n = x.length,
    soft = (v, r) => v.map((_, i) => { let q = 0; for (let k = -r; k <= r; k++) q += v[(i + k + n) % n]; return q / (2 * r + 1); }); // prettier-ignore
  for (let k = 0; k < 3; k++) ((x = soft(x, 3)), (z = soft(z, 3)));
  const next = ([X, Z]) => x.reduce((b, _, i) => (hypot(x[i] - X, z[i] - Z) < hypot(x[b] - X, z[b] - Z) ? i : b), 0);
  return { n, x, z, stops: [next(START), next([HALT[0], -123.8])] };
}
/** -> { lap, at(t): how far along in points, stop: 0, 1 or -1 } */
function plan({ n, x, z, stops }) {
  const v = Array.from({ length: n }, (_, i) => {
    const a = (i - 4 + n) % n, b = (i + 4) % n, l = hypot(x[i] - x[a], z[i] - z[a]) + hypot(x[b] - x[i], z[b] - z[i]); // prettier-ignore
    const w = atan2(
      (x[i] - x[a]) * (z[b] - z[i]) - (z[i] - z[a]) * (x[b] - x[i]),
      (x[i] - x[a]) * (x[b] - x[i]) + (z[i] - z[a]) * (z[b] - z[i]),
    );
    return min(PACE, max(1.2, sqrt((0.8 * l) / 2 / max(1e-3, abs(w)))));
  });
  for (const s of stops) v[s] = 0;
  for (let k = 0; k < 2 * n; k++) { const i = k % n, j = (i + 1) % n; v[j] = min(v[j], sqrt(v[i] ** 2 + 2 * EASE * STEP)); } // prettier-ignore
  for (let k = 2 * n; k > 0; k--) { const i = k % n, j = (i - 1 + n) % n; v[j] = min(v[j], sqrt(v[i] ** 2 + 2 * EASE * STEP)); } // prettier-ignore
  // when it comes to each point, counted from the start of the rest at the forecourt
  const T = new Float64Array(n + 1),
    s0 = stops[0],
    half = (stops[1] - s0 + n) % n;
  let t = REST[0];
  T[0] = t;
  for (let k = 1; k <= n; k++) {
    t += (2 * STEP) / (v[(s0 + k - 1) % n] + v[(s0 + k) % n]);
    T[k] = t;
    if (k === half) t += REST[1];
  }
  return {
    lap: t,
    halt: T[half],
    at(time) {
      const u = ((time % t) + t) % t;
      if (u <= REST[0]) return { s: s0, v: 0, stop: 0 };
      if (u >= T[half] && u <= T[half] + REST[1]) return { s: s0 + half, v: 0, stop: 1 };
      let a = 0, b = n; // prettier-ignore
      while (b - a > 1) { const m = (a + b) >> 1; T[m] <= u ? (a = m) : (b = m); } // prettier-ignore
      // from one point to the next with an even gain of speed
      const w0 = v[(s0 + a) % n], w1 = v[(s0 + b) % n], from = T[a] + (a === half ? REST[1] : 0), d = u - from, all = T[b] - from; // prettier-ignore
      return { s: s0 + a + min(1, (w0 * d + ((w1 - w0) * d * d) / (2 * all)) / STEP), v: w0 + ((w1 - w0) * d) / all, stop: -1 };
    },
  };
}
const teams = new Map(); // what stands in the game for each of them: kept here, for a place may be made anew while they are under way
export function round(P) {
  const K = track(),
    G = plan(K),
    { n } = K;
  const point = (s, out = []) => {
    const i = Math.floor(s), f = s - i, a = ((i % n) + n) % n, b = (a + 1) % n; // prettier-ignore
    out[0] = K.x[a] + (K.x[b] - K.x[a]) * f;
    out[1] = K.z[a] + (K.z[b] - K.z[a]) * f;
    return out;
  };
  // heights of the land along the line, asked again now and then, for the land grows finer as one comes near
  const had = new Map(), h = (i) => {
    const k = ((i % n) + n) % n, q = had.get(k); // prettier-ignore
    if (q && now - q[1] < 4 && now >= q[1]) return q[0];
    // a street lies on levels of its own, where it climbs over the skirt of the temple's hill above all
    const road = solid?.street(...P.toScene(K.x[k], K.z[k]), 4),
      y = road ? road.y - P.y0 : P.ground(K.x[k], K.z[k]);
    had.set(k, [y, now]);
    return y;
  }; // prettier-ignore
  let now = 0, solid = null; // prettier-ignore
  const height = (s) => {
    const i = Math.floor(s / 4), f = s / 4 - i, mid = (k) => (h(k * 4 - 4) + h(k * 4) * 2 + h(k * 4 + 4)) / 4; // prettier-ignore
    return mid(i) * (1 - f) + mid(i + 1) * f + 0.05;
  };
  const A = [], B = []; // prettier-ignore
  const pose = (time, i) => {
    const g = G.at(time + (i * G.lap) / CARS);
    point(g.s, A);
    point(g.s + 2.6 / STEP, B);
    const y = height(g.s);
    return { ...g, x: A[0], z: A[1], y, a: atan2(B[0] - A[0], B[1] - A[1]), up: atan2(height(g.s + 5) - y, 2.5) };
  };
  const ride = {
    id: 'round',
    label: { th: 'รถม้า', en: 'Horse carriage' },
    cars: CARS,
    lap: G.lap,
    halt: G.halt, // when it comes to the second stop
    where(time, i) {
      const q = pose(time, i);
      return { p: [q.x, q.y, q.z], turn: (q.a * 180) / PI + 180, stop: q.stop };
    },
    cabin: { half: 1.15, side: 0.8, floor: 0.57, back: 7, outside: { up: 0.9, pitch: -0.2, swing: 2 }, open: true, sit: true, seats: [-0.23, 0.23].map((z) => ({ hip: [-0.5, 1.13, z], f: 1, side: 0, view: 1 - z * 0.1 })), walk: [[-0.15, -0.3, 0.4, 0.3]] },
    stops: [
      { th: 'วัด', en: 'the temple', door: 0, out: [2.4, -7.5, 68.7], yaw: 0 },
      { th: 'หมู่บ้าน', en: 'the village', door: 0, out: [HALT[0] + 0.6, -7.1, -121.4], yaw: 180 },
    ],
    t: null,
  }; // prettier-ignore
  P.rides = [ride];
  const LOOK = [{ body: 0x1c1a1c, trim: 0xd8a020 }, { body: 0x5a1416, trim: 0xf0e0b0 }, { body: 0x16302a, trim: 0xe0b040, seat: 0x2a4a3a }]; // prettier-ignore
  const sets = LOOK.map((o, i) => ({
    all: P.moves('carriage under way ' + i, { at: [0, -30, 0], far: 220 }, (g) => body(g, { ...o, team: true }), () => {}),
    axles: [0, 1].map((k) => P.moves(`axle ${i} ${k}`, { at: [0, -30, 0], far: 90 }, (g) => wheels(g, k, o.trim), () => {})),
  })); // prettier-ignore
  let folk = null, sim = null, beasts = null; // prettier-ignore
  if (P.look && typeof document !== 'undefined') {
    import('../market/folk.js').then((m) => (folk = m)).catch((e) => console.error('driver', e.message));
    import('../../traffic/sim.js').then((m) => (sim = m)).catch((e) => console.error('traffic', e.message));
    // only on a real page: the tests in Node have none
    if (document.baseURI) import('../../play/solid.js').then((m) => (solid = m)).catch((e) => console.error('road', e.message));
    if (document.baseURI)
      import('../../play/index.js').then((m) => (beasts = () => m.play.animals)).catch((e) => console.error('pony', e.message));
  }
  P.tick((dt, eye, time) => {
    now = ride.t = time;
    for (let i = 0; i < CARS; i++) {
      const q = pose(time, i), s = sin(q.a), c = cos(q.a), { all, axles } = sets[i], far = hypot(eye.x - q.x, eye.z - q.z); // prettier-ignore
      let team = teams.get(i);
      if (!team) teams.set(i, (team = { pony: null, box: { x: 0, y: 0, h: 0, an: 0, hl: 2.6, hw: 0.8, v: 0 } }));
      if (far > 260) {
        if (team.pony) (team.pony.gone(), (team.pony = null));
      }
      all.o.position.set(q.x, q.y, q.z);
      all.o.rotation.set(-q.up, q.a, 0, 'YXZ');
      const turned = q.s * STEP;
      axles.forEach(({ o }, k) => {
        const d = k ? 0.95 : -0.55, r = k ? 0.38 : 0.52; // prettier-ignore
        o.position.set(q.x + s * d, q.y + d * sin(q.up) + r, q.z + c * d);
        o.rotation.set(turned / r, q.a, 0, 'YXZ');
      });
      if (far > 260) continue;
      if (folk && far < 120)
        folk.sit(
          P,
          q.x + s * 0.92 - c * 0.2, // on the right of the box: the guest behind looks past
          q.y + 0.73 + 0.92 * sin(q.up),
          q.z + c * 0.92 + s * 0.2,
          (q.a * 180) / PI,
          300 + i,
          folk.seller(300 + i),
        );
      const [X, Z] = P.toScene(q.x + s * 2.72, q.z + c * 2.72);
      if (sim) {
        // the drivers see it as they see each other: they queue behind, pull out when nobody comes, and wait
        const [bx, bz] = P.toScene(q.x + s * 1.2, q.z + c * 1.2), l = hypot(X - bx, Z - bz), fx = (X - bx) / l, fy = (bz - Z) / l; // prettier-ignore
        sim.foreign.push(Object.assign(team.box, { x: bx, y: -bz, h: P.y0 + q.y, an: atan2(fy, fx), v: q.v }));
        // it cannot wait, for it goes by the clock: whoever hangs about right in front of it is urged on
        if (q.v)
          for (const v of sim.cars) {
            const dx = v.x - bx, dy = v.y + bz, on = dx * fx + dy * fy; // prettier-ignore
            if (on > 2 && on < 18 && abs(dx * fy - dy * fx) < 1.8 && v.fx * fx + v.fy * fy > 0.2 && v.v < PACE + 0.4)
              v.pass = max(v.pass, 5);
          }
      }
      const A = beasts?.();
      if (A?.puppet) {
        team.pony ??= A.puppet({ kind: 'pony', id: 'round ' + i, coat: i });
        const [X0, Z0] = P.toScene(q.x, q.z);
        team.pony.put(X, P.y0 + height(q.s + 2.72 / STEP) - 0.03, Z, atan2(-(Z - Z0), X - X0), q.v, dt);
      }
    }
  });
}

// The pickups that carry people up to the viewpoint: benches in the open back, a canvas roof, a quarter of a kilometre of height in a little more than one
// kilometre of road. The road is that of the game. Where each car is depends on the clock alone, so that all see it in the same place. One can ride
// in them (P.rides, js/th/transit/hoist.js); the traffic sees them and waits.
import { COPY } from '../kit/mats.js';
import { ROAD } from './place.js';
const { atan2, cos, hypot, max, min, sin, sqrt, abs, floor, PI } = Math;
const STEP = 1, // metres between two points of the line
  FAST = 8.5,
  EASE = 0.9, // how quickly it starts and stops
  REST = [22, 22],
  CARS = 3,
  WHEEL = 0.36,
  AXLES = [1.55, -1.4];
/** where they turn and wait, above and below: [x, z, radius of the turn] */
export const TOP = [-20, 90, 5.2],
  FOOT = [609, 380, 5.6];
const left = (line, off) =>
  line.map(([x, z], i) => {
    const a = line[max(0, i - 1)], b = line[min(line.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz); // prettier-ignore
    return [x + (dz / l) * off, z - (dx / l) * off];
  });
// round a turning place, from where one comes in to where one goes out
const round = ([x, z, r], from, sweep) =>
  Array.from({ length: 11 }, (_, i) => {
    const a = from + (sweep * i) / 10;
    return [x + r * sin(a), z + r * cos(a)];
  });
/** the way of the cars, closed: { n, x, z, stops: [top, foot] } */
export function track() {
  const mid = ROAD.slice(1, -1),
    down = left(mid, 1.35),
    up = left(mid.slice().reverse(), 1.35),
    bearing = ([x, z], [cx, cz]) => atan2(x - cx, z - cz),
    // into the turn on one side of the mouth of the road, out of it on the other
    turn = (T, comes, goes) => {
      const a = bearing(comes, T), b = bearing(goes, T), g = 0.75; // prettier-ignore
      let sweep = b - g - (a + g);
      while (sweep < 0) sweep += 2 * PI;
      const plus = round(T, a + g, sweep);
      // the one that crosses its own way least: out of the turn must lie on the left of who drives away
      let back = b + g - (a - g);
      while (back > 0) back -= 2 * PI;
      const minus = round(T, a - g, back),
        cost = (R) => hypot(R[0][0] - comes[0], R[0][1] - comes[1]) + hypot(R[10][0] - goes[0], R[10][1] - goes[1]);
      return cost(plus) < cost(minus) ? plus : minus;
    };
  const low = turn(FOOT, down.at(-1), up[0]),
    high = turn(TOP, up.at(-1), down[0]),
    p = [...down, ...low, ...up, ...high];
  let x = [], z = [], over = 0; // prettier-ignore
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length], l = hypot(b[0] - a[0], b[1] - a[1]); // prettier-ignore
    let d = over;
    for (; d < l; d += STEP) (x.push(a[0] + ((b[0] - a[0]) * d) / l), z.push(a[1] + ((b[1] - a[1]) * d) / l));
    over = d - l;
  });
  const n = x.length,
    soft = (v, r) => v.map((_, i) => { let q = 0; for (let k = -r; k <= r; k++) q += v[(i + k + n) % n]; return q / (2 * r + 1); }); // prettier-ignore
  for (let k = 0; k < 3; k++) ((x = soft(x, 2)), (z = soft(z, 2)));
  const next = ([X, Z]) => x.reduce((b, _, i) => (hypot(x[i] - X, z[i] - Z) < hypot(x[b] - X, z[b] - Z) ? i : b), 0);
  return { n, x, z, stops: [next(high[5]), next(low[5])] };
}
/** -> { lap, at(t): { s: how far along in points, v, stop: 0 above, 1 below, else -1 } } */
export function plan({ n, x, z, stops }) {
  const v = Array.from({ length: n }, (_, i) => {
    const a = (i - 3 + n) % n, b = (i + 3) % n, ax = x[i] - x[a], az = z[i] - z[a], bx = x[b] - x[i], bz = z[b] - z[i]; // prettier-ignore
    const bend = abs(atan2(ax * bz - az * bx, ax * bx + az * bz)) / max(0.1, (hypot(ax, az) + hypot(bx, bz)) / 2);
    return min(FAST, max(1.9, sqrt(1.7 / max(1e-3, bend))));
  });
  for (const s of stops) v[s] = 0;
  for (let k = 0; k < 2 * n; k++) { const i = k % n, j = (i + 1) % n; v[j] = min(v[j], sqrt(v[i] ** 2 + 2 * EASE * STEP)); } // prettier-ignore
  for (let k = 2 * n; k > 0; k--) { const i = k % n, j = (i - 1 + n) % n; v[j] = min(v[j], sqrt(v[i] ** 2 + 2 * EASE * STEP)); } // prettier-ignore
  const T = new Float64Array(n + 1), s0 = stops[0], half = (stops[1] - s0 + n) % n; // prettier-ignore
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
      const w0 = v[(s0 + a) % n], w1 = v[(s0 + b) % n], from = T[a] + (a === half ? REST[1] : 0), d = u - from, all = T[b] - from; // prettier-ignore
      return { s: s0 + a + min(1, (w0 * d + ((w1 - w0) * d * d) / (2 * all)) / STEP), v: w0 + ((w1 - w0) * d) / all, stop: -1 };
    },
  };
}
// ---- the car: it looks along +z, the wheels are parts of their own ----
const tyre = (g) =>
  g.push().roll(90).ink('plain', 0x17181a).round([[0, -0.12], [WHEEL, -0.12], [WHEEL, 0.12], [0, 0.12]], g.sides(18, 8)).ink('steel').round([[0, -0.13], [0.2, -0.13], [0.2, 0.13], [0, 0.13]], g.sides(12, 6)).pop(); // prettier-ignore
const axle = (g) => { for (const x of [-0.75, 0.75]) g.at(x, 0, 0, 0, 1, tyre); }; // prettier-ignore
/** a pickup with benches in the back; wheels: with the wheels on, for one that stands */
export function pickup(g, colour = COPY, wheels = false) {
  const w = 0.88;
  // the cab, cut from its side view [z, y]
  const paint = () => g.ink('glaze', colour, { age: 0.2, glow: 0.2 });
  const roof = [[2.62, 0.5], [2.62, 0.86], [2.46, 1.0], [1.5, 1.1], [0.86, 1.68], [-0.02, 1.7], [-0.12, 1.08], [-0.12, 0.5]]; // prettier-ignore
  paint();
  g.both((g) => { for (let i = 2; i < roof.length; i++) g.tri([w, roof[0][1], roof[0][0]], [w, roof[i][1], roof[i][0]], [w, roof[i - 1][1], roof[i - 1][0]]); }); // prettier-ignore
  for (let i = 1; i < roof.length; i++) { const [a, b] = [roof[i - 1], roof[i]]; g.quad([-w, a[1], a[0]], [w, a[1], a[0]], [w, b[1], b[0]], [-w, b[1], b[0]]); } // prettier-ignore
  g.ink('glaze', 0x10161a).quad([-0.76, 1.145, 1.455], [0.76, 1.145, 1.455], [0.72, 1.62, 0.95], [-0.72, 1.62, 0.95]).quad([0.7, 1.16, -0.125], [-0.7, 1.16, -0.125], [-0.7, 1.6, -0.055], [0.7, 1.6, -0.055]); // prettier-ignore
  g.both((g) => g.quad([w + 0.01, 1.14, 1.3], [w + 0.01, 1.14, 0], [w + 0.01, 1.6, 0.06], [w + 0.01, 1.6, 0.88]));
  // the bed
  paint();
  g.ink('plain', 0x34383a).box(0, 0.62, -1.4, 1.7, 0.08, 2.5, { under: true });
  paint();
  g.both((g) => g.box(0.86, 0.5, -1.4, 0.06, 0.62, 2.5));
  g.box(0, 0.5, -0.16, 1.7, 0.6, 0.06);
  g.ink('plain', 0x1a1c1e)
    .box(0, 0.32, 0, 1.5, 0.2, 5, { under: true })
    .box(0, 0.42, 2.66, 1.76, 0.24, 0.1)
    .box(0, 0.42, -2.74, 1.5, 0.14, 0.1);
  g.ink('steel', 0xaab0b4).box(0, 0.36, -2.9, 1.0, 0.04, 0.26, { under: true }); // the step one gets in by
  // benches along both sides, the frame, the canvas over it
  g.ink('cloth', 0x2a4a5a, { p: 0.1 }).both((g) =>
    g.box(0.62, 1.0, -1.42, 0.4, 0.1, 2.36, { under: true }).box(0.82, 1.16, -1.42, 0.07, 0.34, 2.36),
  );
  g.ink('steel', 0x8a9094).both((g) => { for (const z of [-0.24, -1.42, -2.58]) g.box(0.85, 1.1, z, 0.05, 1.56, 0.05); g.box(0.64, 0.7, -1.42, 0.05, 0.3, 2.2); }); // prettier-ignore
  const U = (u) => [0.93 * cos(u * PI), 2.64 + 0.2 * sin(u * PI)], N = g.level ? 8 : 3; // prettier-ignore
  g.ink('cloth', 0x3a5a48, { p: 0 });
  for (let i = 0; i < N; i++) { const [a, b] = [U(i / N), U((i + 1) / N)]; g.quad([...a, -0.12], [...a, -2.72], [...b, -2.72], [...b, -0.12]).quad([b[0], b[1] - 0.03, -0.12], [b[0], b[1] - 0.03, -2.72], [a[0], a[1] - 0.03, -2.72], [a[0], a[1] - 0.03, -0.12]); } // prettier-ignore
  g.both((g) => g.box(0.93, 2.46, -1.42, 0.02, 0.2, 2.6));
  if (wheels) for (const z of AXLES) g.at(0, WHEEL, z, 0, 1, axle);
  if (!g.fine) return;
  g.ink('steel', 0x9aa0a4).both((g) => g.box(0.84, 2.52, -1.42, 0.03, 0.03, 2.4)); // to hold on to
  g.both((g) => {
    g.ink('lamp', 0xfff2dc, { p: 0.3 }).box(0.66, 0.7, 2.6, 0.34, 0.15, 0.06);
    g.ink('lamp', 0xd02418, { p: 0.3 }).box(0.84, 0.72, -2.66, 0.1, 0.32, 0.05);
    g.ink('plain', 0x1c1e20).box(1.0, 1.12, 1.24, 0.2, 0.16, 0.08);
    for (const z of AXLES) g.ink('plain', 0x141516).at(0.872, WHEEL + 0.02, z, 0, 1, (g) => g.push().roll(-90).round([[0, 0], [0.45, 0], [0.45, 0.02], [0, 0.02]], 16).pop()); // prettier-ignore
  });
  g.ink('plain', 0x24282a).box(0, 0.7, 2.62, 0.9, 0.12, 0.03);
  g.ink('plain', 0xf0ece0).box(0, 0.5, 2.72, 0.34, 0.14, 0.02).box(0, 0.52, -2.8, 0.34, 0.14, 0.02);
}
const PAINT = [0x2f5f8a, 0xd8d6cc, 0x9a2f26];
// Their lamps, the pools of light on the road and the red behind come from js/traffic.js, as for all that drives: told anew in every frame, once taken
let lit = [], lamps = false; // prettier-ignore
const light = (show, eye) => {
  for (const q of lit) show('pickup', (q.x - eye.x) ** 2 + (q.z - eye.z) ** 2, q.x, q.y, q.z, q.a, 0, 0, q.up, 0, 0, 8 + (q.v < 0.3 ? 1 : 0) + 0.9, 40, true);
  lit = [];
}; // prettier-ignore
export function shuttle(P) {
  const K = track(), G = plan(K), { n } = K; // prettier-ignore
  const point = (s) => {
    const i = floor(s), f = s - i, a = ((i % n) + n) % n, b = (a + 1) % n; // prettier-ignore
    return [K.x[a] + (K.x[b] - K.x[a]) * f, K.z[a] + (K.z[b] - K.z[a]) * f];
  };
  // heights of the road along the line, asked again now and then, for the land grows finer as one comes near
  const had = new Map();
  let now = 0, solid = null; // prettier-ignore
  const h = (i) => {
    const k = ((i % n) + n) % n, q = had.get(k); // prettier-ignore
    if (q && now - q[1] < 4 && now >= q[1]) return q[0];
    const road = solid?.street(...P.toScene(K.x[k], K.z[k]), 4), y = road ? road.y - P.y0 : P.ground(K.x[k], K.z[k]); // prettier-ignore
    had.set(k, [y, now]);
    return y;
  };
  const height = (s) => {
    const i = floor(s / 3), f = s / 3 - i, mid = (k) => (h(k * 3 - 3) + h(k * 3) * 2 + h(k * 3 + 3)) / 4; // prettier-ignore
    return mid(i) * (1 - f) + mid(i + 1) * f + 0.03;
  };
  const pose = (time, i) => {
    const g = G.at(time + (i * G.lap) / CARS), A = point(g.s + 1.5), B = point(g.s - 1.5), a = atan2(A[0] - B[0], A[1] - B[1]), y0 = height(g.s + 1.5), y1 = height(g.s - 1.5); // prettier-ignore
    return { ...g, x: (A[0] + B[0]) / 2, z: (A[1] + B[1]) / 2, y: (y0 + y1) / 2, a, up: atan2(y0 - y1, 3) };
  };
  // one gets in over the step at the back, and out again just behind it
  const step = (k, y, yaw) => {
    const [x1, z1] = point(K.stops[k] + 1.5), [x0, z0] = point(K.stops[k] - 1.5), l = hypot(x1 - x0, z1 - z0); // prettier-ignore
    return { door: -2.7, out: [(x0 + x1) / 2 - ((x1 - x0) / l) * 4.1, y, (z0 + z1) / 2 - ((z1 - z0) / l) * 4.1], yaw };
  };
  const ride = {
    id: 'shuttle',
    label: { th: 'รถกระบะขึ้นจุดชมวิว', en: 'Pickup' },
    cars: CARS,
    lap: G.lap,
    halt: G.halt,
    where(time, i) {
      const q = pose(time, i);
      return { p: [q.x, q.y, q.z], turn: (q.a * 180) / PI + 180, stop: q.stop, up: q.up };
    },
    // the two seats at the back are those of the passengers, see below
    // prettier-ignore
    cabin: { half: 2.75, side: 0.92, floor: 0.66, back: 9, outside: { up: 1.6, pitch: -0.16, swing: 2 }, open: true, sit: true, walk: [[-2.5, -0.35, -0.4, 0.35]],
      seats: [-0.6, -1.15, -1.7].flatMap((x, k) => [-1, 1].map((s) => ({ hip: [x, 1.12, s * 0.6], f: 0, side: -s, view: 0.6 + 0.1 * k }))) },
    stops: [
      { th: 'จุดชมวิว', en: 'the viewpoint', ...step(0, 0.3, 335) },
      { th: 'เชิงเขา', en: 'the foot of the hill', ...step(1, -223.3, 270) },
    ],
    t: null,
  };
  P.rides = [ride];
  const sets = PAINT.map((c, i) => ({
    all: P.moves('pickup ' + i, { at: [0, -60, 0], far: 700 }, (g) => pickup(g, c), () => {}),
    axles: AXLES.map((_, k) => P.moves(`axle ${i} ${k}`, { at: [0, -60, 0], far: 90 }, axle, () => {})),
  })); // prettier-ignore
  let folk = null, sim = null, people = null; // prettier-ignore
  if (P.look && typeof document !== 'undefined') {
    import('../../mod/people.js').then((m) => (people = m)).catch((e) => console.error('passengers', e.message));
    import('../market/folk.js').then((m) => (folk = m)).catch((e) => console.error('driver', e.message));
    import('../../traffic/sim.js').then((m) => (sim = m)).catch((e) => console.error('traffic', e.message));
    // only on a real page: the tests in Node have none
    if (document.baseURI && !lamps)
      ((lamps = true),
        import('../../traffic.js').then((m) => m.strays.push(light)).catch((e) => console.error('lamps', e.message)));
    if (document.baseURI) import('../../play/solid.js').then((m) => (solid = m)).catch((e) => console.error('road', e.message));
  }
  const boxes = PAINT.map(() => ({ x: 0, y: 0, h: 0, an: 0, hl: 2.75, hw: 0.92, v: 0 }));
  // Two who travel together sit at the back, one opposite the other: up for the sunrise and again for the evening light, down when it is over. While the
  // car rests one pair gets off and walks away along the track, and the next comes, so that nobody is there all of a sudden close by
  const MID = REST[0] / 2, WAY = 8, TAIL = 3.1; // prettier-ignore
  const pair = (q, t, i, hour, put) => {
    const u = ((t % G.lap) + G.lap) % G.lap, on = q.stop === 0 ? u : q.stop === 1 ? u - G.halt : -1; // prettier-ignore
    // legs are counted, and change in the middle of a rest: even ones go down, odd ones up
    const leg = 2 * floor(t / G.lap) + (u < MID ? -1 : u < G.halt + MID ? 0 : 1);
    if (!(leg & 1 ? (hour > 4.4 && hour < 9) || (hour > 15.5 && hour < 18.6) : (hour > 6.6 && hour < 11) || (hour > 17.6 && hour < 20.8))) return; // prettier-ignore
    // how far behind the car they are: the first seconds and the last of a rest they sit
    const off = on < 0 ? 0 : on < MID ? on - 1.5 : REST[0] - 2 - on, d = min(WAY, off * 1.05); // prettier-ignore
    for (const k of [0, 1]) {
      const n = 700 + ((((leg * 2 + k + i * 14) % 42) + 42) % 42), side = k ? 1 : -1; // prettier-ignore
      if (d <= 0) put(side * 0.6, 0.62, -2.25, side * 90, n, folk.guest(n));
      else {
        const [x, z] = point(q.s - TAIL - d), s = sin(q.a), c = cos(q.a), w = -side * 0.38, X = x + c * w, Z = z - s * w; // prettier-ignore
        const a = q.a + (on < MID ? PI : 0) + P.site.turn, seed = folk.seedOf(n), who = folk.guest(n), [e, f] = P.toScene(X, Z), still = d >= WAY; // prettier-ignore
        // up over the step in the first half metre
        const up = 0.62 * max(0, 1 - d / 0.6);
        people.lead(
          e,
          height(q.s - TAIL - d) + up + P.y0,
          f,
          atan2(-cos(a), sin(a)),
          still ? 0 : 1,
          d / people.strideOf(1.05, seed, who),
          1.05,
          0,
          seed,
          who,
        );
      }
    }
  };
  P.tick((dt, eye, time, hour) => {
    now = ride.t = time;
    for (let i = 0; i < CARS; i++) {
      const q = pose(time, i), s = sin(q.a), c = cos(q.a), { all, axles } = sets[i], far = hypot(eye.x - q.x, eye.z - q.z); // prettier-ignore
      all.o.position.set(q.x, q.y, q.z);
      all.o.rotation.set(-q.up, q.a, 0, 'YXZ');
      axles.forEach(({ o }, k) => {
        const d = AXLES[k] * cos(q.up);
        o.position.set(q.x + s * d, q.y + AXLES[k] * sin(q.up) + WHEEL, q.z + c * d);
        o.rotation.set((q.s * STEP) / WHEEL, q.a, 0, 'YXZ');
      });
      if (far > 450) continue;
      if (folk && far < 90) {
        const put = (x, y, z, turn, who, clothes) =>
          folk.sit(
            P,
            q.x + s * z * cos(q.up) - c * x,
            q.y + y + z * sin(q.up),
            q.z + c * z * cos(q.up) + s * x,
            (q.a * 180) / PI + turn,
            who,
            clothes,
          );
        // the driver, on the right
        put(0.4, 0.16, 0.45, 0, 320 + i, folk.seller(320 + i));
        if (people) pair(q, time + (i * G.lap) / CARS, i, hour, put);
      }
      const [X, Z] = P.toScene(q.x, q.z), [X1, Z1] = P.toScene(q.x + s, q.z + c); // prettier-ignore
      const an = atan2(Z - Z1, X1 - X);
      if (lamps && lit.length < CARS) lit.push({ x: X, y: P.y0 + q.y, z: Z, a: an, up: q.up, v: q.v });
      if (sim) sim.foreign.push(Object.assign(boxes[i], { x: X, y: -Z, h: P.y0 + q.y, an, v: q.v }));
    }
  });
}

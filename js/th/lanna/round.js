// Horse carriages that go round a place: a closed line of the map's streets, two halts, a few carriages spread over the lap. Where each one is depends on
// the clock alone, so that all see it in the same place. One can ride in them (js/th/transit/hoist.js); a living pony goes before them, a driver sits on
// the box, and the traffic waits. carriages(P, o):
//   id      of the ride            line    [[x, z], ...] closed, as driven (beside(...) shifts the middle of a street to its left)
//   halts   [[x, z], [x, z]]       stops   as js/th/transit/hoist.js wants them       cars, rest: seconds at the two halts
//   other   { line, halts, stops, when() }: another way that some hours ask for, say while a street belongs to those on foot. Its lap takes as long as the
//           first one's and leaves it between `forks`: [[x, z] where they meet again, [x, z] where they part]. No carriage changes over in between
import { body, wheels } from './carriage.js';
const { abs, atan2, cos, hypot, max, min, sin, sqrt, PI } = Math;
const STEP = 0.5, // metres between two points of the line
  PACE = 2.8, // an easy trot
  EASE = 0.45; // how quickly it starts and stops
/** a line of streets shifted so many metres to the left of its way */
export const beside = (line, off) =>
  line.map(([x, z], i) => {
    const a = line[max(0, i - 1)], b = line[min(line.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz); // prettier-ignore
    return [x + (dz / l) * off, z - (dx / l) * off];
  });
/** the line as { n, x, z, stops, forks }: points STEP apart, closed, and the numbers of the two halts */
function track(p, halts, forks = []) {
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
  return { n, x, z, stops: halts.map(next), forks: forks.map(next) };
}
/** -> { lap, at(t): how far along in points, stop: 0, 1 or -1 } */
function plan({ n, x, z, stops, forks }, REST) {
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
  const when = (i) => T[(((i - s0) % n) + n) % n];
  return {
    lap: t,
    forks: forks.map(when),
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
export function carriages(P, { id = 'round', line, halts, stops, cars: CARS = 3, rest: REST = [24, 15], other = null }) {
  let now = 0, solid = null; // prettier-ignore
  const way = (o) => {
    const K = track(o.line, o.halts, other?.forks), G = plan(K, REST), { n } = K; // prettier-ignore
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
      // a street lies on levels of its own, where it climbs over a hill or crosses a river above all
      const road = solid?.street(...P.toScene(K.x[k], K.z[k]), 4),
        y = road ? road.y - P.y0 : P.ground(K.x[k], K.z[k]);
      had.set(k, [y, now]);
      return y;
    }; // prettier-ignore
    const height = (s) => {
      const i = Math.floor(s / 4), f = s / 4 - i, mid = (k) => (h(k * 4 - 4) + h(k * 4) * 2 + h(k * 4 + 4)) / 4; // prettier-ignore
      return mid(i) * (1 - f) + mid(i + 1) * f + 0.05;
    };
    return { G, point, height };
  };
  const ways = [way({ line, halts }), ...(other ? [way(other)] : [])], { G } = ways[0], modes = []; // prettier-ignore
  const wanted = () => (other?.when() ? 1 : 0), into = (time, i) => (((time + (i * G.lap) / CARS) % G.lap) + G.lap) % G.lap; // prettier-ignore
  // the other way keeps the timetable of the first: both leave a halt, meet and part at the same moments
  const marks = ways.map(({ G }) => [0, ...G.forks, G.lap]);
  const turned = (u) => { let k = 0; while (k < 2 && u > marks[0][k + 1]) k++; const [a, b] = marks; return b[k] + ((u - a[k]) * (b[k + 1] - b[k])) / (a[k + 1] - a[k]); }; // prettier-ignore
  const A = [], B = []; // prettier-ignore
  const pose = (time, i) => {
    const m = modes[i] ?? wanted(), { G, point, height } = ways[m], u = into(time, i), g = G.at(m ? turned(u) : u); // prettier-ignore
    point(g.s, A);
    point(g.s + 2.6 / STEP, B);
    const y = height(g.s);
    return { ...g, height, x: A[0], z: A[1], y, a: atan2(B[0] - A[0], B[1] - A[1]), up: atan2(height(g.s + 5) - y, 2.5) };
  };
  const ride = {
    id,
    label: { th: 'รถม้า', en: 'Horse carriage' },
    cars: CARS,
    lap: G.lap,
    halt: G.halt, // when it comes to the second stop
    where(time, i) {
      const q = pose(time, i);
      return { p: [q.x, q.y, q.z], turn: (q.a * 180) / PI + 180, stop: q.stop };
    },
    cabin: { half: 1.15, side: 0.8, floor: 0.57, back: 7, outside: { up: 0.9, pitch: -0.2, swing: 2 }, open: true, sit: true, seats: [-0.23, 0.23].map((z) => ({ hip: [-0.5, 1.13, z], f: 1, side: 0, view: 1 - z * 0.1 })), walk: [[-0.15, -0.3, 0.4, 0.3]] },
    get stops() {
      // the way of the carriage that stands at a halt, or of the next one
      const k = Array.from({ length: CARS }, (_, i) => i).find((i) => G.at(into(now, i)).stop === 0);
      return other && (modes[k] ?? wanted()) ? other.stops : stops;
    },
    t: null,
  }; // prettier-ignore
  P.rides = [...(P.rides || []), ride];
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
      const u = into(time, i);
      if (modes[i] === undefined || (other && u > marks[0][1] && u < marks[0][2])) modes[i] = wanted();
      const q = pose(time, i), s = sin(q.a), c = cos(q.a), { all, axles } = sets[i], far = hypot(eye.x - q.x, eye.z - q.z); // prettier-ignore
      let team = teams.get(id + i);
      if (!team) teams.set(id + i, (team = { pony: null, box: { x: 0, y: 0, h: 0, an: 0, hl: 2.6, hw: 0.8, v: 0 } }));
      if (far > 260) {
        if (team.pony) (team.pony.gone(), (team.pony = null));
      }
      all.o.position.set(q.x, q.y, q.z);
      all.at = [q.x, q.y, q.z]; // from where it is now one sees it or not
      for (const w of axles) w.at = all.at;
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
        team.pony ??= A.puppet({ kind: 'pony', id: `${id} ${i}`, coat: i });
        const [X0, Z0] = P.toScene(q.x, q.z);
        team.pony.put(X, P.y0 + q.height(q.s + 2.72 / STEP) - 0.03, Z, atan2(-(Z - Z0), X - X0), q.v, dt);
      }
    }
  });
}

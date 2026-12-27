// The boat that takes guests past the houses afloat: from the landing under the footbridge, down along the town's rafts, round in the wide bend, home past
// those of the island, a halt at the hall of the temple, and across to the landing again. Where each is follows from the clock alone.
import { boat } from '../kit/town.js';
import { course } from '../sam-phan-bok/boat.js';
import { DEG, WATER } from './lay.js';
const { sin, cos, hypot, min } = Math;
const SPEED = 3.3, PULL = 0.3, REST = 35, BOATS = 2, LONG = 9.6; // prettier-ignore
/** the points of the way; A, B: where it lies at the landing and at the temple: { x, z, a: way of the bow in degrees } */
export function way(A, B) {
  const on = ({ x, z, a }, d) => [x + sin(a / DEG) * d, z + cos(a / DEG) * d];
  return [on(A, 0), on(A, 14), [-92, 72], [-60, 92], [-35.9, 108.3], [-12, 117.5], [14, 128], [46, 143], [76, 161], [113, 179], [150, 190], [200, 219], [250, 255], [286, 283], [304, 290], [312, 278], [300, 254], [284, 232], [250, 206], [200, 177], [150, 156], [113, 151], [76, 142], [46, 134], [17, 107], [-4.6, 79.9], [-32, 52], on(B, -16), on(B, 0), on(B, 16), [-96, -20], [-112, -6], on(A, -18)]; // prettier-ignore
}
const span = (l) => l / SPEED + SPEED / PULL;
const gone = (t, l) => {
  const T = span(l), a = SPEED / PULL; // prettier-ignore
  return t <= 0 ? 0 : t >= T ? l : t < a ? (PULL * t * t) / 2 : t > T - a ? l - (PULL * (T - t) ** 2) / 2 : SPEED * (t - a / 2);
};
export function timetable(A, B) {
  const C = course(way(A, B));
  let half = 0;
  for (let s = C.all * 0.6, best = 1e9; s < C.all; s += 0.25) { const [x, z] = C.at(s), d = hypot(x - B.x, z - B.z); if (d < best) ((best = d), (half = s)); } // prettier-ignore
  const up = span(half), down = span(C.all - half), LAP = up + down + 2 * REST; // prettier-ignore
  const metres = (t) => (t < REST ? 0 : t < REST + up ? gone(t - REST, half) : t < 2 * REST + up ? half : half + gone(t - 2 * REST - up, C.all - half)); // prettier-ignore
  return {
    LAP,
    all: C.all,
    half,
    where(time, i, o = {}) {
      const t = (((time + (i * LAP) / BOATS) % LAP) + LAP) % LAP, s = metres(t); // prettier-ignore
      [o.x, o.z, o.a] = C.at(s);
      o.v = (metres(min(t + 0.1, LAP)) - s) / 0.1;
      o.stop = t < REST ? 0 : t >= REST + up && t < 2 * REST + up ? 1 : -1;
      return o;
    },
  };
}
const BENCH = [0.3, 0.42, 0.54, 0.66].map((t) => (t - 0.5) * LONG),
  STERN = -0.4 * LONG,
  HUES = [0x2f7a5a, 0xb8502c],
  Y = WATER + 0.06;
/** A, B as above, each with `out`: [x, y, z] where one steps ashore */
export function trip(P, A, B) {
  const plan = timetable(A, B), S = Array.from({ length: BOATS }, () => ({})); // prettier-ignore
  let now = 0,
    folk = null;
  const hulls = S.map((_, i) =>
    P.moves(
      'boat of the trip ' + i,
      { at: [A.x, Y, A.z], far: 700 },
      (g) => {
        boat(g, LONG, { colour: HUES[i], wood: 0x7a5636 });
        g.ink('teak', 0x8a6444, { q: 1 }).box(0, 0.1, 0.4, 0.95, 0.05, 6.4, { under: true });
      },
      (o) => {
        // prettier-ignore
        const { x, z, a } = plan.where(now, i, S[i]), c = now % 1000; // prettier-ignore
        o.position.set(x, Y + 0.02 * sin(c * 1.1 + i * 2), z);
        o.rotation.set(0, a, 0.012 * sin(c * 0.8 + i));
      },
    ),
  );
  const ride = {
    id: 'rafts',
    label: { th: 'เรือชมเรือนแพ', en: 'Boat past the floating houses' },
    cars: BOATS,
    where: (time, i) => ((q) => ({ p: [q.x, Y, q.z], turn: q.a * DEG + 180, stop: q.stop }))(plan.where(time, i)),
    cabin: { half: LONG / 2, side: 0.8, floor: 0.15, back: 11, open: true, sit: true, seats: BENCH.slice(2).flatMap((x) => [-0.24, 0.24].map((s) => ({ hip: [x, 0.5, s], f: 1, side: 0, view: 1 + x * 0.05 }))), walk: [[-0.4, -0.25, 3, 0.25]] }, // prettier-ignore
    stops: [
      { th: 'ท่าเรือตลาดเช้า', en: 'the landing of the market', door: 0, out: A.out, yaw: A.yaw },
      { th: 'วัดอุโปสถาราม', en: 'Wat Ubosatharam', door: 0, out: B.out, yaw: B.yaw },
    ],
    t: null,
  };
  P.rides = [ride];
  if (P.look && typeof document !== 'undefined') import('../market/folk.js').then((m) => (folk = m)).catch((e) => console.error('guests', e.message)); // prettier-ignore
  P.tick((dt, eye, time) => {
    now = ride.t = time;
    for (let i = 0; i < BOATS; i++) {
      const { x, z, a } = plan.where(time, i, S[i]), s = sin(a), c = cos(a), turn = a * DEG; // prettier-ignore
      if (hulls[i]) hulls[i].at = [x, Y, z];
      if (!folk || hypot(x - eye.x, z - eye.z) > 220) continue;
      folk.sit(P, x + s * STERN, Y + 0.34, z + c * STERN, turn, 510 + i, folk.seller(510 + i));
      BENCH.slice(0, 2).forEach((l, k) => { for (const e of [-1, 1]) if ((i * 3 + k * 2 + e + 1) % 3) { const n = 520 + i * 8 + k * 2 + (e > 0); folk.sit(P, x + s * l + c * e * 0.24, Y + 0.3, z + c * l - s * e * 0.24, turn, n, folk.guest(n)); } }); // prettier-ignore
    }
  });
  return plan;
}

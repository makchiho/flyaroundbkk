// The long-tail boats of Sam Phan Bok: from the holes up the narrow river to the landing in the north, from where one goes on to Hat Salueng, and back.
// The course lies in the middle of the water that the pictures from space show in the dry months; landings, speed and timetable are guessed.
import { boat } from '../kit/town.js';
import { boards } from '../lotus-lake/boards.js';
import { height } from './rock.js';
const { sin, cos, hypot, min, max, sqrt, PI } = Math;
export const LONG = 13, // the hull
  FLOOR = 0.1,
  SEAT = -0.05, // where the feet of a seated figure stand, for these low benches
  SPEED = 5.4, // metres a second, once under way
  PULL = 0.22, // how fast it gathers way
  REST = 75, // seconds at a landing
  BOATS = 3;
// where a boat lies: x, z, the way its bow looks; how far along the hull one steps out, and the spot on the rock
export const LOW = { x: 94, z: -102, a: 65, door: 4, out: [95.5, -95.8] },
  HIGH = { x: -1359, z: -2077, a: 6, door: 3, out: [-1361.7, -2073.7] };
// the middle of the river from the holes to the north
const RIVER = [[-36, -181], [-86, -232], [-137, -282], [-187, -333], [-238, -383], [-288, -434], [-339, -485], [-388, -537], [-436, -590], [-486, -641], [-537, -692], [-588, -742], [-641, -790], [-691, -841], [-737, -896], [-785, -949], [-833, -1002], [-873, -1061], [-910, -1123], [-950, -1182], [-991, -1241], [-1033, -1299], [-1069, -1360], [-1105, -1422], [-1149, -1479], [-1192, -1536], [-1230, -1597], [-1265, -1659], [-1299, -1722], [-1321, -1790], [-1323, -1861], [-1317, -1933]]; // prettier-ignore
const SIDE = 7; // they keep to the right, so far from the middle
function ring() {
  const lane = (s) => RIVER.map(([x, z], i) => { const a = RIVER[max(0, i - 1)], b = RIVER[min(RIVER.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [x - (s * SIDE * (b[1] - a[1])) / l, z + (s * SIDE * (b[0] - a[0])) / l]; }); // prettier-ignore
  const ahead = ({ x, z, a }, d) => [x + sin((a * PI) / 180) * d, z + cos((a * PI) / 180) * d];
  return [
    ahead(LOW, 0), [103, -103], [118, -108], [122, -122], [104, -134], [70, -138], [30, -146], // away from the rock and round
    ...lane(1), [-1309, -1990], [-1307, -2040], [-1312, -2082], [-1330, -2112], [-1349, -2112], ahead(HIGH, -14), ahead(HIGH, 0), ahead(HIGH, 14), [-1350, -2030], [-1337, -1985], // round to the other bank
    ...lane(-1).reverse(), [2, -152], [30, -127], [58, -116], ahead(LOW, -14),
  ]; // prettier-ignore
}
/** the way of the boats: at(metres) -> [x, z, the way the bow looks]; high: metres to the northern landing */
export function course(W = ring()) {
  const n = W.length, L = [], Q = [0]; // prettier-ignore
  // through every point, evenly however far apart they lie
  for (let i = 0; i < n; i++) {
    const p = [-1, 0, 1, 2].map((k) => W[(i + k + n) % n]), t = [0]; // prettier-ignore
    for (let k = 0; k < 3; k++) t.push(t[k] + sqrt(hypot(p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1])));
    for (let k = 0; k < 16; k++) {
      const u = t[1] + ((t[2] - t[1]) * k) / 16, mix = (a, b, s, e) => a.map((v, j) => (v * (e - u) + b[j] * (u - s)) / (e - s)); // prettier-ignore
      const a = mix(p[0], p[1], t[0], t[1]), b = mix(p[1], p[2], t[1], t[2]), c = mix(p[2], p[3], t[2], t[3]); // prettier-ignore
      L.push(mix(mix(a, b, t[0], t[2]), mix(b, c, t[1], t[3]), t[1], t[2]));
    }
  }
  for (let i = 0; i < L.length; i++) Q.push(Q[i] + hypot(L[(i + 1) % L.length][0] - L[i][0], L[(i + 1) % L.length][1] - L[i][1]));
  const all = Q[L.length], high = Q[W.findIndex(([x, z]) => hypot(x - HIGH.x, z - HIGH.z) < 0.01) * 16]; // prettier-ignore
  const pos = (s) => {
    s = ((s % all) + all) % all;
    let a = 0, b = L.length; // prettier-ignore
    while (b - a > 1) { const m = (a + b) >> 1; if (Q[m] <= s) a = m; else b = m; } // prettier-ignore
    const f = (s - Q[a]) / (Q[a + 1] - Q[a]), p = L[a], q = L[(a + 1) % L.length]; // prettier-ignore
    return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
  };
  return { all, high, at: (s) => { const p = pos(s), a = pos(s - 3), b = pos(s + 3); return [...p, Math.atan2(b[0] - a[0], b[1] - a[1])]; } }; // prettier-ignore
}
// metres after t seconds of a trip l long: it gathers way, runs, and slows down
const spent = (l) => l / SPEED + SPEED / PULL;
const gone = (t, l) => {
  const T = spent(l), a = SPEED / PULL; // prettier-ignore
  return t <= 0 ? 0 : t >= T ? l : t < a ? (PULL * t * t) / 2 : t > T - a ? l - (PULL * (T - t) ** 2) / 2 : SPEED * (t - a / 2);
};
/** where boat i is by the clock: { x, z, a, v, stop: 0 at the holes, 1 in the north, -1 under way } */
export function timetable(way = course()) {
  const up = spent(way.high), down = spent(way.all - way.high), LAP = up + down + 2 * REST; // prettier-ignore
  const metres = (t) => (t < REST ? 0 : t < REST + up ? gone(t - REST, way.high) : t < 2 * REST + up ? way.high : way.high + gone(t - 2 * REST - up, way.all - way.high)); // prettier-ignore
  const where = (time, i, o = {}) => {
    const t = (((time + (i * LAP) / BOATS) % LAP) + LAP) % LAP, s = metres(t); // prettier-ignore
    [o.x, o.z, o.a] = way.at(s);
    o.v = (metres(min(t + 0.1, LAP)) - s) / 0.1;
    o.stop = t < REST ? 0 : t >= REST + up && t < 2 * REST + up ? 1 : -1;
    return o;
  };
  return { LAP, up, down, where };
}
// a bench every metre and a half; whoever is made up sits on the first two
const BENCH = [0.3, 0.42, 0.54, 0.66].map((t) => (t - 0.5) * LONG),
  STERN = -0.365 * LONG,
  HUES = [0x2a6a9a, 0x2f7a4a, 0xb8322c];
/** a plank on trestles from the rock to where the boat comes alongside */
function plank(g, P, { x, z, a, door, out }) {
  const s = sin((a * PI) / 180), c = cos((a * PI) / 180), X = x + s * door - c * 1.05, Z = z + c * door + s * 1.05; // prettier-ignore
  const l = hypot(X - out[0], Z - out[1]), y0 = height(...out, true) + 0.03, y1 = 0.42; // prettier-ignore
  g.ink('teak', 0x8a6a48, { q: 1, age: 0.6 });
  for (const e of [-0.26, 0.26]) {
    const u = ((Z - out[1]) / l) * e, v = ((out[0] - X) / l) * e; // prettier-ignore
    g.beam([out[0] + u, y0, out[1] + v], [X + u, y1, Z + v], 0.46, 0.07);
  }
  if (g.level)
    for (const t of [0.55, 0.96]) {
      const px = out[0] + (X - out[0]) * t, pz = out[1] + (Z - out[1]) * t, y = y0 + (y1 - y0) * t; // prettier-ignore
      for (const e of [-0.4, 0.4]) g.tube([[px + ((Z - out[1]) / l) * e * 1.3, -1.6, pz + ((out[0] - X) / l) * e * 1.3, 0.05], [px + ((Z - out[1]) / l) * e, y + 0.05, pz + ((out[0] - X) / l) * e, 0.05]], 5); // prettier-ignore
    }
}
/** the line itself; y: height of the river, dry: whether the landings are out of the water */
export function line(P, y, dry) {
  const plan = timetable(), at = (t, i, o) => plan.where(t, i, o), S = Array.from({ length: BOATS }, () => ({})); // prettier-ignore
  const hulls = [];
  let now = 0,
    folk = null;
  for (let i = 0; i < BOATS; i++)
    hulls[i] = P.moves('boat of the line ' + (i + 1), { at: [LOW.x, y, LOW.z], far: 900 }, (g) => boards(boat(g, LONG, { colour: HUES[i] }), LONG).ink('teak', 0x7a5030, { q: 1 }).box(0, 0.38, STERN, 1.1, 0.04, 0.4, { under: true }), (o) => {
      const { x, z, a } = at(now, i, S[i]), c = now % 1000; // prettier-ignore
      o.position.set(x, y + 0.02 * sin(c * 1.1 + i * 2), z);
      o.rotation.set(0, a, 0.015 * sin(c * 0.8 + i));
    }); // prettier-ignore
  const ride = {
    id: 'longtail',
    label: { th: 'เรือหางยาว', en: 'Long-tail boat' },
    cars: BOATS,
    // the engine wants the way backwards, as for the cars that a place draws
    where(time, i) {
      const q = at(time, i);
      return { p: [q.x, y, q.z], turn: (q.a * 180) / PI + 180, stop: q.stop };
    },
    cabin: { half: LONG / 2, side: 1, floor: FLOOR, back: 15, open: true, seats: BENCH.slice(0, 2).flatMap((x) => [-0.3, 0.3].map((s) => ({ hip: [x, SEAT + 0.52, s], f: 1, side: 0, view: 1 + x * 0.05 }))), walk: [[BENCH[0] - 0.3, -0.35, 4.6, 0.35]] }, // prettier-ignore
    stops: [
      [LOW, 'สามพันโบก', 'the Three Thousand Holes'],
      [HIGH, 'ท่าเหนือ ทางไปหาดสลึง', 'the northern landing, towards Hat Salueng'],
    ].map(([q, th, en]) => ({
      th,
      en,
      door: q.door,
      out: [q.out[0], height(...q.out, true), q.out[1]],
      yaw: q === LOW ? 180 : 90,
    })),
    t: null,
  };
  if (dry) {
    P.rides = [ride];
    P.part('gangplanks', { near: 120, close: 0 }, (g) => plank(g, P, LOW));
    P.part('gangplank in the north', { near: 120, close: 0 }, (g) => plank(g, P, HIGH));
  }
  if (P.look && typeof document !== 'undefined') import('../market/folk.js').then((m) => (folk = m)).catch((e) => console.error('guests', e.message)); // prettier-ignore
  P.tick((dt, eye, time) => {
    now = ride.t = time;
    // how far off a boat is counts from where it is now, not from its landing
    for (let i = 0; i < BOATS; i++) {
      const { x, z } = at(time, i, S[i]); // prettier-ignore
      if (hulls[i]) hulls[i].at = [x, y, z];
    }
    if (!folk) return;
    for (let i = 0; i < BOATS; i++) {
      const { x, z, a } = at(time, i, S[i]), s = sin(a), c = cos(a), turn = (a * 180) / PI; // prettier-ignore
      if (hypot(x - eye.x, z - eye.z) > 260) continue;
      folk.sit(P, x + s * STERN, y + 0.06, z + c * STERN, turn, 420 + i, folk.seller(420 + i));
      for (const [k, l] of BENCH.slice(2).entries())
        for (const e of [-1, 1]) if ((i * 5 + k * 3 + e + 1) % 4) folk.sit(P, x + s * l + c * e * 0.3, y + SEAT, z + c * l - s * e * 0.3, turn, 430 + i * 6 + k * 2 + (e > 0 ? 1 : 0), folk.guest(430 + i * 6 + k * 2 + (e > 0 ? 1 : 0))); // prettier-ignore
    }
  });
}

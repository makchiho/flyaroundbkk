// Flights one can take a seat in, from one airport to another in three minutes: the take-off is that of the one, the landing that of the
// other, and the hundreds of kilometres in between are passed over while nothing but white can be seen from the window. Every EVERY seconds one leaves on
// every route, and where it is follows from the clock alone, so that friends can sit side by side. Pure sums, runs in Node.
import { PLANES, DOWN } from './air.js';
export const EVERY = 15; // seconds from one departure to the next
const { sin, cos, min, max, floor, hypot, PI } = Math,
  R = PI / 180,
  P = PLANES.j,
  DT = 0.1,
  START = 75, // metres from the end of the runway where it begins to run
  PULL = 3,
  ROLL = P.off / PULL, // seconds until it lifts off
  CLIMB = 31, // from then until it is in the cloud
  // counted back from the touch of the wheels:
  LEAVE = 92, // it comes out of the white above the clouds
  DIVE = 55, // it goes into them again
  OUT = 51, // and sees the ground
  STOP = 25; // after it: it stands
export const SWITCH = ROLL + CLIMB + 2, // seconds after the start at which one country gives way to the other
  TOUCH = SWITCH + LEAVE,
  TOTAL = TOUCH + STOP,
  STAYS = 25; // seconds it stands there before it is forgotten
const LIFT = 420; // metres that nobody sees: the cloud is so much thicker than it looks
const ease = (x) => ((x = max(0, min(1, x))), x * x * (3 - 2 * x)),
  // up, stays, down again
  hill = (x, a, b, c, d) => ease((x - a) / (b - a)) * (1 - ease((x - c) / (d - c)));
const BANK = 0.36; // how far it leans over in a turn
const near = (T, x, k) => {
  const y = max(0, min(T.length - 1.001, x / DT)),
    i = floor(y);
  return T[i][k] + (T[i + 1][k] - T[i][k]) * (y - i);
};
// away from the runway, by the second since it began to run: [metres along, to the left, height, heading, climb, lean]
const away = (() => {
  const T = [];
  let x = 0,
    y = 0,
    h = 0,
    a = 0;
  for (let t = 0; t <= SWITCH + 1; t += DT) {
    const air = t - ROLL,
      v = air < 0 ? PULL * t : min(112, P.off + 1.5 * air),
      up = 12.5 * R * ease((air + 0.2) / 7),
      roll = BANK * hill(air, 11, 14.5, 22, 26);
    T.push([x, y, h, a, up, roll, v]);
    a += ((9.81 * Math.tan(roll)) / max(v, 20)) * DT;
    x += v * cos(up) * cos(a) * DT;
    y += v * cos(up) * sin(a) * DT;
    h += v * sin(up) * DT;
  }
  return T;
})();
// towards the runway, by the seconds that are left: the same, measured from where the wheels touch, along the runway backwards
const home = (() => {
  const T = [];
  let x = 0,
    y = 0,
    h = 0,
    a = 0;
  for (let q = 0; q <= LEAVE + 2; q += DT) {
    const v = P.touch + (118 - P.touch) * ease((q - 14) / 46),
      // the last seconds are held off, then three degrees, then steeper than a real one, for there is little time; over the clouds up and down again
      down = 3 * R * ease(q / 5) + 3.4 * R * hill(q, 20, 28, 50, 54) + 6.6 * R * hill(q, DIVE - 1, DIVE + 5, 67, 72) - 3 * R * ease((q - DIVE + 1) / 6) - 7.4 * R * ease((q - 78) / 6), // prettier-ignore
      roll = BANK * hill(q, 27, 31, 38, 42) - 0.2 * hill(q, 66, 70, 78, 82);
    T.push([x, y, h, a, -down, roll, v]);
    a -= ((9.81 * Math.tan(roll)) / v) * DT;
    x -= v * cos(down) * cos(a) * DT;
    y -= v * cos(down) * sin(a) * DT;
    h += v * sin(down) * DT;
  }
  return T;
})();
/** height above the field at which the white begins on the way up, at which one sees the ground on the way down, and the tops of the sea of clouds */
export const LOW = near(away, ROLL + CLIMB - 3, 2),
  BASE = near(home, OUT, 2),
  TOPS = near(home, DIVE + 0.6, 2) + LIFT;
/** how thick the white is around it, 0 .. 1, s seconds after the start */
export function white(s) {
  if (s < SWITCH) return ease((s - ROLL - CLIMB + 3.5) / 4.5);
  const q = TOUCH - s;
  return max(ease((q - LEAVE + 5) / 4), hill(q, OUT - 1, OUT + 1.6, DIVE - 0.8, DIVE + 2));
}
/** whether it flies over the clouds */
export const over = (s) => s >= SWITCH && TOUCH - s > (OUT + DIVE) / 2;

// ---- where one can go ----
const FAME = ['cnx', 'hkt', 'usm', 'bkk', 'kbv', 'cei', 'uth', 'ubp', 'kkc', 'nst', 'phs', 'lpt', 'nnt', 'hhq', 'kop', 'roi', 'ths', 'dmk']; // prettier-ignore
export const serves = (f) => FAME.includes(f.id) && !f.unsure;
const city = (f) => (f.id === 'dmk' ? 'bkk' : f.id);
/** the airports one can fly to from there, the ones everybody knows first */
export const flightsFrom = (fields, f) =>
  serves(f)
    ? FAME.map((id) => fields.find((q) => q.id === id)).filter((q) => q && serves(q) && city(q) !== city(f) && q.id !== 'dmk')
    : [];
/** the flight that leaves next, and which one has just begun to run at t */
export const nextFrom = (t) => Math.ceil((t + 4) / EVERY);
export const starts = (no) => no * EVERY;
/** to which side it turns after the start, and before the landing: +1 left. The window seat is on that side, so that the land comes up to it */
export function turns(a, b) {
  const G = a.leave,
    to = (b.E - a.E) * -G.uy + (b.N - a.N) * G.ux;
  return a.id === 'cnx' ? -1 : to > 0 ? 1 : -1; // west of Chiang Mai stands a mountain
}
/** where flight `no` from a to b is at t: { E, N, h: above the sea, a, pitch, roll, v, stage, s, flap, brake, gear, run }, or null */
export function where(a, b, no, t, w = {}) {
  const s = t - starts(no);
  if (s < -EVERY - 10 || s > TOTAL + STAYS) return null;
  const side = turns(a, b);
  w.s = s;
  w.field = s < SWITCH ? a : b;
  w.gear = s < ROLL + 5 || s > TOUCH - 40 ? 1 : 0;
  w.brake = s > TOUCH + 0.4 ? ease((s - TOUCH - 0.4) / 0.9) * (1 - ease((s - TOTAL + 1) / 3)) : 0;
  w.flap = s < SWITCH ? 0.45 * (1 - ease((s - ROLL - 12) / 8)) : ease((s - TOUCH + 48) / 9);
  w.run = s < 0 ? 0.35 + 0.65 * ease((s + 5) / 5) : s < SWITCH ? 1 : s < TOUCH ? 0.62 : s < TOUCH + 12 ? 0.62 + 0.3 * hill(s - TOUCH, 1, 3, 8, 12) : 0.4; // prettier-ignore
  if (s < SWITCH) {
    const G = a.leave,
      k = max(0, s),
      m = (i) => near(away, k, i),
      x = START + m(0),
      y = side * m(1),
      air = s - ROLL;
    w.stage = s < 0 ? 'wait' : air < 0 ? 'run' : 'climb';
    w.E = G.a[0] + G.ux * x - G.uy * y;
    w.N = G.a[1] + G.uy * x + G.ux * y;
    w.a = G.dir + side * m(3);
    w.pitch = m(4) + 4.5 * R * ease((air + 2.4) / 3.4) * (1 - 0.35 * ease((air - 14) / 12));
    w.roll = -side * m(5);
    w.v = s < 0 ? 0 : m(6);
    w.h = a.top(w.E, w.N) * (1 - ease(m(2) / 300)) + a.top(G.b[0], G.b[1]) * ease(m(2) / 300) + m(2);
    return w;
  }
  const L = b.land,
    q = TOUCH - s;
  if (q > 0) {
    const m = (i) => near(home, q, i),
      x = DOWN + m(0),
      y = side * m(1);
    w.stage = q > DIVE ? 'over' : 'down';
    w.E = L.a[0] + L.ux * x - L.uy * y;
    w.N = L.a[1] + L.uy * x + L.ux * y;
    w.a = L.dir + side * m(3);
    w.pitch = m(4) + (q > 40 ? 3.2 : 3.2 + 2.6 * (1 - ease(q / 22))) * R;
    w.roll = -side * m(5) + 0.014 * sin(s * 0.9 + no) * ease(q / 14) * (1 - ease((q - 40) / 12));
    w.v = m(6);
    const near_ = ease(m(2) / 300);
    w.h = b.top(w.E, w.N) * (1 - near_) + b.top(...L.a) * near_ + m(2) + (q > (OUT + DIVE) / 2 ? LIFT : 0);
    return w;
  }
  // on the ground: hard on the brakes, and the last metres softly
  const u = min(1, -q / STOP),
    far = P.touch * STOP * (u - u * u + (u * u * u) / 3),
    x = DOWN + far;
  w.stage = u < 1 ? 'landed' : 'there';
  w.E = L.a[0] + L.ux * x;
  w.N = L.a[1] + L.uy * x;
  w.a = L.dir;
  w.v = P.touch * (1 - u) ** 2;
  w.pitch = (5.8 * (1 - ease(-q / 4.5)) - 0.35 * hill(-q, 4, 6, 18, 25)) * R;
  // the wheels feel the joints of the runway
  w.roll = 0.003 * sin(far / 9) * (1 - u);
  w.h = b.top(w.E, w.N) + 0.02 * sin(far / 6.5) * (1 - u) * min(1, -q * 2);
  return w;
}
/** for a message to other players: a route as one number, and back */
export const pack = (fields, a, b) => fields.indexOf(a) * 40 + fields.indexOf(b);
export const unpack = (fields, n) => [fields[floor(n / 40)], fields[n % 40]];
export const metres = (a, b) => hypot(a.E - b.E, a.N - b.N);

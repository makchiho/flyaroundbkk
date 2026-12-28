// The gulls of the pier of Bang Pu: brown-headed ones, white in their winter dress. Where each is follows from the common clock alone, so everybody
// sees the same bird on the same post. Some sit on the rail, take a turn over the water and come back to their place; some hang in the wind beside
// the pier, where people hold out food; some ride on the sea. gulls(c, fly, scene, eye, most)
import { hypot } from './sum.js';
import { geo } from '../../land/frame.js';
import { dice } from '../../play/online/clock.js';
import { place, EDGES, TOP, SEA, RAIL } from '../bang-pu/place.js';
const { sin, cos, atan2, floor, PI, min, max } = Math,
  TAU = 2 * PI,
  ss = (a, b, x) => ((x = min(1, max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x));
export const ORIGIN = geo(place.lon, place.lat);
const YAW = (place.yaw * PI) / 180,
  C = cos(YAW),
  Z = sin(YAW),
  SIT = 0.42 * (0.2 * 0.5 * 0.6 + 0.22); // from the feet to the middle of the body
let birds = null;
function grow(n) {
  // the outer half of the pier is theirs: rail by rail, a hand's breadth to an arm's length apart
  const rows = EDGES.map(([a, b, c, d]) => [a, b, c, d, hypot(c - a, d - b)]).filter((r) => r[4] > 2 && max(r[1], r[3]) > 66),
    out = [];
  let k = 0;
  for (const [a, b, c, d, l] of rows)
    for (
      let s = 0.5;
      s < l - 0.4;
      s += 0.34 + 0.9 * dice(k, 1) ** 3 + (dice(floor(s / 9), k % 7, 2) < 0.4 ? 5 * dice(k, 3) : 0), k++
    ) {
      const x = a + ((c - a) * s) / l,
        z = b + ((d - b) * s) / l;
      if (dice(k, 40) > (z - 60) / 190) continue;
      // away from the floor, for most sit with their tail to the people
      out.push({ s: k, x, z, on: true, a: atan2(a - c, b - d) });
    }
  const rail = out.sort((p, q) => dice(p.s, 4) - dice(q.s, 4)).slice(0, floor(n * 0.62));
  for (let i = 0; rail.length < n; i++) rail.push({ s: 5000 + i, x: 0, z: 0, float: i % 5 < 2 });
  return rail;
}
const o = [0, 0, 0],
  q = [0, 0, 0];
// a turn over the water: out from the rail in a loop, along the pier for a while, and back; u: 0..1
function turn(b, u, p) {
  const f = ss(0, 0.16, u) * ss(1, 0.84, u),
    side = b.x < 0 ? -1 : 1,
    r = 14 + 22 * dice(b.s, 11);
  p[0] = b.x + side * f * (r * (1 - cos(u * TAU)) * 0.6 + 3);
  p[2] = b.z + f * r * 1.7 * sin(u * TAU) * (dice(b.s, 12) < 0.5 ? 1 : -1);
  p[1] = TOP + RAIL + SIT + f * (1.2 + 5 * dice(b.s, 13) + 2 * sin(u * 11 + b.s)) - 0.6 * sin(min(1, u * 9) * PI);
}
// beside the pier: a long slow eight in the wind that blows in from the sea, over the heads of those who feed them
function hang(b, t, p) {
  const w = 0.1 + 0.07 * dice(b.s, 21),
    a = w * t + TAU * dice(b.s, 22),
    side = dice(b.s, 23) < 0.6 ? -1 : 1,
    m = 130 + 320 * dice(b.s, 24) ** 0.7;
  p[0] = side * ((m > 336 ? 27 : 12) + 13 * dice(b.s, 25) + (6 + 13 * dice(b.s, 26)) * sin(a * 2 + b.s));
  p[2] = m + (16 + 30 * dice(b.s, 27)) * sin(a);
  p[1] = 3.4 + 8.5 * dice(b.s, 28) + 1.8 * sin(a * 3.1 + b.s) + 0.5 * sin(t * 0.9 + b.s);
}
export function gulls(c, fly, scene, eye, most) {
  const [X, Y] = scene(ORIGIN[0], ORIGIN[1]),
    away = hypot(X - eye.x, Y - eye.z);
  if (away > 2600) return 0;
  if (birds?.n !== most) ((birds = grow(most)), (birds.n = most));
  // in the hot months they are at home in the north; a few that are too young or too old stay
  const n = c.cool ? birds.length : floor(birds.length * 0.16),
    // they sleep out on the mud: gone soon after dark, back with the light
    night = max(ss(18.6, 19.4, c.hour), ss(6.2, 5.6, c.hour));
  const put = (b, p, yaw, pitch, bank, flap, open, down) =>
    fly('gull', X + C * p[0] - Z * p[2], p[1], Y + Z * p[0] + C * p[2], yaw - YAW, pitch, bank, flap, open, dice(b.s, 5), 0.94 + 0.12 * dice(b.s, 6), down); // prettier-ignore
  for (let i = 0; i < n; i++) {
    const b = birds[i];
    if (dice(b.s, 7) < night) continue;
    if (b.on) {
      const long = 38 + 70 * dice(b.s, 8),
        air = 0.2 + 0.25 * dice(b.s, 9),
        k = (c.T / long + dice(b.s, 10)) % 1;
      if (k > air) {
        o[0] = b.x;
        o[1] = TOP + RAIL + SIT;
        o[2] = b.z;
        const n = floor(c.T / 5 + 9 * dice(b.s, 14)),
          back = dice(b.s, 15) < 0.3 ? PI : 0;
        put(b, o, b.a + back + 0.7 * (dice(b.s, 16) - 0.5), 0.1, 0, 0, 0, dice(b.s, n) < 0.16 ? 0.5 : 0);
        continue;
      }
      const u = k / air,
        e = 0.35 / (long * air);
      turn(b, u, o);
      turn(b, min(1, u + e), q);
      wing(b, c.T, 0.35, put, min(ss(0, 0.03, u), ss(1, 0.97, u)));
    } else if (b.float) {
      const a = 0.02 * c.T * (dice(b.s, 31) - 0.5) + TAU * dice(b.s, 32),
        g = floor(5 * dice(b.s, 33)); // five rafts
      o[0] = (g % 2 ? 1 : -1) * (48 + 16 * g) + 16 * (dice(b.s, 34) - 0.5) + 2 * sin(a);
      o[2] = 230 + 52 * g + 34 * (dice(b.s, 35) - 0.5) + 2 * cos(a);
      o[1] = SEA + 0.07 + 0.05 * sin(c.T * 1.1 + o[0] * 0.3 + o[2] * 0.2);
      put(b, o, a * 3, 0.05 * sin(c.T * 1.3 + b.s), 0, 0, 0, 0);
    } else {
      hang(b, c.T, o);
      hang(b, c.T + 0.35, q);
      wing(b, c.T, 0.35, put, 1);
    }
  }
  return n;
}
// from where it is (o) to where it will be (q): how it lies in the air
function wing(b, t, dt, put, open) {
  const vx = (q[0] - o[0]) / dt,
    vz = (q[2] - o[2]) / dt,
    vy = (q[1] - o[1]) / dt,
    v = hypot(vx, vz),
    slow = ss(8, 3, v),
    beat = sin(TAU * (2.9 + 0.5 * dice(b.s, 17)) * t + b.s * 7),
    // a few beats, then it sails
    glide = (1 - slow) * ss(0.1, 0.5, sin(t * 0.8 + b.s * 3)) * ss(1.2, 0.2, vy);
  // slow ones hang with the bill to the sea wind instead of turning on the spot
  const yaw = atan2(-vz, vx),
    wind = PI * -0.5,
    k = ss(0.6, 2.6, v),
    d = atan2(sin(yaw - wind), cos(yaw - wind));
  put(b, o, wind + d * k, 0.12 * slow + max(-0.4, min(0.5, vy / (v + 3))), 0.3 * sin(t * 0.5 + b.s) * (1 - slow * 0.5), (1 - glide) * beat * 0.6 + 0.16, open, 0); // prettier-ignore
}

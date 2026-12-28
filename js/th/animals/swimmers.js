// The large ones of the sea, one by one: dolphins, whale sharks, turtles, rays and jellyfish. Where each is follows from the common clock.
//   dive(h, m, c, o)   -> o = { x, y, z, yaw, pitch, bend, beat, wave, level } or null where there is no room for it
import { hypot } from './sum.js';
import { dice } from '../../play/online/clock.js';
const { sin, cos, atan2, max, min, floor, PI } = Math,
  TAU = 2 * PI,
  cl = (x, a = 0, b = 1) => max(a, min(b, x)),
  angle = (a) => a - TAU * Math.round(a / TAU);
// strokes a second at cruising speed
const STROKE = { dolphin: 1.1, whaleshark: 0.24, turtle: 0.38, ray: 0.55, jelly: 0.42, blacktip: 0.85 };
const line = (h, m, t, o) => {
  const { K, seed, id } = h,
    herd = h.id === 'dolphin', // they keep together, side by side
    s = herd ? seed : seed + m * 7919,
    R = K.R * (0.75 + 0.5 * dice(s, 1)),
    a = (K.v / R) * t * (dice(s, 2) < 0.5 ? 1 : -1) + dice(s, 3) * TAU,
    p = dice(s, 4) * TAU,
    r = R * (1 + 0.28 * sin(a * 2 + p) + 0.15 * sin(a * 3.7 + 2 * p)) + (herd ? (m % 3) * 1.7 : 0);
  if (h.track) {
    // round a rock, along its wall (sites.js)
    const q = a * (R / (0.5 * (h.track.a + h.track.b))),
      w = id === 'blacktip' ? 9 * sin(q * 2 + p) : 0.9 * sin(q * 3 + p);
    o[0] = cos(q) * (h.track.a + w);
    o[1] = sin(q) * (h.track.b + w);
    return o;
  }
  o[0] = cos(a) * r + (herd ? 0 : (dice(s, 5) - 0.5) * 30);
  o[1] = sin(a) * r + (herd ? 0 : (dice(s, 6) - 0.5) * 30);
  return o;
};
// metres above the surface of an animal that comes up to breathe: a low arc, and now and then a leap clear of the water
const arc = (s, t) => {
  const L = 9 + 5 * dice(s, 11),
    q = t / L + dice(s, 12),
    n = floor(q),
    f = (q - n) * L,
    leap = dice(s, n, 13) < 0.16,
    len = leap ? 1.5 : 1.9,
    u = f / len;
  return u < 1 ? (leap ? 2.6 : 0.62) * 4 * u * (1 - u) : 0;
};
const A = [0, 0],
  B = [0, 0],
  C = [0, 0];
// those that ride along with a boat: [to its right, ahead of it], metres
const POD = [
  [-4.6, 3.5],
  [-6.8, 0],
  [4.9, 2],
];
/** One of the dolphins beside the player's boat (index.js, escort): h.near 0..1, how close they have come; h.last { yaw, v } of the boat */
export function beside(h, m, c, o = {}) {
  const { yaw, v } = h.last,
    s = h.seed + m * 7919,
    t = c.T,
    off = 1 + 5 * (1 - h.near) ** 2,
    r = POD[m][0] * off + 0.7 * sin(t * 0.5 + m * 2.1),
    f = POD[m][1] - 14 * (1 - h.near) + 1.6 * sin(t * 0.33 + m * 1.7);
  o.x = c.me.x + cos(yaw) * f + sin(yaw) * r;
  o.z = c.me.z - sin(yaw) * f + cos(yaw) * r;
  const level = c.w.water(o.x, o.z);
  if (level === null || level - c.w.ground(o.x, o.z) < 1.5) return null;
  // out of the water every few seconds, one after the other, every other time clean over it
  const L = 3.6 + 0.8 * dice(s, 11),
    q = t / L + m / 3,
    n = floor(q),
    w = (q - n) * L,
    leap = dice(s, n, 13) < 0.5,
    len = leap ? 1.25 : 1.1,
    top = (leap ? 1.7 : 0.75) * h.near,
    u = w / len,
    up = u < 1 ? top * 4 * u * (1 - u) : 0;
  o.yaw = yaw + 0.05 * sin(t * 0.7 + m);
  o.bend = 0.12 * sin(t * 0.7 + m);
  o.level = level;
  o.y = level - 0.5 + up - (1 - h.near) * 1.5;
  o.pitch = u < 1 ? atan2((top * 4 * (1 - 2 * u)) / len, max(4, v)) : 0;
  o.out = up > 0.55;
  o.beat = (t * 2.1 + dice(s, 10)) * TAU;
  o.wave = 1;
  o.d = hypot(o.x - c.me.x, o.z - c.me.z);
  return o;
}
export function dive(h, m, c, o = {}) {
  const { K, id } = h,
    s = h.seed + m * 7919,
    t = c.T - (id === 'dolphin' ? m * 0.55 : 0);
  line(h, m, t, A);
  line(h, m, t + 0.5, B);
  line(h, m, t + 1.5, C);
  o.x = h.x + A[0];
  o.z = h.z + A[1];
  const level = c.w.water(o.x, o.z);
  if (level === null) return null;
  const bed = c.w.ground(o.x, o.z),
    room = level - bed,
    H = K.need ?? { dolphin: 1.5, whaleshark: 3, turtle: 0.7, ray: 0.5, jelly: 0.6, blacktip: 0.8 }[id];
  if (room < H) return null;
  const yaw = atan2(-(B[1] - A[1]), B[0] - A[0]),
    next = atan2(-(C[1] - B[1]), C[0] - B[0]),
    [lo, hi] = K.deep,
    k = 0.5 + 0.5 * sin(t * 0.045 + dice(s, 7) * TAU);
  o.yaw = yaw;
  o.bend = cl(angle(next - yaw) * 0.9, -0.7, 0.7);
  o.level = level;
  let y = lo < 0 ? bed - lo + (lo - hi) * k : level - min(room - H * 0.45, lo + (hi - lo) * k),
    pitch = 0;
  if (id === 'dolphin') {
    const e = 0.08,
      up = arc(s, t),
      v = (arc(s, t + e) - up) / e;
    y = level - 0.62 + up + (up ? 0 : -0.35 * k);
    pitch = cl(atan2(v, 4.2), -1, 1) * (up ? 1 : 0);
    o.out = up > 0.55;
  } else if (id === 'turtle') {
    // up for air every few minutes
    const u = ((t / 150 + dice(s, 8)) % 1) * 150;
    if (u < 24) ((y += (level - 0.07 - y) * sin((PI * u) / 24)), (pitch = 0.45 * cos((PI * u) / 24)));
  } else if (id === 'jelly') pitch = 0.35 * sin(t * 0.05 + s);
  o.y = max(y, bed + 0.08);
  o.pitch = pitch;
  o.beat = (t * STROKE[id] * (0.9 + 0.2 * dice(s, 9)) + dice(s, 10)) * TAU;
  // rays and turtles glide between strokes
  o.wave = id === 'turtle' || id === 'ray' ? 0.35 + 0.65 * cl(0.5 + 0.9 * sin(t * 0.31 + s)) : 1;
  // wide berth round a diver
  const { me } = c,
    ex = o.x - me.x,
    ez = o.z - me.z,
    d = hypot(ex, ez, o.y - me.y),
    wide = K.R > 20 ? 3.5 : 1.8;
  if (id === 'blacktip') {
    // shy: they turn away long before one could touch them, but not up the beach
    const flat = hypot(ex, ez) || 0.1;
    let off = Math.cbrt(flat ** 3 + 6 ** 3) - flat,
      Y = 0;
    for (let k = 0; k < 3; k++, off *= k < 2 ? 0.5 : 0) {
      const X = o.x + (ex / flat) * off,
        Z = o.z + (ez / flat) * off;
      Y = c.w.ground(X, Z) + 0.35;
      if (k < 2 && level - Y < 0.4) continue;
      ((o.x = X), (o.z = Z), (o.y = min(level - 0.3, max(o.y, Y))));
      break;
    }
    o.yaw += angle(atan2(-ez, ex) - o.yaw) * 0.75 * cl((9 - flat) / 5);
  } else if (d < wide) ((o.x += (ex / (d + 0.1)) * (wide - d)), (o.z += (ez / (d + 0.1)) * (wide - d)));
  o.d = d;
  return o;
}

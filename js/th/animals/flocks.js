// What stays in the air or in the water: paths that are a function of the common clock and nothing else, so everybody sees the same swallow in
// the same place. Swallows on their wires at dusk, kites, hornbills, butterflies, dragonflies, fireflies, bats out of a cave, schools of fish.
//   fly(h, c, put, glow)     h: a flock as habitat.js makes it, with x, y, z (scene) of its middle and `wires`
//   stream(site, c, put)     the nearest bats of a cave;   roost(site, c, most), sitters(...)  thousands of swallows;   school(h, c, swim)
// put(look, x, y, z, yaw, pitch, bank, flap, open, seed, size, headDown)
import { hypot } from './sum.js';
import { TWIGS } from './twigs.js';
import { dice } from '../../play/online/clock.js';
import { from } from './habitat.js';
const { sin, cos, atan2, max, min, floor, PI, abs, sqrt } = Math,
  TAU = 2 * PI,
  cl = (x, a = 0, b = 1) => max(a, min(b, x)),
  ss = (a, b, x) => ((x = cl((x - a) / (b - a))), x * x * (3 - 2 * x));
const A = [0, 0, 0],
  B = [0, 0, 0],
  D = [0, 0, 0];
// What the dice say of number s of a flock is the same all its life: [, dice(s, 1), ... dice(s, 17)]. Asked three times a frame for every bird,
// so they are thrown once. After them how it looked and leaned when last asked: yaw, pitch, bank, whether it dives, and in which frame
const par = (h, s) => {
  let L = h.par;
  if (L?.of !== h.seed) ((L = h.par = new Map()), (L.of = h.seed));
  let P = L.get(s);
  if (!P) L.set(s, (P = Float64Array.from({ length: 23 }, (_, i) => (i < 18 ? dice(s, i) : NaN))));
  return P;
};
// and of the whole pack: [, , p, q, a, R]
const pack = (h) => {
  const g = h.seed ?? 1;
  if (h.pack?.of !== g) h.pack = Object.assign([dice(g, 41) * TAU, dice(g, 42) * TAU, 0.27 + 0.05 * dice(g, 43), 38 + 14 * dice(g, 44)], { of: g }); // prettier-ignore
  return h.pack;
};
// the ways of moving: at(s: number of the animal, t: seconds, h) puts a place, from the middle of the flock, into o
const WAY = {
  // swallows hunting: wide loops, now low, now high, never the same way twice
  chase(s, t, h, o) {
    const P = par(h, s),
      a = 0.17 + 0.06 * P[1],
      p = P[2] * TAU,
      q = P[3] * TAU,
      R = 30 + 26 * P[4];
    o[0] = R * sin(a * t + p) + R * 0.5 * sin(a * 2.3 * t + q);
    o[2] = R * cos(a * 0.83 * t + q) + R * 0.42 * sin(a * 2.9 * t + p);
    o[1] = h.K.up[0] + (h.K.up[1] - h.K.up[0]) * (0.5 + 0.32 * sin(a * 1.3 * t + p) + 0.18 * sin(a * 4.1 * t + q));
  },
  // bats hunting: the same, small and jerky
  hawk(s, t, h, o) {
    const P = par(h, s),
      p = P[2] * TAU,
      q = P[3] * TAU,
      R = 11 + 9 * P[4];
    o[0] = R * sin(0.41 * t + p) + 4 * sin(1.7 * t + q) + 0.8 * sin(5.3 * t + p);
    o[2] = R * cos(0.37 * t + q) + 4 * sin(1.9 * t + p) + 0.8 * cos(4.9 * t + q);
    o[1] = h.K.up[0] + (h.K.up[1] - h.K.up[0]) * (0.5 + 0.3 * sin(0.9 * t + p) + 0.2 * sin(3.3 * t + q));
  },
  // swifts: the whole pack on one track round the roofs, each a moment behind the first and a little to the side
  race(s, t, h, o) {
    const P = par(h, s),
      [p, q, a, R] = pack(h),
      u = t - 1.5 * P[2],
      w = 1.5 + 2.5 * P[3];
    o[0] = R * sin(a * u + p) + 13 * sin(a * 2.7 * u + q) + w * sin(1.1 * t + s);
    o[2] = R * cos(a * 0.87 * u + q) + 13 * sin(a * 2.3 * u + p) + w * cos(0.9 * t + s * 2);
    o[1] =
      h.K.up[0] +
      (h.K.up[1] - h.K.up[0]) * (0.5 + 0.38 * sin(a * 1.7 * u + q) + 0.1 * sin(a * 4.3 * u + p)) +
      0.8 * w * (P[4] - 0.5);
  },
  // kites and eagles: circles on rising air, that drift
  soar(s, t, h, o) {
    const P = par(h, s),
      R = 20 + 22 * P[4],
      a = 8.5 / R,
      p = P[2] * TAU,
      k = P[5] < 0.5 ? 1 : -1;
    o[0] = R * cos(k * a * t + p) + 60 * sin(0.013 * t + p);
    o[2] = R * sin(k * a * t + p) + 60 * cos(0.011 * t + p * 2);
    o[1] = h.K.up[0] + (h.K.up[1] - h.K.up[0]) * (0.5 + 0.5 * sin(0.021 * t + p));
  },
  // butterflies: tumble from flower to flower and rest there
  flutter(s, t, h, o) {
    const p = dice(s, 2) * TAU,
      q = dice(s, 3) * TAU,
      L = 9 + 6 * dice(s, 6),
      n = floor(t / L + p),
      f = t / L + p - n,
      e = ss(0.22, 0.95, f),
      go = f > 0.22 && f < 0.95 ? sin((PI * (f - 0.22)) / 0.73) : 0,
      R = 13;
    for (const [i, k] of [[0, 1], [2, 2]]) o[i] = (dice(s, n, k) - 0.5) * 2 * R * (1 - e) + (dice(s, n + 1, k) - 0.5) * 2 * R * e; // prettier-ignore
    o[0] += go * (0.8 * sin(1.9 * t + p) + 0.25 * sin(7.1 * t + q));
    o[2] += go * (0.8 * cos(1.6 * t + q) + 0.25 * sin(6.3 * t + p));
    o[1] =
      0.25 +
      0.5 * dice(s, n, 3) * (1 - e) +
      0.5 * dice(s, n + 1, 3) * e +
      go * (0.9 + 0.22 * sin(8.3 * t + p) + 0.3 * sin(1.3 * t));
    o.rest = go === 0;
  },
  // dragonflies: hang in one place, and are in another
  dart(s, t, h, o) {
    const L = 1.7 + 1.6 * dice(s, 6),
      n = floor(t / L + s),
      f = t / L + s - n,
      e = ss(0, 0.22, f),
      R = 9;
    for (const [i, k] of [[0, 1], [2, 2]]) o[i] = (dice(s, floor(n / 9), k) - 0.5) * 2 * R + ((dice(s, n - 1, k + 4) - 0.5) * (1 - e) + (dice(s, n, k + 4) - 0.5) * e) * 5; // prettier-ignore
    o[1] = h.K.up[0] + (h.K.up[1] - h.K.up[0]) * (dice(s, n - 1, 9) * (1 - e) + dice(s, n, 9) * e) + 0.03 * sin(5 * t + s);
  },
};
export const ways = WAY;
// how far from the middle of the flock they come, with something to spare
const AIRY = { chase: 130, hawk: 45, race: 115, soar: 170, flutter: 40, dart: 34 };
const heading = (a, b, d, dt) => {
  d[0] = (b[0] - a[0]) / dt;
  d[1] = (b[1] - a[1]) / dt;
  d[2] = (b[2] - a[2]) / dt;
};
// wing beats: [beats a second, how wide, share of the time it glides]
export const BEAT = { swallow: [6, 0.7, 0.45], bat: [9, 0.95, 0], swift: [8.5, 0.6, 0.42], fox: [2.7, 0.75, 0.12], kite: [2.6, 0.45, 0.93], seaeagle: [2, 0.4, 0.92], hornbill: [2.7, 0.62, 0.2], butterfly: [7, 1.25, 0.05], white: [8.5, 1.3, 0], blue: [6, 1.25, 0.2], dragonfly: [22, 0.35, 0], moth: [16, 1.0, 0] }; // prettier-ignore
const wing = (look, t, s, v = 0, fast = 0.93 + 0.14 * dice(s, 7), from = dice(s, 8)) => {
  const [hz, wide, glide] = BEAT[look],
    g = glide ? ss(1 - glide * 2 - 0.12, 1 - glide * 2 + 0.12, sin(t * 0.9 + s * 1.7) + v) : 0;
  return sin((t * hz * fast + from) * TAU) * wide * (1 - g) + (look === 'bat' || look === 'fox' ? 0.1 : 0.16) + 0.02 * g;
};
// how many sit on the wires at this hour, 0..1: they come in with the last light and are gone before the sun is up
const perched = (h) => (h > 12 ? ss(17.75, 18.75, h) : 1 - ss(5.7, 6.35, h));
export function fly(h, c, put, glow) {
  const { K, seed } = h,
    t = c.T,
    way = WAY[K.air];
  if (K.air === 'glow') {
    // each tree of fireflies keeps its own time, and all in it flash together. index.js has looked for the trees: [x, z from the middle; y of its foot in the scene; how tall] as [x, y, z, tall, share of the height that the crown is broad, if known]
    const L = h.trees;
    if (!L?.length) return;
    for (let m = 0; m < min(h.n, L.length * (h.site?.thick ?? 36)); m++) {
      const s = seed + m * 31,
        tree = m % L.length,
        at = L[tree],
        b = dice(s, 3) * TAU,
        up = 0.3 + 0.58 * dice(s, 8), // from the lowest leaves to near the top
        r = at[4]
          ? at[3] * at[4] * sin(PI * (0.3 + 0.62 * dice(s, 8))) * (0.97 + 0.14 * dice(s, 4))
          : at[3] * (0.16 + 0.26 * sin(PI * up)) * (0.75 + 0.35 * dice(s, 4)), // on the outside of the crown, where one sees them
        lost = dice(s, 5) < 0.12, // a few wander about by themselves
        u = lost ? (t * 0.45 + dice(s, 6)) % 1 : (t * 1.05 + dice(seed, tree, 7) + dice(s, 6) * 0.07) % 1,
        on = ss(0, 0.07, u) * ss(lost ? 0.75 : 0.55, 0.06, u);
      if (on < 0.02) continue;
      glow(
        h.x + at[0] + cos(b) * r + (lost ? 3 * sin(t * 0.21 + s) : 0.04 * sin(t + s)),
        at[1] + (lost ? 1.2 + 2 * dice(s, 8) : at[3] * up),
        h.z + at[2] + sin(b) * r + (lost ? 3 * cos(t * 0.17 + s) : 0),
        on * (0.5 + 0.7 * dice(s, 9)) * h.show,
      );
    }
    return;
  }
  if (K.air === 'cross') {
    // a pair of hornbills on its way from one fruiting tree to the next, heard before it is seen
    const L = 150,
      q = t / L + dice(seed, 1),
      n = floor(q),
      f = (q - n) * L,
      go = 34;
    if (f > go) return;
    const a = dice(seed, n, 2) * TAU;
    for (let m = 0; m < h.n; m++) {
      const s = seed + m,
        u = f - m * 2.1,
        x = (u - go / 2) * 14;
      put('hornbill', h.x + cos(a) * x - sin(a) * m * 5, h.y + K.up[0] + 9 * dice(seed, n, 3) + 1.6 * sin(u * 0.6 + m) + 5 * abs(u / go - 0.5), h.z - sin(a) * x - cos(a) * m * 5, a, 0.04 * cos(u * 0.6 + m), 0.08 * sin(u * 0.5), wing('hornbill', t, s), 1, dice(s, 5), 1); // prettier-ignore
    }
    return;
  }
  // the whole flock behind one's back, or each one that is: no wing beats for nobody
  const near = AIRY[K.air];
  if (c.seen && K.air === 'race') {
    // the pack is never longer than a second and a half: where is its middle now?
    const [p, q, a, R] = pack(h),
      u = t - 0.75;
    if (!c.seen(h.x + R * sin(a * u + p) + 13 * sin(a * 2.7 * u + q), h.y + (K.up[0] + K.up[1]) / 2, h.z + R * cos(a * 0.87 * u + q) + 13 * sin(a * 2.3 * u + p), 26 + (K.up[1] - K.up[0]) / 2)) return; // prettier-ignore
  }
  if (near && c.seen && !h.wires?.length && !c.seen(h.x, h.y + (K.up ? (K.up[0] + K.up[1]) / 2 : 1), h.z, near)) return;
  const looks = K.looks,
    sit = h.id === 'swallow' && h.wires?.length && c.cool && !h.throng ? perched(c.hour) : 0;
  const dots = c.eye && (K.air === 'chase' || K.air === 'race');
  for (let m = 0; m < h.n; m++) {
    const s = seed + m * 7919,
      P = par(h, s);
    // most are not in the picture: asked before anything else
    if (!sit) {
      way(s, t, h, A);
      if (near && c.seen && !c.seen(h.x + A[0], h.y + A[1], h.z + A[2], K.air === 'flutter' || K.air === 'dart' ? 7.5 : 1.5))
        continue;
    }
    const look = looks ? looks[floor(P[11] * looks.length)] : h.id,
      size = 0.88 + 0.24 * P[12];
    if (sit && P[13] < sit) {
      const w = h.wires[floor(dice(s, 14) * h.wires.length)];
      perch(w, floor(dice(s, 21) * seats(w)), s, h.x, h.z, t, put, size);
      continue;
    }
    if (sit) way(s, t, h, A);
    const rest = A.rest === true && K.air === 'flutter',
      x = h.x + A[0],
      z = h.z + A[2],
      y = (K.air === 'flutter' || K.air === 'dart' ? c.w.ground(x, z) : h.y) + A[1];
    // resting butterflies fold their wings over the back and open them slowly
    if (rest) {
      put(look, x, y, z, dice(s, 16, floor(t / 11)) * TAU, 0.2, 0, 0.9 + 0.55 * sin(t * 1.3 + s), 1, P[17], size);
      continue;
    }
    // which way it looks and leans. Of those that are three dots on the screen it is asked every fourth picture, where they are in every one
    if (!dots || !(c.tick - P[22] < 4) || hypot(x - c.eye.x, y - c.eye.y, z - c.eye.z) < 110) {
      way(s, t + 0.06, h, B);
      heading(A, B, D, 0.06);
      const v = hypot(D[0], D[2]);
      way(s, t + 0.4, h, B);
      let yaw = atan2(-D[2], D[0]);
      const later = atan2(-(B[2] - A[2]), B[0] - A[0]);
      P[20] = cl(-Math.atan2(sin(later - yaw), cos(later - yaw)) * (K.air === 'soar' ? 4 : 2.2), -1, 1);
      if (K.air === 'dart' && v < 1.2) yaw = dice(s, floor(t / 7), 15) * TAU;
      P[18] = yaw;
      P[19] = cl(atan2(D[1], max(v, 1)), -0.9, 0.9) * (K.air === 'flutter' ? 0.4 : 1);
      P[21] = D[1] < -1 ? 0.5 : 0;
      P[22] = c.tick;
    }
    put(look, x, y, z, P[18], P[19], P[20], wing(look, t, s, P[21], 0.93 + 0.14 * P[7], P[8]), 1, P[17], size);
  }
}
// the point of wire w a share k along it, with the same bends that the shader of js/mod/cables.js gives the strand
export function along(w, k, o) {
  const [ax, ay, az, bx, by, bz, sag, , strand = 0] = w,
    bow = 4 * k * (1 - k),
    m = min(1, sag * 2),
    l = hypot(bx - ax, bz - az) || 1,
    off = sin(k * 9 + strand * 40) * 0.05 * m;
  o[0] = ax + (bx - ax) * k + ((bz - az) / l) * off;
  o[1] = ay + (by - ay) * k - sag * bow + sin(k * 13 + strand * 70) * 0.035 * m;
  o[2] = az + (bz - az) * k - ((bx - ax) / l) * off;
  return o;
}
const seat = [0, 0, 0],
  BEAK = 0.13, // they keep the distance of a beak from one another
  seats = (w) => max(3, floor((w[7] - 1.5) / BEAK));
// one bird on a wire, on its seat `i`; wires: as world.js gives them, places from ox, oz
function perch(w, i, s, ox, oz, t, put, size) {
  const k = (0.75 + i * BEAK + 0.03 * dice(s, 22)) / w[7],
    p = along(w, k, seat),
    x = ox + p[0],
    z = oz + p[2],
    y = p[1] + 0.042,
    side = atan2(-(w[5] - w[2]), w[3] - w[0]) + PI / 2 + (dice(s, 23) < 0.7 ? 0 : PI) + 0.5 * (dice(s, 24) - 0.5),
    fuss = dice(s, floor(t / 3), 25) > 0.965 ? sin(t * 40) * 0.5 : 0;
  put('swallow', x, y, z, side, 0.88, 0, fuss, abs(fuss) > 0 ? 0.5 : 0, dice(s, 17), size, 0);
}
// Thousands do not spread over the quarter, they crowd on the wires round one pole: the nearest to the middle, as many as they need when every
// second seat is taken. -> [[wire, seats before it], ...], and how many seats
function crowd(site, most) {
  if (site.from === site.wires) return site.rows;
  const near = site.wires.map((w) => [hypot((w[0] + w[3]) / 2, (w[2] + w[5]) / 2), w]).sort((a, b) => a[0] - b[0]),
    [x, z] = [(near[0][1][0] + near[0][1][3]) / 2, (near[0][1][2] + near[0][1][5]) / 2],
    rows = [];
  let n = 0;
  for (const [, w] of near.map(([, w]) => [hypot((w[0] + w[3]) / 2 - x, (w[2] + w[5]) / 2 - z), w]).sort((a, b) => a[0] - b[0])) {
    if (n >= most * 2) break;
    rows.push([w, n]);
    n += seats(w);
  }
  rows.n = n;
  rows.x = x; // the middle of the roost
  rows.z = z;
  // a step that comes by every seat once and leaves no two neighbours in a row
  rows.step = floor(n * 0.618) | 1;
  for (const gcd = (a, b) => (b ? gcd(b, a % b) : a); gcd(rows.step, n) > 1;) rows.step += 2;
  site.from = site.wires;
  return (site.rows = rows);
}
// the roost: every bird has its minute of coming in, till then it is part of the cloud over the street. The graphics card moves them all by the
// clock (`Cloud` in swarm.js); from here it gets, once, what each of them is like. -> null, or { rows, birds, sit, air }, both shares 0..1
export function roost(site, c, most) {
  const { hour } = c;
  if (!c.cool || !site.wires?.length || (hour > 7 && hour < 17.3)) return null;
  const rows = crowd(site, most),
    n = min(most, rows.n >> 1);
  if (rows.birds?.length !== n) {
    rows.birds = Array.from({ length: n }, (_, m) => lodger(rows, m));
    // hundreds and not thousands: they keep closer together
    if (site.throng) for (const b of rows.birds) b.R *= 0.55;
  }
  return { rows, birds: rows.birds, sit: perched(hour), air: hour > 12 ? ss(17.3, 17.8, hour) : ss(6.9, 6.2, hour) };
}
// those on the wires within `reach` metres of the eye: they get the finer body
export const REACH = 22;
export function sitters(site, { birds, sit }, t, put, eye = null, reach = REACH) {
  const turn = floor(t / 3);
  for (const b of birds) {
    if (sit < b.when) continue;
    const x = site.x + b.x,
      z = site.z + b.z;
    if (eye && (x - eye.x) ** 2 + (b.y - eye.y) ** 2 + (z - eye.z) ** 2 >= reach * reach) continue;
    const f = dice(b.s, turn, 25) > 0.965 ? sin(t * 40) * 0.5 : 0;
    put('swallow', x, b.y, z, b.side, 0.88, 0, f, f ? 0.5 : 0, b.tone, b.size, 0);
  }
}
// how far each is on its way at second t. The card counts on from there with the small numbers it can keep apart: all bends of the path come
// round again after a hundred turns
export const phases = (b, t) => [
  (b.a * 1.5 * t) % (100 * TAU),
  (6 * b.fast * t + b.from) % 1,
  (0.9 * t + 1.7 * b.s) % TAU,
  (t + b.s) % TAU,
];
function lodger(rows, m) {
  const s = 90001 + m * 7919,
    i = (m * rows.step) % rows.n,
    [w, first] = rows.findLast((r) => r[1] <= i),
    b = { s, when: 0.009 + 0.99 * dice(s, 13), air: dice(s, 15), a: 0.17 + 0.06 * dice(s, 1), p: dice(s, 2) * TAU, q: dice(s, 3) * TAU, R: 30 + 26 * dice(s, 4), fast: 0.93 + 0.14 * dice(s, 7), from: dice(s, 8) }; // prettier-ignore
  // its seat, as perch() gives it
  perch(w, i - first, s, 0, 0, 0, (_, x, y, z, side, p, k, f, o, tone, size) => Object.assign(b, { x, y, z, side, tone, size: 0.94 + 0.12 * tone })); // prettier-ignore
  return b;
}
// Flying foxes: by day they hang on the outside of the crowns, wrapped in their wings, fan themselves and squabble; from sunset on one after the
// other lets go, wheels over the temple and rows off to the orchards. Before dawn they come home the same way. site.trees as in fireflies
export function foxes(site, c, put, most, eye = null) {
  const L = site.trees;
  if (!L?.length) return;
  const { hour, T: t } = c,
    n = min(most, L.length * 340),
    AWAY = 240; // seconds until it is out of sight
  // what stays the same for one of them is worked out once: twenty dice for each of a thousand, every frame, took two milliseconds
  if (site.hung?.L !== L) site.hung = { L, all: [] };
  const { all } = site.hung,
    [hz, wide] = BEAT.fox;
  for (let m = 0; m < n; m++) {
    const s = 70001 + m * 7919,
      b = (all[m] ??= hung(s, L[m % L.length], m % L.length)),
      // seconds since it left, or until it is back
      gone = (hour > 12 ? hour - 18.3 - 0.27 * b.w : 5.35 + 0.25 * b.w - hour) * 3600;
    if (gone > AWAY) continue;
    const x = site.x + b.x,
      z = site.z + b.z;
    if (gone <= 0) {
      if (eye && (x - eye.x) ** 2 + (z - eye.z) ** 2 > 12100) continue; // smaller than three pixels
      const k = floor(t / 9 + b.beat);
      if (b.k !== k) ((b.k = k), (b.q = dice(s, k, 10))); // what it does in these nine seconds
      const hot = hour > 9 && hour < 17 ? 0.3 : 0.1,
        fan = b.q < hot ? 0.16 + 0.1 * sin(t * 5 + s) : b.q > 0.985 ? 0.5 + 0.3 * sin(t * 13) : 0;
      put('fox', x, b.y, z, b.yaw, -PI / 2 + 0.07 * sin(t * 0.9 + s), 0, 0.5 * fan, fan, b.seed, b.size);
      continue;
    }
    off(b, gone, t, A);
    off(b, gone + 0.3, t, B);
    const k = hour > 12 ? 1 : -1;
    put('fox', x + A[0], b.y + A[1], z + A[2], atan2(-(B[2] - A[2]) * k, (B[0] - A[0]) * k), cl(atan2((B[1] - A[1]) * k, max(1, hypot(B[0] - A[0], B[2] - A[2]))), -0.5, 0.5), 0.12 * sin(t * 0.6 + s), sin((t * hz * b.rate + b.phase) * TAU) * wide + 0.1, 1, b.seed, b.size); // prettier-ignore
  }
}
// A colony is far larger than what hangs in sight: while it leaves or comes home, others follow without end. The graphics card moves them (Exodus in
// swarm.js), each goes the same way again every LAP seconds
export const LAP = 240;
export function exodus(site, c, most) {
  const L = site.trees,
    // seconds since the first left, or until the last is back
    show = (c.hour > 12 ? c.hour - 18.3 : 5.6 - c.hour) * 3600;
  if (!L?.length || show <= 0 || show > 1150 + LAP) return null;
  if (site.crowd?.L !== L || site.crowd.birds.length !== most)
    site.crowd = { L, birds: Array.from({ length: most }, (_, m) => Object.assign(hung(9000001 + m * 7919, L[m % L.length], m % L.length), { lap: LAP * dice(m, 21) })) }; // prettier-ignore
  return { birds: site.crowd.birds, show, k: c.hour > 12 ? 1 : -1 };
}
// Birds of prey on their way south past Khao Dinso, by day. They climb in circles in a column of warm air, glide to the foot of the next and climb again
// (Passage in swarm.js moves them): STOPS places, the first where they come from and the last where they are lost to sight
export const STOPS = 7,
  RISING = 84, // seconds in a column
  GLIDE = 62, // and between two
  LONG = (STOPS - 2) * (RISING + GLIDE) + GLIDE;
export const passing = (hour) => hour > 7.5 && hour < 17.2;
let raptors = null;
export const passage = () =>
  (raptors ??= Array.from({ length: 4312 }, (_, m) => {
    const s = 300007 + m * 7919,
      ring = 16 + 74 * dice(s, 1) ** 0.8;
    return {
      lap: LONG * dice(s, 2),
      ring,
      turn: (dice(s, 3) < 0.9 ? 9.5 : -9.5) / ring,
      first: dice(s, 4) * TAU,
      low: -22 + 44 * dice(s, 5),
      rise: 125 + 55 * dice(s, 6),
      size: 0.62 + 0.55 * dice(s, 7) ** 2,
      seed: dice(s, 8),
      beat: dice(s, 9),
      rate: 2.4 + dice(s, 10),
      off: [70 * (dice(s, 11) - 0.5), 18 * (dice(s, 12) - 0.5), 70 * (dice(s, 13) - 0.5)], // each on a line of its own
    };
  }));
// one of them: its place in tree number i, in bunches on the outer branches, and how it will leave
function hung(s, [x0, y0, z0, tall, wide, kind, turned = 0, full = 1], i) {
  const own = TWIGS[kind],
    // on a branch that is really there: some branches are full, others empty, and they hang side by side along it
    j = own ? 4 * floor((own.length / 4) * dice(i, floor(dice(s, 3) * 60), 4)) : 0,
    slip = own ? 1.3 * (dice(s, 5) - 0.5) : 0,
    u = own ? own[j] * tall * full + cos(own[j + 3]) * slip : 0,
    v = own ? own[j + 2] * tall * full + sin(own[j + 3]) * slip : 0;
  const bunch = floor(dice(s, 3) * 14),
    b = dice(i, bunch, 4) * TAU + 0.34 * (dice(s, 5) - 0.5),
    up = 0.57 + 0.28 * dice(i, bunch, 6) + 0.05 * (dice(s, 7) - 0.5),
    // just inside the leaves of a round crown, whose widest place is a little above half the height
    r = wide * Math.sqrt(max(0.1, 1 - ((up - 0.6) / 0.45) ** 2)) * (0.82 + 0.14 * dice(s, 8)) * (1 - 3 * max(0, 0.58 - up)),
    ring = 9 + 27 * dice(s, 15);
  return {
    s,
    w: dice(s, 1),
    size: 0.95 + 0.27 * dice(s, 2),
    seed: dice(s, 12),
    beat: dice(s, 9) * 9,
    rate: 0.93 + 0.14 * dice(s, 7),
    phase: dice(s, 8),
    yaw: dice(s, 11) * TAU,
    // turned as the tree is (NEAR_VS in js/shade/tree.js)
    x: x0 + (own ? cos(turned) * u + sin(turned) * v : cos(b) * r),
    y: y0 + tall * (own ? own[j + 1] : up),
    z: z0 + (own ? cos(turned) * v - sin(turned) * u : sin(b) * r),
    to: dice(s, 14) < 0.2 ? 1.6 : -0.6, // two streams, one of them large
    lane: (dice(s, 13) + dice(s, 20) - 1) * 1.6, // where in the stream, across
    ring,
    turn: (dice(s, 16) < 0.75 ? 7.5 : -7.5) / ring,
    first: dice(s, 17) * TAU,
    stay: 22 + 62 * dice(s, 18),
    over: 5 + 22 * dice(s, 19),
  };
}
// g seconds after it let go: it wheels over the trees for up to a minute, then joins the stream, that winds away over the fields. The same sums are in
// EXODUS_VS in swarm.js: change both
export function off({ s, x, z, ring, turn, first, stay, over, to, lane }, g, t, o) {
  const k = max(0, g - stay),
    away = k < 9 ? (k * k) / 18 : k - 4.5, // the seconds it has flown straight on; the rest it went round
    a = first + turn * (g - away),
    d = 7.5 * away,
    u = cos(to),
    v = sin(to),
    X = ring * (cos(a) - cos(first)),
    Z = ring * (sin(a) - sin(first)),
    // from where it is over to its lane; the stream grows wider the further it goes
    side = (lane * (11 + 0.035 * d) - (Z + z) * u + (X + x) * v) * ss(0, 260, d) + 45 * sin(d / 170) * ss(0, 400, d);
  o[0] = X + d * u - side * v;
  o[2] = Z + d * v + side * u;
  o[1] =
    -1.5 * sin(PI * min(1, g / 3)) +
    over * ss(2, 16, g) +
    0.03 * d +
    5 * sin(d / 90 + lane) * ss(0, 200, d) +
    0.5 * sin(t * 0.7 + s);
}
// Bats leave the cave in one long ribbon that winds over the hills (smoke.js); these are the ones with bodies, on its first metres
export const CLIMB = [175, 480]; // how high the ribbon of bats climbs, over how many metres: out of the shade of the hill into the light sky
export const leaving = (hour) => from(hour, 17.95, 18.75, 0.12);
/** the middle of the ribbon (the same line as in smoke.js) at time t, d metres from the cave, from the site */
export function ribbon(site, t, d, o) {
  const toward = site.out ?? site.toward, // out of the hill, not through it
    dx = cos(toward),
    dz = -sin(toward),
    k = d / 1250;
  o[0] = dx * d - dz * (90 * sin(d / 170 - t * 0.05) * k ** 0.6 + 26 * sin(d / 61 + t * 0.11) * k);
  o[2] = dz * d + dx * (90 * sin(d / 170 - t * 0.05) * k ** 0.6 + 26 * sin(d / 61 + t * 0.11) * k);
  o[1] = site.up + CLIMB[0] * ss(0, CLIMB[1], d) + 24 * sin(d / 140 - t * 0.07) * ss(60, 500, d);
  return o;
}
export function stream(site, c, put, most) {
  const { hour, T: t } = c,
    on = leaving(hour);
  if (on <= 0) return;
  const V = 11,
    FIRST = 260,
    n = floor(most * on),
    toward = site.out ?? site.toward,
    dx = cos(toward),
    dz = -sin(toward);
  const line = (d, o) => ribbon(site, t, d, o);
  for (let m = 0; m < n; m++) {
    const s = m * 7919 + 17,
      d = (dice(s, 1) * FIRST + t * V) % FIRST,
      r = 2 + 5 * ss(0, 900, d);
    line(d, A);
    if (c.seen && !c.seen(site.x + A[0], site.y + A[1], site.z + A[2], r + 2)) continue;
    line(d + 3, B);
    const a = dice(s, 2) * TAU + t * (0.6 + dice(s, 3)),
      q = r * Math.sqrt(dice(s, 4));
    put('bat', site.x + A[0] + q * cos(a) * dz, site.y + A[1] + q * sin(a) * 0.7 + 0.5 * sin(t * 3 + s), site.z + A[2] - q * cos(a) * dx, atan2(-(B[2] - A[2]), B[0] - A[0]) + 0.4 * sin(t * 2.1 + s), 0.3 * sin(t * 1.7 + s), 0.5 * sin(t * 2.3 + s), wing('bat', t, s), 1, dice(s, 5), 1); // prettier-ignore
  }
}
// moths: a small mad planetary system round each lamp
export function moths(lamps, c, put) {
  lamps.forEach(([x, y, z], i) => {
    for (let m = 0; m < 5; m++) {
      const s = i * 131 + m * 17 + 5,
        a = c.T * (2.6 + 2 * dice(s, 1)) * (m & 1 ? 1 : -1) + s,
        r = 0.22 + 0.4 * dice(s, 2) + 0.18 * sin(c.T * 3.1 + s);
      put('moth', x + cos(a) * r, y - 0.15 + 0.3 * sin(c.T * 4.3 + s) * dice(s, 3), z + sin(a * 1.07) * r, -a - (m & 1 ? PI / 2 : -PI / 2), 0.4 * sin(c.T * 5 + s), 0.5, wing('moth', c.T, s), 1, dice(s, 4), 1); // prettier-ignore
    }
  });
}
// ---- fish: a school keeps together, turns as one and gives way to whoever comes too close ----
// a stream of fish that goes round and round at one place, each a little behind the next; barracuda hang in it like a slow tower
// part: of a school only so many come (phones); the same ones for everybody
export function ring(h, c, swim, part = 1) {
  const { a, b, y, tall, thick, share } = h.ring,
    { look, size } = h.fish,
    { me, T } = c,
    pace = look === 'fusilier' ? 1.5 : look === 'barracuda' ? 0.55 : 0.22,
    way = dice(h.seed, 1) < 0.5 ? 1 : -1,
    w = (way * pace) / ((a + b) / 2);
  const level = c.w.water(h.x, h.z) ?? 0; // one look for all: that they swim clear of the rock is seen to by their place in sites.js, and by the test
  for (let m = 0; m < h.n * part; m++) {
    const s = h.seed + m * 7919,
      q = w * T - way * share * TAU * (dice(s, 2) + 0.02 * sin(T * 0.23 + s)),
      // the nearer to the middle of the stream the more of them
      r = (dice(s, 3) + dice(s, 4) - 1) * thick + 0.12 * sin(T * 0.7 + s),
      wide = share < 1 ? 1 : 0.35 + 0.65 * sqrt(dice(s, 5)),
      bent = 1 + 0.12 * sin(3 * q + h.seed) * (share < 1);
    let x = h.x + cos(q) * (a * wide * bent + r),
      z = h.z + sin(q) * (b * wide * bent + r),
      Y = y + (dice(s, 6) - 0.5) * tall + 0.6 * sin(2 * q + 1) * (share < 1) + 0.1 * sin(T * 0.5 + s) + level;
    const ex = x - me.x,
      ez = z - me.z,
      e = hypot(ex, ez, Y - me.y),
      R = 1.6 + size;
    if (e < R) ((x += (ex / (e + 0.05)) * (R - e)), (z += (ez / (e + 0.05)) * (R - e)));
    const yaw = atan2(-cos(q) * b * way, -sin(q) * a * way) + 0.12 * sin(T * 0.6 + s);
    swim(look, x, Y, z, yaw, 0.06 * sin(T * 0.3 + s), T * (look === 'barracuda' ? 4 : 9) + s, dice(s, 7), size * (0.8 + 0.4 * dice(s, 8)), level, 0.07, look === 'barracuda' ? 0.5 : 1); // prettier-ignore
  }
}
export function school(h, c, swim, part = 1) {
  const { seed } = h,
    t = c.T,
    { look, size, roam, deep, tight } = h.fish,
    p = dice(seed, 1) * TAU,
    a = 0.7 / roam,
    mid = (t, o) => {
      o[0] = roam * sin(a * t + p) + roam * 0.45 * sin(2.3 * a * t + 2 * p);
      o[2] = roam * cos(a * 0.8 * t + 2 * p) + roam * 0.45 * sin(1.9 * a * t + p);
      return o;
    };
  mid(t, A);
  mid(t + 1, B);
  const yaw = atan2(-(B[2] - A[2]), B[0] - A[0]),
    cy = cos(yaw),
    sy = sin(yaw),
    me = c.me;
  for (let m = 0; m < h.n * part; m++) {
    const s = seed + m * 7919,
      u = (dice(s, 2) - 0.5) * 2.4 + 0.3 * sin(t * 0.4 + s),
      v = (dice(s, 3) - 0.5) * 1.5 + 0.2 * sin(t * 0.53 + s * 2);
    let x = h.x + A[0] + (u * cy + v * sy) * tight * roam * 0.4,
      z = h.z + A[2] + (-u * sy + v * cy) * tight * roam * 0.4,
      turn = 0.35 * sin(t * 0.7 + s);
    const level = c.w.water(x, z);
    if (level === null) continue;
    const bed = c.w.ground(x, z),
      room = level - bed;
    if (room < 0.18) continue;
    let y = level - min(room - 0.06, max(0.05, deep * room * (0.5 + 0.7 * dice(s, 4)) + 0.04 * sin(t + s)));
    // away from legs and divers
    const ex = x - me.x,
      ez = z - me.z,
      e = hypot(ex, ez, (y - me.y) * 0.7),
      R = 1.8;
    if (e < R) ((x += (ex / (e + 0.05)) * (R - e)), (z += (ez / (e + 0.05)) * (R - e)), (turn += 0.8));
    swim(
      look,
      x,
      y,
      z,
      yaw + turn,
      0.12 * sin(t * 0.3 + s),
      t * (9 + 5 * dice(s, 5)) + s,
      dice(s, 6),
      size * (0.75 + 0.5 * dice(s, 7)),
      level,
      h.fish.clear,
      1,
    );
  }
}

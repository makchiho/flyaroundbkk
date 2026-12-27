// What answers what in the country. A cock crows, and the next farms take it up one after the other until it has run across the fields; a
// motorbike is kicked to life behind the houses, warms up and rides to work; the cicadas of a wood swell tree after tree and stop at one
// blow, and near a tree that is walked up to it goes quiet first. All of it from the clock alone, the same for all players.
//   cocks(t0, t1, E, N, much, from)   -> [{ E, N, at, k, d }]   who crows between two seconds of the clock; much 0..1: how eager they are;
//                               none nearer than `from` metres: there it is the cocks one sees that crow
//   turns(t0, t1, e, n, much, a, b)   -> [seconds]   the same for one cock at e, n; a, b: its number
//   swell(i, j, t)              0..1  how loud the tree in square i, j sings
//   trees(E, N)                 [{ i, j, e, n, d }]   the trees that sing, nearest first
//   ride(i, j, t)               { x, z: metres from its yard, v: m/s, up: 0..1 how far the throttle is open } or null
//   new Fields(desk, toScene)   .look(ear, E, N, t, w, pace)   twice a second; w: the world of js/mod/sound.js, pace: how fast the player walks
//                               .shift()                    the scene has a new origin
import { dice } from '../play/online/clock.js';
const { hypot, floor, min, max, abs, cos, sin, PI } = Math,
  ss = (a, b, x) => ((x = max(0, min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));
const AHEAD = 0.6,
  AIR = 343;

// ---- cocks ----
const FARM = 150, // metres from one cock to the next
  ROUND = 27, // seconds from one who begins to the next who begins
  RUNS = 85, // m/s: so fast it goes from farm to farm, they have to hear it first
  EARSHOT = 650,
  SEEN = 60; // metres: nearer than that only those crow that are drawn
export function turns(t0, t1, e, n, much, a, b) {
  const out = [],
    // who begins sits somewhere else every time, one for every two kilometres of country
    i = floor(e / 2000),
    j = floor(n / 2000);
  for (let q = floor(t0 / ROUND) - 1; q <= floor(t1 / ROUND); q++) {
    if (dice(704, a, b, q) > much) continue;
    const x = (i + dice(705, i, j, q)) * 2000,
      y = (j + dice(706, i, j, q)) * 2000,
      at = q * ROUND + hypot(e - x, n - y) / RUNS + 2.4 * dice(707, a, b, q);
    if (at >= t0 && at < t1) out.push(at);
  }
  return out;
}
export function cocks(t0, t1, E, N, much, from = 0) {
  const out = [],
    r = Math.ceil(EARSHOT / FARM);
  for (let i = floor(E / FARM) - r; i <= floor(E / FARM) + r; i++)
    for (let j = floor(N / FARM) - r; j <= floor(N / FARM) + r; j++) {
      if (dice(701, i, j) > 0.4) continue; // no cock on this farm
      const e = (i + dice(702, i, j)) * FARM,
        n = (j + dice(703, i, j)) * FARM,
        d = hypot(e - E, n - N);
      if (d > EARSHOT || d < from) continue;
      for (const at of turns(t0, t1, e, n, much, i, j)) out.push({ E: e, N: n, at, d, k: floor(dice(708, i, j) * 997) }); // everybody has a voice of their own
    }
  return out;
}

// ---- cicadas ----
const WOOD = 48, // metres from one singing tree to the next
  SONG = 58; // seconds from swell to swell
// the singing trees round E, N, nearest first
export function trees(E, N) {
  const I = floor(E / WOOD),
    J = floor(N / WOOD),
    L = [];
  for (let i = I - 3; i <= I + 3; i++)
    for (let j = J - 3; j <= J + 3; j++) {
      if (dice(726, i, j) > 0.42) continue;
      const e = (i + dice(727, i, j)) * WOOD,
        n = (j + dice(728, i, j)) * WOOD;
      L.push({ i, j, e, n, d: hypot(e - E, n - N) });
    }
  return L.sort((a, b) => a.d - b.d);
}
export function swell(i, j, t) {
  // a patch of the wood sings together, the next one at another time
  const p = floor(i / 5),
    q = floor(j / 5),
    s0 = t / SONG + dice(721, p, q),
    n = floor(s0),
    s = (s0 - n) * SONG,
    from = 1 + 7 * dice(722, i, j, n),
    till = 30 + 18 * dice(723, p, q, n) + 0.7 * dice(724, i, j, n);
  if (dice(725, p, q, n) > 0.8) return 0; // and now and then it lets a turn go by
  return ss(from, from + 11, s) ** 1.5 * (1 - ss(till, till + 0.9, s));
}

// ---- the motorbike that goes to work ----
const YARD = 260,
  EVERY = 140; // seconds
export function ride(i, j, t) {
  const s0 = t / EVERY + dice(741, i, j),
    n = floor(s0),
    s = (s0 - n) * EVERY;
  if (dice(742, i, j, n) > 0.35 || s > 62) return null;
  const warm = 9 + 6 * dice(743, i, j, n),
    go = max(0, s - warm),
    v = min(9, 1.7 * go),
    way = go < 9 / 1.7 ? 0.85 * go * go : (9 / 1.7) * 4.5 + 9 * (go - 9 / 1.7),
    a = 2 * PI * dice(744, i, j, n),
    // two or three twists of the hand while it is cold
    hand = go ? 0 : max(0, sin((s - 2) * 2.1)) ** 6;
  return { n, s, x: cos(a) * way, z: sin(a) * way, v, up: go ? (v < 9 ? 0.75 : 0.35) : 0.7 * hand, end: 1 - ss(54, 62, s) };
}

export class Fields {
  constructor(desk, toScene, { places = () => 5 } = {}) {
    Object.assign(this, { desk, toScene, places, from: null, trees: new Map(), hush: new Map(), bike: null });
  }
  // beasts: js/th/animals, once it is there
  look(ear, E, N, t, w, pace = 0, beasts = null) {
    const from = this.from ?? t;
    this.from = t + AHEAD;
    if (!w || w.under || w.up > 160) return this.silence();
    if (abs(t + AHEAD - from) < 4) this.crow(from, t, E, N, w, ear, beasts);
    this.sing(E, N, t, w, pace);
    this.start(E, N, t, w);
  }
  crow(from, t, E, N, w, ear, beasts) {
    // place.js knows where there are cocks and when; as long as they are eager they answer each other, by day one alone calls now and then
    const much = min(1, (w.calls['bird.rooster'] || 0) / 60);
    if (much < 0.3) return;
    delete w.calls['bird.rooster'];
    for (const c of cocks(from, t + AHEAD, E, N, 0.5 * much, beasts ? SEEN : 0)) {
      const [x, z] = this.toScene(c.E, c.N);
      this.desk.shot('bird.rooster', { x, y: this.desk.ground(x, z) + 1, z, k: c.k, reach: 750, gain: 1.3, vary: 0.03, patience: 2, delay: c.at - t + c.d / AIR }); // prettier-ignore
    }
    // the cock one sees takes its turn in the round like all others, and opens its beak for it
    for (const b of beasts?.choir(ear.x, ear.z, SEEN) ?? []) {
      const { E: e, N: n, no } = b;
      for (const at of turns(from, t + AHEAD, e, n, 0.8 * much, no, 0)) {
        beasts.crow(b.id, at - t);
        this.desk.shot('bird.rooster', {
          x: b.x,
          y: b.y + 0.4,
          z: b.z,
          k: no,
          gain: 1.1,
          vary: 0.03,
          patience: 2,
          delay: at - t + b.d / AIR,
        });
      }
    }
  }
  sing(E, N, t, w, pace) {
    const much = w.cicadas ?? 0,
      all = new Map();
    if (much > 0.05) {
      for (const { i, j, e, n, d } of trees(E, N).slice(0, this.places())) {
        const key = `${i},${j}`;
        // somebody walks past underneath: not a sound for a quarter of a minute
        if (d < 9 && pace > 0.5) this.hush.set(key, t + 15);
        const g = this.hush.get(key) > t ? 0 : swell(i, j, t) * much;
        if (g > 0.02 || this.trees.has(key)) all.set(key, { e, n, g, k: floor(dice(729, i, j) * 997) });
      }
      if (this.hush.size > 40) this.hush.clear();
    }
    for (const [key, { e, n, g, k }] of all) {
      const [x, z] = this.toScene(e, n),
        at = { x, y: this.desk.ground(x, z) + 8, z, gain: g };
      if (this.trees.has(key)) this.trees.get(key).set(at);
      else this.trees.set(key, new this.desk.Loop('cicada.tree', { ...at, k, rise: 0.6 }));
    }
    for (const [key, l] of this.trees)
      if (!all.has(key) || all.get(key).g < 0.02) {
        l.stop(0.5);
        this.trees.delete(key);
      }
  }
  start(E, N, t, w) {
    const early = w.hour > 4.8 && w.hour < 7.6 && w.town > 0.04 && w.town < 0.7;
    let best = null;
    if (early || this.bike)
      for (let i = floor(E / YARD) - 1; i <= floor(E / YARD) + 1; i++)
        for (let j = floor(N / YARD) - 1; j <= floor(N / YARD) + 1; j++) {
          const e = (i + dice(745, i, j)) * YARD,
            n = (j + dice(746, i, j)) * YARD,
            d = hypot(e - E, n - N),
            key = `${i},${j}`;
          // not beside the player, who would look for it; one that has been begun is heard to its end
          if ((d < 45 || d > 260 || !early) && this.bike?.key !== key) continue;
          const q = ride(i, j, t);
          if (q && (this.bike?.key === key || (q.s < 4 && !(best?.d < d))))
            best = { key, q, e, n, d: this.bike?.key === key ? -1 : d };
        }
    if (!best) return (this.bike = void this.bike?.m.stop(1));
    const { key, q, e, n } = best,
      [x, z] = this.toScene(e + q.x, n + q.z);
    if (this.bike?.key !== key) {
      this.bike?.m.stop(1);
      this.bike = { key, m: new this.desk.Motor('scooter', { x, y: this.desk.ground(x, z) + 0.6, z, own: false, reach: 520 }) };
      this.bike.m.set({ rpm: 1500 }).start();
    }
    this.bike.m.set({
      x,
      y: this.desk.ground(x, z) + 0.6,
      z,
      rpm: 1500 + 480 * q.v + 3600 * (q.v ? 0 : q.up),
      load: q.up,
      speed: q.v,
      gain: q.end,
    });
  }
  shift() {
    this.silence();
  }
  silence() {
    for (const l of this.trees.values()) l.stop(0.3);
    this.trees.clear();
    this.bike = void this.bike?.m.stop(0.3);
  }
}

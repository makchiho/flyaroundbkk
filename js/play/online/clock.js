// One clock for everybody. Whatever is a function of it (weather, trains, tides, animals, crowds) looks the same to all players without a
// single message. Off line it is the clock of the device; when that is far wrong, the one of the server the page came from; in company the
// one of the game server, good to some hundredths of a second. It never runs backwards and only ever jumps when it was off by seconds.
// Runs in Node as well.
//
//   clock.now()            milliseconds since 1970, UTC, for everybody the same
//   clock.time()           seconds since the start of 2026, small enough to do sums with (still too big for a 32-bit float on the card)
//   clock.hour()           the time of day in Thailand, 0 to 24
//   clock.date()           { year, month 1..12, day, weekday 0 = Sunday } in Thailand
//   clock.turn(s, off)     [which, how far]: time cut into turns of s seconds: the number of this turn, and 0..1 how far it has got
//   dice(seed, ...more)    0..1, the same everywhere for the same whole numbers: dice(train, which) decides something for this turn
//   clock.source           'device' | 'page' | 'world';   clock.error   how far off it may be, in ms
//   clock.onJump.push(f)   f(ms): it had to be put right by so much at once
const START = Date.UTC(2026, 0, 1),
  THAI = 7 * 3600e3, // no summer time
  DAY = 86400e3,
  STEER = 0.04, // small corrections: at most so many ms for each ms that passes
  LEAP = 3000; // larger ones than this many ms are made at once
const steady = () => performance.now();
let base = Date.now() - steady(), // steady() + base = the clock of the device
  goal = 0, // what has to be added to it, and how much of that has been added so far
  added = 0,
  last = steady(),
  told = 0; // the latest time given out
const tick = () => {
  const t = steady(),
    dt = Math.max(0, t - last),
    device = Date.now() - t,
    d = goal - added;
  last = t;
  // the steady clock may stand still while the machine sleeps
  if (Math.abs(device - base) > 1500) {
    base = device;
    told = 0;
  }
  added += Math.abs(d) < 0.01 ? d : Math.sign(d) * Math.min(Math.abs(d), dt * STEER);
  return t + base + added;
};
export const clock = {
  source: 'device',
  error: 60000,
  onJump: [],
  now() {
    const t = tick();
    return (told = Math.max(t, told));
  },
  time: () => (clock.now() - START) / 1000,
  hour: () => ((clock.now() + THAI) % DAY) / 3600e3,
  date() {
    const d = new Date(clock.now() + THAI);
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), weekday: d.getUTCDay() };
  },
  turn(s, off = 0) {
    const t = clock.time() / s + off,
      n = Math.floor(t);
    return [n, t - n];
  },
  // somebody knows better: the right time now, how far that may be off, and who says so
  set(right, error, source) {
    const off = right - (tick() - added),
      d = off - added;
    clock.source = source;
    clock.error = error;
    goal = off;
    if (Math.abs(d) < LEAP) return;
    added = off;
    told = 0;
    clock.onJump.forEach((f) => f(d));
  },
};
// a well mixed number from 0 to 1 out of whole numbers
const stir = (h, m) => {
  h = Math.imul(h ^ (h >>> 16) ^ (m | 0), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return h ^ (h >>> 16);
};
// (asked thousands of times a second: no lists are made for it)
export function dice(seed, a, b, c, d, e) {
  let h = stir((seed | 0) ^ 0x9e3779b9, 0);
  const n = arguments.length;
  if (n > 1) h = stir(h, a);
  if (n > 2) h = stir(h, b);
  if (n > 3) h = stir(h, c);
  if (n > 4) h = stir(h, d);
  if (n > 5) h = stir(h, e);
  for (let i = 6; i < n; i++) h = stir(h, arguments[i]);
  return (h >>> 0) / 4294967296;
}
// The clock of the device may be minutes or years wrong. The answer to any request to the page's own host carries the time, to the second.
export async function ask(url = globalThis.location?.href) {
  if (!url || clock.source !== 'device') return;
  try {
    const t0 = steady(),
      r = await fetch(url.split('#')[0], { method: 'HEAD', cache: 'no-store' }),
      t1 = steady(),
      said = Date.parse(r.headers.get('date') || '');
    if (!said || +r.headers.get('age') > 0 || t1 - t0 > 4000 || clock.source !== 'device') return;
    const right = said + 500 + (t1 - t0) / 2,
      off = right - clock.now();
    if (Math.abs(off) > 2500) clock.set(right, 1000, 'page');
    else clock.error = 2500;
  } catch {
    // no matter: the device's own clock is right nearly always
  }
}

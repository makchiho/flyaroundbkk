// Nobody's first sight of the country may be rain or haze, nor the middle of the night. During the opening flight, and for the first ten
// minutes of a first visit, the weather is fair with large clouds; then it passes over into the weather that all players share. A first visit
// begins at half past four in the afternoon and runs on from there. Kept on the device: when the first visit began, and nothing else.
// Whoever is in a room with friends, asks for "As it is", or plays a story with weather of its own, is not kept waiting (js/ui.js).
const KEY = 'flyaround.first',
  BEFORE = ['flyaround.place', 'thailand-1'], // whoever has these has been here before this was kept
  HOLD = 600, // seconds
  FADE = 300,
  VISIT = 7200, // a page loaded again within this time is still the first visit
  HOUR = 16.5;
const ss = (a, b, x) => ((x = Math.max(0, Math.min(1, (x - a) / (b - a)))), x * x * (3 - 2 * x));
/** store: like localStorage, or null; now: milliseconds since 1970 */
export function welcome(store, now) {
  let since = NaN,
    left = NaN, // when the opening flight was over, for those who have been here before
    over = false,
    awake = false;
  try {
    since = +(store.getItem(KEY) ?? NaN);
    if (!(since <= now) && !BEFORE.some((k) => store.getItem(k))) store.setItem(KEY, String((since = now)));
  } catch {
    since = now; // no memory: every visit is the first
  }
  const first = now - since < VISIT * 1000;
  return {
    first,
    /** the hour a first visit has reached, or null: the real one */
    hour: (t) => (first && !over && !awake ? (HOUR + (t - since) / 3600e3) % 24 : null),
    /** how much fairer than it is: 1 altogether, 0 not at all. opening: the flight that nobody steers yet is still on */
    fair(t, opening) {
      if (over) return 0;
      if (opening) return 1;
      if (Number.isNaN(left)) left = t;
      const from = first ? Math.max(since + HOLD * 1000, left) : left;
      return 1 - ss(0, FADE, (t - from) / 1000);
    },
    /** the real hour from now on, and the weather still fair */
    wake: () => (awake = true),
    /** from now on the real weather and the real hour */
    end: () => (over = true),
    get on() {
      return !over;
    },
  };
}

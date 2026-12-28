// The words a mission is written in. A mission is plain data: { id, line, name, about, after, at, who, gives, steps: [...] }, and each
// step is made by one of the small functions below. Text is always ['ไทย', 'English']; a spoken line is [who, 'ไทย', 'English', { ... }].
// Places are names from places.js, people from cast.js, vehicles from rides.js. Nothing here touches the page: engine.js plays it.
//
// Common to every step that takes time: goal (what the player reads), talk (lines spoken on the way), time (seconds allowed),
// hour and sky (set when it begins), music, with (who comes along), who: 'all' (in company everybody has to be there), id (a name to jump to),
// if (skipped unless it holds), carry (what must not be spilled), keep ([a, b] km/h), whole (most damage the vehicle may have, 0..1).

// ---- getting somewhere ----
/** Go there. by: a vehicle, a list of them, 'foot', or nothing for any way at all; r: how near; stop: standing still */
export const go = (to, o = {}) => ({ do: 'go', to, ...o });
/** Get into a vehicle that waits there. as: the name it keeps in this mission */
export const ride = (kind, at, o = {}) => ({ do: 'ride', kind, at, ...o });
/** Step down onto the ground */
export const off = (o = {}) => ({ do: 'off', ...o });
/** Fly there; gates: [[place, height above the ground, radius], ...] to pass in order; h: height wanted at the end */
export const fly = (to, o = {}) => ({ do: 'fly', to, ...o });
/** Hours of travel in a few seconds: a cut, a title, and there we are */
export const leap = (to, o = {}) => ({ do: 'leap', to, ...o });
/** Wait on the platform, get on, ride. Without trains in the world it becomes a leap */
export const train = (from, to, o = {}) => ({ do: 'train', from, to, ...o });

// ---- with somebody ahead or behind ----
/** Be there before `rival`, who takes the way through `path`. lost: where to go on after losing; without it one tries again */
export const race = (rival, path, o = {}) => ({ do: 'race', rival, path, ...o });
/** Catch up with somebody. near: metres, hold: seconds beside them */
export const chase = (whom, path, o = {}) => ({ do: 'chase', whom, path, ...o });
/** Stay behind somebody, not nearer than shy and not further than lose metres */
export const follow = (whom, path, o = {}) => ({ do: 'follow', whom, path, ...o });

// ---- things to do ----
/** Look for something in one of several places; warm: the interface shows how near one is; all: every one of them */
export const find = (among, o = {}) => ({ do: 'find', among, ...o });
/** Take a picture of a place, from `from` if given, within r metres */
export const photo = (of, o = {}) => ({ do: 'photo', of, ...o });
/** Past somebody asleep, to a place */
export const sneak = (to, o = {}) => ({ do: 'sneak', to, ...o });
/** Follow the strength of the radio to where it comes from: no marker on the map, only the needle */
export const tune = (at, o = {}) => ({ do: 'tune', at, ...o });
/** Cook along: beats = [[beat, key, 'ไทย', 'English'], ...], key left | up | right | use;
 *  rounds: that often, faster every time */
export const cook = (dish, beats, o = {}) => ({ do: 'cook', dish, beats, ...o });
/** Wait for an hour of the day; it passes quickly */
export const until = (hour, o = {}) => ({ do: 'until', hour, ...o });
/** Go on when a condition holds; most: but at the latest after so many seconds */
export const wait = (cond, o = {}) => ({ do: 'wait', cond, ...o });
/** Hold still, or hold a key, for so many seconds */
export const hold = (sec, o = {}) => ({ do: 'hold', sec, ...o });

// ---- talking ----
/** Lines spoken while the game goes on (radio, passengers) */
export const say = (...lines) => ({ do: 'say', lines });
/** Walk up to somebody and talk */
export const meet = (who, at, goal, lines, o = {}) => ({ do: 'meet', who, at, goal, lines, ...o });
/** A cutscene. spec: { at, cast: { who: [right, ahead, turn, pose] }, you: [...], shots: { line: [kind, ...] }, hour, quick (seconds the light takes to get there), sky, music } */
export const scene = (spec, ...lines) => ({
  do: 'scene',
  spec,
  lines,
  hour: spec.hour,
  quick: spec.quick,
  sky: spec.sky,
  music: spec.music,
  feast: spec.feast,
  without: spec.without,
});
/** The player answers: ask = a line, of = [['ไทย', 'English', { to: label, set: { ... }, if }], ...] */
/** ... and { theirs: true } last: the friend on the back seat answers, if there is one (guest.js) */
export const choose = (ask, ...of) => ({ do: 'choose', ask, of: of.filter(Array.isArray), ...of.find((o) => !Array.isArray(o)) });
export const title = (th, en, sub) => ({ do: 'title', th, en, sub });

// ---- the book-keeping ----
export const set = (vars) => ({ do: 'set', vars });
export const give = (gifts) => ({ do: 'give', gifts });
/** People put into the world, or taken out of it: put({ ploy: 'hlp-hall' }), put({ ploy: null }); in a pose: put({ ploy: ['hlp-hall', { pose: 'sit' }] }) */
export const put = (who) => ({ do: 'put', who });
export const when = (cond, then, other = []) => ({ do: 'when', cond, then, other });
export const label = (name) => ({ do: 'label', name });
export const jump = (to) => ({ do: 'jump', to });

/** Nested branches become one flat list with jumps, so that a saved game is a single number */
export function flatten(steps) {
  const out = [],
    names = {};
  let n = 0;
  const walk = (list) => {
    for (const s of list) {
      if (!s) continue;
      if (Array.isArray(s)) walk(s);
      else if (s.do === 'when') {
        const other = '#' + ++n,
          end = '#' + ++n;
        out.push({ do: 'jump', to: other, unless: s.cond });
        walk(s.then);
        if (s.other.length) out.push({ do: 'jump', to: end });
        names[other] = out.length;
        walk(s.other);
        names[end] = out.length;
      } else if (s.do === 'label') names[s.name] = out.length;
      else {
        if (s.id) names[s.id] = out.length;
        out.push(s);
      }
    }
  };
  walk(steps);
  return { steps: out, names };
}

// How long somebody needs to read a line: both languages stand there, people read the one they know
const marks = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g; // Thai vowels and tones above and below take no room
export const width = (s) => s.replace(marks, '').length;
export const readTime = (th, en) => Math.min(7.5, 1.15 + Math.max(width(th), en.length * 0.92) * 0.052);
/** seconds a mouth moves for a line that stays for `long`: what stands in brackets is done, not said, and nobody says "..." */
export const mouthTime = (en, long) => {
  const n = en.replace(/\([^)]*\)/g, '').replace(/[^\p{L}\p{N}]/gu, '').length;
  return n ? Math.min(long * 0.88, 0.6 + n * 0.09) : 0;
};

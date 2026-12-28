// On a phone the workers that fill a place once it stands (roadside, the interface's helper, the tailor of passers-by) go one after another. All at once each of
// them had its heap full in the same seconds, and together they took more than all that is on show. Elsewhere everybody begins at once.
//   const T = turns('name', { end });   T.send(f): f posts one question, now or when it is this one's turn;   T.done(): one answer has come;
//   T.hurry(): somebody looks at it, do not wait;   T.lost(): the worker has stopped, nothing more will come.   end(): nobody asks any more, the worker may be closed (phones only)
const LONG = 6000, // ms after which a turn takes no new questions while others wait
  REST = 1500; // ms without a question after which a worker is closed
export const SMALL = !!globalThis.matchMedia?.('(pointer: coarse)').matches;
const line = []; // who waits, in the order they came
let holder = null,
  since = 0;
function next() {
  if (holder?.out) return;
  if (holder) {
    const was = holder;
    holder = null;
    // what it was not allowed to ask any more waits behind the others
    if (was.later.length) line.push(was);
    else if (was.end) was.bed = setTimeout(() => was.out || was.later.length || was.end(), line.length ? 0 : REST);
  }
  const t = line.shift();
  if (!t) return;
  holder = t;
  since = Date.now();
  for (const f of t.later.splice(0)) (t.out++, f());
}
/** small: for tests */
export function turns(name, { end = null, small = SMALL } = {}) {
  const t = {
    name,
    end,
    out: 0, // questions without an answer
    later: [],
    bed: 0,
    /** at once: somebody is waiting for this very answer, it goes past the line */
    send(f, atOnce = false) {
      if (!small) return f();
      clearTimeout(t.bed);
      if (atOnce || (holder === t && !(line.length && Date.now() - since > LONG))) {
        t.out++;
        return f();
      }
      t.later.push(f);
      if (holder !== t && !line.includes(t)) line.push(t);
      if (!holder) next();
    },
    /** what waits is wanted now after all */
    hurry() {
      for (const f of t.later.splice(0)) (t.out++, f());
      const i = line.indexOf(t);
      if (i >= 0) line.splice(i, 1);
    },
    done() {
      if (!small) return;
      t.out = Math.max(0, t.out - 1);
      if (t.out) return;
      if (holder === t) next();
      // it went past the line and has no turn to give back
      else if (!t.later.length && end) t.bed = setTimeout(() => t.out || t.later.length || end(), REST);
    },
    lost() {
      t.out = 1;
      t.done();
    },
  };
  return t;
}

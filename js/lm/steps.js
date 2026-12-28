// Long work in short steps, so that no picture waits for it.
//   const due = pace();  for (...) { ...; if (due()) yield; }     inside function*: gives way after so many milliseconds
// The first question after a pause begins a new step, so nothing need be told when the work goes on; due(true) begins one now. In a page that is not in a hurry nothing changes:
// what comes out is the same to the last number, however often it gave way (tools/dev/kit/samelm.cjs).
export function pace(ms = 4) {
  let from = -1;
  return (anew = false) => {
    const t = performance.now();
    if (from < 0 || anew) from = t;
    if (t - from < ms) return false;
    from = -1;
    return true;
  };
}
/** runs function*() as steps of a kit, one after the other: the block is finished when all of them are through */
export function walk(k, f) {
  const it = f(),
    go = () => k.step(() => it.next().done || go());
  go();
}
/** runs an iterator to its end at once */
export function all(it) {
  let r;
  do r = it.next();
  while (!r.done);
  return r.value;
}
/** what a function* below inOrder() yields where it only gives way: nothing else of the kit runs meanwhile. A plain yield lets the kit's steps go first */
export const PAUSE = Symbol('pause');
// what the kit is told to do and gives no answer to
const CALLS =
  'wall tower skin wallTo shell flat slope ring roof solid part sign letters screen board beacon lamp glow wash coolingTower coolingCell chiller tank duct pipes plantRoom liftOverrun stairHut solar skylight poolDeck garden helipad mast pole dish gondola tree palm shrub fence bulbs'.split(' '); // prettier-ignore
/**
 * Runs it, the builder of a whole site, and all the steps it asks the kit for, as the kit would: a step waits until everything asked for before it is
 * done. But here a piece need not be done in one go. The builder may pause in the middle of anything without a later step slipping in; and what a piece
 * tells the kit to do is noted down first and then done a few calls at a time (not with whole = true, where a piece changes something for the time of a
 * call). All in the order it always had: the kit numbers its parts as they come, and what stands on a roof hangs on its number
 */
export function* inOrder(k, it, whole = false) {
  const line = [it],
    names = CALLS.filter((n) => typeof k[n] === 'function'),
    own = names.map((n) => k[n]),
    kits = k.step,
    hold = (g) => line.push(g),
    due = pace();
  let calls = [];
  const note = names.map(
      (n, i) =>
        (...a) => (calls.push([own[i], a]), k),
    ),
    set = (how) => names.forEach((n, i) => (k[n] = how[i])),
    safe = (g) => {
      try {
        g();
      } catch (e) {
        console.error('hero', k.name, e.stack || e);
      }
    },
    // f, and then what it told the kit to do
    piece = function* (f) {
      if (whole) return f();
      calls = [];
      set(note);
      try {
        f();
      } finally {
        set(own);
      }
      for (const [g, a] of calls.splice(0)) {
        safe(() => g.apply(k, a));
        if (due()) yield;
      }
    },
    work = (function* () {
      while (line.length) {
        const g = line.shift();
        if (g !== it) yield* piece(() => safe(g));
        else {
          let r;
          yield* piece(() => (r = it.next()));
          if (r.value === PAUSE) line.unshift(it);
          else if (!r.done) line.push(it);
        }
        if (due()) yield;
      }
    })();
  // between the steps the kit has its own step() again: this itself goes on by it
  for (let end = false; !end;) {
    k.step = hold;
    due(true);
    try {
      end = work.next().done;
    } finally {
      k.step = kits;
    }
    if (!end) yield;
  }
}
/** f(t) puts a building up with one call of t after another, t.on(what each does): they are noted down first and then done a few at a time */
export function* slowly(t, f) {
  t.todo = [];
  let list;
  try {
    f(t);
  } finally {
    [list, t.todo] = [t.todo, null];
  }
  for (const g of list) {
    g();
    yield PAUSE;
  }
}
/**
 * A canvas for a large picture that is painted over many steps, and drawn(): the browser only notes down what is painted and does all of it when the
 * picture is first read, 300 ms for a sheet of signs. drawn() after every step reads one point, so that each step pays for its own
 */
export function board(width, height) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height }),
    c = canvas.getContext('2d', { willReadFrequently: true });
  return { canvas, c, drawn: () => void c.getImageData(0, 0, 1, 1) };
}

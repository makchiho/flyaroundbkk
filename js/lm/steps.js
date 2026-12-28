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
/**
 * Runs it, the builder of a whole site, and all the steps it asks the kit for, as the kit would: a step waits until everything asked for before it is
 * done. But here the builder may pause in the middle of anything without a later step slipping in. That matters, since the kit numbers its parts as they
 * come, and what stands on a roof hangs on its number
 */
export function* inOrder(k, it) {
  const line = [it],
    hold = (g) => line.push(g),
    due = pace();
  k.step = hold;
  due(); // the clock runs from here
  try {
    while (line.length) {
      const g = line.shift();
      let paused = false;
      if (g !== it)
        try {
          g();
        } catch (e) {
          console.error('hero', k.name, e.stack || e);
        }
      else {
        const { done, value } = it.next();
        paused = value === PAUSE;
        if (!done) paused ? line.unshift(it) : line.push(it);
      }
      if (!paused && !due()) continue;
      delete k.step; // the kit's own, by which this goes on
      yield;
      k.step = hold;
      due(true);
    }
  } finally {
    delete k.step;
  }
}
/** f(t) puts a building up with one call of t after another, t.on(what each does): they are noted down first and then done a few at a time */
export function* slowly(t, f) {
  const due = pace();
  t.todo = [];
  let list;
  try {
    f(t);
  } finally {
    [list, t.todo] = [t.todo, null];
  }
  for (const g of list) {
    g();
    if (due()) yield PAUSE;
  }
}

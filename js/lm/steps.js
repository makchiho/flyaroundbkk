// Long work in short steps, so that no picture waits for it.
//   const due = pace();  for (...) { ...; if (due()) yield; }     inside function*: gives way after so many milliseconds
// The first question after a pause begins a new step, so nothing need be told when the work goes on. In a page that is not in a hurry nothing changes:
// what comes out is the same to the last number, however often it gave way (tools/dev/kit/samelm.cjs).
export function pace(ms = 4) {
  let from = -1;
  return () => {
    const t = performance.now();
    if (from < 0) from = t;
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
/**
 * f(t) puts a building up with one call of t after another, t.on(what each does): they are noted down first and then done a few at a time. What the
 * building asks the kit for later on (k.step) waits until all of it stands, so everything comes in the order it would have come in one go
 */
export function* slowly(k, t, f, ms = 4) {
  const due = pace(ms),
    held = [];
  t.todo = [];
  let list = [];
  try {
    f(t);
  } finally {
    [list, t.todo] = [t.todo, null];
    const hold = (g) => held.push(g);
    k.step = hold;
    try {
      for (const g of list) {
        g();
        if (!due()) continue;
        delete k.step; // the kit's own, by which this goes on
        yield;
        k.step = hold;
      }
    } finally {
      delete k.step;
      for (const g of held) k.step(g);
    }
  }
}

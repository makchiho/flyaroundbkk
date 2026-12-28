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

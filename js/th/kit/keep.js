// What the smith has worked out and may need again a moment later (the net over a body, the skin of a worn image) is kept while there is work,
// and let go when nothing has been asked for a while: smith-worker.js. Only for what can be made again.
const kept = [];
/** a store that is empty again after a rest: keep(() => new Map()) -> a function that gives the present one */
export function keep(make) {
  let now = make();
  kept.push(() => (now = make()));
  return () => now;
}
export const rest = () => {
  for (const f of kept) f();
};

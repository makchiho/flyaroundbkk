// In the page, from tools/play.js: in which order the parts of a place are finished after a jump there, counted and not timed.
//   js=return (await import('/ayutthaya/tools/dev/ayutthaya/first.mjs')).watch('mahathat-ayutthaya')   before the jump, from far away
//   js=return (await import('/ayutthaya/tools/dev/ayutthaya/first.mjs')).seen('stone head')            some time after it
import { Place } from '../../../js/th/kit/place.js';
const done = [];
let frames = 0,
  firm = null; // when the place first said that somebody can be put down there: a jump ends after that
export function watch(id) {
  const { order, firm: ask } = Place.prototype;
  const count = () => (frames++, requestAnimationFrame(count));
  count();
  // every model of the place that has come from the smith
  Place.prototype.order = function (what, a, f) {
    return order.call(this, what, a, (o) => { if (this.spec.id === id) done.push([what === 'part' ? this.parts[a[0]].name : what, a[1] ?? 0, frames]); return f(o); }); // prettier-ignore
  };
  Place.prototype.firm = function (x, z) {
    const yes = ask.call(this, x, z);
    if (yes && this.spec.id === id) firm ??= [done.length, frames];
    return yes;
  };
  return 'watching';
}
/** the place in the row, the level, the frame; of: how many were finished in all; firm: how many when one could be put down */
export const seen = (name) => JSON.stringify({ of: done.length, firm, found: done.map(([n, l, f], i) => [i + 1, n, l, f]).filter((d) => d[1] === name) }); // prettier-ignore
/** what is drawn now of the parts whose name holds one of the words: name, level, the state of its levels (2 = there); and how many models are asked for and wait */
export async function drawn(id, ...words) {
  const p = (await import('../../../js/th/index.js')).standing.get(id);
  return JSON.stringify({ asked: p.asked, waits: p.waits, parts: p.parts.filter((q) => words.some((w) => q.name.includes(w))).map((q) => [q.name, q.s, q.state.join('')]) }); // prettier-ignore
}

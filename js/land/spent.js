// Large tables that are given up while a piece of work may still be reading them (js/land/worker.js): they are emptied when every piece that was under
// way at that moment is done. Left to the browser they lie there until its next big cleaning. Where nobody calls work(), nothing is emptied.
import { scrap } from '../row.js';
const running = new Set(),
  gone = [];
let watched = false;
/** Runs a piece of work, whatever it reads from the shelves stays whole until its end */
export async function work(f) {
  const me = {};
  watched = true;
  running.add(me);
  try {
    return await f();
  } finally {
    running.delete(me);
    for (let i = gone.length; i--;) if (gone[i].by.delete(me) && !gone[i].by.size) empty(gone.splice(i, 1)[0].what);
  }
}
/** what: a table, or something with tables in it, or a promise of either; taken off its shelf already */
export function drop(what) {
  if (!watched || !what) return;
  if (running.size) gone.push({ what, by: new Set(running) });
  else empty(what);
}
const empty = (what) =>
  Promise.resolve(what).then(
    (o) => {
      if (ArrayBuffer.isView(o)) scrap(o);
      else for (const k in o) scrap(o[k]);
    },
    () => 0,
  );

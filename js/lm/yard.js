// The page's side of the yard, a worker in which shapes of Bangkok's hand-made places are built (yard-worker.js), so that no picture waits for them.
//   ask('bridges', 'near', ['rama8'], [E, N], (o) => ...)     what NAME/yard.js exports, called with the list; the answer comes as a job of the queue
// The functions there know neither three.js nor the page, and whatever they need comes in the list. Where a browser has no such worker, or a function
// fails in it, the same function is called in the page.
import { from, later, making, owned } from '../hooks.js';
import { helper } from '../turns.js';
const SHOPS = {
  bridges: () => import('./bridges/yard.js'),
  palace: () => import('./palace/yard.js'),
  lumphini: () => import('./lumphini/yard.js'),
  oldtown: () => import('./oldtown/yard.js'),
  pho: () => import('./pho/yard.js'),
  arun: () => import('./arun/yard.js'),
  aphiwat: () => import('./aphiwat/shapes.js'),
  chatuchak: () => import('./chatuchak/shapes.js'),
};
const open = new Map(); // number -> what was asked and by whom
let worker = null,
  broken = false,
  n = 0,
  idle = 0;
function answer(q, o) {
  open.delete(q.id);
  from(q.of, () => later(() => q.f(o)));
}
const here = async (q) => {
  const shop = await SHOPS[q.shop]();
  from(q.of, () =>
    later(() => {
      open.delete(q.id);
      q.f(shop[q.what](...q.a));
    }),
  );
};
function start() {
  if (worker || broken || !globalThis.Worker) return worker;
  // two of the three are in the first picture: on phones it has its turn before the finer things
  worker = helper('yard', 1, () => new Worker(new URL('./yard-worker.js', import.meta.url), { type: 'module', name: 'yard' }));
  worker.onmessage = ({ data }) => {
    const q = open.get(data.id);
    if (!q) return;
    if (data.fault) {
      console.warn('yard', q.shop, q.what, 'is made in the page:', data.fault.split('\n')[0]);
      q.here = true;
      here(q);
    } else answer(q, data.o);
    // what it has fetched and worked out goes when there is nothing more to build
    clearTimeout(idle);
    idle = setTimeout(() => open.size || worker?.rest(), 20e3);
  };
  worker.onerror = lost;
  return worker;
}
// no worker to be had: everything that is still open is made in the page
function lost(e) {
  e?.preventDefault?.();
  broken = true;
  worker?.terminate();
  worker = null;
  for (const q of [...open.values()]) if (!q.here) ((q.here = true), here(q));
}
/** at: where it shows, E, N. It is asked for as a job of whoever wants it: work for places that rest (js/hooks.js) is not begun either */
export function ask(shop, what, a, at, f) {
  const q = { id: ++n, shop, what, a, at, f, of: owned(), here: false };
  later(() => {
    open.set(q.id, q);
    try {
      if (start()) return worker.postMessage({ id: q.id, shop, what, a });
    } catch {}
    lost();
  });
}
/** the same functions in the page, for pictures that wait until everything stands (?still) */
export const shop = (name) => SHOPS[name]();
// whoever arrives waits for what is being built round there
making.push((x, z, reach) => [...open.values()].filter((q) => Math.hypot(q.at[0] - x, q.at[1] + z) < reach + 600).length);

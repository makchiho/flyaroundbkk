// The page's side of the one worker of the interface (helper-worker.js): it draws the squares of the map and looks things up. It begins with
// the first question and is ended when nobody has asked for ten seconds: on a phone what it has read is worth more as free memory than the
// moment it takes to read it again.
import { turns } from '../../turns.js';
const REST = 10000;
/** A phone or a tablet: little memory, and none to spare */
export const SMALL = !!globalThis.matchMedia?.('(pointer: coarse)').matches;
let worker = null,
  id = 0,
  bed = 0;
const open = new Map(); // number of the question -> who hears the answer
const end = () => {
  worker?.terminate();
  worker = null;
};
// on a phone the squares of the small map wait for their turn; its worker is closed as soon as that is over
const T = turns('helper', { end, small: SMALL }),
  waits = new Set(); // questions that have not gone out yet
export const hurry = T.hurry;
function start() {
  const w = (worker = new Worker(new URL('js/play/hud/helper-worker.js', document.baseURI), {
    type: 'module',
    name: SMALL ? 'small' : 'map',
  }));
  w.onmessage = ({ data }) => {
    const hear = open.get(data.id);
    if (!data.more && open.delete(data.id)) T.done();
    hear?.(data);
    clearTimeout(bed);
    if (!SMALL && !open.size) bed = setTimeout(end, REST);
  };
  w.onerror = (e) => {
    console.error('helper', e.message);
    const all = [...open];
    open.clear();
    waits.clear();
    end();
    T.lost();
    for (const [n, hear] of all) hear({ id: n, err: String(e.message || 'the helper has stopped') });
  };
}
/** q: { what, ... } for looking up (desk-worker.js), without `what` a square to draw (ink-worker.js). hear(answer): more than once while answer.more */
export function ask(q, hear, atOnce = !!q.what) {
  clearTimeout(bed);
  const n = ++id;
  open.set(n, hear);
  waits.add(n);
  T.send(() => {
    // dropped while it waited
    if (!waits.delete(n)) return void setTimeout(T.done);
    if (!worker) start();
    worker.postMessage({ ...q, id: n });
  }, atOnce);
  return n;
}
/** Not wanted any more: a square nobody looks at */
export const drop = (n) => {
  const hear = open.get(n);
  if (!hear) return;
  if (!waits.delete(n)) return worker?.postMessage({ drop: n });
  open.delete(n);
  hear({ id: n, err: 'dropped' });
};

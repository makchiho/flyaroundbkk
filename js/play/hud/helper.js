// The page's side of the one worker of the interface (helper-worker.js): it draws the squares of the map and looks things up. It begins with
// the first question and is ended when nobody has asked for ten seconds: on a phone what it has read is worth more as free memory than the
// moment it takes to read it again.
import { hooks } from '../../hooks.js';
const REST = 10000,
  SOON = 400; // where a journey ends the world needs that memory, and the map over it is drawn by then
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
function start() {
  const w = (worker = new Worker(new URL('js/play/hud/helper-worker.js', document.baseURI), {
    type: 'module',
    name: SMALL ? 'small' : 'map',
  }));
  w.onmessage = ({ data }) => {
    const hear = open.get(data.id);
    if (!data.more) open.delete(data.id);
    hear?.(data);
    clearTimeout(bed);
    if (!open.size) bed = setTimeout(end, SMALL && hooks.landing ? SOON : REST);
  };
  w.onerror = (e) => {
    console.error('helper', e.message);
    const all = [...open];
    open.clear();
    end();
    for (const [n, hear] of all) hear({ id: n, err: String(e.message || 'the helper has stopped') });
  };
}
/** q: { what, ... } for looking up (desk-worker.js), without `what` a square to draw (ink-worker.js). hear(answer): more than once while answer.more */
export function ask(q, hear) {
  clearTimeout(bed);
  if (!worker) start();
  open.set(++id, hear);
  worker.postMessage({ ...q, id });
  return id;
}
/** Not wanted any more: a square nobody looks at */
export const drop = (n) => open.has(n) && worker?.postMessage({ drop: n });

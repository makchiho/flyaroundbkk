// The page's side of the smith: order(id, what, ...) -> a promise of the model. In a worker, or here in the page where a place cannot be
// loaded in one (it imports three.js, say), or a browser has no workers with modules.
import { Smith } from './smith.js';
import { later } from '../../hooks.js';
import { CITY } from '../../city.js';
let worker = null, broken = false, n = 0; // prettier-ignore
const waiting = new Map(),
  here = new Map();
function start() {
  if (worker || broken) return worker;
  try {
    worker = new Worker(new URL('./smith-worker.js', import.meta.url), { type: 'module' });
  } catch {
    broken = true;
    return null;
  }
  worker.onmessage = ({ data }) => {
    const w = waiting.get(data.n);
    waiting.delete(data.n);
    data.fault ? w?.no(new Error(data.fault)) : w?.yes(data.o);
  };
  worker.onerror = (e) => {
    e.preventDefault?.();
    broken = true;
    worker = null;
    for (const w of waiting.values()) w.no(new Error('no worker'));
    waiting.clear();
  };
  return worker;
}
const send = (id, what, a, give = []) =>
  new Promise((yes, no) => {
    waiting.set(++n, { yes, no });
    worker.postMessage({ n, id, what, a }, give);
  });
/** has the worker fetch the code of a place that will soon be asked for */
export const fetch = (spec) => void (start() && send(spec.id, 'fetch', []).catch(() => {}));
/** build: only needed where the worker fails. o: { grid, small, flat } */
export async function open(id, spec, build, o) {
  // finished pieces of rock lie with the country's files
  if (CITY.country && document.baseURI) o = { ...o, files: new URL(CITY.country + 'karst/', document.baseURI).href };
  if (start())
    try {
      return await send(id, 'open', [spec.id, o]);
    } catch (e) {
      if (!/no worker/.test(e.message))
        console.warn('place', spec.id, 'is made in the page, not in the worker:', e.message.split('\n')[0]);
    }
  const s = new Smith(spec, o);
  here.set(id, s);
  return s.open(build);
}
export function order(id, what, ...a) {
  const s = here.get(id);
  if (!s) return worker ? send(id, what, a) : Promise.resolve(null);
  return new Promise((yes, no) => later(() => s[what](...a).then(yes, no)));
}
export function close(id) {
  here.delete(id);
  if (worker) send(id, 'close', []);
}

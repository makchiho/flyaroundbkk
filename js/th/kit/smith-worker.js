// The smith off to the side, for all places: { n, id, what, a } -> { n, o } or { n, fault }. One job after another
import { forget } from './mesh.js';
import { Smith, buffers } from './smith.js';
const open = new Map();
let line = Promise.resolve(), rest = 0; // prettier-ignore
async function job({ id, what, a }) {
  if (what === 'close') return void open.delete(id);
  if (what === 'fetch') return void (await import(`../${id}/index.js`));
  if (what === 'open') {
    const m = await import(`../${a[0]}/index.js`),
      s = new Smith(m.place, a[1]);
    open.set(id, s);
    return s.open(m.build);
  }
  const s = open.get(id);
  return s ? s[what](...a) : null; // it was closed meanwhile
}
onmessage = ({ data }) => {
  open.get(data.id)?.ahead(data.what, ...data.a);
  clearTimeout(rest);
  line = line.then(async () => {
    try {
      const o = await job(data);
      postMessage({ n: data.n, o }, o ? buffers(o) : []);
    } catch (e) {
      postMessage({ n: data.n, fault: e.stack || String(e) });
    }
    clearTimeout(rest);
    rest = setTimeout(forget, 5000);
  });
};

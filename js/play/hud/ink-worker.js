// Worker: draws the squares of the map (ink.js) from the files (atlas.js) and hands them over as pictures.
import { paint } from './ink.js';
import { gather } from './atlas.js';
export async function square({ E, N, k, size, s }, canvas) {
  const D = await gather(E, N - size * k, E + size * k, N, k),
    c = canvas(size * s);
  paint(c.getContext('2d', { alpha: false }), { E, N, k, size, s }, D);
  return c;
}
const wait = []; // newest first: what is on the screen now matters more than what was
let busy = 0;
async function next() {
  if (busy > 2 || !wait.length) return;
  const m = wait.pop();
  busy++;
  try {
    const c = await square(m, (n) => new OffscreenCanvas(n, n)),
      b = c.transferToImageBitmap();
    self.postMessage({ id: m.id, b }, [b]);
  } catch (e) {
    self.postMessage({ id: m.id, err: String(e?.stack || e) });
  }
  busy--;
  next();
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope)
  self.onmessage = (e) => {
    if (e.data.drop) {
      const i = wait.findIndex((m) => m.id === e.data.drop);
      if (i >= 0) (wait.splice(i, 1), self.postMessage({ id: e.data.drop, err: 'dropped' }));
      return;
    }
    wait.push(e.data);
    next();
  };

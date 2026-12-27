// Worker: draws the squares of the map (ink.js) from the files (atlas.js) and hands them over as pictures.
import { paint } from './ink.js';
import { gather } from './atlas.js';
/** done(canvas, more) is called once with what is there at once, and again if hills and borders come later. -> that second part, to be begun when there is time */
export async function square({ E, N, k, size, s }, canvas, done) {
  const D = await gather(E, N - size * k, E + size * k, N, k),
    draw = () => {
      const c = canvas(size * s);
      paint(c.getContext('2d', { alpha: false }), { E, N, k, size, s }, D);
      done(c, !!D.late);
    };
  draw();
  return (
    D.late &&
    (() =>
      D.late()
        .then(draw)
        .catch(() => done(null, false)))
  );
}
// Newest first: what is on the screen now matters more than what was. The hills take long and share their pictures, so they have a line of
// their own, and only two are made at a time: all at once they drove each other's pictures out of the store and none was ever ready
const wait = [],
  hills = [];
let busy = 0,
  climbing = 0;
async function next() {
  if (busy > 2 || !wait.length) return;
  const m = wait.pop();
  busy++;
  try {
    const later = await square(
      m,
      (n) => new OffscreenCanvas(n, n),
      (c, more) => {
        const b = c?.transferToImageBitmap();
        self.postMessage({ id: m.id, b, more }, b ? [b] : []);
      },
    );
    if (later) (hills.push({ id: m.id, later }), climb());
  } catch (e) {
    self.postMessage({ id: m.id, err: String(e?.stack || e) });
  }
  busy--;
  next();
}
async function climb() {
  if (climbing > 1 || !hills.length) return;
  climbing++;
  await hills.pop().later();
  climbing--;
  climb();
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope)
  self.onmessage = (e) => {
    if (e.data.drop) {
      for (const L of [wait, hills]) {
        const i = L.findIndex((m) => m.id === e.data.drop);
        if (i >= 0) (L.splice(i, 1), self.postMessage({ id: e.data.drop, err: 'dropped' }));
      }
      return;
    }
    wait.push(e.data);
    next();
  };

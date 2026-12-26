// Real tiles of data/ in Node, through the page's own worker: for tests of what is built on them. city.tile('5_6') -> [[cell, D], ...]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = new URL('../../', import.meta.url);
globalThis.fetch = async (u) => {
  const name = String(u).replace(/^.*\/data\//, '');
  try {
    return new Response(readFileSync(fileURLToPath(new URL('data/' + name, root))));
  } catch {
    return new Response(null, { status: 404 });
  }
};
let answer = null;
const inbox = [];
globalThis.self = {
  name: '',
  location: { href: new URL('js/worker.js', root).href },
  postMessage: (m) => (answer ? answer(m) : inbox.push(m)),
};
await import('../../js/worker.js');
export async function tile(id) {
  const m = await new Promise((done) => {
    answer = done;
    self.onmessage({ data: { id, url: new URL('data/t' + id + '.png', root).href } });
  });
  answer = null;
  if (m.err) throw new Error(m.err);
  const [x, y] = id.split('_').map(Number);
  return m.cells.map((D, k) => [{ cx: x * 4 + (k % 4), cy: y * 4 + (k >> 2), full: true }, D]);
}
// the water of the whole city: { top, bank, quay }
export async function water() {
  const got = new Promise((done) => (answer = (m) => m.water && done(m.water)));
  self.name = 'static';
  await import('../../js/static.js');
  return got;
}

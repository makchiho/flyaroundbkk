// Real tiles of data/ in Node, through the page's own worker: for tests of what is built on them. city.tile('5_6') -> [[cell, D], ...]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = new URL('../../', import.meta.url);
globalThis.fetch = async (u) => {
  // a file of the code itself (js/th/transit/data/ ...) by its own path, else one of data/ or th/
  const own = String(u).startsWith(new URL('js/', root).href) && String(u).split('?')[0],
    [, folder, name] = /^.*\/(data|th)\/(.*?)(\?.*)?$/.exec(String(u)) || [0, 'data', String(u)];
  try {
    if (own) return new Response(readFileSync(fileURLToPath(own)));
    return new Response(readFileSync(fileURLToPath(new URL(folder + '/' + name, root))));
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
// Any place of the country: measures the scene from its frame, brings the land there and the cells of its tile -> { x, z, cells }
export async function country(lon, lat) {
  const { O, geo, frameOf, toScene } = await import('../../js/land/frame.js'),
    height = await import('../../js/land/height.js'),
    { levels, C, N } = await import('../../js/land/index.js'),
    [E, N_] = geo(lon, lat);
  [O.x, O.z] = frameOf(E, N_);
  await height.need(E - 1500, N_ - 1500, E + 1500, N_ + 1500);
  // the windows of heights as js/land/stream.js fills them
  C.E = E;
  C.N = N_;
  for (const w of levels.slice(0, 2)) {
    w.look(E, N_);
    for (let q, n = 0; (q = w.next()) && n < 99; n++) {
      const [i0, j0, a, b] = q.r;
      w.got(q);
      for (let j = j0; j < j0 + b; j++)
        for (let i = i0; i < i0 + a; i++) {
          const p = ((j & 511) * N + (i & 511)) * 2;
          w.a[p] = height.sample(height.WEST + i * w.step, height.SOUTH + j * w.step, w.step);
          w.a[p + 1] = height.S.near ?? -500;
        }
    }
    w.reach = w.inside() - 2 * w.step;
  }
  const id = [E + 25500, N_ + 30000].map((v) => Math.floor(v / 5000)),
    m = await new Promise((done) => {
      answer = done;
      self.onmessage({ data: { id: id.join('_') } });
    });
  answer = null;
  if (m.err) throw new Error(m.err);
  const [x, z] = toScene(E, N_);
  return { x, z, cells: m.cells.map((D, k) => [{ cx: id[0] * 4 + (k % 4), cy: id[1] * 4 + (k >> 2), full: true }, D]) };
}

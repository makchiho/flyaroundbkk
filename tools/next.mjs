// node tools/next.mjs : writes js/next/data, the streets next door that the bridges of Bangkok's squares have to keep off (js/next/index.js).
// Run it again whenever data/t*.png or the reach of the piers (js/piers.js) changes, or what is
// mended and widened (js/seam.js, js/broad.js). fresh() is for tools/test/next.mjs
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
import { aside } from '../js/aside.js';
import { mend } from '../js/seam.js';
import { broaden } from '../js/broad.js';
import { fold } from '../js/th/transit/city.js';
import { table } from '../js/data.js';
import { rough, wanted, needed, write, fileOf } from '../js/next/index.js';
const root = new URL('../', import.meta.url),
  net = globalThis.fetch;
globalThis.fetch = (u, o) => (String(u).startsWith('file:') ? readFile(new URL(u)).then((b) => new Response(b)) : net(u, o));
export async function fresh() {
  const names = (await readdir(new URL('data/', root))).map((f) => /^t(\d+_\d+)\.png$/.exec(f)?.[1]).filter(Boolean),
    known = new Map(),
    file = (id) => {
      if (!known.has(id)) known.set(id, readFile(new URL(`data/t${id}.png`, root)));
      return known.get(id);
    },
    T = async (id) => table(new Response(await file(id))),
    streets = (t, x, y) => (mend(t, x, y), broaden(t, x, y), t), // gentle() (js/flyover.js) only changes heights, which are not asked for here
    out = new Map();
  names.sort((a, b) => a.split('_')[0] - b.split('_')[0] || a.split('_')[1] - b.split('_')[1]);
  for (const id of names) {
    const [x, y] = id.split('_').map(Number),
      own = await T(id), // changed as the worker does it (js/worker.js), its neighbours as far as their streets go
      round = new Map();
    await fold(own, id);
    streets(own, x, y);
    aside(own);
    for (const q of wanted(rough(own))) {
      const [u, v] = q.split('_').map(Number),
        there = `${x + u}_${y + v}`;
      if (names.includes(there)) round.set(q, streets(await T(there), x + u, y + v));
    }
    const rows = needed(own, round);
    if (rows.length) (out.get(fileOf(id)) || out.set(fileOf(id), []).get(fileOf(id))).push([id, rows]);
    for (const k of known.keys()) if (+k.split('_')[0] < x - 1) known.delete(k);
  }
  return new Map([...out].map(([f, l]) => [f, write(l)]));
}
if (process.argv[1]?.endsWith('tools/next.mjs')) {
  let n = 0;
  for (const [name, A] of await fresh()) {
    const b = deflateSync(new Uint8Array(A.buffer), { level: 9 });
    await writeFile(new URL('js/next/data/' + name, root), b);
    n += b.length;
  }
  console.log('js/next/data', n, 'bytes');
}

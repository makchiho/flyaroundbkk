// node tools/next-aside.mjs : writes js/next/aside.js, the pieces of streets next door into which a house of a square of Bangkok reaches.
// Run it again whenever data/t*.png changes. fresh() is for tools/test/aside.mjs
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { aside } from '../js/aside.js';
import { mend } from '../js/seam.js';
import { broaden } from '../js/broad.js';
import { fold } from '../js/th/transit/city.js';
import { table } from '../js/data.js';
const root = new URL('../', import.meta.url),
  net = globalThis.fetch,
  S = 1250,
  RIM = 160; // half the longest house and the widest street
globalThis.fetch = (u, o) => (String(u).startsWith('file:') ? readFile(new URL(u)).then((b) => new Response(b)) : net(u, o));
// the streets of a square near its edge
function streets(T) {
  const out = [];
  for (let k = 0, r = 0, v = 0; k < 16; k++) {
    const X = ((k % 4) + 0.5) * S * 10,
      Y = ((k >> 2) + 0.5) * S * 10;
    for (let i = 0; i < T.c[k][5]; i++, r++)
      for (let j = 0; j < T.rn[r]; j++, v++) {
        if (!j || T.rc[r] > 4.5 || T.rf[r] & (4 | 32)) continue;
        const s = [X + T.rx[v - 1], Y + T.ry[v - 1], X + T.rx[v], Y + T.ry[v], T.rw[r]],
          far = 50000 - RIM * 10;
        if (Math.min(...s.slice(0, 4)) < RIM * 10 || Math.max(...s.slice(0, 4)) > far) out.push(s);
      }
  }
  return out;
}
// the houses near the edge: middle, half sides, direction
function houses(T) {
  const out = [];
  for (let k = 0, b = 0; k < 16; k++) {
    const [p, q, r] = T.c[k];
    for (const end = b + p + q + r; b < end; b++) {
      const x = (k % 4) * S + (T.bx[b] / 65535) * S,
        y = (k >> 2) * S + (T.by[b] / 65535) * S,
        l = T.bl[b] / 100,
        w = T.bw[b] / 100,
        m = Math.hypot(l, w) + 20;
      if (l && (x < m || y < m || x > 5000 - m || y > 5000 - m)) out.push([x, y, l, w, (T.ba[b] / 65535) * Math.PI]);
    }
  }
  return out;
}
function meets([x, y, l, w, a], s) {
  const [ax, ay, bx, by] = s.map((v) => v / 10),
    m = l + w + 20;
  if (Math.max(ax, bx) < x - m || Math.min(ax, bx) > x + m || Math.max(ay, by) < y - m || Math.min(ay, by) > y + m) return false;
  // the street in the frame of the house: does it come within half its width
  const c = Math.cos(a),
    q = Math.sin(a),
    n = Math.ceil(Math.hypot(bx - ax, by - ay)) || 1;
  for (let i = 0; i <= n; i++) {
    const u = ax + ((bx - ax) * i) / n - x,
      v = ay + ((by - ay) * i) / n - y;
    if (Math.hypot(Math.max(0, Math.abs(u * c + v * q) - l), Math.max(0, Math.abs(v * c - u * q) - w)) < s[4] / 20) return true;
  }
  return false;
}
export async function fresh() {
  const names = (await readdir(new URL('data/', root))).map((f) => /^t(\d+_\d+)\.png$/.exec(f)?.[1]).filter(Boolean),
    at = new Map(),
    out = {};
  names.sort((a, b) => a.split('_')[0] - b.split('_')[0] || a.split('_')[1] - b.split('_')[1]);
  for (const id of names) {
    const T = await table(new Response(await readFile(new URL(`data/t${id}.png`, root)))),
      [x, y] = id.split('_').map(Number);
    await fold(T, id);
    mend(T, x, y);
    broaden(T, x, y);
    const s = streets(T);
    aside(T);
    at.set(id, [s, houses(T)]);
  }
  for (const id of names) {
    const [x, y] = id.split('_').map(Number),
      list = [];
    for (let u = -1; u <= 1; u++)
      for (let v = -1; v <= 1; v++)
        for (const [ax, ay, bx, by, w] of (u || v) && at.has(`${x + u}_${y + v}`) ? at.get(`${x + u}_${y + v}`)[0] : []) {
          const s = [ax + u * 50000, ay + v * 50000, bx + u * 50000, by + v * 50000, w];
          if (at.get(id)[1].some((h) => meets(h, s))) list.push(s.map(Math.round));
        }
    if (list.length) out[id] = list;
  }
  return out;
}
export const text = (D) =>
  `// Written by tools/next-aside.mjs, do not change by hand: pieces of the streets next door into which a house of the square reaches (js/aside.js).
// square -> [[x0, y0, x1, y1, width], ...] in decimetres from its south-west corner
// prettier-ignore
export const DOOR = {
${Object.entries(D)
  .map(([k, l]) => `  '${k}': ${JSON.stringify(l)},`)
  .join('\n')}
};
`;
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const D = await fresh();
  await writeFile(new URL('js/next/aside.js', root), text(D));
  console.log(Object.keys(D).length, 'squares,', Object.values(D).flat().length, 'pieces');
}

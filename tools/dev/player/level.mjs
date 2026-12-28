// node tools/dev/player/level.mjs [a0 a1 b0 b1]: where other roads cross a motorway on the level, though both lie flat and share no corner. Squares of
// 5 km of the country's grid (as in holes.mjs), without them the whole way from Bangkok to Pattaya. Country metres, class of the other road, heights
// Bangkok's squares lie in data/; the country's come from .work/th, th/ or tools/serve.py on port 8800, as in sunk.mjs
import '../../test/city.mjs';
import { readFile } from 'node:fs/promises';
const root = new URL('../../../', import.meta.url),
  disk = globalThis.fetch,
  ask = process.getBuiltinModule('node:http'),
  folder = process.env.NAME || 'player-desk',
  get = (p) =>
    new Promise((ok) =>
      ask
        .get(`http://localhost:8800/${folder}/${p}`, (r) => {
          const b = [];
          r.on('data', (d) => b.push(d)).on('end', () => ok(r.statusCode === 200 ? Buffer.concat(b) : null));
        })
        .on('error', () => ok(null)),
    );
globalThis.fetch = async (u) => {
  const p = /\/(th\/.*?)(\?.*)?$/.exec(String(u))?.[1];
  if (!p || String(u).startsWith(root.href + 'js/')) return disk(u);
  const b = await readFile(new URL('.work/' + p, root)).catch(() => readFile(new URL(p, root)).catch(() => get(p)));
  return new Response(b, { status: b ? 200 : 404 });
};
const J = new URL('../../../js/', import.meta.url).href,
  { linesOf } = await import(J + 'play/hud/roads.js'),
  D = await import(J + 'data.js'),
  B = await import(J + 'border.js'),
  M = await import(J + 'land/mapfiles.js'),
  { mend } = await import(J + 'seam.js'),
  [a0 = 4, a1 = 18, b0 = -20, b1 = 5] = process.argv.slice(2).map(Number);
await M.mapIndex('file:///th/map/');
const high = (l, i, t) => (l.h ? (l.h.length ? l.h[i - 1] + (l.h[i] - l.h[i - 1]) * t : l.h) : 0);
let squares = 0,
  lost = 0,
  km = 0;
const way = [],
  G = new Map(), // the pieces of the other roads by squares of 60 m: a road lies in the square of its middle, so the two may come from different ones
  C = 60;
for (let a = a0; a <= a1; a++)
  for (let b = b0; b <= b1; b++) {
    const T = B.own(a, b)
      ? mend(await D.table(`file:///data/t${a}_${b}.png`).catch(() => null), a, b)
      : M.has(a, b)
        ? await M.mapTile(a, b).catch(() => null)
        : null;
    if (!T && M.has(a, b)) lost++;
    if (!T) continue;
    squares++;
    for (const l of linesOf(T, a, b)) {
      if (l.f & 32 || l.c > 6) continue; // underpasses are open cuts
      if (l.c === 0) way.push(l);
      else
        for (let k = 1; k < l.x.length; k++) {
          const [x0, x1] = [l.x[k - 1], l.x[k]].sort((p, q) => p - q),
            [y0, y1] = [l.y[k - 1], l.y[k]].sort((p, q) => p - q);
          for (let u = Math.floor(x0 / C); u <= Math.floor(x1 / C); u++)
            for (let v = Math.floor(y0 / C); v <= Math.floor(y1 / C); v++) {
              const key = u + '_' + v;
              (G.get(key) ?? G.set(key, []).get(key)).push([l, k]);
            }
        }
    }
  }
const out = [];
for (const m of way)
  for (let i = 1; i < m.x.length; i++) {
    const [ax, ay, bx, by] = [m.x[i - 1], m.y[i - 1], m.x[i], m.y[i]],
      near = new Map();
    km += Math.hypot(bx - ax, by - ay) / 1000;
    for (let u = Math.floor(Math.min(ax, bx) / C); u <= Math.floor(Math.max(ax, bx) / C); u++)
      for (let v = Math.floor(Math.min(ay, by) / C); v <= Math.floor(Math.max(ay, by) / C); v++)
        for (const e of G.get(u + '_' + v) ?? []) near.set(e, e);
    for (const [l, k] of near.keys()) {
      const [cx, cy, dx, dy] = [l.x[k - 1], l.y[k - 1], l.x[k], l.y[k]],
        q = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
      if (Math.abs(q) < 1e-6) continue;
      const t = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / q,
        w = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / q;
      if (t < 0 || t > 1 || w < 0 || w > 1) continue;
      if (Math.abs(q) / Math.hypot(bx - ax, by - ay) / Math.hypot(dx - cx, dy - cy) < 0.5) continue; // slip roads
      const x = ax + (bx - ax) * t,
        y = ay + (by - ay) * t,
        tied = m.x.some((e, j) => Math.hypot(e - x, m.y[j] - y) < 0.6) && l.x.some((e, j) => Math.hypot(e - x, l.y[j] - y) < 0.6);
      const h = high(m, i, t),
        g = high(l, k, w);
      if (Math.abs(h - g) < 3 && !out.some((o) => o.l === l && Math.hypot(o.x - x, o.y - y) < 1)) out.push({ x, y, l, h, g, f: m.f, tied });
    }
  }
const bare = out.filter((o) => !o.tied);
console.log(
  `${squares} squares (${lost} could not be read), ${km.toFixed(0)} km of motorway carriageway: ${bare.length} crossings on the level without a common corner, ${out.length - bare.length} with one`,
);
for (const o of out)
  console.log(`${o.x.toFixed(0)},${o.y.toFixed(0)}  c${o.l.c}  motorway ${o.h.toFixed(1)} other ${o.g.toFixed(1)}  flags ${o.f} ${o.l.f}${o.tied ? '  tied' : ''}`);

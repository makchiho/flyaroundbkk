// node tools/next-canal.mjs : writes js/next/canal.js, the houses of Bangkok that stand right across a narrow canal. The outlines of houses and the water come
// from different surveys. Run it again whenever data/t*.png or data/water.png changes. Takes half a minute
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { shores } from '../js/shore.js';
import { table } from '../js/data.js';
import { CITY } from '../js/city.js';
const root = new URL('../', import.meta.url),
  net = globalThis.fetch,
  LARGE = 150, // square metres: what is larger stays, a passage or a row along the bank
  NARROW = 20; // metres of water from bank to bank
globalThis.fetch = (u, o) => (String(u).startsWith('file:') ? readFile(new URL(u)).then((b) => new Response(b)) : net(u, o));
const sh = await shores(new URL('data/', root).href);
const G = new Map(),
  C = 100;
let v = 0,
  q = 0;
const shapes = [];
for (const r of sh.r) {
  const g = [];
  for (let i = 0; i < r; i++) {
    const n = sh.n[q++],
      P = [];
    for (let j = 0; j < n; j++, v++) P.push([sh.x[v], sh.y[v]]);
    g.push(P);
  }
  let a = 1e9,
    b = 1e9,
    c = -1e9,
    d = -1e9;
  for (const [x, y] of g[0]) {
    a = Math.min(a, x);
    b = Math.min(b, y);
    c = Math.max(c, x);
    d = Math.max(d, y);
  }
  shapes.push([a, b, c, d, g]);
}
const row = new Map(),
  near = new Set(),
  H = 10;
shapes.forEach((s, id) => {
  for (const P of s[4])
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [x1, y1] = P[i],
        [x2, y2] = P[j];
      for (let y = Math.floor(Math.min(y1, y2) / H); y <= Math.floor(Math.max(y1, y2) / H); y++)
        (row.get(y) ?? row.set(y, []).get(y)).push([x1, y1, x2, y2, id]);
      const l = Math.hypot(x2 - x1, y2 - y1),
        n = Math.ceil(l / 10) || 1;
      for (let t = 0; t <= n; t++) {
        const X = Math.floor((x1 + ((x2 - x1) * t) / n) / 20),
          Y = Math.floor((y1 + ((y2 - y1) * t) / n) / 20);
        for (let u = -1; u < 2; u++) for (let w = -1; w < 2; w++) near.add((X + u) * 1e5 + Y + w);
      }
    }
});
const wet = (x, y) => {
  const odd = new Set();
  for (const [x1, y1, x2, y2, id] of row.get(Math.floor(y / H)) || [])
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) odd.delete(id) || odd.add(id);
  return odd.size > 0;
};
const out = {};
let sum = 0;
for (const f of (await readdir(new URL('data/', root))).filter((f) => /^t\d+_\d+\.png$/.test(f)).sort()) {
  const T = await table(new URL('data/' + f, root).href),
    [tx, ty] = f.match(/\d+/g).map(Number),
    list = [];
  for (let k = 0, i = 0; k < 16; k++) {
    const [p, q, r] = T.c[k];
    for (const end = i + p + q + r; i < end; i++) {
      const l = T.bl[i] / 100,
        w = T.bw[i] / 100,
        x = CITY.grid.x + tx * 5000 + ((k % 4) + T.bx[i] / 65535) * 1250,
        y = CITY.grid.y + ty * 5000 + ((k >> 2) + T.by[i] / 65535) * 1250;
      if (!l || l * w * 4 > LARGE || !near.has(Math.floor(x / 20) * 1e5 + Math.floor(y / 20)) || !wet(x, y)) continue;
      // the shortest way over the water through its middle, and how much of that the house takes
      const an = (T.ba[i] / 65535) * Math.PI,
        c = Math.cos(an),
        s = Math.sin(an);
      let best = NARROW,
        takes = 0;
      for (let t = 0; t < 8; t++) {
        const dx = Math.cos((t * Math.PI) / 8),
          dy = Math.sin((t * Math.PI) / 8);
        let a = 0,
          b = 0;
        while (a < NARROW && wet(x + dx * a, y + dy * a)) a += 0.5;
        while (b < NARROW && wet(x - dx * b, y - dy * b)) b += 0.5;
        if (a + b < best) ((best = a + b), (takes = 2 * (Math.abs(dx * c + dy * s) * l + Math.abs(dy * c - dx * s) * w)));
      }
      if (best < NARROW && best > 3 && takes > best * 0.6) list.push(i);
    }
  }
  if (list.length) out[`${tx}_${ty}`] = [T.bx.length, ...list.map((v, q) => (v - (list[q - 1] ?? 0)).toString(36))].join(' ');
  sum += list.length;
}
await writeFile(
  new URL('js/next/canal.js', root),
  `// Written by tools/next-canal.mjs, do not change by hand: houses that stand right across a narrow canal.
// square -> how many houses it has, then the numbers of these, each counted from the one before, to the base of 36
// prettier-ignore
const OVER = {
${Object.entries(out)
  .map(([k, v]) => `  '${k}': '${v}',`)
  .join('\n')}
};
/** Leaves them out of a square of data/t*.png, as it comes from the file */
export function openCanals(T, id) {
  const [n, ...L] = OVER[id]?.split(' ') || [];
  if (+n !== T.bx.length) return 0;
  let i = 0;
  for (const d of L) T.bl[(i += parseInt(d, 36))] = 0;
  return L.length;
}
`,
);
console.log(sum, 'houses across canals');

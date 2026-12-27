// node tools/dev/drive/gaps.mjs: writes js/gaps.js, short pieces of one-way main road that Bangkok's own files (data/) lack between two others: the
// end of one, up to 45 m of nothing, the beginning of the next, and the country's network (th/net/) goes on between the two, not underground.
// What the file holds already stays in it (js/seam.js puts it in, so this no longer sees those gaps)
import '../../test/city.mjs';
import { existsSync, writeFileSync } from 'node:fs';
const J = new URL('../../../js/', import.meta.url).href,
  root = new URL('../../../', import.meta.url),
  { net } = await import(J + 'land/netfiles.js'),
  { linesOf } = await import(J + 'play/hud/roads.js'),
  D = await import(J + 'data.js'),
  B = await import(J + 'border.js'),
  M = await import(J + 'land/mapfiles.js'),
  { mend } = await import(J + 'seam.js'),
  { GAPS } = await import(J + 'gaps.js').catch(() => ({ GAPS: [] })),
  { hypot, floor, round } = Math;
await M.mapIndex('file:///th/map/');
const L = [];
for (let a = -1; a < 15; a++)
  for (let b = -1; b < 13; b++) {
    const own = B.own(a, b),
      T = own
        ? mend(await D.table(`file:///data/t${a}_${b}.png`), a, b)
        : M.has(a, b)
          ? await M.mapTile(a, b).catch(() => null)
          : null;
    if (!T) continue;
    for (const l of linesOf(T, a, b)) {
      if (l.c > 6 || l.f & 32) continue;
      const k = [...l.x.keys()].filter((i) => !i || hypot(l.x[i] - l.x[i - 1], l.y[i] - l.y[i - 1]) > 0.3); // some ends are doubled
      const q = { ...l, own, x: k.map((i) => l.x[i]), y: k.map((i) => l.y[i]), h: l.h && k.map((i) => l.h[i]) };
      if (q.x.length > 1) L.push(q);
    }
  }
const grid = (C) => {
  const g = new Map();
  return {
    put: (x, y, v) => {
      const k = floor(x / C) + '_' + floor(y / C);
      (g.get(k) ?? g.set(k, []).get(k)).push(v);
    },
    near: (x, y) =>
      [-1, 0, 1].flatMap((u) => [-1, 0, 1].flatMap((v) => g.get(floor(x / C) + u + '_' + (floor(y / C) + v)) ?? [])),
  };
};
const G = grid(50),
  N = grid(20);
for (const l of L) for (let i = 0; i < l.x.length; i++) G.put(l.x[i], l.y[i], [l, i]);
for (let a = -1; a < 5; a++)
  for (let b = -1; b < 4; b++) {
    if (!existsSync(new URL(`th/net/${a}_${b}.png`, root))) continue;
    const F = await net(`file:///th/net/${a}_${b}.png`);
    for (let e = 0; e < F.edges; e++) {
      if (F.cls[e] > 3 || F.flags[e] & 32 || !(F.flags[e] & 2)) continue;
      const P = [[F.x[F.from[e]], F.y[F.from[e]]]];
      for (let j = F.first[e]; j < F.first[e + 1]; j++) P.push([F.px[j], F.py[j]]);
      P.push([F.x[F.to[e]], F.y[F.to[e]]]);
      for (let i = 1; i < P.length; i++) {
        const ux = (P[i][0] - P[i - 1][0]) / 10,
          uy = (P[i][1] - P[i - 1][1]) / 10,
          m = hypot(ux, uy) || 1;
        for (let s = 0; s <= m; s += 3)
          N.put(P[i - 1][0] / 10 + (ux * s) / m, P[i - 1][1] / 10 + (uy * s) / m, [
            P[i - 1][0] / 10 + (ux * s) / m,
            P[i - 1][1] / 10 + (uy * s) / m,
            ux / m,
            uy / m,
          ]);
      }
    }
  }
const out = [...GAPS];
for (const l of L) {
  if (l.c > 3 || !l.own || !(l.f & 2)) continue;
  const e = l.x.length - 1,
    [x, y] = [l.x[e], l.y[e]],
    m = hypot(x - l.x[e - 1], y - l.y[e - 1]),
    [ux, uy] = [(x - l.x[e - 1]) / m, (y - l.y[e - 1]) / m],
    A = G.near(x, y);
  if (A.some(([q, i]) => q !== l && hypot(q.x[i] - x, q.y[i] - y) < 1.2)) continue; // it goes on
  let best = null;
  for (const [q, i] of A) {
    if (q === l || i || q.c > 3 || !(q.f & 2)) continue;
    const dx = q.x[0] - x,
      dy = q.y[0] - y,
      d = hypot(dx, dy),
      along = dx * ux + dy * uy,
      v = hypot(q.x[1] - q.x[0], q.y[1] - q.y[0]);
    if (d > 45 || along < 0 || d - along > 1.5 + d * 0.15 || ((q.x[1] - q.x[0]) * ux + (q.y[1] - q.y[0]) * uy) / v < 0.85)
      continue;
    if (best && best.d < d) continue;
    // all the way across the network has a road that goes there
    let all = true;
    for (let s = 2; s < d - 1; s += 3) {
      const [px, py] = [x + (dx * s) / d, y + (dy * s) / d];
      if (!N.near(px, py).some((p) => hypot(p[0] - px, p[1] - py) < 4 && (p[2] * dx + p[3] * dy) / d > 0.8)) all = false;
    }
    if (all) best = { d, q };
  }
  if (!best) continue;
  const { q } = best,
    h = [l.h ? l.h[e] : 0, q.h ? q.h[0] : 0];
  if (Math.abs(h[0] - h[1]) > 1) {
    console.log('heights apart, left out', x, y, h.join(' '));
    continue;
  }
  const up = h[0] > 0.5;
  out.push([
    l.c,
    round(Math.min(l.w, q.w) * 10) / 10,
    2 | (l.f & q.f & 1) | (up ? 4 : 0),
    up ? h[0] : 0,
    [x, y, q.x[0], q.y[0]].map((v) => round(v * 10) / 10),
  ]);
}
writeFileSync(
  new URL('../../../js/gaps.js', import.meta.url),
  `// Short pieces of main road that are missing in Bangkok's own files between two others: whoever drove there left the asphalt, and the way that the
// map shows was cut. Made by tools/dev/drive/gaps.mjs, put in by js/seam.js. Class, width, flags, height, and the two ends in country metres
export const GAPS = [
${out.map((o) => '  ' + JSON.stringify(o) + ',').join('\n')}
];
`,
);
console.log(out.length, 'pieces,', round(out.reduce((s, o) => s + hypot(o[4][2] - o[4][0], o[4][3] - o[4][1]), 0)), 'm');
for (const o of out) console.log(o.join(' '));

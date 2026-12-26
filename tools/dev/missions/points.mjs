// which mission places lie near which points of the places built by hand: what belongs into js/play/missions/points.js
import fs from 'fs';
import path from 'path';
const M = new URL('../../../', import.meta.url).pathname;
const P = (await import(M + 'js/play/missions/places.js')).default;
const seen = {};
for (const c of ['here']) {
  const d = M + 'js/th';
  for (const p of fs.readdirSync(d)) {
    const f = `${d}/${p}/place.js`,
      g = `${d}/${p}/index.js`;
    if (!fs.existsSync(f) || !fs.existsSync(g)) continue;
    const m = fs.statSync(g).mtimeMs;
    if (!seen[p] || seen[p].m < m) seen[p] = { m, f, g, c };
  }
}
for (const [p, q] of Object.entries(seen)) {
  let o;
  try {
    o = await import(q.f);
    o = o.default ?? o.place ?? Object.values(o)[0];
  } catch (e) {
    console.log(p, '!', e.message);
    continue;
  }
  let site;
  try {
    site = (await import(M + 'js/th/site.js')).site({ id: p, ...o });
  } catch (e) {
    console.log(p, 'site!', e.message, JSON.stringify(o).slice(0, 200));
    continue;
  }
  const t = fs.readFileSync(q.g, 'utf8'),
    pts = [...t.matchAll(/\.point\(\{ id: '([^']+)'[^\n]*? x: (-?[\d.]+)[^\n]*? z: (-?[\d.]+)/g)].map((m) => [
      m[1],
      +m[2],
      +m[3],
    ]);
  const near = Object.entries(P)
    .map(([n, v]) => [n, Math.hypot(v[0] - site.E, v[1] - site.N)])
    .filter((a) => a[1] < 1500)
    .sort((a, b) => a[1] - b[1]);
  console.log(
    `== ${p} (${q.c}) E ${site.E | 0} N ${site.N | 0} turn ${o.turn ?? site.turn ?? ''}: ${near.map((a) => a[0] + ' ' + (a[1] | 0)).join(', ')}\n   ${pts.map((a) => a.join(' ')).join(' | ')}`,
  );
}

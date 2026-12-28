// A way of a kilometre along the streets of a town, for towns.cjs: node tools/dev/houses/ways.mjs NAME:LON,LAT ... -> { NAME: [[E, N], ...] }, country metres
import { country, tile } from '../../test/city.mjs';
const { geo } = await import('../../../js/land/frame.js'),
  S = 1250,
  out = {};
for (const q of process.argv.slice(2)) {
  const [name, at] = q.split(':'),
    [lon, lat] = at.split(',').map(Number),
    [E, N] = geo(lon, lat);
  let { cells } = await country(lon, lat);
  if (!cells.some(([, D]) => D.a?.length)) cells = await tile([E + 25500, N + 30000].map((v) => Math.floor(v / 5000)).join('_'));
  const lines = [];
  for (const [{ cx, cy }, D] of cells)
    for (const l of [...(D.cars || []), ...(D.lanes || [])]) {
      if (l.h || l.c > 7 || l.w < 5) continue;
      lines.push(l.x.map ? Array.from(l.x, (x, i) => [(cx + 0.5) * S - 25500 + x, (cy + 0.5) * S - 30000 + l.y[i]]) : []);
    }
  // from the point of a street nearest to the place straight on, turning where it must; no street twice
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
    used = new Set();
  let best = null;
  lines.forEach((l, k) => l.forEach((p, i) => { const d = far(p, [E, N]); if (l.length > 1 && (!best || d < best.d)) best = { d, k, i }; })); // prettier-ignore
  const way = [lines[best.k][best.i]];
  let from = { k: best.k, i: best.i, dir: null },
    len = 0;
  while (len < 1000) {
    const here = way.at(-1);
    let next = null;
    lines.forEach((l, k) => {
      l.forEach((p, i) => {
        if (far(p, here) > 1.5) return;
        for (const j of [i - 1, i + 1]) {
          if (!l[j] || used.has(k + '_' + Math.min(i, j)) || far(l[j], here) < 0.01) continue;
          const d = far(l[j], here), dir = [(l[j][0] - here[0]) / d, (l[j][1] - here[1]) / d], on = from.dir ? dir[0] * from.dir[0] + dir[1] * from.dir[1] : 0; // prettier-ignore
          if (!next || on > next.on) next = { on, k, i: j, e: k + '_' + Math.min(i, j), dir, p: l[j], d };
        }
      });
    });
    if (!next) break;
    used.add(next.e);
    way.push(next.p);
    len += next.d;
    from = next;
  }
  out[name] = way.map((p) => p.map((v) => +v.toFixed(1)));
  console.error(name, way.length, 'points', len.toFixed(0), 'm, begins', best.d.toFixed(0), 'm from the place');
}
console.log(JSON.stringify(out));
process.exit();

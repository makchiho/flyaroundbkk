// node tools/dev/houses/where.mjs LON,LAT [kind] [style or -] [yaw]: the best streets to look at houses within a kilometre or so: roads with many fronts of a kind (0 shop
// houses, 1 homes, 2 flats, 5 sheds, 8 roofs on posts; see js/th/houses/rules.js) on both sides. Prints east,north,yaw for --en of tools/dev/play.js;
// a view for render.js turns the other way: east,north,5,-yaw,2,1.8
import { country, tile } from '../../test/city.mjs';
import { Survey } from '../../../js/th/houses/plot.js';
const [lon, lat] = process.argv[2].split(',').map(Number),
  kind = +(process.argv[3] ?? 0),
  style = process.argv[4] === '-' ? undefined : process.argv[4],
  want = process.argv[5] && +process.argv[5],
  S = 1250,
  { geo } = await import('../../../js/land/frame.js'),
  [E, N] = geo(lon, lat),
  id = [E + 25500, N + 30000].map((v) => Math.floor(v / 5000)),
  far = (await country(lon, lat)).cells,
  cells = far.length ? far : await tile(id.join('_')), // Bangkok's own tiles lie elsewhere
  found = [];
for (const [{ cx, cy }, D] of cells) {
  const mx = (cx + 0.5) * S - 25500,
    my = (cy + 0.5) * S - 30000;
  if (!D.a || Math.hypot(mx - E, my - N) > 1900) continue;
  const roads = [...(D.cars || []), ...(D.lanes || [])].filter((l) => !l.h && l.c < 8),
    v = new Survey({ ...D, roads }, S),
    fronts = [];
  for (const q of v.at.keys()) for (const h of v.houses(q)) if (h.k === kind && (style === undefined || h.st === +style)) for (const w of h.walls) if ((w.front || kind) && w.l > 3) fronts.push([w.x, -w.z, w.nx, -w.nz, w.l]); // prettier-ignore
  for (const l of roads)
    for (let i = 1; i < l.x.length; i++) {
      const dx = l.x[i] - l.x[i - 1],
        dy = l.y[i] - l.y[i - 1],
        n = Math.hypot(dx, dy);
      if (!n) continue;
      for (let t = 0; t < n; t += 12)
        for (const way of [1, -1]) {
          const ux = (dx / n) * way,
            uy = (dy / n) * way,
            x = l.x[i - 1] + (dx / n) * t,
            y = l.y[i - 1] + (dy / n) * t;
          if (Math.max(Math.abs(x), Math.abs(y)) > S / 2 - 40) continue;
          let a = 0,
            b = 0;
          for (const f of fronts) {
            const ex = f[0] - x,
              ey = f[1] - y,
              on = ex * ux + ey * uy,
              off = ex * uy - ey * ux;
            // before us, near the road, looking at it
            if (on < 2 || on > 45 || Math.abs(off) > 11 || Math.abs(off) < 2) continue;
            if ((f[2] * uy - f[3] * ux) * Math.sign(off) > -0.8) continue;
            off > 0 ? (b += f[4]) : (a += f[4]);
          }
          const s = Math.min(a, b, 45) * 2 + Math.min(Math.max(a, b), 45);
          const yaw = Math.round((Math.atan2(ux, uy) * 180) / Math.PI);
          if (s > 20 && (want === undefined || Math.abs(((yaw - want + 540) % 360) - 180) < 9)) found.push({ s, x: x + mx, y: y + my, yaw, c: l.c, w: l.w });
        }
    }
}
found.sort((p, q) => q.s - p.s);
const kept = [];
for (const f of found) if (kept.length < 8 && !kept.some((k) => Math.hypot(k.x - f.x, k.y - f.y) < 70)) kept.push(f);
for (const f of kept) console.log(`${f.x.toFixed(1)},${f.y.toFixed(1)},${f.yaw}`, `fronts ${f.s.toFixed(0)}, class ${f.c}, ${f.w} m wide`);
process.exit();

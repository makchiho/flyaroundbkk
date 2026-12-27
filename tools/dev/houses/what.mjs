// The houses round a spot, nearest first: kind, style, size, height, ground. node tools/dev/houses/what.mjs LON,LAT EAST,NORTH [metres]
// LON,LAT only says which tile of the map to load, EAST,NORTH are country metres
import { country } from '../../test/city.mjs';
import { Survey } from '../../../js/th/houses/plot.js';
const [at, spot, r = 40] = process.argv.slice(2),
  [E, N] = spot.split(',').map(Number),
  S = 1250;
const { cells } = await country(...at.split(',').map(Number)),
  out = [];
for (const [{ cx, cy }, D] of cells) {
  if (!D.a) continue;
  const mx = (cx + 0.5) * S - 25500,
    my = (cy + 0.5) * S - 30000,
    v = new Survey({ ...D, roads: [] }, S);
  for (const q of v.at.keys())
    for (const h of v.houses(q)) {
      const d = Math.hypot(h.x + mx - E, my - h.z - N);
      if (d < r) out.push([d, `${d.toFixed(0).padStart(4)} m  kind ${h.k} style ${h.st} ${h.L?.toFixed(0)} x ${h.W?.toFixed(0)} m, ${h.H?.toFixed(1)} high, ${h.tris ? 'outline' : 'box'}, walls ${h.walls.map((w) => w.l.toFixed(0) + (w.front ? 'f' : w.rear ? 'r' : '')).slice(0, 8)}`]);
    }
}
for (const [, s] of out.sort((a, b) => a[0] - b[0]).slice(0, 14)) console.log(s);
process.exit();

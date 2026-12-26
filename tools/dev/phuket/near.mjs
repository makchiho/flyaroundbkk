// roads and houses of a plan (S/tools/plan.py) near a point, in the metres of a place: node tools/dev/phuket/near.mjs ID PLAN.json x z radius
import { readFile } from 'node:fs/promises';
import { site } from '../../../js/th/site.js';
const [id, file, x0, z0, r] = process.argv.slice(2);
const { place } = await import(`../../../js/th/${id}/place.js`);
const d = JSON.parse(await readFile(file)),
  A = site({ lon: d.lon, lat: d.lat, yaw: d.yaw || 0 }),
  B = site(place);
for (const t of d.things) {
  if (!['segment', 'building'].includes(t.kind)) continue;
  const pts = t.shape.flat().map(([x, z]) => B.toPlace(...A.toCountry(x, z)));
  if (pts.some(([x, z]) => Math.hypot(x - x0, z - z0) < +r))
    console.log(t.kind, t.class || '', t.en || t.name || '', JSON.stringify(pts.map((p) => p.map(Math.round))));
}

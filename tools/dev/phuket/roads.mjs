// which roads of the plan fall into the clear polygons of a place: node roads.mjs ID PLAN.json
import { readFile } from 'node:fs/promises';
import { site } from '../../../js/th/site.js';
const [id, file] = process.argv.slice(2);
const { place } = await import(`../../../js/th/${id}/place.js`);
const d = JSON.parse(await readFile(file)),
  A = site({ lon: d.lon, lat: d.lat, yaw: d.yaw || 0 }),
  B = site(place);
const inside = (P, x, z) => {
  let w = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [a, b] = P[j],
      [c, e] = P[i];
    if (b > z !== e > z && x < a + ((z - b) / (e - b)) * (c - a)) w = !w;
  }
  return w;
};
for (const t of d.things) {
  if (!['segment', 'building'].includes(t.kind)) continue;
  const pts = t.shape.flat().map(([x, z]) => B.toPlace(...A.toCountry(x, z))),
    m = B.toPlace(...A.toCountry(...t.at));
  const k = place.clear
    .filter((c) => t.kind !== 'segment' || c.roads)
    .filter((c) => (t.kind === 'segment' ? pts : [m]).some(([x, z]) => inside(c.poly || c, x, z)));
  const n = pts.filter(([x, z]) => k.some((c) => inside(c.poly || c, x, z))).length;
  if (k.length)
    console.log(
      t.kind,
      t.class || t.subtype || '',
      t.en || t.name || '',
      m.map((v) => v.toFixed(0)).join(','),
      `${n}/${pts.length}`,
    );
}

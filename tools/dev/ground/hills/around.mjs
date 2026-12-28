// node tools/dev/ground/hills/around.mjs TH WORK: writes for hills.py WORK/places.json, [E, N, metres] of the places that shape their own ground or
// were built upon the ground as it was, and WORK/main.f64, points of the main roads of Thailand (E, N), from TH/net/main.png
import fs from 'node:fs';
const [, , TH, WORK] = process.argv,
  WIDE = 900, // metres round every place, and further where rocks have been built that the survey lacks
  ROCKS = {
    'phang-nga-rocks': 8000,
    'phi-phi': 5000,
    'maya-bay': 3500,
    'ang-thong': 5000,
    'cheow-lan': 4000,
    railay: 3000,
    'ko-tapu': 1500,
    'ko-panyee': 1500,
  };
globalThis.fetch = async (u) => new Response(fs.readFileSync(String(u)));
const { list } = await import('../../../../js/th/list.js'),
  { site } = await import('../../../../js/th/site.js'),
  { net } = await import('../../../../js/land/netfiles.js');
const out = [];
for (const p of list) {
  const s = site(p),
    put = (x, z, r) => out.push([...s.toCountry(x, z).map(Math.round), Math.round(r)]);
  put(0, 0, ROCKS[p.id] || WIDE);
  for (const q of [...(p.pads || []), ...(p.clear || [])]) {
    const poly = q.poly || (Array.isArray(q) ? q : null);
    if (poly) for (const [x, z] of poly) put(x, z, (q.soft || 0) + 60);
    else if (q.r) put(q.x, q.z, q.r + (q.soft || 0) + 60);
  }
  if (p.relief) {
    const [x0, z0, x1, z1] = p.relief;
    put((x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2 + 150);
  }
}
fs.writeFileSync(`${WORK}/places.json`, JSON.stringify(out));
const n = await net(`${TH}/net/main.png`),
  p = [];
for (let e = 0; e < n.edges; e++) {
  p.push(n.x[n.from[e]] / 10, n.y[n.from[e]] / 10);
  for (let i = n.first[e]; i < n.first[e + 1]; i++) p.push(n.px[i] / 10, n.py[i] / 10);
}
fs.writeFileSync(`${WORK}/main.f64`, Buffer.from(new Float64Array(p).buffer));
console.log(out.length, 'places,', p.length / 2, 'points of roads');

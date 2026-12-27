// node tools/test/places.mjs [site x z reach step] : the places made by hand as something to walk on: up the stairs of the skywalk and along it,
// into the courts of Wat Pho, along Yaowarat Road. With arguments: a plan of where one gets to from x, z (scene metres) at that site
import assert from 'node:assert/strict';
import { made } from './made.mjs';
import { flood, plan } from './flood.mjs';
const [, , site, ...a] = process.argv,
  [X, Z, reach = 80, step = 2] = a.map(Number),
  names = site ? site.split(',') : ['skywalk', 'pho', 'yaowarat'],
  SIAM = ['mbk', 'paragon', 'square', 'pathum', 'central', 'gaysorn', 'erawan', 'chidlom', 'ploenchit'],
  blocks = names.filter((n) => SIAM.includes(n)),
  { solid, places } = await made(
    names.filter((n) => n !== 'skywalk' && !SIAM.includes(n)),
    { walk: names.includes('skywalk'), hero: !!blocks.length, blocks: blocks.length ? blocks : null },
  ),
  { tile, water } = await import('./city.mjs'),
  { CITY } = await import('../../js/city.js');
async function around(x, z, r) {
  for (let i = Math.floor((x - r - CITY.grid.x) / 5000); i <= Math.floor((x + r - CITY.grid.x) / 5000); i++)
    for (let j = Math.floor((-z - r - CITY.grid.y) / 5000); j <= Math.floor((-z + r - CITY.grid.y) / 5000); j++)
      for (const [c, D] of await tile(i + '_' + j)) {
        const u = CITY.grid.x + (c.cx + 0.5) * 1250,
          w = -(CITY.grid.y + (c.cy + 0.5) * 1250);
        if (Math.hypot(u - x, w - z) < r + 900) solid.cell(c, D);
      }
  solid.load(x, z, r + 40);
}
const { stat } = places;
console.log(`${stat.shapes} shapes with ${stat.tris} triangles became ${stat.walls} walls and ${stat.floors} floors`);
assert.equal(stat.waiting, 0);
if (site) {
  solid.water(await water());
  await around(X, Z, reach);
  const { pavement } = await import('../../js/play/walk.js'),
    from = solid.push(X, Z, 0.3, solid.ground(X, Z, 0.5).y + 0.5, 1.2)[2] ? pavement(X, Z) : { x: X, z: Z }; // else in a wall
  console.log('from', Math.round(from.x), Math.round(from.z));
  const { cells, edges, where } = flood(from.x, from.z, reach),
    drops = new Map();
  for (const [x, z, y] of where) {
    const k = [x, z].map((v) => Math.round(v / 6) * 6).join(' ') + ' at ' + y.toFixed(1);
    drops.set(k, (drops.get(k) || 0) + 1);
  }
  console.log(plan(cells, X, Z, reach, step));
  console.log(cells.length * 0.16, 'm2', edges, 'edges', [...drops].map(([k, n]) => k + ' x' + n).join(', '));
} else {
  const area = (cells, f) => cells.filter(f).length * 0.16;
  await around(1115, 18, 140);
  let { cells } = flood(1115, 18, 140);
  const deck = area(cells, ([, , y]) => Math.abs(y - 6.6) < 0.1);
  console.log(`skywalk: ${deck.toFixed(0)} m2 of the deck from the street`);
  assert(deck > 1500, 'up the stairs and on to the walkway');
  await around(-4000, -100, 150);
  ({ cells } = flood(-3925, -100, 220, { d: 0.5 }));
  const court = cells.filter(([x, z]) => x > -4150 && x < -4030 && z > -240 && z < -120).length * 0.25;
  console.log(`Wat Pho: ${court.toFixed(0)} m2 of the courts from the road`);
  assert(court > 3000, 'through the gates');
}
console.log('places ok');
process.exit(0); // js/doze.js would wait for ever for the worker that is only a stand-in here

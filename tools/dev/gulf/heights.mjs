// Heights of the bare land (with the pads of the places) at spots of a place: node tools/dev/gulf/heights.mjs PLACE x,z ...   or  PLACE grid x0,z0,x1,z1,step
import '../../test/dummy/files.mjs';
import { open } from '../../test/dummy/page.mjs';
const [id, ...a] = process.argv.slice(2),
  { place } = await import(`../../../js/th/${id}/place.js`),
  { site } = await import('../../../js/th/site.js'),
  { toScene } = await import('../../../js/land/frame.js'),
  S = site(place),
  n = (s) => s.split(',').map(Number),
  B = await open(`?still&n=1&lite&at=${place.lon},${place.lat},200,0,30,4`),
  { bare } = await import('../../../js/play/solid.js'),
  { land } = await import('../../../js/land/index.js'),
  h = (x, z) => bare(...toScene(...S.toCountry(x, z)));
for (let i = 0; i < 400 && !land.ready(...toScene(S.E, S.N)); i++) (B.E.stream(B.E.camera.position, B.C.t), await new Promise((r) => setTimeout(r, 30)));
for (let i = 0; i < 60; i++) (B.E.stream(B.E.camera.position, B.C.t), await new Promise((r) => setTimeout(r, 30)));
if (a[0] === 'grid') {
  const [x0, z0, x1, z1, s] = n(a[1]);
  console.log('      ' + Array.from({ length: (x1 - x0) / s + 1 }, (_, i) => String(x0 + i * s).padStart(5)).join(''));
  for (let z = z0; z <= z1; z += s) console.log(String(z).padStart(6) + Array.from({ length: (x1 - x0) / s + 1 }, (_, i) => h(x0 + i * s, z).toFixed(0).padStart(5)).join(''));
} else for (const q of a) console.log(q, h(...n(q)).toFixed(1));
process.exit(0);

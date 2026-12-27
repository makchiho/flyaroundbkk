// What is solid at a spot of a place, without a picture: node tools/dev/gulf/at.mjs PLACE x,z[,y] ...   y over the zero of the place
import '../../test/dummy/files.mjs';
import { open } from '../../test/dummy/page.mjs';
const [id, ...spots] = process.argv.slice(2),
  { place } = await import(`../../../js/th/${id}/place.js`),
  { site } = await import('../../../js/th/site.js'),
  { toScene } = await import('../../../js/land/frame.js'),
  S = site(place);
const B = await open(`?still&n=1&lite&at=${place.lon},${place.lat},200,0,30,8`),
  { play, solid } = await import('../../../js/play/index.js'),
  { updateMods } = await import('../../../js/mods.js'),
  { zero, stands } = await import('../../../js/th/index.js'),
  [x0, z0] = toScene(...S.toCountry(...spots[0].split(',').map(Number)));
play.enter('foot', { x: x0, z: z0, sudden: true });
for (let k = 0; k < 4000 && !(stands(x0, z0) && solid.ready(x0, z0) && k > 200); k++) {
  updateMods(1 / 30, B.E.camera.position);
  B.E.stream(B.E.camera.position, B.C.t);
  await new Promise((r) => setTimeout(r, 30));
}
console.log('stands', stands(x0, z0), 'houses', solid.ready(x0, z0), 'zero', zero(id));
for (const s of spots) {
  const [x, z, y = 0] = s.split(',').map(Number),
    [X, Z] = toScene(...S.toCountry(x, z)),
    g = solid.ground(X, Z, zero(id) + y + 0.4);
  console.log(s, 'ground', (g.y - zero(id)).toFixed(2), solid.inside(X, Z, 0.4, g.y + 0.6, 0.9).map((o) => [o.kind, o.id, o.y0, o.y1, o.hl, o.hw, o.r].join(':')).join(' | ') || 'free'); // prettier-ignore
}
process.exit(0);
